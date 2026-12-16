// main.js — TWIN ATLAS: Mirror-Mark Hunt.
// Twelve illustrated plates, 119 planted differences. Click a difference on
// either picture and both twins are mirror-marked at once. Three hints a
// scene, a magnifier lens, combo scoring, a countdown per plate, stars for
// a clean hunt, and an atlas map to replay any plate.

import { THEMES, TOTAL_DIFFS, HINTS_PER_SCENE } from './themes.js';
import { buildAllScenes, PANEL_W, PANEL_H } from './layout.js';
import { paintPanel, shade } from './paint.js';
import { SoundBank } from './audio.js';

const W = 1280, H = 720;
const LEFT = { x: 22, y: 94 }, RIGHT = { x: 662, y: 94 };
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = new SoundBank();
const scenes = buildAllScenes();

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const state = {
  mode: 'menu', // menu | play | atlas | clear | complete | failed
  paused: false,
  sceneIndex: 0,
  found: new Set(),
  score: 0, sceneScore: 0, combo: 0, bestCombo: 0,
  mistakes: 0, clicks: 0, hintsLeft: HINTS_PER_SCENE, hintsUsed: 0,
  timeLeft: 0, elapsed: 0,
  difficulty: 'timed', // relaxed | timed | expert
  magnifier: false, mouse: { x: -99, y: -99 },
  cross: { x: PANEL_W / 2, y: PANEL_H / 2, active: false },
  hintId: null, hintUntil: 0,
  particles: [], floaters: [], shake: 0, flash: null,
  message: 'Find every difference between the twins.',
  stars: new Array(12).fill(0),
  lastClear: null,
  time: 0,
};

let buttons = [];
function button(id, x, y, w, h, label, opts = {}) {
  buttons.push({ id, x, y, w, h, label, ...opts });
  const hover = state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9);
  ctx.fillStyle = opts.primary ? (hover ? '#ffb703' : '#f2a03d')
    : hover ? 'rgba(255,246,232,0.30)' : 'rgba(255,246,232,0.14)';
  ctx.fill();
  ctx.strokeStyle = opts.primary ? '#ffe1a8' : 'rgba(255,246,232,0.55)';
  ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = opts.primary ? '#3a2200' : '#fff6e8';
  ctx.font = `bold ${opts.size || 15}px Georgia,serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

function text(str, x, y, size, color = '#fff6e8', align = 'left', bold = true) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia,serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function panel(x, y, w, h, r = 12, fill = 'rgba(24,17,48,0.82)') {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(255,225,168,0.4)'; ctx.lineWidth = 1.6; ctx.stroke();
}

const scene = () => scenes[state.sceneIndex];
const remaining = () => scene().diffs.length - state.found.size;
const fmtTime = (s) => `${String(Math.floor(Math.max(0, s) / 60)).padStart(2, '0')}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

function startScene(index, keepScore = true) {
  state.sceneIndex = index;
  state.found = new Set();
  state.combo = 0; state.mistakes = 0; state.clicks = 0;
  state.hintsLeft = HINTS_PER_SCENE; state.hintsUsed = 0;
  state.sceneScore = 0; state.elapsed = 0; state.hintId = null;
  state.particles = []; state.floaters = []; state.flash = null;
  const base = THEMES[index].time;
  state.timeLeft = state.difficulty === 'expert' ? Math.round(base * 0.62)
    : state.difficulty === 'relaxed' ? Infinity : base;
  state.message = `${THEMES[index].name} — ${scene().diffs.length} differences hide in the twin.`;
  state.mode = 'play'; state.paused = false;
}

function burst(px, py, color) {
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
    const v = 46 + Math.random() * 130;
    state.particles.push({
      x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 36,
      life: 0.85, max: 0.85, color, r: 2.4 + Math.random() * 3.2,
    });
  }
}

function markAt(panelX, panelY, origin) {
  if (state.mode !== 'play' || state.paused) return;
  state.clicks++;
  const hit = scene().diffs.find((d) => !state.found.has(d.id)
    && Math.hypot(d.x - panelX, d.y - panelY) <= d.r + 12);
  if (hit) {
    state.found.add(hit.id);
    state.combo++; state.bestCombo = Math.max(state.bestCombo, state.combo);
    const pts = 100 + (state.combo - 1) * 25;
    state.score += pts; state.sceneScore += pts;
    state.message = `Found: ${hit.label}. ${remaining()} to go.`;
    burst(LEFT.x + hit.x, LEFT.y + hit.y, '#06d6a0');
    burst(RIGHT.x + hit.x, RIGHT.y + hit.y, '#ffd166');
    state.floaters.push({ x: origin.x + hit.x, y: origin.y + hit.y - 34, text: `+${pts}`, life: 1.15, color: '#7bf1c0' });
    if (state.combo >= 3) {
      state.floaters.push({ x: 640, y: 128, text: `COMBO ×${state.combo}`, life: 1.15, color: '#ffd166' });
    }
    sound.found(state.combo);
    if (remaining() === 0) clearScene();
  } else {
    state.mistakes++; state.combo = 0;
    state.score = Math.max(0, state.score - 40);
    state.sceneScore = Math.max(0, state.sceneScore - 40);
    if (Number.isFinite(state.timeLeft)) state.timeLeft = Math.max(0, state.timeLeft - 8);
    state.shake = 0.32;
    state.flash = { x: origin.x + panelX, y: origin.y + panelY, life: 0.45 };
    state.message = 'No difference there — −40 points, −8 seconds.';
    state.floaters.push({ x: origin.x + panelX, y: origin.y + panelY - 26, text: '−40', life: 0.9, color: '#ff8fa3' });
    sound.wrong();
  }
}

function clearScene() {
  const timeBonus = Number.isFinite(state.timeLeft) ? Math.round(state.timeLeft) * 2 : 120;
  state.score += timeBonus; state.sceneScore += timeBonus;
  const clean = state.mistakes === 0 && state.hintsUsed === 0;
  const stars = clean ? 3 : (state.mistakes <= 2 && state.hintsUsed <= 1 ? 2 : 1);
  state.stars[state.sceneIndex] = Math.max(state.stars[state.sceneIndex], stars);
  state.lastClear = { stars, timeBonus, sceneScore: state.sceneScore };
  saveProgress();
  const allDone = state.stars.every((s) => s > 0);
  state.mode = allDone && state.sceneIndex === 11 ? 'complete' : 'clear';
  if (state.mode === 'complete') sound.atlasComplete(); else sound.sceneClear(stars);
}

function useHint() {
  if (state.mode !== 'play' || state.paused || state.hintsLeft <= 0) return;
  const unfound = scene().diffs.filter((d) => !state.found.has(d.id));
  if (!unfound.length) return;
  const pickDiff = unfound[Math.floor(Math.random() * unfound.length)];
  state.hintId = pickDiff.id;
  state.hintUntil = state.time + 2.6;
  state.hintsLeft--; state.hintsUsed++;
  state.score = Math.max(0, state.score - 150);
  state.message = `Hint: something ${pickDiff.label.replace(/^the /, '')} — watch the rings. −150`;
  sound.hint();
}

function saveProgress() {
  try { localStorage.setItem('twin-atlas', JSON.stringify({ stars: state.stars, score: state.score })); } catch { /* private mode */ }
}
function loadProgress() {
  try {
    const raw = localStorage.getItem('twin-atlas');
    if (raw) { const d = JSON.parse(raw); if (Array.isArray(d.stars)) state.stars = d.stars; }
  } catch { /* fresh atlas */ }
}

// ------------------------------------------------------------------ drawing

function drawBackdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2c2154'); g.addColorStop(0.5, '#221a42'); g.addColorStop(1, '#17122b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Faint atlas contour rings behind the plates
  ctx.strokeStyle = 'rgba(160,140,255,0.10)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.ellipse(640, 360, 210 + i * 92, 120 + i * 52, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawTopBar() {
  const theme = THEMES[state.sceneIndex];
  panel(14, 10, W - 28, 72, 14);
  text('TWIN ATLAS', 34, 34, 27, '#ffd166');
  text('Mirror-Mark Hunt · 12 scenes · 119 differences', 34, 60, 13.5, '#cfc4f5', 'left', false);
  // Scene plate title, centred
  text(`Plate ${state.sceneIndex + 1} of 12 — ${theme.name}`, 640, 32, 22, '#fff6e8', 'center');
  text(theme.sub, 640, 58, 13.5, '#cfc4f5', 'center', false);
  // Score / combo / accuracy cluster, right
  text(`SCORE ${state.score.toLocaleString('en-US')}`, 1246, 30, 20, '#7bf1c0', 'right');
  const acc = state.clicks ? Math.round(((state.clicks - state.mistakes) / state.clicks) * 100) : 100;
  text(`combo ×${Math.max(1, state.combo)}   ·   accuracy ${acc}%   ·   ✕ ${state.mistakes}`,
    1246, 58, 13.5, state.combo >= 3 ? '#ffd166' : '#cfc4f5', 'right');
  // Difficulty badge
  const badge = state.difficulty.toUpperCase();
  ctx.beginPath(); ctx.roundRect(452, 52, 86, 21, 10);
  ctx.fillStyle = state.difficulty === 'expert' ? '#c75146' : state.difficulty === 'relaxed' ? '#2a9d8f' : '#4361ee';
  ctx.fill();
  text(badge, 495, 63, 11.5, '#ffffff', 'center');
}

function drawPanels() {
  const sc = scene();
  const mutations = new Map(sc.diffs.map((d) => [d.entityId, d.mutation]));
  const shakeX = state.shake > 0 ? Math.sin(state.time * 70) * 5 * state.shake : 0;
  for (const [origin, muts, tag] of [[LEFT, null, 'ORIGINAL'], [RIGHT, mutations, 'THE TWIN']]) {
    ctx.save();
    ctx.translate(origin.x + shakeX, origin.y);
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
    ctx.beginPath(); ctx.roundRect(0, 0, PANEL_W, PANEL_H, 10);
    ctx.fillStyle = '#000'; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.beginPath(); ctx.roundRect(0, 0, PANEL_W, PANEL_H, 10); ctx.clip();
    paintPanel(ctx, sc, muts, state.time);
    ctx.restore();
    // Frame + corner ticks + tag
    ctx.save(); ctx.translate(origin.x + shakeX, origin.y);
    ctx.beginPath(); ctx.roundRect(0, 0, PANEL_W, PANEL_H, 10);
    ctx.strokeStyle = '#ffe1a8'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const [cx, cy, dx, dy] of [[2, 2, 1, 1], [PANEL_W - 2, 2, -1, 1], [2, PANEL_H - 2, 1, -1], [PANEL_W - 2, PANEL_H - 2, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx + dx * 26, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * 26); ctx.stroke();
    }
    const tagW = tag.length * 9.4 + 24;
    ctx.beginPath(); ctx.roundRect(PANEL_W / 2 - tagW / 2, 8, tagW, 25, 12);
    ctx.fillStyle = 'rgba(24,17,48,0.88)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,225,168,0.65)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(tag, PANEL_W / 2, 21, 13, '#ffd166', 'center');
    ctx.restore();
  }
  drawMarkers(LEFT); drawMarkers(RIGHT);
  drawDividerBadge();
  if (state.hintId !== null && state.time < state.hintUntil) drawHintRings();
  if (state.flash && state.flash.life > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,90,120,${state.flash.life * 1.8})`; ctx.lineWidth = 4;
    const r = 16 + (0.45 - state.flash.life) * 46;
    ctx.beginPath(); ctx.moveTo(state.flash.x - r * 0.6, state.flash.y - r * 0.6);
    ctx.lineTo(state.flash.x + r * 0.6, state.flash.y + r * 0.6);
    ctx.moveTo(state.flash.x + r * 0.6, state.flash.y - r * 0.6);
    ctx.lineTo(state.flash.x - r * 0.6, state.flash.y + r * 0.6); ctx.stroke();
    ctx.restore();
  }
  if (state.cross.active && state.mode === 'play') drawCrosshair();
  if (state.magnifier && state.mode === 'play') drawMagnifier();
}

function drawMarkers(origin) {
  const sc = scene();
  let n = 0;
  for (const d of sc.diffs) {
    if (!state.found.has(d.id)) continue;
    n++;
    const x = origin.x + d.x, y = origin.y + d.y;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, d.r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(6,214,160,0.14)'; ctx.fill();
    ctx.strokeStyle = '#06d6a0'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y, d.r + 3.4, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + d.r * 0.72, y - d.r * 0.72, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166'; ctx.fill();
    ctx.strokeStyle = '#8d6e3e'; ctx.lineWidth = 1.8; ctx.stroke();
    text(String(n), x + d.r * 0.72, y - d.r * 0.72 + 0.5, 13, '#3a2200', 'center');
    ctx.restore();
  }
}

function drawDividerBadge() {
  const cx = 640, cy = LEFT.y + PANEL_H / 2;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, 41, 0, Math.PI * 2);
  ctx.fillStyle = '#241a4a'; ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,225,168,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
  text(String(remaining()), cx, cy - 13, 34, '#ffd166', 'center');
  text('LEFT', cx, cy + 12, 13, '#fff6e8', 'center');
  text(`${state.found.size} / ${scene().diffs.length} found`, cx, cy + 27, 10.5, '#cfc4f5', 'center', false);
  // Mirror glyphs above and below the badge
  text('◐', cx, cy - 62, 22, '#cfc4f5', 'center');
  text('◑', cx, cy + 62, 22, '#cfc4f5', 'center');
  ctx.restore();
}

function drawHintRings() {
  const d = scene().diffs.find((x) => x.id === state.hintId);
  if (!d) return;
  const pulse = 56 + Math.sin(state.time * 6) * 8;
  for (const origin of [LEFT, RIGHT]) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,209,102,0.95)'; ctx.lineWidth = 3.4;
    ctx.setLineDash([10, 8]); ctx.lineDashOffset = -state.time * 36;
    ctx.beginPath(); ctx.arc(origin.x + d.x, origin.y + d.y, pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    text('?', origin.x + d.x, origin.y + d.y - pulse - 12, 22, '#ffd166', 'center');
    ctx.restore();
  }
}

function drawCrosshair() {
  for (const origin of [LEFT, RIGHT]) {
    const x = origin.x + state.cross.x, y = origin.y + state.cross.y;
    ctx.save();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.stroke();
    for (const [dx, dy] of [[-26, 0], [26, 0], [0, -26], [0, 26]]) {
      ctx.beginPath(); ctx.moveTo(x + dx * 0.62, y + dy * 0.62); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawMagnifier() {
  const { x: mx, y: my } = state.mouse;
  const inLeft = mx >= LEFT.x && mx <= LEFT.x + PANEL_W && my >= LEFT.y && my <= LEFT.y + PANEL_H;
  const inRight = mx >= RIGHT.x && mx <= RIGHT.x + PANEL_W && my >= RIGHT.y && my <= RIGHT.y + PANEL_H;
  if (!inLeft && !inRight) return;
  const origin = inLeft ? LEFT : RIGHT;
  const other = inLeft ? RIGHT : LEFT;
  const px = mx - origin.x, py = my - origin.y;
  const R = 96, zoom = 1.9;
  const sc = scene();
  const mutations = new Map(sc.diffs.map((d) => [d.entityId, d.mutation]));
  ctx.save();
  ctx.beginPath(); ctx.arc(mx, my, R, 0, Math.PI * 2); ctx.clip();
  ctx.translate(mx, my); ctx.scale(zoom, zoom); ctx.translate(-px, -py);
  paintPanel(ctx, sc, inLeft ? null : mutations, state.time);
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.arc(mx, my, R, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = '#8d6e3e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(mx, my, R + 4, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(mx + R * 0.72, my + R * 0.72); ctx.lineTo(mx + R * 1.12, my + R * 1.12); ctx.stroke();
  text('×1.9 LENS', mx, my - R - 14, 13, '#ffd166', 'center');
  // Twin point marker on the other panel
  ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(other.x + px, other.y + py, 15, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawBottomBar() {
  panel(14, 574, W - 28, 132, 14);
  // Timer bar + clock
  const theme = THEMES[state.sceneIndex];
  const total = state.difficulty === 'expert' ? theme.time * 0.62 : theme.time;
  const frac = Number.isFinite(state.timeLeft) ? Math.max(0, Math.min(1, state.timeLeft / total)) : 1;
  text('⏱', 40, 600, 20, '#ffd166');
  text(Number.isFinite(state.timeLeft) ? fmtTime(state.timeLeft) : '∞ relaxed', 66, 600, 21,
    frac < 0.18 ? '#ff8fa3' : '#fff6e8');
  ctx.beginPath(); ctx.roundRect(176, 590, 330, 19, 9);
  ctx.fillStyle = 'rgba(255,246,232,0.16)'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(176, 590, 330 * frac, 19, 9);
  ctx.fillStyle = frac < 0.18 ? '#ef476f' : frac < 0.45 ? '#f2a03d' : '#06d6a0'; ctx.fill();
  text(`${remaining()} differences remain`, 522, 600, 16, '#ffd166');
  // Message line
  text(state.message, 40, 636, 16.5, '#efe9ff', 'left', false);
  // Found chips
  const foundDiffs = scene().diffs.filter((d) => state.found.has(d.id));
  let chipX = 40;
  if (!foundDiffs.length) text('found: — click a difference on either picture —', 40, 674, 13.5, '#9d8fd6', 'left', false);
  for (const d of foundDiffs.slice(-5)) {
    const label = `✓ ${d.label.replace(/^the /, '')}`;
    const w = label.length * 6.6 + 18;
    if (chipX + w > 648) break;
    ctx.beginPath(); ctx.roundRect(chipX, 660, w, 27, 13);
    ctx.fillStyle = 'rgba(6,214,160,0.20)'; ctx.fill();
    ctx.strokeStyle = 'rgba(6,214,160,0.65)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(label, chipX + w / 2, 674, 11.5, '#b8f5dd', 'center', false);
    chipX += w + 8;
  }
  // Atlas progress: twelve plate dots
  text('ATLAS', 664, 592, 12, '#cfc4f5', 'left');
  for (let i = 0; i < 12; i++) {
    const x = 676 + (i % 6) * 33, y = 618 + Math.floor(i / 6) * 34;
    ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fillStyle = i === state.sceneIndex ? '#ffd166' : state.stars[i] ? '#06d6a0' : 'rgba(255,246,232,0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,225,168,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(String(i + 1), x, y + 0.5, 11, i === state.sceneIndex || state.stars[i] ? '#241a4a' : '#cfc4f5', 'center');
  }
  const totalStars = state.stars.reduce((a, b) => a + b, 0);
  text(`★ ${totalStars} / 36`, 664, 686, 15, '#ffd166');
  text(`best combo ×${Math.max(1, state.bestCombo)}`, 742, 686, 13, '#cfc4f5', 'left', false);
  // Controls
  button('hint', 1006, 584, 118, 40, `💡 Hint ×${state.hintsLeft}`, { size: 15 });
  button('lens', 1134, 584, 118, 40, state.magnifier ? '🔍 Lens ON' : '🔍 Lens', { size: 15, primary: state.magnifier });
  button('atlas', 1006, 634, 76, 38, '🗺 Atlas', { size: 14 });
  button('pause', 1090, 634, 76, 38, state.paused ? '▶ Play' : '⏸ Pause', { size: 14 });
  button('sound', 1174, 634, 78, 38, sound.muted ? '🔇 Muted' : '🔊 Sound', { size: 14 });
  text('click either picture · H hint · L lens · ←↑→ + Enter', 1252, 692, 11.5, '#9d8fd6', 'right', false);
}

function drawParticlesAndFloaters(dt) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    text(f.text, f.x, f.y, 21, f.color, 'center');
  }
  ctx.globalAlpha = 1;
  if (dt > 0) {
    for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt; }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const f of state.floaters) { f.y -= 34 * dt; f.life -= dt; }
    state.floaters = state.floaters.filter((f) => f.life > 0);
  }
}

// ----------------------------------------------------------------- overlays

function overlayCard(w, h) {
  ctx.fillStyle = 'rgba(14,10,32,0.62)'; ctx.fillRect(0, 0, W, H);
  const x = (W - w) / 2, y = (H - h) / 2;
  panel(x, y, w, h, 20, 'rgba(36,26,74,0.97)');
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 20);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.6; ctx.stroke();
  return { x, y };
}

function drawMenu() {
  const { x, y } = overlayCard(760, 520);
  text('🗺  TWIN ATLAS  ◐', 640, y + 58, 46, '#ffd166', 'center');
  text('Mirror-Mark Hunt — 12 scenes · 119 differences · 3 hints a scene', 640, y + 98, 17, '#efe9ff', 'center', false);
  const lines = [
    'Two near-identical plates hang side by side. The twin has been',
    'tampered with: things vanish, change colour, turn around, grow,',
    'shrink, go dark, or swap their mark. Click a difference on',
    'either picture and both twins are mirror-marked at once.',
    '',
    'Chain finds for combo points. A wrong mark costs 40 points',
    'and 8 seconds. Hints ring the hiding place (−150). The lens',
    'magnifies ×1.9 and mirrors your gaze onto the other plate.',
    'Clear a plate clean for ★★★. Finish all twelve plates.',
  ];
  lines.forEach((l, i) => text(l, 640, y + 140 + i * 25, 16, '#cfc4f5', 'center', false));
  // Difficulty picker
  const diffs = [['relaxed', '🌿 Relaxed · no clock'], ['timed', '⏱ Timed'], ['expert', '🔥 Expert · short clock']];
  diffs.forEach(([id, label], i) => {
    button(`diff:${id}`, x + 70 + i * 212, y + 392, 198, 42, label,
      { size: 14.5, primary: state.difficulty === id });
  });
  button('start', 640 - 150, y + 450, 300, 52, '▶  Open the atlas', { primary: true, size: 20 });
}

function drawAtlas() {
  const { x, y } = overlayCard(1020, 560);
  text('🗺  THE ATLAS — twelve plates, 119 differences', 640, y + 44, 27, '#ffd166', 'center');
  THEMES.forEach((theme, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const cx = x + 36 + col * 242, cy = y + 78 + row * 138;
    const hover = state.mouse.x >= cx && state.mouse.x <= cx + 226 && state.mouse.y >= cy && state.mouse.y <= cy + 122;
    buttons.push({ id: `scene:${i}`, x: cx, y: cy, w: 226, h: 122 });
    ctx.save();
    ctx.beginPath(); ctx.roundRect(cx, cy, 226, 122, 13);
    const g = ctx.createLinearGradient(cx, cy, cx, cy + 122);
    g.addColorStop(0, theme.sky[0]); g.addColorStop(1, theme.sky[2]);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = hover ? '#ffd166' : 'rgba(255,225,168,0.55)';
    ctx.lineWidth = hover ? 3.4 : 1.8; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(cx, cy + 62, 226, 60, 13);
    ctx.fillStyle = 'rgba(24,17,48,0.88)'; ctx.fill();
    text(`${i + 1}. ${theme.name}`, cx + 14, cy + 82, 16.5, '#fff6e8');
    text(`${scenes[i].diffs.length} differences · ${fmtTime(theme.time)}`, cx + 14, cy + 104, 12.5, '#cfc4f5', 'left', false);
    text(state.stars[i] ? '★'.repeat(state.stars[i]) + '☆'.repeat(3 - state.stars[i]) : '☆☆☆',
      cx + 212, cy + 82, 15, '#ffd166', 'right');
    text(theme.sub, cx + 14, cy + 30, 13, 'rgba(24,17,48,0.85)', 'left', false);
    ctx.restore();
  });
  button('close-atlas', 640 - 110, y + 502, 220, 44, '← Back to the hunt', { size: 16 });
}

function drawClear() {
  const { x, y } = overlayCard(620, 430);
  const c = state.lastClear || { stars: 1, timeBonus: 0, sceneScore: 0 };
  text('PLATE COMPLETE', 640, y + 52, 34, '#7bf1c0', 'center');
  text(`${THEMES[state.sceneIndex].name} — every difference mirror-marked`, 640, y + 88, 16, '#efe9ff', 'center', false);
  text('★'.repeat(c.stars) + '☆'.repeat(3 - c.stars), 640, y + 140, 54, '#ffd166', 'center');
  const rows = [
    ['Differences found', `${scene().diffs.length} / ${scene().diffs.length}`],
    ['Mistakes', String(state.mistakes)],
    ['Hints used', `${state.hintsUsed} of ${HINTS_PER_SCENE}`],
    ['Time bonus', `+${c.timeBonus}`],
    ['Plate score', c.sceneScore.toLocaleString('en-US')],
    ['Atlas score', state.score.toLocaleString('en-US')],
  ];
  rows.forEach(([k, v], i) => {
    text(k, x + 120, y + 196 + i * 29, 16, '#cfc4f5', 'left', false);
    text(v, x + 500, y + 196 + i * 29, 16, '#fff6e8', 'right');
  });
  if (state.sceneIndex < 11) button('next', 640 - 240, y + 368, 226, 48, `▶ Plate ${state.sceneIndex + 2}: ${THEMES[state.sceneIndex + 1].name}`, { primary: true, size: 15.5 });
  button('replay', 640 + 14, y + 368, 226, 48, '↻ Replay plate', { size: 16 });
}

function drawComplete() {
  const { y } = overlayCard(680, 470);
  const totalStars = state.stars.reduce((a, b) => a + b, 0);
  text('🏆  ATLAS COMPLETE', 640, y + 62, 40, '#ffd166', 'center');
  text('All twelve plates cleared — 119 differences mirror-marked.', 640, y + 106, 17, '#efe9ff', 'center', false);
  text(`★ ${totalStars} / 36`, 640, y + 168, 46, '#ffd166', 'center');
  text(`Final score  ${state.score.toLocaleString('en-US')}`, 640, y + 226, 24, '#7bf1c0', 'center');
  text(`Best combo ×${Math.max(1, state.bestCombo)}`, 640, y + 264, 17, '#cfc4f5', 'center', false);
  THEMES.forEach((t, i) => {
    text(`${i + 1}. ${t.name}`, 640 - 240 + (i % 2) * 270, y + 306 + Math.floor(i / 2) * 24, 13.5, '#cfc4f5', 'left', false);
    text('★'.repeat(state.stars[i]), 640 - 60 + (i % 2) * 270, y + 306 + Math.floor(i / 2) * 24, 13.5, '#ffd166', 'right');
  });
  button('again', 640 - 240, y + 404, 226, 48, '↻ Hunt again', { primary: true, size: 17 });
  button('atlas2', 640 + 14, y + 404, 226, 48, '🗺 Atlas map', { size: 17 });
}

function drawFailed() {
  const { y } = overlayCard(600, 360);
  text('⏱  THE LIGHT FADES', 640, y + 62, 34, '#ff8fa3', 'center');
  text(`${remaining()} differences on ${THEMES[state.sceneIndex].name} stayed hidden.`, 640, y + 108, 17, '#efe9ff', 'center', false);
  text('The twin keeps its secrets — this time. Hints ring the', 640, y + 152, 15.5, '#cfc4f5', 'center', false);
  text('hiding place, and the lens mirrors your gaze across plates.', 640, y + 178, 15.5, '#cfc4f5', 'center', false);
  button('retry', 640 - 230, y + 238, 216, 50, '↻ Try the plate again', { primary: true, size: 16 });
  button('relaxed', 640 + 14, y + 238, 216, 50, '🌿 Switch to relaxed', { size: 16 });
}

function drawPaused() {
  ctx.fillStyle = 'rgba(14,10,32,0.66)'; ctx.fillRect(0, 0, W, H);
  text('⏸  PAUSED', 640, 320, 44, '#ffd166', 'center');
  text('The twins wait. Press P or Play to resume.', 640, 368, 17, '#efe9ff', 'center', false);
}

// -------------------------------------------------------------------- input

function handleButton(id) {
  sound.ensure(); sound.click();
  if (id.startsWith('diff:')) { state.difficulty = id.slice(5); return; }
  if (id.startsWith('scene:')) { startScene(Number(id.slice(6))); sound.startMusic(); return; }
  switch (id) {
    case 'start': startScene(0); sound.startMusic(); break;
    case 'hint': useHint(); break;
    case 'lens': state.magnifier = !state.magnifier; break;
    case 'atlas': case 'atlas2': state.mode = 'atlas'; break;
    case 'close-atlas': state.mode = 'play'; break;
    case 'pause': state.paused = !state.paused; break;
    case 'sound': sound.toggleMute(); break;
    case 'next': startScene(Math.min(11, state.sceneIndex + 1)); break;
    case 'replay': case 'retry': startScene(state.sceneIndex); break;
    case 'relaxed': state.difficulty = 'relaxed'; startScene(state.sceneIndex); break;
    case 'again': state.score = 0; state.stars = new Array(12).fill(0); startScene(0); break;
    default: break;
  }
}

canvas.addEventListener('pointermove', (ev) => {
  const rect = canvas.getBoundingClientRect();
  state.mouse.x = (ev.clientX - rect.left) * (W / rect.width);
  state.mouse.y = (ev.clientY - rect.top) * (H / rect.height);
});

canvas.addEventListener('pointerdown', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const mx = (ev.clientX - rect.left) * (W / rect.width);
  const my = (ev.clientY - rect.top) * (H / rect.height);
  state.mouse = { x: mx, y: my };
  sound.ensure();
  for (const b of [...buttons].reverse()) {
    if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) { handleButton(b.id); return; }
  }
  if (state.mode !== 'play' || state.paused) return;
  for (const origin of [LEFT, RIGHT]) {
    const px = mx - origin.x, py = my - origin.y;
    if (px >= 0 && px <= PANEL_W && py >= 0 && py <= PANEL_H) { markAt(px, py, origin); return; }
  }
});

window.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  sound.ensure();
  if (key === 'h') useHint();
  else if (key === 'l') state.magnifier = !state.magnifier;
  else if (key === 'p') state.paused = !state.paused;
  else if (key === 'm') sound.toggleMute();
  else if (key === 'a') state.mode = state.mode === 'atlas' ? 'play' : 'atlas';
  else if (key.startsWith('arrow')) {
    ev.preventDefault();
    state.cross.active = true;
    const step = ev.shiftKey ? 6 : 22;
    if (key === 'arrowleft') state.cross.x = Math.max(8, state.cross.x - step);
    if (key === 'arrowright') state.cross.x = Math.min(PANEL_W - 8, state.cross.x + step);
    if (key === 'arrowup') state.cross.y = Math.max(8, state.cross.y - step);
    if (key === 'arrowdown') state.cross.y = Math.min(PANEL_H - 8, state.cross.y + step);
  } else if ((key === 'enter' || key === ' ') && state.cross.active) {
    ev.preventDefault();
    markAt(state.cross.x, state.cross.y, LEFT);
  }
});

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
loadProgress();

// ------------------------------------------------------- screenshot staging
// ?shot=cover|lens|snow|clear stages a real mid-hunt state for screenshots:
// genuine found markers, a live counter, several differences still hiding.

function stageShot(name) {
  const stage = (index, foundCount, extra) => {
    startScene(index);
    state.stars = state.stars.map((_, i) => (i < index ? 2 + (i % 2) : 0));
    scene().diffs.slice(0, foundCount).forEach((d) => state.found.add(d.id));
    state.clicks = foundCount + 1;
    Object.assign(state, extra);
    state.time = 3.4;
  };
  if (name === 'cover') {
    stage(10, 5, { score: 2840, combo: 4, bestCombo: 6, mistakes: 1, hintsLeft: 2, hintsUsed: 1, timeLeft: 84 });
    state.message = `Found: ${scene().diffs[4].label}. ${remaining()} to go — the wheel keeps turning.`;
    const d = scene().diffs[4];
    burst(RIGHT.x + d.x, RIGHT.y + d.y, '#ffd166');
    state.particles.forEach((p) => { p.life = 0.55; });
    state.floaters.push({ x: RIGHT.x + d.x, y: RIGHT.y + d.y - 40, text: '+175', life: 1.1, color: '#7bf1c0' });
  } else if (name === 'lens') {
    stage(1, 3, { score: 1125, combo: 3, bestCombo: 3, mistakes: 0, hintsLeft: 2, hintsUsed: 1, timeLeft: 97 });
    const target = scene().diffs[4];
    state.hintId = target.id; state.hintUntil = state.time + 99;
    const near = scene().diffs.find((d) => d.y > 320 && d.y < 415 && d.x > 200 && d.x < 430) || scene().diffs[3];
    state.magnifier = true;
    state.mouse = { x: RIGHT.x + near.x, y: RIGHT.y + near.y };
    state.message = 'Lens on: the twin under glass, your gaze mirrored on the original.';
  } else if (name === 'snow') {
    stage(8, 8, { score: 3960, combo: 6, bestCombo: 6, mistakes: 1, hintsLeft: 3, hintsUsed: 0, timeLeft: 41 });
    state.message = `Found: ${scene().diffs[7].label}. Only ${remaining()} left in the snow.`;
    const d = scene().diffs[7];
    burst(LEFT.x + d.x, LEFT.y + d.y, '#06d6a0');
    state.particles.forEach((p) => { p.life = 0.5; });
  } else if (name === 'clear') {
    stage(5, 10, { score: 5210, combo: 5, bestCombo: 8, mistakes: 1, hintsLeft: 2, hintsUsed: 1, timeLeft: 63 });
    state.lastClear = { stars: 3, timeBonus: 126, sceneScore: 1475 };
    state.stars[5] = 3;
    state.mode = 'clear';
    state.message = 'Bakery Row cleared — every difference mirror-marked.';
  }
}
if (SHOT) stageShot(SHOT);

// --------------------------------------------------------------------- loop

let last = performance.now();
let lastTickSecond = -1;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT) state.time += dt;
  buttons = [];
  if (state.mode === 'play' && !state.paused && !SHOT) {
    state.elapsed += dt;
    if (Number.isFinite(state.timeLeft)) {
      state.timeLeft -= dt;
      const sec = Math.ceil(state.timeLeft);
      if (sec <= 10 && sec !== lastTickSecond && sec > 0) { lastTickSecond = sec; sound.tick(); }
      if (state.timeLeft <= 0) { state.timeLeft = 0; state.mode = 'failed'; }
    }
    if (state.shake > 0) state.shake -= dt;
    if (state.flash) state.flash.life -= dt;
  }
  drawBackdrop();
  drawTopBar();
  drawPanels();
  drawBottomBar();
  drawParticlesAndFloaters(SHOT ? 0 : dt);
  if (state.mode === 'menu') drawMenu();
  else if (state.mode === 'atlas') drawAtlas();
  else if (state.mode === 'clear') drawClear();
  else if (state.mode === 'complete') drawComplete();
  else if (state.mode === 'failed') drawFailed();
  if (state.paused && state.mode === 'play') drawPaused();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for local verification (scene/diff counts must match the title).
window.__twinAtlas = { scenes, state, TOTAL_DIFFS, THEMES };
