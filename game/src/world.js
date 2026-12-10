// The pass: nine connected regions in a chain, generated from the seed, then changed for the return.
import { makeSeededRng, rngInt, rngPick, rngChance } from './rng.js';
import { chooseQuestForSeed, makeTrueClue, QUEST_KINDS } from './quest.js';
import { GUARANTEED_GEAR_BY_REGION, gearById } from './gear.js';

export const MAP_W = 68;
export const MAP_H = 21;
export const REGION_DEFS = [
  { name: 'Pine Foothills', terrain: ':', foes: ['wolf'], note: 'Scree (:) is loud and costs footing.' },
  { name: 'Meltwater Ford', terrain: '=', foes: ['wolf', 'crow'], note: 'Meltwater (=) douses footing; cross at the stones.' },
  { name: 'Ice Stair', terrain: '~', foes: ['wolf', 'ram'], note: 'Ice (~) slides you unless you wear crampons.' },
  { name: 'Scree Gallery', terrain: ':', foes: ['ram', 'wolf'], note: 'Shove a foe onto scree or a ledge (/).' },
  { name: 'Wind Ledges', terrain: '/', foes: ['crow', 'ram'], note: 'Ledges (/) drop you without rope or pitons.' },
  { name: 'Frozen Tarn', terrain: '~', foes: ['wraith', 'wolf'], note: 'A wraith gaze needs a straight line. Break it.' },
  { name: 'Bell Hollow', terrain: ':', foes: ['wraith', 'ram'], note: 'The iron bell stuns, but it cracks when rung.' },
  { name: 'Storm Shoulder', terrain: '~', foes: ['wolf', 'wraith', 'crow'], note: 'Storm: intents are all the warning you get.' },
  { name: 'Summit Shrine', terrain: '~', foes: ['wraith', 'ram'], note: 'The quest ends here. The way home will not.' },
];
// A gear-gate (+) on the short path of these regions; the long way round is always open.
export const GATE_GEAR_BY_REGION = { 3: 'crampons', 5: 'rope', 7: 'lantern', 9: null };
export const BLOCKING_TILES = new Set(['#', 'T', '%']);

export function tileAt(region, x, y) {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return '#';
  return region.tiles[y][x];
}
export function setTile(region, x, y, ch) {
  if (x > 0 && y > 0 && x < MAP_W - 1 && y < MAP_H - 1) region.tiles[y][x] = ch;
}
export function reachableTiles(region, sx, sy, passGateGear = null) {
  const seen = new Set([`${sx},${sy}`]);
  const queue = [[sx, sy]];
  while (queue.length) {
    const [x, y] = queue.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, key = `${nx},${ny}`;
      if (seen.has(key)) continue;
      const t = tileAt(region, nx, ny);
      if (BLOCKING_TILES.has(t)) continue;
      if (t === '+' && region.gate && region.gate.gearId !== passGateGear) continue;
      seen.add(key); queue.push([nx, ny]);
    }
  }
  return seen;
}
function carveLine(region, x0, y0, x1, y1, ch = '.') {
  let x = x0, y = y0;
  while (x !== x1) { setTile(region, x, y, ch); x += Math.sign(x1 - x); }
  while (y !== y1) { setTile(region, x, y, ch); y += Math.sign(y1 - y); }
  setTile(region, x, y, ch);
}
function scatterPatches(rng, region, ch, count, size) {
  for (let i = 0; i < count; i++) {
    let x = rngInt(rng, 3, MAP_W - 4), y = rngInt(rng, 2, MAP_H - 3);
    for (let s = 0; s < size; s++) {
      if (tileAt(region, x, y) === '.') setTile(region, x, y, ch);
      x += rngInt(rng, -1, 1); y += rngInt(rng, -1, 1);
      x = Math.max(1, Math.min(MAP_W - 2, x)); y = Math.max(1, Math.min(MAP_H - 2, y));
    }
  }
}
function buildRegion(rng, index, questKind) {
  const def = REGION_DEFS[index];
  const tiles = Array.from({ length: MAP_H }, (_, y) =>
    Array.from({ length: MAP_W }, (_, x) => (x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1 ? '#' : '.')));
  const region = {
    index, name: def.name, note: def.note, tiles,
    entry: { x: 1, y: rngInt(rng, 7, 13) }, exit: { x: MAP_W - 2, y: rngInt(rng, 7, 13) },
    foes: [], items: [], gate: null, objective: null,
  };
  // Rock and pine shapes first, then a winding carved path that always connects entry to exit.
  scatterPatches(rng, region, '#', 26, 7);
  scatterPatches(rng, region, 'T', index < 3 ? 16 : 5, 4);
  scatterPatches(rng, region, def.terrain, 14, 9);
  if (index >= 2) scatterPatches(rng, region, '~', 5, 7);
  if (index >= 3) scatterPatches(rng, region, '/', 4, 4);
  let y = region.entry.y;
  const pathY = [];
  for (let x = 1; x < MAP_W - 1; x++) {
    pathY[x] = y;
    for (let dy = -1; dy <= 1; dy++) if (tileAt(region, x, y + dy) === '#' || tileAt(region, x, y + dy) === 'T') setTile(region, x, y + dy, '.');
    if (rngChance(rng, 0.35)) y = Math.max(3, Math.min(MAP_H - 4, y + rngInt(rng, -1, 1)));
  }
  carveLine(region, MAP_W - 3, pathY[MAP_W - 3], region.exit.x, region.exit.y);
  region.pathY = pathY;
  // Gear-gate on the short path, with a hazard detour carved around it.
  const gateGear = GATE_GEAR_BY_REGION[index + 1];
  if (gateGear) {
    const gx = 34, gy = pathY[gx];
    region.gate = { x: gx, y: gy, gearId: gateGear };
    const detourY = gy < MAP_H / 2 ? gy + 4 : gy - 4;
    carveLine(region, gx - 6, pathY[gx - 6], gx - 6, detourY, def.terrain);
    carveLine(region, gx - 6, detourY, gx + 6, detourY, def.terrain);
    carveLine(region, gx + 6, detourY, gx + 6, pathY[gx + 6], def.terrain);
    for (let dy = -2; dy <= 2; dy++) if (dy !== 0) setTile(region, gx, gy + dy, '#');
    setTile(region, gx, gy, '+');
  }
  setTile(region, region.entry.x, region.entry.y, '<');
  setTile(region, region.exit.x, region.exit.y, index === 8 ? '#' : '>');
  // Guaranteed gear before the danger it answers, plus one seeded extra to argue over pack space.
  const reach = reachableTiles(region, region.entry.x, region.entry.y);
  const openSpots = [...reach].map((k) => k.split(',').map(Number))
    .filter(([x, yy]) => x > 5 && x < MAP_W - 6 && tileAt(region, x, yy) === '.');
  const placeOnOpen = (minX) => {
    const spots = openSpots.filter(([x]) => x >= minX);
    return spots.length ? spots[Math.floor(rng() * spots.length)] : [10, region.entry.y];
  };
  const guaranteed = GUARANTEED_GEAR_BY_REGION[index + 1];
  if (guaranteed) { const [x, yy] = placeOnOpen(6); region.items.push({ gearId: guaranteed, x, y: yy }); }
  if (index === 8) { // the quest counter-gear is guaranteed before the shrine fight
    const [x, yy] = placeOnOpen(8);
    if (!region.items.some((i) => i.x === x && i.y === yy)) region.items.push({ gearId: QUEST_KINDS[questKind].counterGear, x, y: yy });
  } else if (rngChance(rng, 0.8)) {
    const [x, yy] = placeOnOpen(20);
    const extra = rngPick(rng, ['salt', 'pitons', 'cloak', 'bell', 'mirror', 'lantern']);
    if (!region.items.some((i) => i.x === x && i.y === yy)) region.items.push({ gearId: extra, x, y: yy });
  }
  const foeCount = index === 8 ? 2 : 2 + Math.floor(index / 3);
  for (let i = 0; i < foeCount; i++) {
    const [x, yy] = placeOnOpen(18 + i * 8);
    region.foes.push({ kind: rngPick(rng, def.foes), x, y: yy, hp: null, stunned: 0, intent: null });
  }
  if (index === 8) {
    const ox = MAP_W - 7, oy = Math.max(4, Math.min(MAP_H - 5, region.exit.y));
    region.objective = { x: ox, y: oy, kind: questKind };
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setTile(region, ox + dx, oy + dy, '.');
    carveLine(region, MAP_W - 12, pathY[MAP_W - 12], ox, oy);
    if (questKind === 'beast') region.foes.push({ kind: 'beast', x: ox, y: oy, hp: 7, stunned: 0, intent: null });
    else setTile(region, ox, oy, questKind === 'relic' ? '*' : '&');
    region.foes.push({ kind: questKind === 'relic' ? 'wraith' : questKind === 'curse' ? 'ram' : 'wolf', x: ox - 4, y: oy, hp: null, stunned: 0, intent: null });
  }
  return region;
}
export function generatePass(seed) {
  const rng = makeSeededRng(seed);
  const questKind = chooseQuestForSeed(rng);
  const regions = REGION_DEFS.map((_, i) => buildRegion(rng, i, questKind));
  const clue = makeTrueClue(questKind, REGION_DEFS[8].name, gearById('crampons').name);
  return { seed, questKind, clue, regions, storm: false };
}
// After the quest, the pass itself turns against you. Connectivity is re-checked after every change.
export function transformPassForReturn(world, rng) {
  const changes = [
    'Avalanche: % rubble seals the old path.',
    'Meltwater rose: low ground is now = water.',
    'Wolves hunt in pairs; gates slammed shut.',
    'Storm rose: trust the telegraphed intents.',
  ];
  world.storm = true;
  for (const region of world.regions) {
    // Flood low ground and drop rubble on the old carved path, keeping a way through.
    scatterPatches(rng, region, '=', 6, 8);
    for (let tries = 0; tries < 8; tries++) {
      const x = rngInt(rng, 8, MAP_W - 9);
      const y = region.pathY ? region.pathY[x] : region.entry.y;
      if (tileAt(region, x, y) !== '.' && tileAt(region, x, y) !== ':') continue;
      const before = tileAt(region, x, y);
      setTile(region, x, y, '%');
      const reach = reachableTiles(region, region.entry.x, region.entry.y);
      if (!reach.has(`${region.exit.x},${region.exit.y}`) && region.index !== 8) setTile(region, x, y, before);
      else if (region.index === 8 && !reach.has(`${region.entry.x},${region.entry.y}`)) setTile(region, x, y, before);
    }
    // Paired wolves on the way home.
    const reach = reachableTiles(region, region.entry.x, region.entry.y);
    const spots = [...reach].map((k) => k.split(',').map(Number)).filter(([x, y]) => x > 14 && x < MAP_W - 8 && tileAt(region, x, y) === '.');
    for (let i = 0; i < 2 && spots.length; i++) {
      const [x, y] = spots[Math.floor(rng() * spots.length)];
      region.foes.push({ kind: 'wolf', x, y, hp: null, stunned: 0, intent: null });
    }
  }
  return changes;
}
