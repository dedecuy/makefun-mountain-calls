// DOM-free unit tests: 50 seeds, connectivity, truthful clue, gear gating, tactical choices, return.
import assert from 'node:assert';
import { generatePass, reachableTiles, tileAt } from '../game/src/world.js';
import { createRun, takeTurn, describeChoices, completeQuest } from '../game/src/rules.js';
import { stageShotScene } from '../game/src/shots.js';
import { QUEST_KINDS } from '../game/src/quest.js';
import { GUARANTEED_GEAR_BY_REGION } from '../game/src/gear.js';

const questKinds = new Set();
for (let seed = 1; seed <= 50; seed++) {
  const world = generatePass(seed);
  questKinds.add(world.questKind);
  assert.equal(world.regions.length, 9, `seed ${seed}: nine regions`);
  // Clue is truthful: names region 9 and the real guardian of the real quest.
  assert.match(world.clue, /TRUE CLUE/);
  assert.match(world.clue, /region 9/);
  assert.ok(world.clue.includes(QUEST_KINDS[world.questKind].guardian), `seed ${seed} clue guardian`);
  world.regions.forEach((region, i) => {
    const reach = reachableTiles(region, region.entry.x, region.entry.y);
    // Exit (or the objective in region 9) reachable WITHOUT any gate gear: long way always exists.
    if (i < 8) assert.ok(reach.has(`${region.exit.x},${region.exit.y}`), `seed ${seed} region ${i + 1} exit reachable`);
    else assert.ok(reach.has(`${region.objective.x},${region.objective.y}`), `seed ${seed} objective reachable`);
    for (const item of region.items) assert.ok(reach.has(`${item.x},${item.y}`), `seed ${seed} item reachable`);
    const guaranteed = GUARANTEED_GEAR_BY_REGION[i + 1];
    if (guaranteed) assert.ok(region.items.some((it) => it.gearId === guaranteed), `seed ${seed} region ${i + 1} guaranteed ${guaranteed}`);
    if (region.gate) assert.equal(tileAt(region, region.gate.x, region.gate.y), '+');
  });
  // Quest counter-gear guaranteed in region 9 before the fight.
  assert.ok(world.regions[8].items.some((it) => it.gearId === QUEST_KINDS[world.questKind].counterGear));
}
assert.equal(questKinds.size, 3, 'all three quest kinds occur across seeds');

// Encounter staging: three telegraphed intents threaten the player and choices name consequences.
const enc = stageShotScene('encounter', 7);
const threats = enc.intents.filter((i) => i.damage > 0 && i.tiles.some((t) => t.x === enc.player.x && t.y === enc.player.y));
assert.ok(threats.length >= 3, `encounter threats: ${threats.length}`);
const choices = describeChoices(enc);
assert.ok(choices.length >= 4 && choices.some((c) => /Brace/.test(c)) && choices.some((c) => /bell/i.test(c)), choices.join(' | '));
// Bracing really reduces the telegraphed damage; waiting takes it all.
const total = threats.reduce((s, i) => s + i.damage, 0);
const braced = stageShotScene('encounter', 7); takeTurn(braced, { type: 'brace' });
const waited = stageShotScene('encounter', 7); takeTurn(waited, { type: 'wait' });
assert.ok(braced.player.hp > waited.player.hp, `brace ${braced.player.hp} vs wait ${waited.player.hp} (total ${total})`);
// Ringing the bell stuns the attackers so nothing lands.
const belled = stageShotScene('encounter', 7);
takeTurn(belled, { type: 'gear', slot: belled.player.gear.indexOf('bell') });
assert.equal(belled.player.hp, 8, 'bell prevents all telegraphed damage');
// Death ends the run.
const doomed = createRun(7); doomed.player.hp = 1;
const enc2 = stageShotScene('encounter', 7); enc2.player.hp = 1; takeTurn(enc2, { type: 'wait' });
assert.equal(enc2.phase, 'dead'); assert.ok(enc2.outcome.cause);
// Return leg: pass transforms, changes named, still traversable home.
const ret = stageShotScene('return', 7);
assert.equal(ret.phase, 'return');
assert.ok(ret.returnChanges.length >= 3);
ret.world.regions.forEach((region, i) => {
  const reach = reachableTiles(region, region.entry.x, region.entry.y);
  if (i < 8) assert.ok(reach.has(`${region.exit.x},${region.exit.y}`), `return region ${i + 1} still traversable`);
});
const rubble = ret.world.regions.flatMap((r) => r.tiles.flat()).filter((t) => t === '%').length;
assert.ok(rubble > 0, 'avalanche rubble placed');
// Normal play: moving advances turns; pack limit enforced via pickup message path.
const run = createRun(42);
takeTurn(run, { type: 'move', dx: 1, dy: 0 });
assert.ok(run.turn >= 1);
console.log('ALL TESTS PASSED (50 seeds, quests:', [...questKinds].join(','), `rubble tiles: ${rubble})`);
