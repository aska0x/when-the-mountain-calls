// game.js — the game itself: one state object, one turn at a time.
// No canvas here, no keys here — just the rules: walk, gate, encounter, quest, return, death.
// main.js drives it from the keyboard; shots.js drives it from an autopilot; both play the
// same rules, so a screenshot is always a real game.

import { REGION_NAMES, T } from './config.js';
import { createRandom } from './random.js';
import { createWorld, tileAt, regionAt, walkable, blockedReason, changePass } from './world.js';
import { createPlayer, visitRegion, tickHunger, eatRation, toggleTorch } from './player.js';
import { enemyAt, stepCreatures, isDarkRegion } from './creatures.js';
import { takeGear, hasGear } from './items.js';
import { buildEncounter, resolveEncounter } from './encounter.js';

export function createGame(seed) {
  const random = createRandom(seed);
  const world = createWorld(random, seed);
  const player = createPlayer(5, 5);
  const game = {
    world, player, random,
    log: [
      'You stand at Pine Gate, where the trail begins.',
      `This seed's quest: ${world.quest.name}.`,
      'Find the carved stone on the Old Cart Road — its clue is true.',
    ],
    screen: 'title',
    encounter: null,
    help: false,
    outcome: '',
    over: false,
  };
  return game;
}

function addLog(game, line) {
  game.log.push(line);
  if (game.log.length > 60) game.log.splice(0, game.log.length - 60);
}

function questDone(game) {
  const w = game.world;
  if (w.quest.id === 'relic') return w.relicTaken;
  if (w.quest.id === 'curse') return w.curseBroken;
  return w.beastDriven;
}

function finishQuest(game, line) {
  const notes = changePass(game.world, game.random);
  addLog(game, line);
  for (const n of notes) addLog(game, n);
}

function checkWin(game) {
  const { world, player } = game;
  if (!questDone(game)) return;
  if (player.x === world.shrine.x && player.y === world.shrine.y) {
    game.screen = 'won';
    game.over = true;
    const q = world.quest;
    game.outcome = q.id === 'relic'
      ? 'The Ember Relic burns warm in your pack. You set it on the Pine Gate shrine — the mountain lets you go.'
      : q.id === 'curse'
        ? 'The Hollow Curse breaks like thin ice. The wind at Pine Gate smells of pine again.'
        : 'The Grey Maw is gone, and the pass is quiet. Pine Gate welcomes you home.';
  }
}

function checkDeath(game, cause) {
  if (game.player.hp > 0 || game.over) return;
  game.screen = 'over';
  game.over = true;
  game.outcome = `${cause} — the run ends on the pass, ${game.player.turns} turns in.`;
}

/** Open an encounter with an adjacent wolf or the Maw. */
function openEncounter(game, enemy) {
  game.encounter = enemy;
  game.player.foesFaced += 1;
  enemy.engaged = true;
}

/** After any turn, a wolf or Maw that has newly come adjacent demands a choice. */
function checkAdjacency(game) {
  if (game.encounter || game.over) return;
  for (const e of game.world.enemies) {
    if (e.kind !== 'wolf' && e.kind !== 'maw') continue;
    const d = Math.abs(e.x - game.player.x) + Math.abs(e.y - game.player.y);
    if (d === 1 && !e.engaged) { openEncounter(game, e); return; }
    if (d !== 1) e.engaged = false;
  }
}

function afterTurn(game) {
  const { world, player } = game;
  player.turns += 1;
  tickHunger(player, (l) => addLog(game, l));
  visitRegion(player, regionAt(player.x, player.y));
  stepCreatures(world, player, game.random);
  checkAdjacency(game);
  checkDeath(game, 'Your strength gives out on the cold stone');
}

/** Step onto the tile the player now stands on: caches, clue, relic, shrines. */
function arrive(game) {
  const { world, player } = game;
  // Gear cache.
  for (const c of world.caches) {
    if (!c.taken && c.x === player.x && c.y === player.y) {
      c.taken = true;
      world.grid[c.y][c.x] = T.FLOOR;
      addLog(game, takeGear(player, c.gear, c.amount));
    }
  }
  // The true clue.
  if (!world.clueFound && player.x === world.clue.x && player.y === world.clue.y) {
    world.clueFound = true;
    addLog(game, `Carved stone: "${world.quest.clue}"`);
  }
  // The relic.
  if (world.quest.id === 'relic' && !world.relicTaken && player.x === world.relic.x && player.y === world.relic.y) {
    world.relicTaken = true;
    world.grid[world.relic.y][world.relic.x] = T.FLOOR;
    finishQuest(game, 'You lift the Ember Relic. It burns warm — and the mountain answers.');
  }
  // The summit shrine breaks the curse (with three charm-stones).
  if (world.quest.id === 'curse' && !world.curseBroken && player.x === world.summitShrine.x && player.y === world.summitShrine.y) {
    if ((player.gear.charm ?? 0) >= 3) {
      world.curseBroken = true;
      finishQuest(game, 'Three charm-stones wake the shrine. The Hollow Curse breaks.');
    } else {
      addLog(game, `The shrine sleeps. It wants ${(3 - (player.gear.charm ?? 0))} more charm-stone(s).`);
    }
  }
  checkWin(game);
}

/** Try to walk one tile. Returns true when a turn was spent. */
export function doMove(game, dx, dy) {
  const { world, player } = game;
  if (game.over || game.encounter) return false;
  const nx = player.x + dx, ny = player.y + dy;
  const foe = enemyAt(world, nx, ny);
  if (foe) {
    if (foe.kind === 'wolf' || foe.kind === 'maw') { openEncounter(game, foe); return false; }
    // Crows and goats step aside when bumped.
    const sx = foe.x + Math.sign(foe.x - player.x) || 0;
    const sy = foe.y + Math.sign(foe.y - player.y) || 0;
    const t = tileAt(world, foe.x + sx, foe.y + sy);
    if ((t === T.FLOOR || t === T.SCREE) && !enemyAt(world, foe.x + sx, foe.y + sy)) {
      foe.x += sx; foe.y += sy;
      addLog(game, `The ${foe.kind === 'goat' ? 'wild goat' : 'crow'} steps aside.`);
    } else {
      addLog(game, `The ${foe.kind === 'goat' ? 'wild goat' : 'crow'} blocks the way.`);
      return false;
    }
  }
  const tile = tileAt(world, nx, ny);
  if (tile === T.ROCKFALL) {
    if (player.gear.pick === true && !world.clearedRock.has(`${nx},${ny}`)) {
      world.clearedRock.add(`${nx},${ny}`);
      world.grid[ny][nx] = T.FLOOR;
      addLog(game, 'Your pick rings on stone — the rockfall gives way.');
      afterTurn(game);
      return true;
    }
    if (!walkable(world, player, nx, ny)) { addLog(game, blockedReason(world, player, nx, ny)); return false; }
  }
  if (!walkable(world, player, nx, ny)) {
    const reason = blockedReason(world, player, nx, ny);
    if (reason) addLog(game, reason);
    return false;
  }
  player.prevX = player.x; player.prevY = player.y;
  player.x = nx; player.y = ny;
  arrive(game);
  if (game.over) return true;
  afterTurn(game);
  return true;
}

/** Wait one turn. */
export function doWait(game) {
  if (game.over || game.encounter) return false;
  addLog(game, 'You catch your breath and listen to the wind.');
  afterTurn(game);
  return true;
}

/** Resolve the open encounter with choice key '1'..'4'. */
export function doChoice(game, key) {
  const { world, player } = game;
  if (!game.encounter) return false;
  const enemy = game.encounter;
  const card = buildEncounter(world, player, enemy);
  const opt = card.options.find((o) => o.key === key);
  if (!opt || opt.disabled) { addLog(game, 'That choice is not open to you.'); return false; }
  const result = resolveEncounter(world, player, enemy, opt.id, game.random);
  for (const line of result.lines) addLog(game, line);
  if (result.outcome === 'retreated') {
    // Step up to two tiles directly away from the enemy.
    for (let step = 0; step < 2; step += 1) {
      const dx = Math.sign(player.x - enemy.x);
      const dy = Math.sign(player.y - enemy.y);
      const away = Math.abs(player.x - enemy.x) >= Math.abs(player.y - enemy.y)
        ? [[dx, 0], [0, dy], [0, -dy], [-dx, 0]]
        : [[0, dy], [dx, 0], [-dx, 0], [0, -dy]];
      let moved = false;
      for (const [sx, sy] of away) {
        const nx = player.x + sx, ny = player.y + sy;
        if (walkable(world, player, nx, ny) && !enemyAt(world, nx, ny)) { player.x = nx; player.y = ny; moved = true; break; }
      }
      if (!moved) break;
    }
  }
  game.encounter = null;
  if (game.over) return true;
  afterTurn(game);
  return true;
}

/** Torch toggle / eat, from the keyboard. */
export function doTorch(game) {
  if (game.over || game.encounter) return false;
  addLog(game, toggleTorch(game.player));
  return false; // No turn spent.
}

export function doEat(game) {
  if (game.over || game.encounter) return false;
  if (eatRation(game.player)) { addLog(game, 'You eat a ration. (+40 food)'); afterTurn(game); return true; }
  addLog(game, 'You carry no rations.');
  return false;
}
