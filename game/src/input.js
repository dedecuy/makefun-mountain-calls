// Keyboard: arrows / WASD / vi-keys move, Shift+move dashes, letters are the verbs.
const MOVE_KEYS = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1],
  h: [-1, 0], l: [1, 0], k: [0, -1], j: [0, 1],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
};
const NUMPAD_MOVES = {
  Numpad7: [-1, -1], Numpad8: [0, -1], Numpad9: [1, -1],
  Numpad4: [-1, 0], Numpad6: [1, 0],
  Numpad1: [-1, 1], Numpad2: [0, 1], Numpad3: [1, 1],
};
export function keyToAction(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) return null; // leave browser shortcuts alone
  const key = event.key;
  const numpad = NUMPAD_MOVES[event.code];
  if (numpad) return { type: event.shiftKey ? 'dash' : 'move', dx: numpad[0], dy: numpad[1] };
  if (event.code === 'Numpad5' || event.code === 'Numpad0') return { type: 'wait' };
  if (key >= '1' && key <= '4') return { type: 'gear', slot: Number(key) - 1 };
  const lower = key.length === 1 ? key.toLowerCase() : key;
  const move = MOVE_KEYS[key] || MOVE_KEYS[lower];
  if (move) return { type: event.shiftKey ? 'dash' : 'move', dx: move[0], dy: move[1] };
  if (lower === 'f') return { type: 'strike' };
  if (lower === 'v') return { type: 'shove' };
  if (lower === 'e') return { type: 'brace' }; // B is a vi-key diagonal, so brace is E (also shown in choices as B? no: E)
  if (lower === '.') return { type: 'wait' };
  if (lower === 'x') return { type: 'drop' };
  if (lower === 'r') return { type: 'restart' };
  return null;
}
export const CONTROLS_LINE = 'Move: arrows/WASD/vi  Shift+move: dash  F strike  V shove  E brace  1-4 use gear  X drop  . wait  R new seed';
