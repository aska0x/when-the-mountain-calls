// player.js — the one @ adventurer: where they stand, what they carry, what they have done.
// Movement is one keyboard turn at a time; every step costs food, and the dark costs nerve.

import { PLAYER } from './config.js';

export function createPlayer(x, y) {
  return {
    x, y, hp: PLAYER.hp, maxHp: PLAYER.hp,
    food: PLAYER.food, torchLit: false, torchFuel: PLAYER.torchFuel,
    gear: { rations: 1 },
    turns: 0, kills: 0, regionsVisited: [1], foesFaced: 0,
    prevX: x, prevY: y,
  };
}

/** Note a region as visited (kept in first-seen order for the end screen). */
export function visitRegion(player, region) {
  if (!player.regionsVisited.includes(region)) player.regionsVisited.push(region);
}

/** One turn of hunger: food falls every other step, and an empty belly costs blood. */
export function tickHunger(player, log) {
  if (player.turns % 2 === 0) player.food = Math.max(0, player.food - 1);
  if (player.torchLit) player.torchFuel = Math.max(0, player.torchFuel - 1);
  if (player.torchLit && player.torchFuel === 0) {
    player.torchLit = false;
    log('Your torch gutters out.');
  }
  if (player.food === 0 && player.turns % 5 === 0) {
    player.hp = Math.max(0, player.hp - 1);
    log('Hunger gnaws at you. (-1 HP)');
  }
}

/** Eat one ration: +40 food. Returns false when there is none. */
export function eatRation(player) {
  if ((player.gear.rations ?? 0) <= 0) return false;
  player.gear.rations -= 1;
  player.food = Math.min(100, player.food + 40);
  return true;
}

/** Light or douse the torch (needs the torch, and fuel while lit). */
export function toggleTorch(player) {
  if (player.gear.torch !== true) return 'You carry no torch.';
  if (player.torchLit) { player.torchLit = false; return 'You douse the torch.'; }
  if (player.torchFuel <= 0) return 'Your torch has no fuel left.';
  player.torchLit = true;
  return 'You light the torch. The dark pulls back.';
}
