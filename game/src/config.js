// config.js — every tuning number, name and colour of When the Mountain Calls in one place.
// The play area is a fixed 1280x720 logical canvas; the renderer scales it to the window, so no
// rule below depends on the screen size. The map is a 60x30 ASCII grid; the right panel is 272 px.

export const COLS = 60;
export const ROWS = 30;
export const TILE = 16;
export const MAP_X = 16;
export const MAP_Y = 64;
export const PANEL_X = 992;
export const PANEL_W = 272;
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// The pass is a 3x3 grid of regions; region number = row * 3 + col + 1 (1..9).
export const REGION_COLS = 3;
export const REGION_ROWS = 3;
export const REGION_W = Math.floor(COLS / REGION_COLS); // 20
export const REGION_H = Math.floor(ROWS / REGION_ROWS); // 10

export const REGION_NAMES = [
  '1 · Pine Gate', '2 · Old Cart Road', '3 · White Pine Stand',
  '4 · Goat Trail', '5 · The Scree Field', '6 · The Wind Gap',
  '7 · The Dark Hollow', '8 · The Crevasse', '9 · The Summit',
];

// Terrain glyphs (all plain ASCII).
export const T = {
  WALL: '#', FLOOR: '.', TREE: '^', SCREE: ',', STREAM: '~', BRIDGE: '=',
  ROCKFALL: 'O', SHRINE: '+', CLUE: '!', CACHE: '$', RELIC: '*', BEAST: 'M',
};

// One quest per seed: seed % 3 picks it. The clue is always true and always names the gear.
export const QUESTS = [
  {
    id: 'relic',
    name: 'Recover the Ember Relic',
    short: 'RELIC',
    clue: 'The Ember Relic sleeps past the white pine, beyond the rockfall. Bring a pick.',
    goal: 'Take the Ember Relic at the Summit, then bring it back to the Pine Gate shrine.',
    targetRegion: 9,
  },
  {
    id: 'curse',
    name: 'Break the Hollow Curse',
    short: 'CURSE',
    clue: 'Three charm-stones wake the shrine. The curse breaks where the wind dies — the Summit.',
    goal: 'Gather 3 charm-stones, break the curse at the Summit shrine, then return to Pine Gate.',
    targetRegion: 9,
  },
  {
    id: 'beast',
    name: 'Drive out the Grey Maw',
    short: 'BEAST',
    clue: 'The Grey Maw dens at the Summit. It fears fire and iron — bring a torch and a pick.',
    goal: 'Drive the Grey Maw from the Summit, then return to Pine Gate alive.',
    targetRegion: 9,
  },
];

export const PLAYER = { hp: 20, food: 100, torchFuel: 120 };

// Gear: what it is, where it is found, what it unlocks.
export const GEAR = {
  torch: { name: 'Torch', glyph: 't', desc: 'Light. +30% sneak, +15% fight, wolves keep their distance.' },
  rope: { name: 'Rope', glyph: 'r', desc: 'Cross the crevasse to the Summit.' },
  pick: { name: 'Pick', glyph: 'p', desc: 'Clear rockfall blocking the pass.' },
  rations: { name: 'Rations', glyph: 'f', desc: 'Eat to restore food. Lure wolves away.' },
  charm: { name: 'Charm-stone', glyph: 'c', desc: 'One of three stones that wake the shrine.' },
};

export const ENEMY = {
  wolf: { glyph: 'w', name: 'Wolf', hp: 3, color: '#e5534b' },
  crow: { glyph: 'c', name: 'Crow', hp: 1, color: '#9aa5b1' },
  goat: { glyph: 'G', name: 'Wild Goat', hp: 2, color: '#d8c49a' },
  maw: { glyph: 'M', name: 'The Grey Maw', hp: 9, color: '#c678dd' },
};

export const PALETTE = {
  bg: '#0d1117', panel: '#161b22', panelEdge: '#30363d', text: '#e6edf3',
  muted: '#8b949e', dim: '#6e7681', gold: '#e3b341', green: '#3fb950',
  red: '#f85149', orange: '#d29922', blue: '#58a6ff', purple: '#bc8cff',
  wall: '#8b7d6b', floor: '#9da7b3', tree: '#3fb950', water: '#58a6ff',
  player: '#ffd60a', wolf: '#f85149', crow: '#9aa5b1', goat: '#d8c49a',
  maw: '#c678dd', relic: '#ffd60a', shrine: '#e3b341', clue: '#58a6ff',
  cache: '#3fb950', rockfall: '#d29922', bridge: '#c9a227', snow: '#c9d1d9',
};

export const FONT = '"IBM Plex Mono", "JetBrains Mono", Menlo, Consolas, monospace';
export const BEST_KEY = 'mountain-calls.best-turns';
