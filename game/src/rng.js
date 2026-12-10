// Seeded randomness: one seed always builds the same pass, quest and clue.
export function hashSeedText(text) {
  let h = 2166136261;
  for (const ch of String(text)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function makeSeededRng(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return function nextRandom() { // mulberry32-style generator, written for this game
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function rngInt(rng, low, high) { return low + Math.floor(rng() * (high - low + 1)); }
export function rngPick(rng, list) { return list[Math.floor(rng() * list.length)]; }
export function rngChance(rng, p) { return rng() < p; }
export function rngShuffle(rng, list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
