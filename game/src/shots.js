// The four staged screenshot scenes behind ?shot=start|play|build|fall&seed=N. Each one resets the
// same seeded world and plays the real rules forward: a seed is mid-growth, a real vine bridge has
// been grown block by block, and the fall scene is the real game-over state. It also positions the
// camera and returns the block the aim outline should wrap.
import { CRYSTAL, GLOWCAP, MOSS, STEP, VINE } from './config.js';
import { MODE_OVER, MODE_PLAY, MODE_TITLE } from './game.js';

/** Advance real play for `seconds` at the fixed step. */
function advance(game, seconds) {
  for (let t = 0; t < seconds; t += STEP) game.step(STEP, { forward: 0, strafe: 0, jump: false, sprint: false });
}

function lookFrom(renderer, eye, target) {
  renderer.camera.position.set(eye.x, eye.y, eye.z);
  renderer.camera.lookAt(target.x, target.y, target.z);
}

/** A mossy, open surface cell in front of the spawn, kept clear of trees. */
function frontCell(world, candidates = [[0, -2], [0, -3], [-1, -3], [1, -3], [0, -4]]) {
  for (const [x, z] of candidates) {
    const top = world.topAt(x, z);
    if (top < 0) continue;
    if (world.get(x, top, z) !== MOSS) continue;
    if (world.get(x, top + 1, z) !== 0) continue;
    return { x, y: top, z };
  }
  return null;
}

/** The west lip of Homecloud's chasm: the last solid column before the drop. */
function bridgeEdge(world) {
  for (let x = 2; x < 14; x += 1) {
    const top = world.topAt(x, 0);
    if (top < 0 || world.get(x, top, 0) !== MOSS) continue;
    const clear = [1, 2, 3, 4, 5].every((d) => world.get(x + d, top + 1, 0) === 0);
    if (clear) return { x, top };
  }
  return { x: 7, top: world.topAt(7, 0) };
}

/**
 * Set the game and camera to one scene. Returns the aimed block for the outline, or null. `start`
 * leaves the title screen up; `fall` leaves the real game-over screen up.
 */
export function stageShot(name, game, renderer) {
  const { world } = game;
  game.reset();

  if (name === 'start' || !['play', 'build', 'fall'].includes(name)) {
    game.run.mode = MODE_TITLE;
    lookFrom(renderer, { x: 30, y: 52, z: 39 }, { x: 0, y: 39, z: -3 });
    return null;
  }

  if (name === 'play') {
    game.run.mode = MODE_PLAY;
    game.run.slot = 3;
    const cell = frontCell(world);
    let aimed = null;
    if (cell) {
      game.plantCell(cell.x, cell.y + 1, cell.z, GLOWCAP, { x: 0, z: -1 });
      advance(game, 1.05);
      // A second, younger crystal seed beside it makes the growth at two stages read at once.
      const side = frontCell(world, [[-1, -3], [1, -3], [-1, -4]]);
      if (side) game.plantCell(side.x, side.y + 1, side.z, CRYSTAL, { x: 0, z: -1 });
      advance(game, 0.4);
      game.message('The Glowcap seed is growing');
      game.player.pos.x = 0.5;
      game.player.pos.z = 0.5;
      game.player.pos.y = world.state.spawn.y;
      game.player.look.yaw = 0;
      game.player.look.pitch = -0.42;
      aimed = { x: cell.x, y: cell.y, z: cell.z, normal: { x: 0, y: 1, z: 0 } };
    }
    const eye = game.player.eye();
    const dir = game.player.direction();
    lookFrom(renderer, eye, { x: eye.x + dir.x * 8, y: eye.y + dir.y * 8, z: eye.z + dir.z * 8 });
    return aimed;
  }

  if (name === 'build') {
    game.run.mode = MODE_PLAY;
    game.run.slot = 5;
    const edge = bridgeEdge(world);
    const bridgeY = edge.top + 1;
    const planted = game.plantCell(edge.x, bridgeY, 0, VINE, { x: 1, z: 0 });
    advance(game, 7.2);
    game.run.seeds = 27;
    game.message(planted ? 'Vine bridge grown — walk it' : 'The vine bridge is holding');
    const standX = edge.x - 2.6;
    const standY = edge.top + 1.02;
    game.player.pos.x = standX;
    game.player.pos.y = standY;
    game.player.pos.z = 0.5;
    game.player.look.yaw = -Math.PI / 2;
    game.player.look.pitch = -0.24;
    lookFrom(renderer, { x: edge.x - 3, y: bridgeY + 9, z: 21 }, { x: edge.x + 8, y: bridgeY - 1.5, z: 0 });
    return { x: edge.x, y: bridgeY, z: 0, normal: { x: 1, y: 0, z: 0 } };
  }

  // fall: the real game-over state, with the camera below the islands looking back up.
  game.run.mode = MODE_OVER;
  game.run.lives = 0;
  game.run.shards = 2;
  game.run.time = 74;
  game.run.seeds = 9;
  game.run.overReason = 'The clouds took you.';
  lookFrom(renderer, { x: 34, y: 20, z: 27 }, { x: 0, y: 42, z: -4 });
  return null;
}
