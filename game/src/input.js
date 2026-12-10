// input.js — the keyboard: arrows or hjkl to walk, one turn a step, and the encounter keys.
// Nothing here knows the rules; it only turns key presses into actions the loop reads.

const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
};

export function createInput(target) {
  const queue = [];
  function onKey(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (MOVES[key]) {
      queue.push({ type: 'move', dx: MOVES[key][0], dy: MOVES[key][1] });
      event.preventDefault();
      return;
    }
    if (key === '.' || key === ' ') { queue.push({ type: 'wait' }); event.preventDefault(); return; }
    if (key === 'Enter') { queue.push({ type: 'confirm' }); return; }
    if (key === 't' || key === 'T') { queue.push({ type: 'torch' }); return; }
    if (key === 'f' || key === 'F') { queue.push({ type: 'eat' }); return; }
    if (key === '?' || key === '/') { queue.push({ type: 'help' }); return; }
    if (key >= '1' && key <= '4') { queue.push({ type: 'choice', key }); return; }
    if (key === 'r' || key === 'R') { queue.push({ type: 'restart' }); return; }
  }
  target.addEventListener('keydown', onKey);
  return {
    /** The next queued action, or null. */
    take() { return queue.shift() ?? null; },
    /** Is there an action waiting? */
    get pending() { return queue.length > 0; },
  };
}
