// paint.js — every brush stroke of the atlas. Scenes are painted from the
// entity list in layout.js; the twin panel paints the same list with the
// chosen mutations applied, so the two pictures differ only where intended.

import { PANEL_W, PANEL_H, rng, mutatedCopy } from './layout.js';

const INK = 'rgba(24,18,38,0.55)';

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amt), g = clamp(((n >> 8) & 255) + amt), b = clamp((n & 255) + amt);
  return `rgb(${r},${g},${b})`;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
function tri(ctx, x1, y1, x2, y2, x3, y3) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath();
}
function fillStroke(ctx, color) {
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
}
function line(ctx, x1, y1, x2, y2, color, w = 2.4) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function glowDot(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = g; circ(ctx, x, y, r * 3.2); ctx.fill();
  ctx.fillStyle = '#fff6d8'; circ(ctx, x, y, r); ctx.fill();
}

// ---------------------------------------------------------------- backdrop

function paintSky(ctx, theme, seed) {
  const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  g.addColorStop(0, theme.sky[0]); g.addColorStop(0.55, theme.sky[1]); g.addColorStop(1, theme.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  // Seeded speckle texture — identical on both panels, adds print grain.
  const rand = rng(seed);
  for (let i = 0; i < 520; i++) {
    ctx.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(20,16,40,0.08)';
    ctx.fillRect(rand() * PANEL_W, rand() * PANEL_H, 2, 2);
  }
  if (theme.particles === 'stars' || theme.sky[0] < '#555555') {
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(255,255,240,${0.35 + rand() * 0.6})`;
      const x = rand() * PANEL_W, y = rand() * 240, r = rand() * 1.8 + 0.5;
      circ(ctx, x, y, r); ctx.fill();
    }
  }
}

function paintFar(ctx, theme, seed) {
  const rand = rng(seed + 99);
  ctx.fillStyle = theme.far;
  const horizon = 322;
  if (theme.farType === 'hills' || theme.farType === 'dunes') {
    ctx.beginPath(); ctx.moveTo(0, horizon);
    for (let x = 0; x <= PANEL_W; x += 40) {
      ctx.quadraticCurveTo(x + 20, horizon - 46 - rand() * 66, x + 40, horizon - 12 - rand() * 30);
    }
    ctx.lineTo(PANEL_W, horizon); ctx.closePath();
    ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1;
  } else if (theme.farType === 'skyline' || theme.farType === 'shelves') {
    for (let x = -6; x < PANEL_W; x += 44) {
      const h = 92 + rand() * 108;
      ctx.globalAlpha = 0.8; ctx.fillRect(x, horizon - h, 40, h); ctx.globalAlpha = 1;
      for (let wy = horizon - h + 12; wy < horizon - 14; wy += 20) {
        for (let wx = x + 7; wx < x + 34; wx += 13) {
          ctx.fillStyle = rand() < 0.62 ? 'rgba(255,214,120,0.95)' : 'rgba(30,30,60,0.55)';
          ctx.fillRect(wx, wy, 7, 10);
        }
      }
      ctx.fillStyle = theme.far;
    }
  } else if (theme.farType === 'reef') {
    for (let i = 0; i < 14; i++) {
      const x = rand() * PANEL_W, h = 40 + rand() * 90;
      ctx.globalAlpha = 0.65;
      tri(ctx, x, horizon, x + 16, horizon - h, x + 34, horizon); ctx.fill();
      ctx.globalAlpha = 1;
    }
  } else if (theme.farType === 'wheel') {
    // Ferris wheel silhouette behind the booths.
    const cx = 452, cy = 168, r = 118;
    ctx.strokeStyle = theme.far; ctx.lineWidth = 7;
    circ(ctx, cx, cy, r); ctx.stroke();
    circ(ctx, cx, cy, r * 0.62); ctx.lineWidth = 4; ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      line(ctx, cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r, theme.far, 3.4);
      const gx = cx + Math.cos(a) * r, gy = cy + Math.sin(a) * r;
      ctx.fillStyle = theme.palette[i % theme.palette.length];
      rr(ctx, gx - 11, gy - 2, 22, 17, 5); fillStroke(ctx, ctx.fillStyle);
      glowDot(ctx, gx, gy - 8, 2.6, 'rgba(255,220,120,0.8)');
    }
    line(ctx, cx - 52, horizon, cx, cy, theme.far, 8);
    line(ctx, cx + 52, horizon, cx, cy, theme.far, 8);
    ctx.fillStyle = theme.far;
  } else if (theme.farType === 'space') {
    for (let i = 0; i < 7; i++) {
      const x = rand() * PANEL_W, y = 60 + rand() * 170, r = 8 + rand() * 20;
      ctx.globalAlpha = 0.55; circ(ctx, x, y, r); ctx.fill(); ctx.globalAlpha = 1;
    }
  }
}

function paintGround(ctx, theme, seed) {
  const top = 322;
  const g = ctx.createLinearGradient(0, top, 0, PANEL_H);
  g.addColorStop(0, theme.ground[0]); g.addColorStop(1, theme.ground[1]);
  ctx.fillStyle = g; ctx.fillRect(0, top, PANEL_W, PANEL_H - top);
  const rand = rng(seed + 7);
  ctx.save(); ctx.beginPath(); ctx.rect(0, top, PANEL_W, PANEL_H - top); ctx.clip();
  if (theme.groundPattern === 'planks') {
    for (let x = 0; x < PANEL_W; x += 46) line(ctx, x, top, x - 18, PANEL_H, 'rgba(0,0,0,0.28)', 3);
    for (let y = top + 26; y < PANEL_H; y += 30) line(ctx, 0, y, PANEL_W, y, 'rgba(0,0,0,0.16)', 2);
  } else if (theme.groundPattern === 'cobble' || theme.groundPattern === 'tile') {
    for (let y = top + 8; y < PANEL_H; y += 24) {
      for (let x = ((y / 24) % 2) * 22; x < PANEL_W; x += 44) {
        ctx.strokeStyle = 'rgba(0,0,0,0.20)'; ctx.lineWidth = 2;
        rr(ctx, x + 2, y, 40, 20, 8); ctx.stroke();
      }
    }
  } else if (theme.groundPattern === 'waves') {
    for (let i = 0; i < 46; i++) {
      const x = rand() * PANEL_W, y = top + 10 + rand() * (PANEL_H - top - 16);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(x, y, 11, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    }
  } else if (theme.groundPattern === 'rug') {
    ctx.strokeStyle = 'rgba(233,196,106,0.75)'; ctx.lineWidth = 4;
    rr(ctx, 60, top + 26, PANEL_W - 120, 96, 10); ctx.stroke();
    rr(ctx, 84, top + 42, PANEL_W - 168, 64, 8); ctx.stroke();
    for (let x = 110; x < PANEL_W - 90; x += 42) {
      ctx.fillStyle = 'rgba(233,196,106,0.8)';
      tri(ctx, x, top + 58, x + 12, top + 74, x, top + 90); ctx.fill();
    }
  } else { // grass / sand / snow: seeded tufts and drifts
    for (let i = 0; i < 150; i++) {
      const x = rand() * PANEL_W, y = top + 8 + rand() * (PANEL_H - top - 12);
      ctx.strokeStyle = theme.groundPattern === 'grass'
        ? 'rgba(140,230,160,0.55)' : 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      line(ctx, x, y, x - 3, y - 7, ctx.strokeStyle, 2);
      line(ctx, x + 4, y, x + 6, y - 8, ctx.strokeStyle, 2);
    }
  }
  ctx.restore();
  line(ctx, 0, top, PANEL_W, top, 'rgba(255,255,255,0.35)', 2.5);
}

function paintStringLights(ctx, theme, entities) {
  const bulbs = entities.filter((e) => e.kind === 'bulb');
  ctx.strokeStyle = 'rgba(30,24,50,0.75)'; ctx.lineWidth = 2.2;
  ctx.beginPath();
  bulbs.forEach((b, i) => { if (i === 0) ctx.moveTo(b.x - 26, b.y - 16); ctx.quadraticCurveTo(b.x - 13, b.y - 4, b.x, b.y - 8); });
  ctx.stroke();
}

// ------------------------------------------------------------- entity art
// Origin: centre of the object's base for ground things, centre for sky things.

function paintHouse(ctx, e, cabin) {
  const w = 84, h = 92;
  rr(ctx, -w / 2, -h, w, h, 4); fillStroke(ctx, shade(e.color, 46));
  // Plank / brick courses
  ctx.strokeStyle = 'rgba(0,0,0,0.14)'; ctx.lineWidth = 1.6;
  for (let y = -h + 14; y < -6; y += 13) { ctx.beginPath(); ctx.moveTo(-w / 2 + 3, y); ctx.lineTo(w / 2 - 3, y); ctx.stroke(); }
  tri(ctx, -w / 2 - 9, -h, 0, -h - 42, w / 2 + 9, -h); fillStroke(ctx, e.color);
  if (cabin) { // snow cap
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(-w / 2 - 9, -h - 2); ctx.lineTo(0, -h - 44); ctx.lineTo(w / 2 + 9, -h - 2);
    ctx.lineTo(w / 2 - 4, -h - 8); ctx.lineTo(0, -h - 32); ctx.lineTo(-w / 2 + 4, -h - 8); ctx.closePath(); ctx.fill();
  }
  rr(ctx, 16, -h - 30, 13, 30, 2); fillStroke(ctx, '#8d6e63'); // chimney
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  circ(ctx, 24, -h - 40, 6); ctx.fill(); circ(ctx, 31, -h - 52, 8); ctx.fill();
  rr(ctx, -11, -46, 22, 46, 9); fillStroke(ctx, shade(e.color, -34)); // door
  circ(ctx, 6, -24, 2.6); ctx.fillStyle = '#ffd166'; ctx.fill();
  for (const wx of [-30, 30]) { // lit windows with cross frames
    rr(ctx, wx - 10, -74, 20, 22, 3); fillStroke(ctx, e.glow ? '#ffe9a8' : '#33415e');
    line(ctx, wx, -74, wx, -52, INK, 1.8); line(ctx, wx - 10, -63, wx + 10, -63, INK, 1.8);
    rr(ctx, wx - 13, -50, 26, 5, 2); fillStroke(ctx, shade(e.color, -18)); // sill
  }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px Georgia,serif'; ctx.textAlign = 'center';
  ctx.fillText(e.symbol, 0, -h + 22);
}

function paintStall(ctx, e) {
  rr(ctx, -42, -58, 84, 58, 3); fillStroke(ctx, shade(e.color, 58)); // counter body
  for (let i = 0; i < 6; i++) { // goods on the counter
    circ(ctx, -32 + i * 13, -62 - (i % 2) * 5, 6.5);
    fillStroke(ctx, ['#ef476f', '#ffd166', '#06d6a0', '#f78c6b'][i % 4]);
  }
  line(ctx, -40, -58, -40, -108, '#5d4037', 5); line(ctx, 40, -58, 40, -108, '#5d4037', 5);
  for (let i = 0; i < 6; i++) { // striped awning with scalloped edge
    ctx.fillStyle = i % 2 ? '#fff6e8' : e.color;
    ctx.beginPath();
    ctx.moveTo(-50 + i * 17, -108); ctx.lineTo(-33 + i * 17, -108);
    ctx.lineTo(-29 + i * 17, -84); ctx.arc(-41.5 + i * 17, -84, 8.5, 0, Math.PI);
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
  }
  rr(ctx, -34, -40, 68, 19, 4); fillStroke(ctx, '#fff6e8'); // sign board
  ctx.fillStyle = '#3a2a4a'; ctx.font = 'bold 12px Georgia,serif'; ctx.textAlign = 'center';
  ctx.fillText(e.sign || 'SHOP', 0, -26);
  ctx.font = '13px Georgia,serif'; ctx.fillText(e.symbol, 0, -8);
}

function paintLighthouse(ctx, e) {
  for (let i = 0; i < 5; i++) {
    const wTop = 26 - i * 2.4, wBot = 28.4 - i * 2.4, y = -i * 27;
    ctx.beginPath();
    ctx.moveTo(-wBot, y); ctx.lineTo(-wTop, y - 27); ctx.lineTo(wTop, y - 27); ctx.lineTo(wBot, y);
    ctx.closePath(); fillStroke(ctx, i % 2 ? '#fff6e8' : e.color);
  }
  rr(ctx, -17, -152, 34, 20, 3); fillStroke(ctx, '#33415e');
  if (e.glow) glowDot(ctx, 0, -142, 7, 'rgba(255,224,130,0.95)');
  tri(ctx, -21, -152, 0, -174, 21, -152); fillStroke(ctx, shade(e.color, -30));
  rr(ctx, -8, -34, 16, 34, 7); fillStroke(ctx, '#33415e');
  rr(ctx, -6, -96, 12, 15, 3); fillStroke(ctx, e.glow ? '#ffe9a8' : '#33415e');
}

function paintDome(ctx, e) {
  rr(ctx, -44, -56, 88, 56, 4); fillStroke(ctx, shade(e.color, 40));
  ctx.beginPath(); ctx.arc(0, -56, 46, Math.PI, 0); ctx.closePath(); fillStroke(ctx, e.color);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  for (const dx of [-30, -15, 0, 15, 30]) {
    ctx.beginPath(); ctx.moveTo(dx, -56); ctx.quadraticCurveTo(dx * 0.7, -92, 0, -101); ctx.stroke();
  }
  line(ctx, 0, -102, 34, -128, '#cfd8dc', 7); // telescope slit barrel
  circ(ctx, 36, -130, 7); fillStroke(ctx, '#90a4ae');
  for (const wx of [-28, 0, 28]) {
    rr(ctx, wx - 8, -42, 16, 20, 7); fillStroke(ctx, e.glow ? '#ffe9a8' : '#33415e');
  }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 14px Georgia,serif'; ctx.textAlign = 'center';
  ctx.fillText(e.symbol, 0, -8);
}

function paintTent(ctx, e) {
  tri(ctx, -52, 0, 0, -92, 52, 0); fillStroke(ctx, e.color);
  tri(ctx, -52, 0, 0, -92, -14, 0); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill();
  tri(ctx, -15, 0, 0, -48, 15, 0); fillStroke(ctx, shade(e.color, -52));
  for (let i = 0; i < 5; i++) { // pennant string
    const x = -44 + i * 22;
    tri(ctx, x, -66 + Math.abs(i - 2) * 7, x + 11, -66 + Math.abs(i - 2) * 7, x + 5, -52 + Math.abs(i - 2) * 7);
    fillStroke(ctx, ['#ffd166', '#ef476f', '#06d6a0'][i % 3]);
  }
  line(ctx, 0, -92, 0, -112, '#5d4037', 3.4);
  tri(ctx, 0, -112, 24, -104, 0, -96); fillStroke(ctx, shade(e.color, 34));
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px Georgia,serif'; ctx.textAlign = 'center';
  ctx.fillText(e.symbol, -26, -22);
}

function paintShelf(ctx, e) {
  rr(ctx, -46, -138, 92, 138, 3); fillStroke(ctx, shade(e.color, -6));
  const rand = rng(e.seed || 5);
  const cols = ['#c75146', '#e9c46a', '#2a9d8f', '#4361ee', '#9b5de5', '#f4a261', '#ef476f'];
  for (let shelf = 0; shelf < 4; shelf++) {
    const y = -128 + shelf * 33;
    let x = -40;
    while (x < 34) {
      const w = 6 + rand() * 6, h = 20 + rand() * 8;
      rr(ctx, x, y + 26 - h, w, h, 1.5); fillStroke(ctx, cols[Math.floor(rand() * cols.length)]);
      x += w + 1.6;
    }
    rr(ctx, -44, y + 26, 88, 5, 2); fillStroke(ctx, shade(e.color, -42));
  }
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 13px Georgia,serif'; ctx.textAlign = 'center';
  ctx.fillText(e.symbol, 0, -144);
}

function paintTrain(ctx, e) {
  rr(ctx, -78, -86, 156, 62, 10); fillStroke(ctx, e.color);
  rr(ctx, -78, -86, 156, 16, 8); fillStroke(ctx, shade(e.color, -36));
  for (let i = 0; i < 5; i++) {
    rr(ctx, -66 + i * 29, -64, 21, 24, 4); fillStroke(ctx, e.glow ? '#ffe9a8' : '#33415e');
    circ(ctx, -55 + i * 29, -50, 5); ctx.fillStyle = 'rgba(58,42,74,0.8)'; ctx.fill(); // passenger
  }
  ctx.fillStyle = '#fff6e8'; ctx.font = 'bold 13px Georgia,serif'; ctx.textAlign = 'center';
  ctx.fillText(e.sign || 'EXPRESS', 0, -30);
  for (const wx of [-56, -20, 20, 56]) {
    circ(ctx, wx, -12, 11); fillStroke(ctx, '#263238');
    circ(ctx, wx, -12, 4); ctx.fillStyle = '#b0bec5'; ctx.fill();
  }
  rr(ctx, 58, -112, 15, 28, 3); fillStroke(ctx, '#37474f'); // chimney
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  circ(ctx, 68, -122, 9); ctx.fill(); circ(ctx, 82, -136, 12); ctx.fill(); circ(ctx, 100, -146, 9); ctx.fill();
  if (e.glow) glowDot(ctx, 80, -52, 6, 'rgba(255,224,130,0.95)');
}

function paintRocket(ctx, e) {
  ctx.beginPath();
  ctx.moveTo(0, -138); ctx.quadraticCurveTo(26, -96, 24, -38); ctx.lineTo(-24, -38);
  ctx.quadraticCurveTo(-26, -96, 0, -138); ctx.closePath(); fillStroke(ctx, '#eceff1');
  tri(ctx, -24, -52, -46, -6, -22, -14); fillStroke(ctx, e.color);
  tri(ctx, 24, -52, 46, -6, 22, -14); fillStroke(ctx, e.color);
  circ(ctx, 0, -88, 13); fillStroke(ctx, '#4cc9f0');
  circ(ctx, -4, -92, 4); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
  rr(ctx, -24, -46, 48, 12, 4); fillStroke(ctx, e.color);
  ctx.fillStyle = '#263238'; ctx.font = 'bold 12px Georgia,serif'; ctx.textAlign = 'center';
  ctx.fillText(e.symbol, 0, -58);
  tri(ctx, -13, -8, 0, 22, 13, -8); fillStroke(ctx, '#ffb703'); // flame
  tri(ctx, -6, -8, 0, 12, 6, -8); fillStroke(ctx, '#fb8500');
}

function paintCoralRock(ctx, e) {
  ctx.beginPath();
  ctx.moveTo(-48, 0); ctx.quadraticCurveTo(-52, -52, -22, -66);
  ctx.quadraticCurveTo(4, -92, 30, -62); ctx.quadraticCurveTo(54, -40, 46, 0);
  ctx.closePath(); fillStroke(ctx, shade(e.color, 18));
  const rand = rng(e.seed || 9);
  for (let i = 0; i < 9; i++) {
    circ(ctx, -34 + rand() * 68, -12 - rand() * 52, 4 + rand() * 6);
    fillStroke(ctx, ['#ff8fa3', '#ffd166', '#06d6a0', '#c77dff'][i % 4]);
  }
  ctx.strokeStyle = '#ff8fa3'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const dx of [-30, 0, 30]) {
    ctx.beginPath(); ctx.moveTo(dx, -58);
    ctx.quadraticCurveTo(dx - 8, -82, dx - 16, -92);
    ctx.moveTo(dx, -66); ctx.quadraticCurveTo(dx + 10, -84, dx + 18, -90); ctx.stroke();
  }
}

// ------------------------------------------------------------ small things

function paintCat(ctx, e) {
  // The atlas cat: round body, striped tail, archivist hat.
  ctx.strokeStyle = shade(e.color, -30); ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(16, -8); ctx.quadraticCurveTo(38, -14, 34, -38); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -18, 21, 18, 0, 0, Math.PI * 2); fillStroke(ctx, e.color);
  circ(ctx, -4, -44, 16); fillStroke(ctx, e.color);
  tri(ctx, -18, -52, -15, -68, -4, -56); fillStroke(ctx, e.color);
  tri(ctx, 2, -57, 10, -69, 13, -52); fillStroke(ctx, e.color);
  ctx.fillStyle = '#ffb4c8';
  tri(ctx, -15, -55, -13.5, -63, -7, -56); ctx.fill();
  tri(ctx, 5, -57, 9.5, -64, 11, -54); ctx.fill();
  ctx.fillStyle = '#fff6e8';
  ctx.beginPath(); ctx.ellipse(-4, -38, 9, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#263238';
  circ(ctx, -10, -46, 2.4); ctx.fill(); circ(ctx, 3, -46, 2.4); ctx.fill();
  tri(ctx, -5.5, -40, -1.5, -40, -3.5, -37); ctx.fillStyle = '#e4572e'; ctx.fill();
  ctx.strokeStyle = 'rgba(38,50,56,0.7)'; ctx.lineWidth = 1.4;
  for (const dy of [-40, -37]) {
    line(ctx, -14, dy, -26, dy - 2, 'rgba(38,50,56,0.7)', 1.4);
    line(ctx, 7, dy, 19, dy - 2, 'rgba(38,50,56,0.7)', 1.4);
  }
  // Stripes + scarf + hat by crew rank
  ctx.strokeStyle = shade(e.color, -44); ctx.lineWidth = 3.4;
  for (const dx of [-10, 0, 10]) { ctx.beginPath(); ctx.moveTo(dx, -32); ctx.lineTo(dx - 2, -18); ctx.stroke(); }
  rr(ctx, -17, -32, 27, 8, 4); fillStroke(ctx, shade(e.color, 70));
  if (e.hat === 0) { rr(ctx, -18, -66, 28, 6, 3); fillStroke(ctx, '#33415e'); rr(ctx, -12, -82, 17, 17, 3); fillStroke(ctx, '#33415e'); }
  else if (e.hat === 1) { ctx.beginPath(); ctx.arc(-4, -56, 15, Math.PI, 0); ctx.closePath(); fillStroke(ctx, '#e4572e'); circ(ctx, -4, -73, 5); fillStroke(ctx, '#fff6e8'); }
  else { tri(ctx, -16, -58, 8, -58, -4, -84); fillStroke(ctx, '#7b2d8b'); ctx.fillStyle = '#ffd166'; ctx.font = '11px Georgia,serif'; ctx.textAlign = 'center'; ctx.fillText('★', -4, -64); }
  ctx.fillStyle = shade(e.color, -20);
  ctx.beginPath(); ctx.ellipse(-11, -2, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(9, -2, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill();
}

const SMALL = {
  lamp(ctx, e) {
    line(ctx, 0, 0, 0, -56, '#37474f', 5);
    rr(ctx, -11, -78, 22, 24, 5); fillStroke(ctx, e.glow ? '#ffe9a8' : '#455a6b');
    tri(ctx, -15, -78, 0, -92, 15, -78); fillStroke(ctx, e.color);
    if (e.glow) glowDot(ctx, 0, -66, 6, 'rgba(255,224,130,0.9)');
    rr(ctx, -9, -4, 18, 5, 2); fillStroke(ctx, '#37474f');
  },
  lantern(ctx, e) {
    line(ctx, 0, -64, 0, -50, INK, 2.4);
    ctx.beginPath(); ctx.ellipse(0, -28, 19, 23, 0, 0, Math.PI * 2);
    fillStroke(ctx, e.glow ? e.color : shade(e.color, -70));
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.8;
    for (const dx of [-12, -6, 0, 6, 12]) { ctx.beginPath(); ctx.moveTo(dx, -49); ctx.quadraticCurveTo(dx * 1.25, -28, dx, -7); ctx.stroke(); }
    rr(ctx, -9, -54, 18, 6, 2); fillStroke(ctx, '#8d6e3e');
    line(ctx, 0, -6, 0, 4, '#c75146', 3);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px Georgia,serif'; ctx.textAlign = 'center';
    ctx.fillText(e.symbol, 0, -22);
    if (e.glow) glowDot(ctx, 0, -28, 5, 'rgba(255,220,140,0.75)');
  },
  bulb(ctx, e) {
    line(ctx, 0, -9, 0, -3, INK, 2.2);
    circ(ctx, 0, 5, 8.5); fillStroke(ctx, e.glow ? e.color : '#5a5a72');
    if (e.glow) glowDot(ctx, 0, 5, 4.5, 'rgba(255,224,150,0.85)');
  },
  crate(ctx, e) {
    rr(ctx, -21, -38, 42, 38, 3); fillStroke(ctx, shade(e.color, 34));
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 3;
    ctx.strokeRect(-18, -35, 36, 32);
    line(ctx, -21, -38, 21, 0, 'rgba(0,0,0,0.3)', 3); line(ctx, 21, -38, -21, 0, 'rgba(0,0,0,0.3)', 3);
    circ(ctx, -8, -44, 7); fillStroke(ctx, '#ef476f'); circ(ctx, 6, -46, 7); fillStroke(ctx, '#ffd166');
  },
  barrel(ctx, e) {
    ctx.beginPath(); ctx.moveTo(-17, -44); ctx.quadraticCurveTo(-23, -22, -16, 0);
    ctx.lineTo(16, 0); ctx.quadraticCurveTo(23, -22, 17, -44); ctx.closePath();
    fillStroke(ctx, shade(e.color, 22));
    for (const y of [-36, -22, -8]) line(ctx, -20, y, 20, y, 'rgba(0,0,0,0.35)', 4);
    ctx.beginPath(); ctx.ellipse(0, -44, 17, 5, 0, 0, Math.PI * 2); fillStroke(ctx, shade(e.color, 58));
  },
  plant(ctx, e) {
    tri(ctx, -14, -22, 14, -22, 10, 0); ctx.lineTo(-10, 0); ctx.closePath(); fillStroke(ctx, '#c75146');
    rr(ctx, -16, -28, 32, 8, 3); fillStroke(ctx, '#a83e35');
    ctx.strokeStyle = e.color; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
      ctx.beginPath(); ctx.moveTo(0, -26);
      ctx.quadraticCurveTo(Math.sin(a) * 20, -46, Math.sin(a) * 30, -58 + Math.abs(a) * 16); ctx.stroke();
      circ(ctx, Math.sin(a) * 30, -58 + Math.abs(a) * 16, 6.5); fillStroke(ctx, e.color);
    }
    circ(ctx, 0, -62, 6); fillStroke(ctx, '#ef476f');
  },
  jar(ctx, e) {
    ctx.beginPath(); ctx.moveTo(-13, -40); ctx.quadraticCurveTo(-20, -18, -14, 0);
    ctx.lineTo(14, 0); ctx.quadraticCurveTo(20, -18, 13, -40); ctx.closePath();
    fillStroke(ctx, e.color);
    rr(ctx, -14, -48, 28, 9, 3); fillStroke(ctx, shade(e.color, -36));
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-7, -34); ctx.quadraticCurveTo(-11, -18, -7, -6); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Georgia,serif'; ctx.textAlign = 'center';
    ctx.fillText(e.symbol, 2, -16);
  },
  sign(ctx, e) {
    line(ctx, 0, 0, 0, -52, '#5d4037', 5.5);
    rr(ctx, -34, -82, 68, 32, 5); fillStroke(ctx, '#fff6e8');
    rr(ctx, -34, -82, 68, 9, 4); fillStroke(ctx, e.color);
    ctx.fillStyle = '#3a2a4a'; ctx.font = 'bold 12.5px Georgia,serif'; ctx.textAlign = 'center';
    ctx.fillText(e.sign || 'HERE', -4, -60);
    ctx.fillStyle = e.color; ctx.font = 'bold 13px Georgia,serif';
    ctx.fillText(e.symbol, 24, -60);
    tri(ctx, 34, -72, 46, -66, 34, -60); fillStroke(ctx, e.color);
  },
  flag(ctx, e) {
    line(ctx, 0, 0, 0, -78, '#5d4037', 4.4);
    ctx.beginPath(); ctx.moveTo(0, -78); ctx.quadraticCurveTo(20, -84, 38, -74);
    ctx.quadraticCurveTo(20, -64, 0, -58); ctx.closePath(); fillStroke(ctx, e.color);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px Georgia,serif'; ctx.textAlign = 'center';
    ctx.fillText(e.symbol, 17, -66);
    circ(ctx, 0, -81, 4); fillStroke(ctx, '#ffd166');
  },
  gift(ctx, e) {
    rr(ctx, -20, -34, 40, 34, 3); fillStroke(ctx, e.color);
    rr(ctx, -23, -43, 46, 11, 3); fillStroke(ctx, shade(e.color, -28));
    rr(ctx, -4, -43, 8, 43, 2); fillStroke(ctx, '#ffd166');
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(-9, -50, 9, 6, -0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(9, -50, 9, 6, 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '12px Georgia,serif'; ctx.textAlign = 'center';
    ctx.fillText(e.symbol, 13, -12);
  },
  cake(ctx, e) {
    rr(ctx, -26, -20, 52, 20, 4); fillStroke(ctx, '#fff0f3');
    rr(ctx, -20, -36, 40, 17, 4); fillStroke(ctx, e.color);
    for (let i = 0; i < 5; i++) { circ(ctx, -20 + i * 10, -19, 5); ctx.fillStyle = e.color; ctx.fill(); }
    for (const dx of [-11, 0, 11]) {
      line(ctx, dx, -36, dx, -48, '#4cc9f0', 3.4);
      glowDot(ctx, dx, -52, 3, 'rgba(255,200,90,0.95)');
    }
    circ(ctx, 0, -38, 5.5); fillStroke(ctx, '#d62828');
    ctx.fillStyle = shade(e.color, -40); ctx.font = 'bold 13px Georgia,serif'; ctx.textAlign = 'center';
    ctx.fillText(e.symbol, 0, -6);
    rr(ctx, -30, -3, 60, 5, 2.5); fillStroke(ctx, '#b0bec5');
  },
  bread(ctx, e) {
    ctx.beginPath(); ctx.ellipse(0, -16, 27, 16, 0, 0, Math.PI * 2); fillStroke(ctx, '#e0a458');
    ctx.strokeStyle = '#b97e35'; ctx.lineWidth = 3;
    for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.moveTo(dx - 5, -26); ctx.lineTo(dx + 5, -16); ctx.stroke(); }
    rr(ctx, -30, -4, 60, 6, 3); fillStroke(ctx, '#8d6e63');
  },
  teapot(ctx, e) {
    ctx.beginPath(); ctx.ellipse(0, -20, 24, 18, 0, 0, Math.PI * 2); fillStroke(ctx, e.color);
    ctx.beginPath(); ctx.moveTo(20, -28); ctx.quadraticCurveTo(38, -34, 40, -44);
    ctx.quadraticCurveTo(28, -40, 22, -34); ctx.closePath(); fillStroke(ctx, shade(e.color, -24));
    ctx.strokeStyle = shade(e.color, -34); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(-26, -22, 11, Math.PI * 0.4, Math.PI * 1.55); ctx.stroke();
    rr(ctx, -10, -42, 20, 7, 3); fillStroke(ctx, shade(e.color, -30));
    circ(ctx, 0, -46, 4.5); fillStroke(ctx, '#ffd166');
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Georgia,serif'; ctx.textAlign = 'center';
    ctx.fillText(e.symbol, 0, -15);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(38, -50); ctx.quadraticCurveTo(34, -60, 40, -68); ctx.stroke();
  },
  bookstack(ctx, e) {
    const cols = [e.color, '#4361ee', '#2a9d8f', '#e9c46a'];
    cols.forEach((c, i) => {
      rr(ctx, -24 + (i % 2) * 5, -14 - i * 13, 48 - i * 4, 12, 2.5); fillStroke(ctx, c);
      rr(ctx, -24 + (i % 2) * 5, -14 - i * 13, 7, 12, 2); fillStroke(ctx, shade(c, -40));
    });
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Georgia,serif'; ctx.textAlign = 'center';
    ctx.fillText(e.symbol, 4, -45);
  },
  suitcase(ctx, e) {
    rr(ctx, -27, -40, 54, 40, 6); fillStroke(ctx, e.color);
    line(ctx, -27, -20, 27, -20, 'rgba(0,0,0,0.3)', 3);
    rr(ctx, -9, -52, 18, 13, 5); ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 4.4; ctx.stroke();
    for (const dx of [-16, 16]) rr(ctx, dx - 3.5, -40, 7, 40, 2), fillStroke(ctx, shade(e.color, -42));
    circ(ctx, 12, -30, 7); fillStroke(ctx, '#ffd166');
    ctx.fillStyle = '#3a2a4a'; ctx.font = 'bold 10px Georgia,serif'; ctx.textAlign = 'center';
    ctx.fillText(e.symbol, 12, -26.5);
  },
  clock(ctx, e) {
    line(ctx, 0, 0, 0, -34, '#37474f', 5);
    circ(ctx, 0, -56, 25); fillStroke(ctx, e.glow ? '#fff6e8' : '#8fa3bf');
    circ(ctx, 0, -56, 25); ctx.strokeStyle = e.color; ctx.lineWidth = 5; ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      line(ctx, Math.cos(a) * 19, -56 + Math.sin(a) * 19, Math.cos(a) * 22, -56 + Math.sin(a) * 22, '#3a2a4a', 2.2);
    }
    line(ctx, 0, -56, 9, -66, '#263238', 3.6); line(ctx, 0, -56, -13, -50, '#263238', 3);
    circ(ctx, 0, -56, 3.4); ctx.fillStyle = '#d62828'; ctx.fill();
    if (e.glow) glowDot(ctx, 0, -86, 3.4, 'rgba(255,224,130,0.9)');
  },
  telescope(ctx, e) {
    line(ctx, 0, -34, -18, 0, '#5d4037', 4.4); line(ctx, 0, -34, 18, 0, '#5d4037', 4.4);
    line(ctx, 0, -34, 0, 0, '#5d4037', 4.4);
    ctx.save(); ctx.translate(0, -44); ctx.rotate(-0.62);
    rr(ctx, -34, -9, 62, 18, 8); fillStroke(ctx, e.color);
    rr(ctx, 24, -11, 12, 22, 4); fillStroke(ctx, '#ffd166');
    rr(ctx, -42, -6, 10, 12, 3); fillStroke(ctx, '#37474f');
    ctx.restore();
    circ(ctx, 30, -72, 3); ctx.fillStyle = '#fff'; ctx.fill();
  },
  globe(ctx, e) {
    line(ctx, 0, 0, 0, -14, '#5d4037', 5);
    ctx.beginPath(); ctx.ellipse(0, -2, 17, 5, 0, 0, Math.PI * 2); fillStroke(ctx, '#5d4037');
    circ(ctx, 0, -42, 27); fillStroke(ctx, '#4cc9f0');
    ctx.fillStyle = e.color;
    ctx.beginPath(); ctx.ellipse(-10, -52, 11, 8, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12, -34, 9, 12, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-4, -26, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(0, -42, 27, 10, 0, 0, Math.PI * 2); ctx.stroke();
  },
  anchor(ctx, e) {
    ctx.strokeStyle = shade(e.color, -24); ctx.lineWidth = 6; ctx.lineCap = 'round';
    line(ctx, 0, -58, 0, -8, shade(e.color, -24), 6);
    line(ctx, -17, -46, 17, -46, shade(e.color, -24), 5.4);
    ctx.beginPath(); ctx.arc(0, -26, 24, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
    tri(ctx, -26, -30, -14, -34, -20, -18); fillStroke(ctx, shade(e.color, -24));
    tri(ctx, 26, -30, 14, -34, 20, -18); fillStroke(ctx, shade(e.color, -24));
    circ(ctx, 0, -64, 7); ctx.strokeStyle = e.color; ctx.lineWidth = 4.4; ctx.stroke();
  },
  lifebuoy(ctx, e) {
    circ(ctx, 0, -26, 23); fillStroke(ctx, '#fff6e8');
    ctx.strokeStyle = e.color; ctx.lineWidth = 13;
    for (const a of [0.4, 1.97, 3.54, 5.11]) {
      ctx.beginPath(); ctx.arc(0, -26, 17.5, a, a + 0.78); ctx.stroke();
    }
    circ(ctx, 0, -26, 10.5); ctx.fillStyle = 'rgba(46,127,168,0.9)'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
  },
  sailboat(ctx, e) {
    tri(ctx, 2, -86, 2, -26, 34, -26); fillStroke(ctx, '#fff6e8');
    tri(ctx, -3, -76, -3, -26, -27, -26); fillStroke(ctx, e.color);
    line(ctx, 0, -90, 0, -20, '#5d4037', 3.6);
    tri(ctx, 0, -90, 17, -84, 0, -78); fillStroke(ctx, '#ef476f');
    ctx.beginPath(); ctx.moveTo(-36, -22); ctx.lineTo(38, -22); ctx.lineTo(26, -4); ctx.lineTo(-24, -4);
    ctx.closePath(); fillStroke(ctx, shade(e.color, -26));
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(-14, 2, 11, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(16, 2, 11, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
  },
  coral(ctx, e) {
    ctx.strokeStyle = e.color; ctx.lineCap = 'round';
    for (const [dx, h, w] of [[-16, 44, 9], [0, 58, 11], [16, 40, 9], [-7, 34, 7], [9, 30, 7]]) {
      line(ctx, dx * 0.4, 0, dx, -h, e.color, w);
      circ(ctx, dx, -h, w * 0.62); fillStroke(ctx, shade(e.color, 36));
    }
    circ(ctx, -22, -6, 7); fillStroke(ctx, '#ffd166'); circ(ctx, 23, -5, 6); fillStroke(ctx, '#06d6a0');
  },
  shell(ctx, e) {
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.arc(0, -4, 24, Math.PI, 0); ctx.closePath(); fillStroke(ctx, e.color);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.6;
    for (const a of [0.25, 0.6, 0.95, 1.3]) {
      line(ctx, 0, -3, Math.cos(Math.PI - a * 1.55) * 23, -4 - Math.sin(a * 1.55) * 23, 'rgba(255,255,255,0.75)', 2.6);
    }
    circ(ctx, 0, -8, 6); fillStroke(ctx, '#fff6e8');
  },
  fish(ctx, e) {
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 14, 0, 0, Math.PI * 2); fillStroke(ctx, e.color);
    tri(ctx, 22, 0, 40, -14, 40, 14); fillStroke(ctx, shade(e.color, -30));
    tri(ctx, -4, -12, 8, -24, 14, -10); fillStroke(ctx, shade(e.color, 34));
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4;
    for (const dx of [-10, 2]) { ctx.beginPath(); ctx.moveTo(dx, -12); ctx.quadraticCurveTo(dx + 5, 0, dx, 12); ctx.stroke(); }
    circ(ctx, -15, -3, 3.6); ctx.fillStyle = '#263238'; ctx.fill();
    circ(ctx, -16.2, -4.2, 1.3); ctx.fillStyle = '#fff'; ctx.fill();
  },
  turtle(ctx, e) {
    ctx.beginPath(); ctx.ellipse(0, -14, 30, 19, 0, Math.PI, 0); ctx.closePath(); fillStroke(ctx, e.color);
    ctx.strokeStyle = shade(e.color, -46); ctx.lineWidth = 2.6;
    for (const dx of [-16, 0, 16]) { ctx.beginPath(); ctx.moveTo(dx, -32); ctx.lineTo(dx * 0.8, -14); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, -14, 30, Math.PI, 0); ctx.stroke();
    circ(ctx, 36, -18, 9); fillStroke(ctx, shade(e.color, 40));
    circ(ctx, 39, -20, 2); ctx.fillStyle = '#263238'; ctx.fill();
    ctx.fillStyle = shade(e.color, 26);
    ctx.beginPath(); ctx.ellipse(-24, -3, 11, 5.5, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(22, -3, 11, 5.5, -0.5, 0, Math.PI * 2); ctx.fill();
  },
  gem(ctx, e) {
    tri(ctx, -20, -34, 20, -34, 0, 0); fillStroke(ctx, e.color);
    tri(ctx, -20, -34, -8, -48, 8, -48); ctx.lineTo(20, -34); ctx.closePath(); fillStroke(ctx, shade(e.color, 44));
    line(ctx, -20, -34, 20, -34, 'rgba(255,255,255,0.8)', 2.4);
    line(ctx, 0, 0, -8, -48, 'rgba(255,255,255,0.55)', 2);
    line(ctx, 0, 0, 8, -48, 'rgba(255,255,255,0.55)', 2);
    if (e.glow) glowDot(ctx, 0, -30, 4, 'rgba(255,255,255,0.9)');
  },
  camel(ctx, e) {
    ctx.beginPath(); ctx.ellipse(0, -42, 34, 19, 0, 0, Math.PI * 2); fillStroke(ctx, '#d9a05b');
    circ(ctx, -12, -58, 13); fillStroke(ctx, '#d9a05b'); circ(ctx, 12, -58, 13); fillStroke(ctx, '#d9a05b');
    rr(ctx, -13, -72, 26, 15, 4); fillStroke(ctx, e.color); // saddle blanket
    ctx.strokeStyle = '#d9a05b'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(28, -50); ctx.quadraticCurveTo(44, -66, 42, -84); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(48, -86, 13, 8, 0.35, 0, Math.PI * 2); fillStroke(ctx, '#d9a05b');
    circ(ctx, 44, -90, 2.2); ctx.fillStyle = '#263238'; ctx.fill();
    for (const dx of [-22, -12, 16, 26]) line(ctx, dx, -28, dx, 0, '#c68b45', 6.4);
    ctx.strokeStyle = '#8d6e3e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-33, -50); ctx.quadraticCurveTo(-42, -34, -38, -22); ctx.stroke();
  },
  palm(ctx, e) {
    ctx.strokeStyle = '#8d6e3e'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6, -44, 16, -78); ctx.stroke();
    ctx.strokeStyle = e.color; ctx.lineWidth = 6;
    for (const a of [-2.6, -2.0, -1.35, -0.7, -0.15]) {
      ctx.beginPath(); ctx.moveTo(16, -78);
      ctx.quadraticCurveTo(16 + Math.cos(a) * 30, -78 + Math.sin(a) * 22 - 8,
        16 + Math.cos(a) * 46, -78 + Math.sin(a) * 30 + 12); ctx.stroke();
    }
    circ(ctx, 10, -72, 6); fillStroke(ctx, '#7f5539'); circ(ctx, 22, -70, 6); fillStroke(ctx, '#7f5539');
  },
  pine(ctx, e) {
    rr(ctx, -5, -16, 10, 16, 2); fillStroke(ctx, '#6d4c41');
    for (let i = 0; i < 3; i++) {
      const w = 40 - i * 9, y = -14 - i * 24;
      tri(ctx, -w, y, 0, y - 34, w, y); fillStroke(ctx, shade(e.color, i * 14));
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      tri(ctx, -w * 0.45, y - 17, 0, y - 34, w * 0.45, y - 17); ctx.fill();
    }
    circ(ctx, 0, -92, 4.5); fillStroke(ctx, '#ffd166');
  },
  snowman(ctx, e) {
    circ(ctx, 0, -18, 21); fillStroke(ctx, '#ffffff');
    circ(ctx, 0, -50, 15); fillStroke(ctx, '#ffffff');
    circ(ctx, -5, -54, 2.2); ctx.fillStyle = '#263238'; ctx.fill();
    circ(ctx, 5, -54, 2.2); ctx.fill();
    tri(ctx, 0, -50, 17, -46, 0, -44); fillStroke(ctx, '#fb8500');
    rr(ctx, -15, -44, 30, 8, 4); fillStroke(ctx, e.color);
    rr(ctx, 8, -40, 8, 20, 3); fillStroke(ctx, shade(e.color, -26));
    rr(ctx, -13, -72, 26, 5, 2.5); fillStroke(ctx, '#263238');
    rr(ctx, -9, -88, 18, 17, 2); fillStroke(ctx, '#263238');
    for (const y of [-26, -16]) { circ(ctx, 0, y, 2.6); ctx.fillStyle = '#263238'; ctx.fill(); }
    line(ctx, -18, -34, -38, -50, '#8d6e3e', 4); line(ctx, 18, -34, 38, -46, '#8d6e3e', 4);
  },
  sled(ctx, e) {
    ctx.strokeStyle = '#b0bec5'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-34, -4); ctx.lineTo(28, -4); ctx.quadraticCurveTo(42, -4, 42, -16); ctx.stroke();
    for (const dx of [-24, 0, 24]) line(ctx, dx, -4, dx, -14, '#8d6e3e', 4.4);
    for (let i = 0; i < 3; i++) { rr(ctx, -34, -24 + i * 7, 68, 5.5, 2.5); fillStroke(ctx, shade(e.color, i * 16)); }
    rr(ctx, -12, -40, 26, 18, 4); fillStroke(ctx, shade(e.color, 46));
  },
  mushroom(ctx, e) {
    rr(ctx, -8, -24, 16, 24, 6); fillStroke(ctx, '#fff3e0');
    ctx.beginPath(); ctx.arc(0, -22, 26, Math.PI, 0); ctx.closePath(); fillStroke(ctx, e.color);
    for (const [dx, dy, r] of [[-14, -34, 5], [2, -44, 6], [15, -32, 4.4]]) {
      circ(ctx, dx, dy, r); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
    }
  },
  wateringcan(ctx, e) {
    rr(ctx, -19, -34, 38, 34, 5); fillStroke(ctx, e.color);
    ctx.beginPath(); ctx.moveTo(17, -28); ctx.lineTo(38, -44); ctx.lineTo(42, -36); ctx.lineTo(19, -18);
    ctx.closePath(); fillStroke(ctx, shade(e.color, -26));
    circ(ctx, 41, -42, 6); fillStroke(ctx, shade(e.color, -44));
    ctx.strokeStyle = shade(e.color, -36); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(-22, -20, 11, Math.PI * 0.35, Math.PI * 1.6); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,200,255,0.85)'; ctx.lineWidth = 2.6;
    for (const dx of [36, 42, 48]) line(ctx, dx, -34, dx + 3, -18, 'rgba(120,200,255,0.85)', 2.6);
  },
  butterfly(ctx, e) {
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(s * 13, -8, 14, 9, s * -0.55, 0, Math.PI * 2); fillStroke(ctx, e.color);
      ctx.beginPath(); ctx.ellipse(s * 11, 7, 11, 7.5, s * 0.5, 0, Math.PI * 2); fillStroke(ctx, shade(e.color, 44));
      circ(ctx, s * 15, -9, 3.4); ctx.fillStyle = '#fff'; ctx.fill();
    }
    ctx.beginPath(); ctx.ellipse(0, 0, 4.4, 14, 0, 0, Math.PI * 2); fillStroke(ctx, '#37474f');
    ctx.strokeStyle = '#37474f'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.quadraticCurveTo(-9, -24, -14, -25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.quadraticCurveTo(9, -24, 14, -25); ctx.stroke();
  },
  owl(ctx, e) {
    ctx.beginPath(); ctx.ellipse(0, -24, 19, 24, 0, 0, Math.PI * 2); fillStroke(ctx, e.color);
    tri(ctx, -17, -40, -13, -54, -4, -44); fillStroke(ctx, e.color);
    tri(ctx, 17, -40, 13, -54, 4, -44); fillStroke(ctx, e.color);
    circ(ctx, -8, -36, 8); ctx.fillStyle = '#fff6e8'; ctx.fill();
    circ(ctx, 8, -36, 8); ctx.fill();
    circ(ctx, -8, -36, 3.6); ctx.fillStyle = '#263238'; ctx.fill();
    circ(ctx, 8, -36, 3.6); ctx.fill();
    tri(ctx, -4, -28, 4, -28, 0, -22); fillStroke(ctx, '#fb8500');
    ctx.beginPath(); ctx.ellipse(0, -14, 11, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,246,232,0.85)'; ctx.fill();
    line(ctx, -14, 0, 14, 0, '#8d6e3e', 5);
  },
  satellite(ctx, e) {
    rr(ctx, -13, -13, 26, 26, 4); fillStroke(ctx, '#cfd8dc');
    for (const s of [-1, 1]) {
      rr(ctx, s > 0 ? 17 : -47, -11, 30, 22, 3); fillStroke(ctx, e.color);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.8;
      for (let i = 1; i < 3; i++) line(ctx, (s > 0 ? 17 : -47) + i * 10, -11, (s > 0 ? 17 : -47) + i * 10, 11, 'rgba(255,255,255,0.7)', 1.8);
    }
    circ(ctx, 0, 0, 7); fillStroke(ctx, '#ffd166');
    line(ctx, 0, -13, 0, -30, '#90a4ae', 3.4);
    circ(ctx, 0, -33, 4); fillStroke(ctx, '#ef476f');
    if (e.glow) glowDot(ctx, 0, -33, 3, 'rgba(255,120,160,0.9)');
  },
  astronaut(ctx, e) {
    rr(ctx, -15, -44, 30, 34, 9); fillStroke(ctx, '#eceff1');
    circ(ctx, 0, -58, 16); fillStroke(ctx, '#eceff1');
    ctx.beginPath(); ctx.ellipse(2, -58, 11, 9.5, 0, 0, Math.PI * 2); fillStroke(ctx, '#1d3557');
    circ(ctx, -2, -62, 3); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
    rr(ctx, -9, -38, 18, 13, 3); fillStroke(ctx, e.color);
    circ(ctx, -4, -32, 2.6); ctx.fillStyle = '#06d6a0'; ctx.fill();
    circ(ctx, 4, -32, 2.6); ctx.fillStyle = '#ffd166'; ctx.fill();
    ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-15, -38); ctx.quadraticCurveTo(-28, -28, -26, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(15, -38); ctx.quadraticCurveTo(29, -44, 30, -58); ctx.stroke();
    line(ctx, -8, -10, -11, 2, '#cfd8dc', 10); line(ctx, 8, -10, 13, 0, '#cfd8dc', 10);
  },
  sun(ctx, e) {
    if (e.glow) glowDot(ctx, 0, 0, 17, 'rgba(255,214,110,0.95)');
    ctx.strokeStyle = shade(e.color, -26); ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      line(ctx, Math.cos(a) * 30, Math.sin(a) * 30, Math.cos(a) * 42, Math.sin(a) * 42, shade(e.color, -26), 5);
    }
    circ(ctx, 0, 0, 28); fillStroke(ctx, e.color);
    circ(ctx, -9, -4, 3); ctx.fillStyle = '#8d6e3e'; ctx.fill();
    circ(ctx, 9, -4, 3); ctx.fill();
    ctx.strokeStyle = '#8d6e3e'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(0, 3, 11, Math.PI * 0.18, Math.PI * 0.82); ctx.stroke();
    circ(ctx, -16, 5, 5); ctx.fillStyle = 'rgba(244,162,97,0.8)'; ctx.fill();
    circ(ctx, 16, 5, 5); ctx.fill();
  },
  moon(ctx, e) {
    if (e.glow) glowDot(ctx, 0, 0, 15, 'rgba(240,240,200,0.8)');
    ctx.beginPath();
    ctx.arc(0, 0, 27, Math.PI * 0.32, Math.PI * 1.68);
    ctx.quadraticCurveTo(16, 0, Math.cos(Math.PI * 0.32) * 27, Math.sin(Math.PI * 0.32) * 27);
    ctx.closePath(); fillStroke(ctx, '#f4f1de');
    circ(ctx, -13, 8, 4.4); ctx.fillStyle = 'rgba(190,185,160,0.9)'; ctx.fill();
    circ(ctx, -6, -13, 3.2); ctx.fill();
    circ(ctx, -17, -2, 2.4); ctx.fillStyle = '#8d8570'; ctx.fill();
  },
  planet(ctx, e) {
    if (e.glow) glowDot(ctx, 0, 0, 13, 'rgba(160,200,255,0.7)');
    circ(ctx, 0, 0, 25); fillStroke(ctx, e.color);
    ctx.save(); circ(ctx, 0, 0, 25); ctx.clip();
    for (const [y, h, c] of [[-16, 8, 'rgba(255,255,255,0.35)'], [-2, 9, 'rgba(0,0,0,0.16)'], [12, 8, 'rgba(255,255,255,0.3)']]) {
      ctx.fillStyle = c; ctx.fillRect(-26, y, 52, h);
    }
    ctx.restore();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(0, 3, 42, 12, -0.28, 0, Math.PI * 2); ctx.stroke();
    circ(ctx, -14, -14, 5); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill();
  },
  cloud(ctx, e) {
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    for (const [dx, dy, r] of [[-22, 4, 15], [-6, -6, 20], [13, -3, 17], [26, 5, 12], [0, 7, 18]]) {
      circ(ctx, dx, dy, r); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(90,110,160,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 6, 30, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
    circ(ctx, -7, 0, 2.2); ctx.fillStyle = '#5a6e9e'; ctx.fill();
    circ(ctx, 7, 0, 2.2); ctx.fill();
    ctx.strokeStyle = '#5a6e9e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 2, 6, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
  },
  bird(ctx, e) {
    ctx.beginPath(); ctx.ellipse(0, 0, 19, 12, -0.15, 0, Math.PI * 2); fillStroke(ctx, e.color);
    circ(ctx, -16, -9, 9); fillStroke(ctx, e.color);
    tri(ctx, -24, -10, -36, -6, -24, -3); fillStroke(ctx, '#fb8500');
    circ(ctx, -18, -11, 2.2); ctx.fillStyle = '#263238'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(3, -2, 12, 7, -0.5, 0, Math.PI * 2); fillStroke(ctx, shade(e.color, -34));
    tri(ctx, 16, -2, 34, -12, 30, 4); fillStroke(ctx, shade(e.color, -20));
    ctx.strokeStyle = '#fb8500'; ctx.lineWidth = 2.6;
    line(ctx, -4, 11, -4, 19, '#fb8500', 2.6); line(ctx, 5, 11, 5, 19, '#fb8500', 2.6);
  },
  kite(ctx, e) {
    tri(ctx, 0, -34, 22, -6, 0, 26); fillStroke(ctx, e.color);
    tri(ctx, 0, -34, -22, -6, 0, 26); fillStroke(ctx, shade(e.color, 46));
    line(ctx, 0, -34, 0, 26, 'rgba(255,255,255,0.8)', 2.2);
    line(ctx, -22, -6, 22, -6, 'rgba(255,255,255,0.8)', 2.2);
    ctx.strokeStyle = 'rgba(40,32,60,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(-12, 44, 2, 58); ctx.stroke();
    for (const [dx, dy] of [[-6, 38], [0, 50]]) {
      tri(ctx, dx, dy, dx + 11, dy + 4, dx, dy + 9); fillStroke(ctx, '#ffd166');
    }
  },
  star(ctx, e) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 ? 8.5 : 20;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); fillStroke(ctx, e.glow ? e.color : '#7a7a96');
    if (e.glow) glowDot(ctx, 0, 0, 5, 'rgba(255,224,130,0.9)');
    circ(ctx, -3.4, -2, 1.9); ctx.fillStyle = '#8d6e3e'; ctx.fill();
    circ(ctx, 3.4, -2, 1.9); ctx.fill();
  },
  balloon(ctx, e) {
    ctx.beginPath(); ctx.ellipse(0, -30, 21, 26, 0, 0, Math.PI * 2); fillStroke(ctx, e.color);
    ctx.beginPath(); ctx.ellipse(-7, -40, 6, 11, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
    tri(ctx, -4, -5, 4, -5, 0, 3); fillStroke(ctx, shade(e.color, -30));
    ctx.strokeStyle = 'rgba(40,32,60,0.75)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 3); ctx.quadraticCurveTo(-8, 20, 0, 36); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px Georgia,serif'; ctx.textAlign = 'center';
    ctx.fillText(e.symbol, 3, -24);
  },
  bubble(ctx, e) {
    circ(ctx, 0, 0, 17);
    ctx.fillStyle = 'rgba(190,240,255,0.30)'; ctx.fill();
    ctx.strokeStyle = 'rgba(230,250,255,0.9)'; ctx.lineWidth = 2.4; ctx.stroke();
    circ(ctx, -6, -7, 4.4); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
    circ(ctx, 7, 8, 2.2); ctx.fill();
  },
};

const STRUCTURES = {
  house: (ctx, e) => paintHouse(ctx, e, false),
  cabin: (ctx, e) => paintHouse(ctx, e, true),
  stall: paintStall, booth: paintStall, lighthouse: paintLighthouse,
  dome: paintDome, tent: paintTent, shelf: paintShelf, train: paintTrain,
  rocket: paintRocket, coralrock: paintCoralRock,
};

export function paintEntity(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale((e.flip ? -1 : 1) * e.s, e.s);
  // Soft contact shadow for ground things
  if (e.y > 250) {
    ctx.fillStyle = 'rgba(20,14,36,0.20)';
    ctx.beginPath(); ctx.ellipse(0, 3, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (e.kind === 'cat') paintCat(ctx, e);
  else if (STRUCTURES[e.kind]) STRUCTURES[e.kind](ctx, e);
  else if (SMALL[e.kind]) SMALL[e.kind](ctx, e);
  ctx.restore();
}

// Paint one whole panel. `mutations` maps entityId -> mutation (twin only).
export function paintPanel(ctx, scene, mutations, time) {
  const { theme } = scene;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, PANEL_W, PANEL_H); ctx.clip();
  paintSky(ctx, theme, scene.seed);
  paintFar(ctx, theme, scene.seed);
  paintGround(ctx, theme, scene.seed);
  paintStringLights(ctx, theme, scene.entities);
  // Painter's order: sky, structures, props, cats last (front).
  const order = (e) => (e.kind === 'cat' ? 4 : STRUCTURES[e.kind] ? 2
    : e.y < 200 ? 1 : 3);
  const sorted = [...scene.entities].sort((a, b) => order(a) - order(b) || a.y - b.y);
  for (const e of sorted) {
    const m = mutations && mutations.get(e.id);
    const drawn = m ? mutatedCopy(e, m) : e;
    if (drawn) paintEntity(ctx, drawn);
  }
  paintParticles(ctx, theme, scene.seed, time);
  // Printed-plate vignette + inner keyline
  const v = ctx.createRadialGradient(PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.42, PANEL_W / 2, PANEL_H / 2, PANEL_W * 0.72);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(16,10,32,0.26)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  ctx.strokeStyle = 'rgba(255,246,232,0.55)'; ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, PANEL_W - 8, PANEL_H - 8);
  ctx.restore();
}

function paintParticles(ctx, theme, seed, time) {
  const rand = rng(seed + 31);
  const drift = (time * 14) % PANEL_H;
  for (let i = 0; i < 46; i++) {
    const x = (rand() * PANEL_W + Math.sin(time * 0.7 + i) * 9 + PANEL_W) % PANEL_W;
    let y = (rand() * PANEL_H + drift * (0.4 + (i % 5) * 0.16)) % PANEL_H;
    if (theme.particles === 'bubbles' || theme.particles === 'fireflies') {
      y = PANEL_H - y;
    }
    if (theme.particles === 'snow') { ctx.fillStyle = 'rgba(255,255,255,0.92)'; circ(ctx, x, y, 2.6); ctx.fill(); }
    else if (theme.particles === 'bubbles') {
      ctx.strokeStyle = 'rgba(220,250,255,0.8)'; ctx.lineWidth = 1.6;
      circ(ctx, x, y, 3.6); ctx.stroke();
    } else if (theme.particles === 'fireflies') {
      glowDot(ctx, x, y, 2.2, 'rgba(255,230,150,0.85)');
    } else if (theme.particles === 'stars') {
      ctx.fillStyle = 'rgba(255,255,240,0.85)'; circ(ctx, x, y * 0.55, 1.9); ctx.fill();
    } else { // petals
      ctx.save(); ctx.translate(x, y); ctx.rotate(time + i);
      ctx.fillStyle = 'rgba(255,183,197,0.85)';
      ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }
}
