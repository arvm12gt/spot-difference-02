// layout.js — seeded scene construction. A scene is a list of entities in
// panel coordinates (596 x 468). The same list paints both panels; the twin
// panel additionally applies one mutation per chosen difference entity, so
// every difference is fair, located, and labelled by construction.

import { THEMES, DIFF_COUNTS, SYMBOLS } from './themes.js';

export const PANEL_W = 596;
export const PANEL_H = 468;

// Small deterministic PRNG (mulberry32) — identical scenes on every machine.
export function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(rand, arr) { return arr[Math.floor(rand() * arr.length)]; }

const FLIPPABLE = new Set(['bird', 'fish', 'cat', 'flag', 'camel', 'telescope',
  'kite', 'sailboat', 'turtle', 'owl', 'butterfly', 'satellite', 'astronaut', 'sled']);
const GLOWING = new Set(['lamp', 'lantern', 'clock', 'gem', 'star', 'window']);
const SYMBOLLED = new Set(['sign', 'lantern', 'cake', 'gift', 'bookstack', 'flag', 'booth', 'stall']);

const KIND_LABEL = {
  house: 'cottage', stall: 'market stall', cabin: 'cabin', booth: 'prize booth',
  lighthouse: 'lighthouse', dome: 'dome', tent: 'tent', shelf: 'bookshelf',
  train: 'train car', rocket: 'rocket', coralrock: 'coral rock', lamp: 'lamp',
  lantern: 'lantern', crate: 'crate', barrel: 'barrel', plant: 'potted plant',
  jar: 'jar', sign: 'sign', flag: 'flag', cat: 'atlas cat', bird: 'bird',
  cloud: 'cloud', kite: 'kite', star: 'star', planet: 'planet', balloon: 'balloon',
  fish: 'fish', bubble: 'bubble', coral: 'coral', shell: 'shell', turtle: 'turtle',
  gem: 'gem', anchor: 'anchor', lifebuoy: 'life ring', telescope: 'telescope',
  globe: 'globe', bookstack: 'book stack', suitcase: 'suitcase', clock: 'clock',
  cake: 'cake', bread: 'loaf', teapot: 'teapot', gift: 'gift box', camel: 'camel',
  palm: 'palm', pine: 'pine tree', snowman: 'snowman', sled: 'sled', owl: 'owl',
  mushroom: 'mushroom', wateringcan: 'watering can', butterfly: 'butterfly',
  satellite: 'satellite', astronaut: 'astronaut', sailboat: 'sailboat', bulb: 'string light',
};

export function labelOf(entity) { return KIND_LABEL[entity.kind] || entity.kind; }

let nextId = 1;
function entity(kind, x, y, s, color, extra = {}) {
  return { id: nextId++, kind, x, y, s, color, flip: false, symbol: '★', glow: true, ...extra };
}

// Build one scene: entities + chosen differences with their mutations.
export function buildScene(index) {
  const theme = THEMES[index];
  const rand = rng(0x9e3779b9 ^ (index * 2654435761));
  nextId = 1;
  const entities = [];
  const pal = theme.palette;
  const col = () => pick(rand, pal);

  // Celestial body, upper area (kept clear of the string lights arc).
  entities.push(entity(theme.celestial === 'planet' ? 'planet' : theme.celestial,
    470 + rand() * 70, 62 + rand() * 26, 1.15, '#ffd166', { big: true }));

  // Sky props scattered across the top band.
  theme.skyProps.forEach((kind, i) => {
    entities.push(entity(kind, 55 + i * 108 + rand() * 46, 42 + rand() * 92,
      0.8 + rand() * 0.5, col(), { flip: FLIPPABLE.has(kind) && rand() < 0.5, symbol: pick(rand, SYMBOLS) }));
  });

  // String lights: a sagging arc of bulbs under the top edge.
  const bulbs = 9;
  for (let i = 0; i < bulbs; i++) {
    const t = i / (bulbs - 1);
    entities.push(entity('bulb', 36 + t * (PANEL_W - 72),
      26 + Math.sin(t * Math.PI) * 30, 0.9, pal[i % pal.length], { bulbIndex: i }));
  }

  // Structures along the horizon line.
  const nStruct = theme.structures.length;
  theme.structures.forEach((kind, i) => {
    const slotW = PANEL_W / nStruct;
    entities.push(entity(kind, slotW * i + slotW / 2 + (rand() - 0.5) * 14,
      318, 0.92 + rand() * 0.22, col(),
      { sign: theme.signs[i % theme.signs.length], symbol: pick(rand, SYMBOLS), seed: Math.floor(rand() * 1e9) }));
  });

  // Sailboats / extra mid-ground silhouettes for waterside plates.
  if (theme.id === 'harbor') {
    entities.push(entity('sailboat', 96 + rand() * 60, 300, 1, col(), { flip: rand() < 0.5 }));
    entities.push(entity('sailboat', 440 + rand() * 70, 306, 0.8, col(), { flip: rand() < 0.5 }));
  }

  // Ground props in two staggered rows so the foreground reads busy.
  const propKinds = [];
  for (let i = 0; i < 16; i++) propKinds.push(theme.props[i % theme.props.length]);
  propKinds.forEach((kind, i) => {
    const row = i % 2;
    const x = 34 + (i >> 1) * 72 + rand() * 30 + (row ? 18 : 0);
    const y = row ? 432 + rand() * 18 : 372 + rand() * 22;
    entities.push(entity(kind, Math.min(x, PANEL_W - 30), y, 0.85 + rand() * 0.45, col(),
      { flip: FLIPPABLE.has(kind) && rand() < 0.5, symbol: pick(rand, SYMBOLS),
        sign: pick(rand, theme.signs), seed: Math.floor(rand() * 1e9) }));
  });

  // Atlas cats — the archivist's crew, present on every plate.
  const catSpots = [[86, 408], [300, 442], [505, 402], [196, 352]];
  catSpots.forEach(([x, y], i) => {
    entities.push(entity('cat', x + (rand() - 0.5) * 26, y, 0.95 + rand() * 0.3,
      pal[(i * 2 + index) % pal.length], { flip: rand() < 0.5, hat: i % 3 }));
  });

  // Foreground corner plants frame the plate.
  entities.push(entity('plant', 26, 452, 1.25, pal[2]));
  entities.push(entity('plant', PANEL_W - 26, 452, 1.25, pal[0], { flip: true }));

  const diffs = chooseDifferences(theme, entities, DIFF_COUNTS[index], rand);
  return { index, theme, entities, diffs, seed: 1234 + index * 777 };
}

// Pick spread-out, kind-diverse entities and assign each a mutation.
function chooseDifferences(theme, entities, count, rand) {
  const candidates = entities.filter((e) => e.kind !== 'cloud' || true);
  // Shuffle deterministically, then greedily accept with a spacing rule.
  const shuffled = [...candidates];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const chosen = [];
  const kindCount = new Map();
  for (const minDist of [92, 74, 56, 0]) {
    for (const e of shuffled) {
      if (chosen.length >= count) break;
      if (chosen.includes(e)) continue;
      if ((kindCount.get(e.kind) || 0) >= (minDist >= 74 ? 1 : 2)) continue;
      if (chosen.some((c) => Math.hypot(c.x - e.x, c.y - e.y) < minDist)) continue;
      chosen.push(e);
      kindCount.set(e.kind, (kindCount.get(e.kind) || 0) + 1);
    }
    if (chosen.length >= count) break;
  }

  return chosen.map((e, i) => {
    const mutation = mutationFor(theme, e, rand, i);
    return {
      id: i, entityId: e.id, kind: e.kind, x: e.x, y: e.y,
      r: Math.min(34, Math.max(24, 27 * e.s)), mutation,
      label: describeMutation(e, mutation),
    };
  });
}

function mutationFor(theme, e, rand, i) {
  const eligible = new Set(['vanish', 'recolor', 'resize']);
  // Big architecture and celestial bodies never vanish outright — a missing
  // cottage is a hole, not a hunt. They recolour, resize or swap marks.
  const BIG = new Set(['house', 'cabin', 'stall', 'booth', 'lighthouse', 'dome',
    'tent', 'shelf', 'train', 'rocket', 'coralrock', 'sun', 'moon', 'planet']);
  if (BIG.has(e.kind)) eligible.delete('vanish');
  // Painters that keep a fixed natural colour cannot carry a recolour.
  if (['cloud', 'bubble', 'moon', 'bread'].includes(e.kind)) eligible.delete('recolor');
  if (FLIPPABLE.has(e.kind)) eligible.add('flip');
  if (GLOWING.has(e.kind) || e.kind === 'bulb') eligible.add('glow');
  if (SYMBOLLED.has(e.kind)) eligible.add('symbol');
  if (e.kind === 'house' || e.kind === 'cabin' || e.kind === 'booth' || e.kind === 'stall') {
    eligible.add('symbol');
  }
  // Walk a rotated preference order so one plate mixes all change types
  // instead of clustering on whichever the dice favour.
  const order = ['vanish', 'recolor', 'flip', 'glow', 'symbol', 'resize']
    .filter((t) => eligible.has(t));
  const type = order[i % order.length];
  void rand;
  const mutation = { type };
  if (type === 'recolor') {
    const others = theme.palette.filter((c) => c !== e.color);
    mutation.color = others[Math.floor(rand() * others.length)];
  }
  if (type === 'resize') mutation.factor = rand() < 0.5 ? 1.5 : 0.58;
  if (type === 'symbol') {
    const others = SYMBOLS.filter((s) => s !== e.symbol);
    mutation.symbol = others[Math.floor(rand() * others.length)];
  }
  return mutation;
}

function describeMutation(e, m) {
  const name = labelOf(e);
  switch (m.type) {
    case 'vanish': return `the ${name} vanished`;
    case 'recolor': return `the ${name} changed colour`;
    case 'flip': return `the ${name} turned around`;
    case 'resize': return m.factor > 1 ? `the ${name} grew` : `the ${name} shrank`;
    case 'glow': return `the ${name} went dark`;
    case 'symbol': return `the ${name}'s mark changed`;
    default: return `the ${name} changed`;
  }
}

// Apply a difference's mutation to a copy of its entity (twin panel only).
export function mutatedCopy(e, mutation) {
  if (mutation.type === 'vanish') return null;
  const copy = { ...e };
  if (mutation.type === 'recolor') copy.color = mutation.color;
  if (mutation.type === 'flip') copy.flip = !e.flip;
  if (mutation.type === 'resize') copy.s = e.s * mutation.factor;
  if (mutation.type === 'glow') copy.glow = false;
  if (mutation.type === 'symbol') copy.symbol = mutation.symbol;
  return copy;
}

export function buildAllScenes() {
  return THEMES.map((_, i) => buildScene(i));
}
