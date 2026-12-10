// creatures.js — what lives on the pass, and how it moves after every player turn.
// Wolves hunt when close and howl when they smell the player; crows drift; goats wander.
// The Grey Maw waits at the Summit until the seed's beast quest calls for it.

import { ENEMY } from './config.js';
import { tileAt, regionAt, walkable } from './world.js';
import { T } from './config.js';

/** Is an enemy on this tile? */
export function enemyAt(world, x, y) {
  return world.enemies.find((e) => e.x === x && e.y === y) ?? null;
}

/** Is the tile free of creatures (for the player to step onto)? */
export function creatureFree(world, x, y) {
  return enemyAt(world, x, y) === null;
}

function stepToward(world, e, tx, ty) {
  const dx = Math.sign(tx - e.x);
  const dy = Math.sign(ty - e.y);
  // Only the ways that close the gap; when both are blocked the creature holds its ground
  // (a wolf beside the player stays beside the player — it does not wander off).
  const tries = [];
  if (dx !== 0 && dy !== 0) {
    if (Math.abs(tx - e.x) >= Math.abs(ty - e.y)) tries.push([dx, 0], [0, dy]);
    else tries.push([0, dy], [dx, 0]);
  } else if (dx !== 0) {
    tries.push([dx, 0]);
  } else if (dy !== 0) {
    tries.push([0, dy]);
  }
  for (const [sx, sy] of tries) {
    const nx = e.x + sx, ny = e.y + sy;
    if (nx === tx && ny === ty) continue;
    const t = tileAt(world, nx, ny);
    if (t === T.WALL || t === T.STREAM || t === T.TREE || t === T.ROCKFALL) continue;
    if (enemyAt(world, nx, ny)) continue;
    e.x = nx; e.y = ny;
    return;
  }
}

/**
 * Move every creature one step after the player's turn. Returns log lines.
 * Wolves within 6 tiles hunt the player; adjacent wolves bite (handled by main.js).
 * Crows drift one tile at random; goats wander two tiles away from the player.
 */
export function stepCreatures(world, player, random) {
  const lines = [];
  for (const e of world.enemies) {
    // A wolf driven off or slipped away from rests a few turns before hunting again.
    if ((e.calm ?? 0) > 0) { e.calm -= 1; continue; }
    const dist = Math.abs(e.x - player.x) + Math.abs(e.y - player.y);
    if (e.kind === 'wolf') {
      if (dist <= 6) stepToward(world, e, player.x, player.y);
      else if (random.chance(0.5)) stepToward(world, e, e.x + random.int(-2, 3), e.y + random.int(-2, 3));
    } else if (e.kind === 'crow') {
      if (random.chance(0.6)) {
        const nx = e.x + random.int(-1, 2), ny = e.y + random.int(-1, 2);
        const t = tileAt(world, nx, ny);
        if ((t === T.FLOOR || t === T.SCREE) && !enemyAt(world, nx, ny) && !(nx === player.x && ny === player.y)) { e.x = nx; e.y = ny; }
      }
    } else if (e.kind === 'goat') {
      if (dist <= 3) stepToward(world, e, e.x + Math.sign(e.x - player.x) * 2, e.y + Math.sign(e.y - player.y) * 2);
      else if (random.chance(0.3)) stepToward(world, e, e.x + random.int(-1, 2), e.y + random.int(-1, 2));
    }
    // The Grey Maw never leaves the Summit.
  }
  return lines;
}

/** Is this region dark (the Dark Hollow and the Crevasse at night of the soul)? */
export function isDarkRegion(world, x, y) {
  const r = regionAt(x, y);
  return r === 7 || r === 8;
}

/** A short name for an enemy, for the log and the encounter card. */
export function enemyName(e) {
  return ENEMY[e.kind].name;
}
