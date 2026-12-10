// Turn rules: one keyboard turn at a time. Player acts, telegraphed intents land, foes move.
import { generatePass, transformPassForReturn, tileAt, setTile, BLOCKING_TILES, MAP_W, MAP_H } from './world.js';
import { computeFoeIntents, intentsThreateningPlayer, FOE_KINDS, foeName, ensureFoeHp } from './foes.js';
import { gearById, hasGear, PACK_LIMIT } from './gear.js';
import { QUEST_KINDS } from './quest.js';
import { makeSeededRng } from './rng.js';

export function createRun(seed) {
  const world = generatePass(seed);
  const state = {
    seed, world, questKind: world.questKind, clue: world.clue,
    regionIdx: 0, phase: 'out', turn: 0, kills: 0, furthestRegion: 1,
    player: { x: world.regions[0].entry.x + 1, y: world.regions[0].entry.y, hp: 10, maxHp: 10, footing: 3, gear: [], braced: false, facing: { x: 1, y: 0 }, cloakUsedIn: -1 },
    log: ['The mountain calls. Cross nine regions, do the quest, come home.'],
    returnChanges: [], outcome: null, bellCracked: false, mirrorRaised: false,
  };
  refreshIntents(state);
  return state;
}
export function currentRegion(state) { return state.world.regions[state.regionIdx]; }
export function refreshIntents(state) { state.intents = computeFoeIntents(state); return state.intents; }
function say(state, msg) { state.log.push(msg); if (state.log.length > 6) state.log = state.log.slice(-6); }
function foeAt(region, x, y) { return region.foes.find((f) => f.hp > 0 && f.x === x && f.y === y) || null; }
function nearestFoe(state, maxDist) {
  const p = state.player;
  let best = null, bestD = 99;
  for (const f of currentRegion(state).foes) {
    ensureFoeHp(f);
    const d = Math.abs(f.x - p.x) + Math.abs(f.y - p.y);
    if (f.hp > 0 && d <= maxDist && d < bestD) { best = f; bestD = d; }
  }
  return best;
}
export function damagePlayer(state, amount, cause) {
  const p = state.player;
  let dmg = amount;
  if (p.braced) dmg = Math.max(0, dmg - 2);
  if (hasGear(p, 'cloak') && p.cloakUsedIn !== state.regionIdx && dmg > 0) {
    dmg = Math.ceil(dmg / 2); p.cloakUsedIn = state.regionIdx;
    say(state, 'Your ash cloak swallows half the blow.');
  }
  p.hp -= dmg;
  say(state, `${cause} hits you for ${dmg}. HP ${Math.max(0, p.hp)}/${p.maxHp}.`);
  if (p.hp <= 0 && state.phase !== 'dead') endRun(state, false, `Killed by ${cause} in region ${state.regionIdx + 1}, ${currentRegion(state).name}.`);
  return dmg;
}
export function endRun(state, won, cause) {
  state.phase = won ? 'won' : 'dead';
  state.outcome = {
    won, cause, regionReached: state.furthestRegion, turns: state.turn, kills: state.kills,
    quest: QUEST_KINDS[state.questKind].title, seed: state.seed,
  };
  say(state, won ? 'You are home. The mountain lets you go.' : 'Death ends the run.');
}
function hurtFoe(state, foe, amount, how) {
  ensureFoeHp(foe);
  foe.hp -= amount;
  if (foe.hp <= 0) {
    state.kills++;
    say(state, `${how}: the ${foeName(foe)} is driven off.`);
    if (foe.kind === 'beast' && state.questKind === 'beast' && state.phase === 'out') completeQuest(state);
  } else say(state, `${how}: ${foeName(foe)} at ${foe.hp} HP.`);
}
export function completeQuest(state) {
  if (state.phase !== 'out') return;
  state.phase = 'return';
  say(state, QUEST_KINDS[state.questKind].doneText);
  state.returnChanges = transformPassForReturn(state.world, makeSeededRng(state.seed * 7 + 13));
  for (const c of state.returnChanges) say(state, c);
}
function terrainOnEnter(state, ch, dx, dy) {
  const p = state.player;
  if (ch === '~') {
    if (hasGear(p, 'crampons')) { say(state, 'Crampons bite the ice. No slide.'); return; }
    say(state, 'Ice! You slide...');
    let guard = 0;
    while (tileAt(currentRegion(state), p.x, p.y) === '~' && guard++ < 6) {
      const nx = p.x + dx, ny = p.y + dy;
      if (BLOCKING_TILES.has(tileAt(currentRegion(state), nx, ny)) || foeAt(currentRegion(state), nx, ny)) { p.footing = Math.max(0, p.footing - 1); say(state, 'You slam to a stop, footing lost.'); break; }
      p.x = nx; p.y = ny;
    }
  } else if (ch === ':') {
    if (!hasGear(p, 'cloak')) { p.footing = Math.max(0, p.footing - 1); say(state, 'Scree rattles: -1 footing, and everything hears you.'); }
  } else if (ch === '=') { p.footing = Math.max(0, p.footing - 2); say(state, 'Meltwater soaks you: -2 footing.'); }
  else if (ch === '/') {
    if (hasGear(p, 'rope') || hasGear(p, 'pitons')) say(state, 'You cross the ledge on rope and iron.');
    else { damagePlayer(state, 2, 'the ledge drop'); p.footing = 0; }
  } else if (ch === '.' && p.footing < 3) p.footing = Math.min(3, p.footing + 1);
}
function tryPickup(state) {
  const region = currentRegion(state), p = state.player;
  const idx = region.items.findIndex((i) => i.x === p.x && i.y === p.y);
  if (idx < 0) return;
  const item = region.items[idx], g = gearById(item.gearId);
  if (p.gear.includes(item.gearId)) { say(state, `Another ${g.name} - you already carry one. Left it.`); return; }
  if (p.gear.length >= PACK_LIMIT) {
    say(state, `Pack full (${PACK_LIMIT}). ${g.name} left here - press X to drop your last item, then step back.`);
    return;
  }
  region.items.splice(idx, 1);
  p.gear.push(item.gearId);
  say(state, `Picked up ${g.name}: ${g.effect}.`);
}
function checkObjectiveAndExits(state) {
  const region = currentRegion(state), p = state.player;
  const t = tileAt(region, p.x, p.y);
  if (state.regionIdx === 8 && region.objective && p.x === region.objective.x && p.y === region.objective.y && state.phase === 'out') {
    if (state.questKind === 'relic') { setTile(region, p.x, p.y, '.'); completeQuest(state); }
    if (state.questKind === 'curse') {
      if (!hasGear(p, 'bell') && !hasGear(p, 'mirror')) damagePlayer(state, 3, 'the curse backlash');
      setTile(region, p.x, p.y, '.'); completeQuest(state);
    }
  }
  if (t === '>' && state.regionIdx < 8) {
    state.regionIdx++;
    const r = currentRegion(state);
    p.x = r.entry.x + 1; p.y = r.entry.y;
    state.furthestRegion = Math.max(state.furthestRegion, state.regionIdx + 1);
    say(state, `Region ${state.regionIdx + 1} of 9 - ${r.name}. ${r.note}`);
  } else if (t === '<') {
    if (state.regionIdx === 0) {
      if (state.phase === 'return') endRun(state, true, 'Quest done and home through the changed pass.');
      else say(state, 'Home is behind you, but the quest is not done. The mountain still calls.');
    } else {
      state.regionIdx--;
      const r = currentRegion(state);
      p.x = r.exit.x - 1; p.y = r.exit.y;
      say(state, `Back into region ${state.regionIdx + 1} of 9 - ${r.name}.`);
    }
  }
}
function resolveFoeTurn(state, intentsBefore) {
  const region = currentRegion(state), p = state.player;
  for (const intent of intentsBefore) {
    if (state.phase === 'dead' || state.phase === 'won') return;
    const foe = intent.foe;
    if (foe.hp <= 0 || foe.stunned > 0) { if (foe.stunned > 0) foe.stunned--; continue; }
    const hits = intent.damage > 0 && intent.tiles.some((t) => t.x === p.x && t.y === p.y);
    if (hits) {
      if (intent.verb === 'gaze' && (state.mirrorRaised || hasGear(p, 'mirror'))) {
        say(state, 'The mirror shard throws the gaze back!');
        hurtFoe(state, foe, 2, 'Reflected gaze');
      } else {
        damagePlayer(state, intent.damage, `the ${foeName(foe)} ${intent.verb}`);
        if (intent.verb === 'dive') p.footing = Math.max(0, p.footing - 2);
        if (intent.verb === 'charge' || intent.verb === 'lunge') { foe.x = p.x - Math.sign(p.x - foe.x); foe.y = p.y - Math.sign(p.y - foe.y); }
      }
    } else if (intent.verb === 'stalk' || intent.verb === 'charge' || intent.verb === 'lunge' || intent.verb === 'dive') {
      // Stalkers step toward you (not through rock, gates or each other).
      const dx = Math.sign(p.x - foe.x), dy = Math.sign(p.y - foe.y);
      const tries = Math.abs(p.x - foe.x) >= Math.abs(p.y - foe.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
      for (const [mx, my] of tries) {
        const nx = foe.x + mx, ny = foe.y + my;
        const t = tileAt(region, nx, ny);
        if (!BLOCKING_TILES.has(t) && t !== '+' && !foeAt(region, nx, ny) && !(nx === p.x && ny === p.y)) { foe.x = nx; foe.y = ny; break; }
      }
    }
  }
  state.mirrorRaised = false;
  p.braced = false;
}
// The choice panel: real options with real consequences, computed from the live intents and pack.
export function describeChoices(state) {
  const threats = intentsThreateningPlayer(state, state.intents || []);
  const p = state.player;
  if (!threats.length || state.phase === 'dead' || state.phase === 'won') return [];
  const total = threats.reduce((s, i) => s + i.damage, 0);
  const names = threats.map((i) => foeName(i.foe)).join(' + ');
  const adj = nearestFoe(state, 1);
  const here = tileAt(currentRegion(state), p.x, p.y);
  const choices = [];
  if (adj) choices.push(`F Strike ${foeName(adj)}: 2 dmg${adj.hp <= 2 ? ' (kills it)' : ''}, but ${total} still lands`);
  else choices.push(`Move off the red tiles: dodges ${names} entirely`);
  choices.push(`E Brace: take ${Math.max(0, total - 2)} of ${total}, +1 footing, hold ground`);
  choices.push(`Shift+move Dash 2: dodge${here === '~' && !hasGear(p, 'crampons') ? ', ice slides you' : ''}, -1 footing`);
  const shoveTarget = nearestFoe(state, 1);
  if (shoveTarget) choices.push(`V Shove ${foeName(shoveTarget)} onto terrain; you stay exposed`);
  if (hasGear(p, 'bell')) choices.push(`${p.gear.indexOf('bell') + 1} Ring iron bell: stun ${names}; bell cracks`);
  if (hasGear(p, 'salt')) choices.push(`${p.gear.indexOf('salt') + 1} Scatter salt: beasts recoil; wraiths ignore it`);
  if (hasGear(p, 'mirror') && threats.some((i) => i.verb === 'gaze')) choices.push(`${p.gear.indexOf('mirror') + 1} Mirror: reflect gaze (2 dmg); other hits land`);
  if (hasGear(p, 'rope')) choices.push(`${p.gear.indexOf('rope') + 1} Rope: pull a foe off its line; you stay marked`);
  choices.push(`. Wait: take the full ${total} (almost never right)`);
  return choices.slice(0, 4);
}
function useGear(state, slot) {
  const p = state.player, id = p.gear[slot];
  if (!id) { say(state, 'That pack slot is empty.'); return false; }
  const region = currentRegion(state);
  if (id === 'bell') {
    let n = 0;
    for (const f of region.foes) if (f.hp > 0 && Math.abs(f.x - p.x) + Math.abs(f.y - p.y) <= 6) { f.stunned = 2; n++; }
    say(state, `The iron bell rings: ${n} foe(s) stunned.${state.bellCracked ? ' It cracks apart - gone.' : ' A crack runs through it.'}`);
    if (state.bellCracked) p.gear.splice(slot, 1); else state.bellCracked = true;
  } else if (id === 'salt') {
    let n = 0;
    for (const f of region.foes) if (f.hp > 0 && FOE_KINDS[f.kind].beast && Math.abs(f.x - p.x) + Math.abs(f.y - p.y) <= 5) {
      f.x += Math.sign(f.x - p.x) * 2; f.y += Math.sign(f.y - p.y) * 2;
      f.x = Math.max(1, Math.min(MAP_W - 2, f.x)); f.y = Math.max(1, Math.min(MAP_H - 2, f.y));
      if (f.kind === 'beast') hurtFoe(state, f, 2, 'Salt in its eyes');
      n++;
    }
    say(state, `Salt scattered: ${n} beast(s) recoil.`);
    p.gear.splice(slot, 1);
  } else if (id === 'rope') {
    const f = nearestFoe(state, 6);
    if (f) { f.x = p.x + Math.sign(f.x - p.x); f.y = p.y + Math.sign(f.y - p.y); say(state, `Rope hauls the ${foeName(f)} off its line, next to you.`); }
    else say(state, 'Rope ready: ledges are safe while you carry it.');
  } else if (id === 'mirror') { state.mirrorRaised = true; say(state, 'Mirror raised: a gaze this turn reflects.'); }
  else if (id === 'lantern') {
    for (const f of region.foes) if (f.hp > 0 && f.kind === 'wraith') f.stunned = Math.max(f.stunned, 1);
    p.footing = Math.min(3, p.footing + 1); say(state, 'Lantern flares: wraiths hesitate, +1 footing.');
  } else if (id === 'cloak') {
    for (const f of region.foes) if (f.hp > 0) { f.x += Math.sign(f.x - p.x); f.y += Math.sign(f.y - p.y); }
    say(state, 'Ash cloak: foes lose you and blunder back.');
  } else if (id === 'pitons') { p.braced = true; p.footing = 3; say(state, 'Pitons hammered in: braced, footing full.'); }
  else if (id === 'crampons') { p.footing = Math.min(3, p.footing + 2); say(state, 'Crampons dig in: +2 footing.'); }
  return true;
}
// One player action = one turn. action: {type:'move'|'dash',dx,dy} | {type:'strike'|'brace'|'shove'|'wait'|'drop'} | {type:'gear',slot}
export function takeTurn(state, action) {
  if (state.phase === 'dead' || state.phase === 'won') return state;
  const intentsBefore = state.intents || computeFoeIntents(state);
  const region = currentRegion(state), p = state.player;
  let acted = true;
  if (action.type === 'move' || action.type === 'dash') {
    const steps = action.type === 'dash' ? 2 : 1;
    if (action.type === 'dash' && p.footing < 1) { say(state, 'No footing to dash. Brace or step.'); acted = false; }
    else {
      if (action.type === 'dash') p.footing--;
      p.facing = { x: action.dx, y: action.dy };
      for (let s = 0; s < steps; s++) {
        const nx = p.x + action.dx, ny = p.y + action.dy;
        const t = tileAt(region, nx, ny);
        const foe = foeAt(region, nx, ny);
        if (foe) { hurtFoe(state, foe, 2, 'You strike'); break; } // bumping a foe is a strike
        if (BLOCKING_TILES.has(t)) { say(state, t === '%' ? 'Avalanche rubble blocks the old path.' : 'Rock. No way through.'); acted = s > 0; break; }
        if (t === '+') {
          const need = region.gate ? region.gate.gearId : null;
          if (need && hasGear(p, need)) say(state, `The gate opens for your ${gearById(need).name}.`);
          else { say(state, `Gear-gate (+): needs ${need ? gearById(need).name : 'gear'} - or take the long way round.`); acted = s > 0; break; }
        }
        p.x = nx; p.y = ny;
        terrainOnEnter(state, t, action.dx, action.dy);
        if (state.phase === 'dead') break;
      }
      tryPickup(state);
      checkObjectiveAndExits(state);
    }
  } else if (action.type === 'strike') {
    const f = nearestFoe(state, 1);
    if (f) hurtFoe(state, f, 2, 'You strike'); else say(state, 'You strike cold air. No foe adjacent.');
  } else if (action.type === 'shove') {
    const f = nearestFoe(state, 1);
    if (!f) say(state, 'Nothing adjacent to shove.');
    else {
      const dx = Math.sign(f.x - p.x), dy = Math.sign(f.y - p.y);
      const nx = f.x + dx, ny = f.y + dy, t = tileAt(region, nx, ny);
      if (BLOCKING_TILES.has(t)) hurtFoe(state, f, 2, 'Shoved into rock');
      else {
        f.x = nx; f.y = ny;
        if (t === '/') hurtFoe(state, f, 3, 'Shoved off the ledge');
        else if (t === '~') { f.x += dx; say(state, `The ${foeName(f)} slides away on the ice.`); }
        else if (t === ':') { f.stunned = 1; say(state, `The ${foeName(f)} flounders in scree, stunned.`); }
        else say(state, `You shove the ${foeName(f)} back.`);
      }
    }
  } else if (action.type === 'brace') { p.braced = true; p.footing = Math.min(3, p.footing + 1); say(state, 'You brace: -2 damage this turn, +1 footing.'); }
  else if (action.type === 'wait') say(state, 'You wait, watching the intents.');
  else if (action.type === 'drop') {
    const id = p.gear.pop();
    if (id) { region.items.push({ gearId: id, x: p.x, y: p.y }); say(state, `Dropped ${gearById(id).name} here.`); }
    else say(state, 'Pack is empty.');
  } else if (action.type === 'gear') acted = useGear(state, action.slot);
  if (!acted) { refreshIntents(state); return state; }
  state.turn++;
  if (currentRegion(state) === region) resolveFoeTurn(state, intentsBefore); // crossing a region leaves its foes behind
  else { p.braced = false; state.mirrorRaised = false; }
  refreshIntents(state);
  return state;
}
export { MAP_W, MAP_H };
