// shots.js — the screenshot scenes behind ?shot=cover|encounter|return|end.
// Each one plays the real rules forward from a fresh world for a fixed goal, steered by a
// simple autopilot (BFS to the next goal, encounters resolved by the same dice a player rolls),
// so the frame is what a real run looks like and the same seed always gives the same frame.

import { COLS, ROWS, T } from './config.js';
import { tileAt, regionAt, walkable } from './world.js';
import { enemyAt } from './creatures.js';
import { createGame, doMove, doChoice, doEat } from './game.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_WON } from './render.js';

/** BFS over tiles the player can step on (gates count when the gear is carried). */
function findPath(game, sx, sy, tx, ty) {
  const { world, player } = game;
  const key = (x, y) => y * COLS + x;
  const direct = bfs(game, sx, sy, (x, y) => x === tx && y === ty);
  if (direct) return direct;
  // The target tile itself is held by a creature: walk beside it instead — stepping in
  // opens the encounter, and once it is settled the tile frees up.
  return bfs(game, sx, sy, (x, y) => Math.abs(x - tx) + Math.abs(y - ty) === 1);
}

function bfs(game, sx, sy, isGoal) {
  const { world, player } = game;
  const key = (x, y) => y * COLS + x;
  const prev = new Map();
  const queue = [[sx, sy]];
  prev.set(key(sx, sy), null);
  while (queue.length > 0) {
    const [x, y] = queue.shift();
    if (isGoal(x, y)) {
      const path = [];
      let cur = key(x, y);
      while (cur !== null) {
        path.unshift([cur % COLS, Math.floor(cur / COLS)]);
        cur = prev.get(cur);
      }
      return path.slice(1);
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      if (prev.has(key(nx, ny))) continue;
      const t = tileAt(world, nx, ny);
      if (t === T.ROCKFALL && player.gear.pick !== true) continue;
      if (t === T.BRIDGE && nx === 40 && ny === 25 && player.gear.rope !== true) continue;
      if (!walkable(world, player, nx, ny) && t !== T.ROCKFALL) continue;
      // Creatures do NOT block the autopilot's map: stepping onto one opens the encounter,
      // which the loop settles at once. Treating them as walls flips the path every turn
      // as they follow the player, and the pilot walks in circles.
      prev.set(key(nx, ny), key(x, y));
      queue.push([nx, ny]);
    }
  }
  return null;
}

/** Walk one BFS step toward (tx, ty). Returns false when no path exists. */
function stepToward(game, tx, ty) {
  // A creature holds the goal tile and we stand beside it: step in — that opens the encounter.
  if (Math.abs(game.player.x - tx) + Math.abs(game.player.y - ty) === 1 && enemyAt(game.world, tx, ty)) {
    return doMove(game, tx - game.player.x, ty - game.player.y);
  }
  const path = findPath(game, game.player.x, game.player.y, tx, ty);
  if (!path || path.length === 0) return false;
  const [nx, ny] = path[0];
  return doMove(game, nx - game.player.x, ny - game.player.y);
}

/** Resolve an open encounter the way a careful player would: lure when hurt and fed, fight
 *  while strong, retreat to break contact when weak (the wolf rests a few turns after). */
function settleEncounter(game) {
  const card = game.encounter;
  if (!card) return;
  const rations = game.player.gear.rations ?? 0;
  if (card.kind === 'maw') {
    doChoice(game, game.player.torchLit ? '2' : '1');
    return;
  }
  if (rations > 0 && game.player.hp < 14) doChoice(game, '3');
  else if (game.player.hp >= 10) doChoice(game, '1');
  else doChoice(game, '2'); // Weak and cornered: slip past — a clean sneak moves the wolf away.
}

/** Drive the game toward a list of goals, one turn at a time. Stops on the first goal met. */
function drive(game, goals, maxTurns) {
  let gi = 0;
  let failures = 0;
  for (let step = 0; step < maxTurns && !game.over; step += 1) {
    if (game.encounter) { settleEncounter(game); continue; }
    if (gi >= goals.length) return;
    const goal = goals[gi];
    if (goal.done(game)) { gi += 1; failures = 0; continue; }
    if (game.player.hp <= 8 && (game.player.gear.rations ?? 0) > 0) { doEat(game); continue; }
    if (game.player.food < 40 && (game.player.gear.rations ?? 0) > 0) { doEat(game); continue; }
    const target = goal.at(game);
    if (!target) { gi += 1; failures = 0; continue; }
    if (game.player.x === target.x && game.player.y === target.y) { gi += 1; failures = 0; continue; }
    // One blocked step (a wolf stepped in the way) is not a failed goal: retry a few times.
    if (!stepToward(game, target.x, target.y)) {
      failures += 1;
      if (failures >= 12) { gi += 1; failures = 0; }
    } else {
      failures = 0;
    }
  }
}

const at = (x, y) => () => ({ x, y });

/**
 * Set `game` to the named scene and return the screen to draw over it.
 * cover: clue read, rope in hand, a wolf ahead on the trail.
 * encounter: an ordinary wolf encounter, its choice card open.
 * return: the relic taken, the pass changed, snow falling on the way home.
 * end: the run's end — the relic home, the outcome told.
 */
export function stageShot(name, seed) {
  const game = createGame(seed);
  game.screen = SCREEN_PLAY;
  const w = game.world;
  if (name === 'encounter') {
    drive(game, [
      { at: at(w.clue.x, w.clue.y), done: (g) => g.world.clueFound },
      { at: at(46, 4), done: (g) => g.player.gear.rope === true },
      { at: at(14, 14), done: (g) => g.player.gear.torch === true },
      { at: at(34, 14), done: (g) => g.player.gear.pick === true },
    ], 400);
    // Walk toward the nearest wolf until it demands a choice (standing beside it opens one).
    for (let i = 0; i < 200 && !game.encounter && !game.over; i += 1) {
      const wolf = game.world.enemies.find((e) => e.kind === 'wolf');
      if (!wolf) break;
      // The closest walkable tile beside the wolf.
      let best = null;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = wolf.x + dx, ny = wolf.y + dy;
        if (!walkable(game.world, game.player, nx, ny) || enemyAt(game.world, nx, ny)) continue;
        const d = Math.abs(nx - game.player.x) + Math.abs(ny - game.player.y);
        if (!best || d < best.d) best = { x: nx, y: ny, d };
      }
      if (!best) break;
      if (game.player.x === best.x && game.player.y === best.y) break;
      if (!stepToward(game, best.x, best.y)) break;
    }
    return { game, screen: game.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'return') {
    drive(game, [
      { at: at(w.clue.x, w.clue.y), done: (g) => g.world.clueFound },
      { at: at(25, 6), done: (g) => (g.player.gear.rations ?? 0) >= 3 },
      { at: at(46, 4), done: (g) => g.player.gear.rope === true },
      { at: at(34, 14), done: (g) => g.player.gear.pick === true },
      { at: at(w.relic.x, w.relic.y), done: (g) => g.world.relicTaken },
    ], 800);
    // A few steps home through the changed pass.
    for (let i = 0; i < 12 && !game.over; i += 1) {
      if (game.encounter) { settleEncounter(game); continue; }
      if (!stepToward(game, 50, 22)) break;
    }
    return { game, screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    drive(game, [
      { at: at(w.clue.x, w.clue.y), done: (g) => g.world.clueFound },
      { at: at(25, 6), done: (g) => (g.player.gear.rations ?? 0) >= 3 },
      { at: at(46, 4), done: (g) => g.player.gear.rope === true },
      { at: at(34, 14), done: (g) => g.player.gear.pick === true },
      { at: at(w.relic.x, w.relic.y), done: (g) => g.world.relicTaken },
      { at: at(w.shrine.x, w.shrine.y), done: (g) => g.over },
    ], 1200);
    return { game, screen: game.over ? SCREEN_WON : SCREEN_PLAY };
  }
  // cover (default): the clue read, the rope in hand, the trail ahead.
  drive(game, [
    { at: at(w.clue.x, w.clue.y), done: (g) => g.world.clueFound },
    { at: at(46, 4), done: (g) => g.player.gear.rope === true },
  ], 300);
  return { game, screen: SCREEN_PLAY };
}
