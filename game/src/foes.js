// Foes telegraph: every dangerous intent is drawn on the map and named in the panel before it lands.
import { tileAt, BLOCKING_TILES } from './world.js';

export const FOE_KINDS = {
  wolf: { glyph: 'w', name: 'wolf', hp: 2, damage: 2, beast: true, blurb: 'lunges 2 tiles in a straight line' },
  ram: { glyph: 'R', name: 'ram', hp: 4, damage: 3, beast: true, blurb: 'charges the whole row or column' },
  wraith: { glyph: 'W', name: 'wraith', hp: 3, damage: 2, beast: false, blurb: 'gazes down a straight line; break sight' },
  crow: { glyph: 'c', name: 'crow', hp: 1, damage: 1, beast: true, blurb: 'dives and steals footing' },
  beast: { glyph: 'B', name: 'Great Beast', hp: 7, damage: 3, beast: true, blurb: 'lunges 2 tiles; salt and bells drive it' },
};
export function foeName(foe) { return FOE_KINDS[foe.kind].name; }
export function ensureFoeHp(foe) { if (foe.hp === null || foe.hp === undefined) foe.hp = FOE_KINDS[foe.kind].hp; return foe; }
function lineTiles(region, x, y, dx, dy, max) {
  const tiles = [];
  for (let i = 1; i <= max; i++) {
    const nx = x + dx * i, ny = y + dy * i;
    if (BLOCKING_TILES.has(tileAt(region, nx, ny))) break;
    tiles.push({ x: nx, y: ny });
  }
  return tiles;
}
// Compute what each foe will do next turn. Pure: reads state, returns intents, changes nothing.
export function computeFoeIntents(state) {
  const region = state.world.regions[state.regionIdx];
  const p = state.player;
  const intents = [];
  for (const foe of region.foes) {
    ensureFoeHp(foe);
    if (foe.hp <= 0) continue;
    if (foe.stunned > 0) {
      intents.push({ foe, verb: 'stunned', tiles: [], damage: 0, text: `${foeName(foe)} is stunned - it will not act.` });
      continue;
    }
    const dx = Math.sign(p.x - foe.x), dy = Math.sign(p.y - foe.y);
    const dist = Math.abs(p.x - foe.x) + Math.abs(p.y - foe.y);
    const aligned = p.x === foe.x || p.y === foe.y;
    const kind = FOE_KINDS[foe.kind];
    if (foe.kind === 'ram' && aligned && dist <= 9) {
      const tiles = lineTiles(region, foe.x, foe.y, dx, dy, 9);
      intents.push({ foe, verb: 'charge', tiles, damage: kind.damage, text: `R ram CHARGES ${dx ? (dx > 0 ? 'east' : 'west') : (dy > 0 ? 'south' : 'north')} down the line: ${kind.damage} dmg.` });
    } else if (foe.kind === 'wraith' && aligned && dist <= 10) {
      const tiles = lineTiles(region, foe.x, foe.y, dx, dy, 10);
      const lantern = p.gear.includes('lantern');
      intents.push({ foe, verb: 'gaze', tiles, damage: lantern ? 1 : kind.damage, text: `W wraith GAZES down the line: ${lantern ? 1 : kind.damage} dmg${lantern ? ' (lantern dims)' : ''}.` });
    } else if ((foe.kind === 'wolf' || foe.kind === 'beast') && aligned && dist <= 3) {
      const tiles = lineTiles(region, foe.x, foe.y, dx, dy, 2);
      intents.push({ foe, verb: 'lunge', tiles, damage: kind.damage, text: `${kind.glyph} ${foeName(foe)} LUNGES ${dx > 0 ? 'east' : dx < 0 ? 'west' : dy > 0 ? 'south' : 'north'}: ${kind.damage} dmg.` });
    } else if (foe.kind === 'crow' && dist <= 4) {
      intents.push({ foe, verb: 'dive', tiles: [{ x: p.x, y: p.y }], damage: 1, text: 'c crow DIVES: 1 dmg, -2 footing.' });
    } else if (dist === 1) {
      intents.push({ foe, verb: 'bite', tiles: [{ x: p.x, y: p.y }], damage: kind.damage, text: `${kind.glyph} ${foeName(foe)} BITES your tile: ${kind.damage} dmg.` });
    } else if (dist <= 7) {
      intents.push({ foe, verb: 'stalk', tiles: [], damage: 0, text: `${foeName(foe)} stalks closer (${kind.blurb}).` });
    }
  }
  return intents;
}
export function intentsThreateningPlayer(state, intents) {
  return intents.filter((i) => i.damage > 0 && i.tiles.some((t) => t.x === state.player.x && t.y === state.player.y));
}
export function threatenedTileKeys(intents) {
  const keys = new Set();
  for (const i of intents) if (i.damage > 0) for (const t of i.tiles) keys.add(`${t.x},${t.y}`);
  return keys;
}
