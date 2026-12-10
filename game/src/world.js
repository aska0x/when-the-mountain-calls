// world.js — builds the seeded mountain pass: nine connected regions, the quest, the true clue,
// the gear caches, the gates (rockfall, crevasse, dark hollow) and the changed pass on the way back.
// One seed builds one pass, always the same pass.

import { COLS, ROWS, REGION_COLS, REGION_ROWS, REGION_W, REGION_H, T, QUESTS } from './config.js';
import { questIndexFor } from './random.js';
import { makeCache } from './items.js';

/** Region number (1..9) of a tile. */
export function regionAt(x, y) {
  const rx = Math.min(REGION_COLS - 1, Math.max(0, Math.floor(x / REGION_W)));
  const ry = Math.min(REGION_ROWS - 1, Math.max(0, Math.floor(y / REGION_H)));
  return ry * REGION_COLS + rx + 1;
}

/** Centre tile of a region (1..9). */
export function regionCentre(n) {
  const rx = (n - 1) % REGION_COLS;
  const ry = Math.floor((n - 1) / REGION_COLS);
  return { x: rx * REGION_W + Math.floor(REGION_W / 2), y: ry * REGION_H + Math.floor(REGION_H / 2) };
}

/** The pass's gaps: where corridors pierce the ridge walls between regions. */
const GAPS = [
  // [regionA, regionB, x, y] — the tile that joins them.
  [1, 2, 20, 5], [2, 3, 40, 5],
  [4, 5, 20, 15], [5, 6, 40, 15],
  [7, 8, 20, 25], [8, 9, 40, 25],
  [1, 4, 10, 10], [2, 5, 30, 10], [3, 6, 50, 10],
  [4, 7, 10, 20], [5, 8, 30, 20], [6, 9, 50, 20],
];

export function createWorld(random, seed) {
  const quest = QUESTS[questIndexFor(seed)];
  const grid = [];
  for (let y = 0; y < ROWS; y += 1) {
    const row = [];
    for (let x = 0; x < COLS; x += 1) row.push(T.FLOOR);
    grid.push(row);
  }
  // Outer rim: the mountain itself.
  for (let x = 0; x < COLS; x += 1) { grid[0][x] = T.WALL; grid[ROWS - 1][x] = T.WALL; }
  for (let y = 0; y < ROWS; y += 1) { grid[y][0] = T.WALL; grid[y][COLS - 1] = T.WALL; }
  // Ridge walls between regions, pierced only at the gaps.
  const gapSet = new Set(GAPS.map((g) => `${g[2]},${g[3]}`));
  for (let x = 1; x < COLS - 1; x += 1) {
    for (const y of [REGION_H, REGION_H * 2]) {
      if (!gapSet.has(`${x},${y}`)) grid[y][x] = T.WALL;
    }
  }
  for (let y = 1; y < ROWS - 1; y += 1) {
    for (const x of [REGION_W, REGION_W * 2]) {
      if (!gapSet.has(`${x},${y}`)) grid[y][x] = T.WALL;
    }
  }
  // Scatter: pines, scree and boulders — decoration that never seals a region.
  for (let i = 0; i < 90; i += 1) {
    const x = random.int(2, COLS - 2);
    const y = random.int(2, ROWS - 2);
    if (grid[y][x] !== T.FLOOR) continue;
    if (gapSet.has(`${x},${y}`)) continue;
    const r = random.next();
    grid[y][x] = r < 0.55 ? T.TREE : r < 0.8 ? T.SCREE : T.WALL;
  }
  // A stream cuts region 4 and 5, crossed by one plank bridge.
  for (let y = 11; y <= 19; y += 1) {
    if (grid[y][7] === T.FLOOR) grid[y][7] = T.STREAM;
  }
  grid[15][7] = T.BRIDGE;

  // --- The gates (gear opens the way) ---
  // Rockfall seals the 3 -> 6 pass until a pick clears it.
  grid[10][50] = T.ROCKFALL;
  // The crevasse seals the 8 -> 9 pass: the gap tile itself is a rope bridge,
  // crossed only with a rope.
  grid[25][40] = T.BRIDGE;

  // --- Quest furniture ---
  const shrine = { x: 4, y: 4 }; // Pine Gate shrine: where the run ends.
  grid[shrine.y][shrine.x] = T.SHRINE;
  const summitShrine = { x: 55, y: 25 };
  grid[summitShrine.y][summitShrine.x] = T.SHRINE;
  const clue = { x: 26, y: 4 }; // Old Cart Road: the true clue, carved in stone.
  grid[clue.y][clue.x] = T.CLUE;
  const relic = { x: 54, y: 24 }; // The Summit.
  grid[relic.y][relic.x] = T.RELIC;

  // --- Gear caches (the detours that make the route) ---
  const caches = [
    makeCache(46, 4, 'rope'),        // White Pine Stand
    makeCache(14, 14, 'torch'),      // Goat Trail
    makeCache(34, 14, 'pick'),       // The Scree Field
    makeCache(25, 6, 'rations', 2),  // Old Cart Road
    makeCache(46, 15, 'rations', 1), // The Wind Gap
    makeCache(46, 16, 'charm'),      // The Wind Gap
    makeCache(26, 24, 'charm'),      // The Crevasse
    makeCache(34, 25, 'charm'),      // The Crevasse
  ];
  for (const c of caches) grid[c.y][c.x] = T.CACHE;

  // --- Creatures, placed by the seed (never on a gap, a cache or a shrine) ---
  const enemies = [];
  const dens = [
    ['wolf', 4, 2], ['wolf', 5, 2], ['wolf', 6, 2], ['wolf', 8, 2],
    ['crow', 2, 1], ['crow', 3, 1], ['goat', 4, 1], ['goat', 7, 1],
  ];
  for (const [kind, region, count] of dens) {
    for (let i = 0; i < count; i += 1) {
      const c = regionCentre(region);
      const x = c.x + random.int(-6, 7);
      const y = c.y + random.int(-3, 4);
      if (grid[y] && grid[y][x] === T.FLOOR) enemies.push({ kind, x, y, hp: kind === 'wolf' ? 3 : kind === 'goat' ? 2 : 1 });
    }
  }
  // The Grey Maw dens at the Summit when the seed sets the beast quest.
  const maw = quest.id === 'beast' ? { kind: 'maw', x: 53, y: 26, hp: 9 } : null;
  if (maw) enemies.push(maw);

  return {
    seed, quest, grid, enemies, caches,
    shrine, summitShrine, clue, relic, maw,
    changed: false, weather: 'clear',
    clearedRock: new Set(),
    clueFound: false, relicTaken: false, curseBroken: false, beastDriven: false,
  };
}

/** Tile glyph at (x, y); out of bounds reads as wall. */
export function tileAt(world, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return T.WALL;
  return world.grid[y][x];
}

/** Can the player step onto this tile right now (gear gates included)? */
export function walkable(world, player, x, y) {
  const t = tileAt(world, x, y);
  if (t === T.WALL || t === T.STREAM) return false;
  if (t === T.TREE) return false;
  if (t === T.ROCKFALL) return world.clearedRock.has(`${x},${y}`);
  if (t === T.BRIDGE && x === 40 && y === 25) {
    // The crevasse bridge: only with a rope. The plank bridge over the stream needs none.
    return player.gear.rope === true;
  }
  return true;
}

/** What stops the player from stepping onto this tile: a short reason, or null. */
export function blockedReason(world, player, x, y) {
  const t = tileAt(world, x, y);
  if (t === T.ROCKFALL) return player.gear.pick === true ? 'clear it with your pick (walk into it)' : 'Rockfall blocks the pass. You need a pick.';
  if (t === T.BRIDGE && x === 40 && y === 25) return 'The crevasse bridge needs a rope.';
  if (t === T.STREAM) return 'The stream is too deep to wade. Use the plank bridge.';
  if (t === T.TREE) return 'A pine blocks the way.';
  if (t === T.WALL) return 'The mountain wall blocks the way.';
  return null;
}

/** The pass changes behind the player once the quest is done: the way back is never the way in. */
export function changePass(world, random) {
  if (world.changed) return [];
  world.changed = true;
  world.weather = 'snow';
  const notes = ['The pass has changed behind you — snow closes the old trail.'];
  // Rockfall seals the 6 -> 9 pass the player just used.
  world.grid[20][50] = T.ROCKFALL;
  notes.push('Rockfall seals the Wind Gap pass.');
  // A side pass opens from the Summit down to the Wind Gap.
  world.grid[20][55] = T.FLOOR;
  notes.push('A side pass opens below the Summit.');
  // Two wolves move up to hunt the return road.
  const dens = [{ x: 32, y: 13 }, { x: 47, y: 17 }];
  for (const d of dens) {
    if (world.grid[d.y][d.x] === T.FLOOR) world.enemies.push({ kind: 'wolf', x: d.x, y: d.y, hp: 3 });
  }
  notes.push('Wolves prowl the return road.');
  return notes;
}
