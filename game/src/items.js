// items.js — the gear of the pass: what each piece is, what it unlocks, and what it costs.
// Gear is the game's decision-maker: it gates the rockfall, the crevasse and the dark hollow,
// and it rewrites the odds on every encounter card (see encounter.js).

import { GEAR } from './config.js';

/** A cache on the ground: { x, y, gear, amount, taken }. */
export function makeCache(x, y, gear, amount = 1) {
  return { x, y, gear, amount, taken: false };
}

/** Human line for a piece of gear, as the log prints it. */
export function gearLine(gear, amount = 1) {
  const def = GEAR[gear];
  if (!def) return gear;
  return amount > 1 ? `${amount}x ${def.name}` : def.name;
}

/** Does the player carry this gear (rations and charm-stones count by amount)? */
export function hasGear(player, gear) {
  if (gear === 'rations' || gear === 'charm') return (player.gear[gear] ?? 0) > 0;
  return player.gear[gear] === true;
}

/** Take gear into the player's pack. Returns the log line. */
export function takeGear(player, gear, amount = 1) {
  if (gear === 'rations' || gear === 'charm') {
    player.gear[gear] = (player.gear[gear] ?? 0) + amount;
  } else {
    player.gear[gear] = true;
  }
  return `Picked up ${gearLine(gear, amount)} — ${GEAR[gear].desc}`;
}

/** Spend one ration (eating or luring). Returns false when there is none. */
export function spendRation(player) {
  if ((player.gear.rations ?? 0) <= 0) return false;
  player.gear.rations -= 1;
  return true;
}
