// Rendering: ASCII map on the left, decision panels on the right. Colour supports the glyphs.
import { tileAt, MAP_W, MAP_H } from './world.js';
import { FOE_KINDS, threatenedTileKeys, intentsThreateningPlayer } from './foes.js';
import { describePack } from './gear.js';
import { QUEST_KINDS, questPhaseText } from './quest.js';
import { currentRegion, describeChoices } from './rules.js';

const TILE_CLASS = { '#': 'rock', T: 'pine', '~': 'ice', ':': 'scree', '/': 'ledge', '=': 'water', '+': 'gate', '%': 'rubble', '*': 'relic', '&': 'idol', '<': 'exit', '>': 'exit', '.': 'floor' };
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
export function passStrip(state) {
  const parts = [];
  for (let i = 1; i <= 9; i++) {
    const mark = i === state.regionIdx + 1 ? `@${i}` : i === 9 ? '9*' : String(i);
    parts.push(`[${mark}]`);
  }
  if (state.phase === 'won') return 'HOME ' + parts.join('-') + ' quest done, run complete';
  if (state.phase === 'dead') return 'DEAD ' + parts.join('-') + ' death ends the run';
  return (state.phase === 'return' ? 'RETURN ' : 'PASS ') + parts.join('-') + (state.phase === 'return' ? ' -> home <' : ' -> quest *');
}
export function renderMapHtml(state) {
  const region = currentRegion(state), p = state.player;
  const danger = threatenedTileKeys(state.intents || []);
  const foeByKey = new Map(region.foes.filter((f) => f.hp > 0).map((f) => [`${f.x},${f.y}`, f]));
  const itemByKey = new Map(region.items.map((i) => [`${i.x},${i.y}`, i]));
  let html = '';
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const key = `${x},${y}`;
      let ch = tileAt(region, x, y), cls = TILE_CLASS[ch] || 'floor';
      if (itemByKey.has(key)) { ch = '!'; cls = 'gear'; }
      const foe = foeByKey.get(key);
      if (foe) { ch = FOE_KINDS[foe.kind].glyph; cls = foe.stunned > 0 ? 'foe-stunned' : 'foe'; }
      if (x === p.x && y === p.y) { ch = '@'; cls = 'player'; }
      if (danger.has(key)) cls += ' danger';
      html += `<span class="${cls}">${esc(ch)}</span>`;
    }
    html += '\n';
  }
  return html;
}
function panelSection(title, lines, cls = '') {
  return `<div class="sec ${cls}"><div class="sec-title">${esc(title)}</div>` +
    lines.map((l) => `<div class="line">${esc(l)}</div>`).join('') + '</div>';
}
export function renderPanelsHtml(state) {
  const region = currentRegion(state), p = state.player;
  const threats = intentsThreateningPlayer(state, state.intents || []);
  let html = '';
  html += panelSection(`QUEST - ${QUEST_KINDS[state.questKind].title}`, [questPhaseText(state), state.clue], 'quest');
  const nearby = region.items.filter((i) => Math.abs(i.x - p.x) + Math.abs(i.y - p.y) <= 6)
    .map((i) => `! nearby: ${i.gearId}`);
  html += panelSection(`GEAR PACK ${p.gear.length}/4 (keys 1-4 use, X drop)`, [...describePack(p), ...nearby], 'gear-panel');
  if (state.phase === 'won' || state.phase === 'dead') {
    const o = state.outcome;
    html += panelSection(state.phase === 'won' ? 'RUN END - YOU CAME HOME' : 'RUN END - DEATH ENDS THE RUN', [
      o.cause,
      `Quest: ${o.quest} | seed ${o.seed}`,
      `Region reached: ${o.regionReached} of 9 | turns ${o.turns} | foes driven off ${o.kills}`,
      'Press R for a new seed, or reload with ?seed=N.',
    ], 'outcome');
  } else if (threats.length) {
    html += panelSection('ENEMY INTENTS - THEY LAND NEXT TURN', (state.intents || []).filter((i) => i.damage > 0).slice(0, 3).map((i) => '! ' + i.text), 'intents');
    html += panelSection('YOUR CHOICE - PICK ONE', describeChoices(state).map((c, i) => `${i + 1}. ${c}`), 'choices');
  } else if (state.phase === 'return') {
    html += panelSection('THE PASS HAS CHANGED', state.returnChanges, 'changed');
    html += panelSection('ENEMY INTENTS', (state.intents || []).slice(0, 2).map((i) => i.text), 'intents');
  } else {
    html += panelSection(`REGION ${state.regionIdx + 1} - ${region.name}`, [region.note, 'Marked tiles (!) show where intents will land.'], 'region-note');
    html += panelSection('ENEMY INTENTS', (state.intents || []).slice(0, 3).map((i) => i.text), 'intents');
  }
  if (!threats.length) html += panelSection('LOG', state.log.slice(-2), 'log');
  return html;
}
export function renderGame(state, els) {
  const region = currentRegion(state), p = state.player;
  els.title.textContent = `WHEN THE MOUNTAIN CALLS  seed ${state.seed}  Region ${state.regionIdx + 1} of 9 - ${region.name}` +
    `  Turn ${state.turn}  HP ${Math.max(0, p.hp)}/${p.maxHp}  Footing ${p.footing}/3  ${state.phase === 'return' ? 'RETURNING' : state.phase.toUpperCase()}`;
  els.strip.textContent = passStrip(state);
  els.map.innerHTML = renderMapHtml(state);
  els.panels.innerHTML = renderPanelsHtml(state);
}
