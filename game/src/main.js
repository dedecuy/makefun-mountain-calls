// Boot: read ?seed= and ?shot=, build the run, wire the keyboard, render every turn.
import { createRun, takeTurn } from './rules.js';
import { renderGame } from './render.js';
import { keyToAction, CONTROLS_LINE } from './input.js';
import { stageShotScene } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const shot = params.get('shot');
let state = (shot && stageShotScene(shot, seed)) || createRun(seed);
const els = {
  title: document.getElementById('title'),
  strip: document.getElementById('strip'),
  map: document.getElementById('map'),
  panels: document.getElementById('panels'),
};
document.getElementById('controls').textContent = CONTROLS_LINE;
function draw() { renderGame(state, els); }
window.addEventListener('keydown', (event) => {
  const action = keyToAction(event);
  if (!action) return;
  event.preventDefault();
  if (action.type === 'restart') {
    const next = Math.floor(Math.random() * 100000) + 1;
    location.search = `?seed=${next}`;
    return;
  }
  takeTurn(state, action);
  draw();
});
draw();
