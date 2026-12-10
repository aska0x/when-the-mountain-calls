// main.js — boot and the one loop: input is read every frame, and each action spends one
// keyboard turn (the world moves after the player). The game moves between four screens:
// title, play, game over and won.
//
// ?seed=N fixes the pass. ?shot=cover|encounter|return|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.

import { createGame, doMove, doWait, doChoice, doTorch, doEat } from './game.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_WON } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function announce(game) {
  const last = game.log[game.log.length - 1] ?? '';
  status.textContent = last;
}

function runShot(name) {
  const { game, screen } = stageShot(name, seed);
  let painted = 0;
  function paint() {
    renderer.draw(game, screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const game = createGame(seed);
  // Listen on the window, not the canvas: keys must work without a click first.
  const input = createInput(window);
  let screen = SCREEN_TITLE;

  function syncScreen() {
    if (game.screen === 'over') screen = SCREEN_OVER;
    else if (game.screen === 'won') screen = SCREEN_WON;
    else screen = SCREEN_PLAY;
  }

  function frame() {
    const action = input.take();
    if (action) {
      if (screen === SCREEN_TITLE) {
        if (action.type === 'confirm') { game.screen = 'play'; syncScreen(); }
      } else if (screen === SCREEN_OVER || screen === SCREEN_WON) {
        if (action.type === 'restart' || action.type === 'confirm') {
          const fresh = createGame(seed);
          Object.assign(game, fresh);
          game.screen = 'play';
          syncScreen();
        }
      } else if (game.encounter) {
        if (action.type === 'choice') doChoice(game, action.key);
      } else if (action.type === 'move') {
        doMove(game, action.dx, action.dy);
      } else if (action.type === 'wait') {
        doWait(game);
      } else if (action.type === 'torch') {
        doTorch(game);
      } else if (action.type === 'eat') {
        doEat(game);
      } else if (action.type === 'help') {
        game.help = !game.help;
      }
      syncScreen();
      announce(game);
    }
    renderer.draw(game, screen);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
