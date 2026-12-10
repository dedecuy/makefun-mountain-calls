// Gear catalogue: every item either opens a route or changes a fight, never just +1 damage.
export const PACK_LIMIT = 4;
export const GEAR_CATALOG = [
  { id: 'crampons', name: 'crampons', effect: 'ice never slides you', verb: 'dig in: +2 footing' },
  { id: 'rope', name: 'climbing rope', effect: 'safe ledges; pull a foe', verb: 'pull nearest foe 2 tiles' },
  { id: 'lantern', name: 'storm lantern', effect: 'wraiths keep back; flare', verb: 'flare: foes hesitate' },
  { id: 'salt', name: 'salt pouch', effect: 'beasts recoil; hurts Beast', verb: 'scatter salt: beasts flee' },
  { id: 'bell', name: 'iron bell', effect: 'ring: stun all near, cracks', verb: 'ring: stun all near, bell cracks' },
  { id: 'mirror', name: 'mirror shard', effect: 'reflects a wraith gaze', verb: 'raise mirror: reflect gaze' },
  { id: 'cloak', name: 'ash cloak', effect: 'halves 1st hit/region', verb: 'vanish in ash: foes lose you' },
  { id: 'pitons', name: 'pitons', effect: 'brace anywhere; climb', verb: 'hammer in: brace + footing' },
];
export function gearById(id) { return GEAR_CATALOG.find((g) => g.id === id) || null; }
export function hasGear(player, id) { return player.gear.includes(id); }
// Which gear is guaranteed to appear before the danger it answers, region by region (1-based).
export const GUARANTEED_GEAR_BY_REGION = {
  1: 'crampons', 2: 'rope', 3: 'lantern', 4: 'bell',
  5: 'salt', 6: 'mirror', 7: 'cloak', 8: 'pitons',
};
export function describePack(player) {
  const lines = player.gear.map((id, i) => {
    const g = gearById(id);
    return `${i + 1} ${g.name} - ${g.effect}`;
  });
  while (lines.length < PACK_LIMIT) lines.push(`${lines.length + 1} (empty slot)`);
  return lines;
}
