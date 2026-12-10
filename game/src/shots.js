// Staged scenes for screenshots: real game state, arranged so the decision is visible in one frame.
import { createRun, refreshIntents, completeQuest, endRun } from './rules.js';
import { setTile } from './world.js';

function clearArena(state, cx, cy) {
  const region = state.world.regions[state.regionIdx];
  region.foes = [];
  for (let y = cy - 5; y <= cy + 5; y++) for (let x = cx - 12; x <= cx + 12; x++) setTile(region, x, y, '.');
  // Terrain that makes the choice matter: ice east, scree south, ledge north-east, water west.
  for (let y = cy - 3; y <= cy + 3; y++) { setTile(region, cx + 3, y, '~'); setTile(region, cx + 4, y, '~'); }
  for (let x = cx - 6; x <= cx + 6; x++) setTile(region, x, cy + 3, ':');
  setTile(region, cx + 6, cy - 3, '/'); setTile(region, cx + 7, cy - 3, '/');
  setTile(region, cx - 7, cy + 1, '='); setTile(region, cx - 7, cy + 2, '=');
  setTile(region, cx - 4, cy - 4, 'T'); setTile(region, cx + 8, cy + 2, 'T');
  state.player.x = cx; state.player.y = cy;
  return region;
}
function stageEncounter(seed) {
  const state = createRun(seed);
  state.regionIdx = 3; state.furthestRegion = 4; state.turn = 47;
  const region = clearArena(state, 34, 10);
  state.player.hp = 8; state.player.footing = 2;
  state.player.gear = ['crampons', 'bell', 'mirror', 'rope'];
  region.foes = [
    { kind: 'wolf', x: 32, y: 10, hp: 2, stunned: 0, intent: null },
    { kind: 'ram', x: 34, y: 4, hp: 4, stunned: 0, intent: null },
    { kind: 'wraith', x: 41, y: 10, hp: 3, stunned: 0, intent: null },
    { kind: 'crow', x: 27, y: 6, hp: 1, stunned: 0, intent: null },
  ];
  region.items = [{ gearId: 'salt', x: 30, y: 13 }];
  state.log = ['Scree rattled underfoot. Three intents lock onto your tile.', 'Your pack, the ice and the ledge decide this - not your sword arm.'];
  refreshIntents(state);
  return state;
}
function stagePass(seed) {
  const state = createRun(seed);
  state.regionIdx = 2; state.furthestRegion = 3; state.turn = 31;
  const region = state.world.regions[2];
  state.player.x = 30; state.player.y = region.pathY[30];
  state.player.hp = 9; state.player.footing = 3;
  state.player.gear = ['crampons', 'rope', 'lantern'];
  region.foes = [{ kind: 'wolf', x: 37, y: state.player.y + 2, hp: 2, stunned: 0, intent: null },
                 { kind: 'wraith', x: 58, y: 5, hp: 3, stunned: 0, intent: null }];
  state.log = ['Region 3 of 9 - Ice Stair. The gear-gate (+) wants crampons.', 'You carry them. The long scree detour is the other answer.'];
  refreshIntents(state);
  return state;
}
function stageReturn(seed) {
  const state = createRun(seed);
  state.regionIdx = 8; state.furthestRegion = 9; state.turn = 96;
  completeQuest(state); // transforms every region: rubble, flood, paired wolves, storm
  state.regionIdx = 4;
  const region = state.world.regions[4];
  state.player.x = 34; state.player.y = region.pathY[34];
  state.player.hp = 6; state.player.footing = 2;
  state.player.gear = ['crampons', 'rope', 'salt', 'cloak'];
  region.foes.push({ kind: 'wolf', x: 40, y: state.player.y, hp: 2, stunned: 0, intent: null },
                   { kind: 'wolf', x: 41, y: state.player.y + 1, hp: 2, stunned: 0, intent: null });
  state.log = ['Quest done. This is not the pass you crossed.', 'Rubble (%) seals the old path; wolves hunt in pairs.'];
  refreshIntents(state);
  return state;
}
function stageEnd(seed) {
  const state = createRun(seed);
  state.regionIdx = 0; state.furthestRegion = 9; state.turn = 141; state.kills = 11;
  state.player.x = 4; state.player.y = state.world.regions[0].entry.y;
  state.player.hp = 4; state.player.footing = 1;
  state.player.gear = ['crampons', 'rope', 'mirror'];
  state.phase = 'return';
  endRun(state, true, 'Quest done, home through the changed pass with 4 HP to spare.');
  state.log = ['You leave by < in region 1. The mountain lets you go.'];
  refreshIntents(state);
  return state;
}
export function stageShotScene(name, seed) {
  if (name === 'encounter') return stageEncounter(seed);
  if (name === 'pass') return stagePass(seed);
  if (name === 'return') return stageReturn(seed);
  if (name === 'end') return stageEnd(seed);
  return null;
}
