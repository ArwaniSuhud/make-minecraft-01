// Boot and the one loop: build the seeded sky, wire the title and buttons, read input every frame,
// advance play in fixed 1/60 s steps and paint. ?seed=N fixes the world; ?shot=start|play|build|fall
// stages one screenshot scene, paints it, and sets window.__shotReady.
import { PLAYER, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createGame, MODE_OVER, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { createAudio } from './audio.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { raycastVoxel } from './raycast.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const audio = createAudio();
const game = createGame(seed, audio);
const hud = createHud();
const renderer = createRenderer(canvas);
if (params.get('debug') === '1') window.__skyroot = { game, renderer, hud };

/** Paint a staged scene twice, then tell the screenshot tool it is ready. */
function runShot(name) {
  stageShot(name, game, renderer);
  hud.setPaused(false);
  hud.update(game);
  let painted = 0;
  function paint() {
    renderer.draw(game, 2.8, { manual: true, target: null, tool: name === 'play' });
    hud.update(game);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else setTimeout(() => hud.showShotReady(), 120);
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (locked) => {
    if (game.run.mode === MODE_PLAY) hud.setPaused(!locked);
  });
  const playButton = document.getElementById('play-button');
  const againButton = document.getElementById('play-again-button');
  const resume = document.getElementById('resume');

  const begin = () => {
    audio.wake();
    game.start();
    hud.setPaused(false);
    input.requestLock();
  };
  playButton.addEventListener('click', begin);
  againButton.addEventListener('click', begin);
  resume.addEventListener('click', () => input.requestLock());
  window.addEventListener('pointerdown', () => audio.wake(), { passive: true });

  let last = performance.now();
  let accumulator = 0;
  let time = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    time += dt;
    const controls = input.take();
    const { run, player, world } = game;

    if (run.mode === MODE_PLAY) {
      if (input.isLocked()) {
        player.look.yaw -= controls.lookX * 0.0022;
        player.look.pitch = Math.max(-1.52, Math.min(1.52, player.look.pitch - controls.lookY * 0.0022));
      }
      if (controls.restart) {
        game.restart();
        hud.setPaused(false);
        input.requestLock();
      }
      if (controls.slot >= 0) game.setSlot(controls.slot);

      if (!hud.isPaused()) {
        const eye = player.eye();
        const direction = player.direction();
        const target = raycastVoxel(world, eye, direction, PLAYER.reach);
        if (controls.plant) game.plantSeed(target, run.slot);
        if (controls.dig) game.breakBlock(target);
        if (controls.place) game.placeBlock(target, run.slot);

        accumulator += dt;
        let guard = 0;
        while (accumulator >= STEP && guard < 6) {
          game.step(STEP, { forward: controls.forward, strafe: controls.strafe, jump: controls.jump, sprint: controls.sprint });
          accumulator -= STEP;
          guard += 1;
        }
        renderer.draw(game, time, { target: run.mode === MODE_PLAY ? target : null });
      } else {
        renderer.draw(game, time, {});
      }
    } else {
      if (controls.restart && (run.mode === MODE_OVER || run.mode === MODE_WON)) {
        game.restart();
        hud.setPaused(false);
        input.requestLock();
      }
      if (run.mode === MODE_TITLE) accumulator = 0;
      renderer.draw(game, time, {});
    }
    hud.update(game);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// Keep the canvas at its authored aspect even when the window is resized.
window.addEventListener('resize', () => {
  const ratio = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.max(1, Math.floor(VIEW.width * ratio))}px`;
  canvas.style.height = `${Math.max(1, Math.floor(VIEW.height * ratio))}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - VIEW.width * ratio) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - VIEW.height * ratio) / 2)}px`;
  canvas.style.right = 'auto';
  canvas.style.bottom = 'auto';
});
