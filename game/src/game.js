// The rules of a SKYROOT run: one seeded sky, one walker, three lives and six shards. It owns the
// mode (title, play, won, over), the hotbar and pockets, breaking, placing and planting, shard
// pickup, falling out of the sky and every message the HUD shows.
import {
  AIR,
  BLOCKS,
  CLOUDLEAF,
  CLOUDSTONE,
  CLOUD_Y,
  CRYSTAL,
  FALL_Y,
  GLOWCAP,
  HOTBAR,
  LIVES,
  MOSS,
  PLAYER,
  SEEDS,
  SHARD_TOTAL,
  SKYWOOD,
  START_BLOCKS,
  START_SEEDS,
  STEP,
  VINE,
} from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createGrowth } from './seeds.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_WON = 'won';
export const MODE_OVER = 'over';

const MESSAGE_TIME = 2.8;

export function createGame(seed, audio) {
  const world = createWorld();
  world.generate(seed);
  const player = createPlayer(world);
  const growth = createGrowth(world, audio);
  const baseSeed = seed | 0;
  const camera = { x: 0, y: 0, z: 0 };
  const run = {
    mode: MODE_TITLE,
    time: 0,
    shards: 0,
    lives: LIVES,
    seeds: START_SEEDS,
    slot: 0,
    carried: { ...START_BLOCKS },
    dug: 0,
    placed: 0,
    planted: 0,
    message: '',
    messageTime: 0,
    overReason: '',
    best: 0,
  };

  function message(text) {
    run.message = text;
    run.messageTime = MESSAGE_TIME;
  }

  function reset() {
    world.generate(baseSeed);
    growth.clear();
    player.spawn();
    Object.assign(run, {
      time: 0,
      shards: 0,
      lives: LIVES,
      seeds: START_SEEDS,
      slot: 0,
      carried: { ...START_BLOCKS },
      dug: 0,
      placed: 0,
      planted: 0,
      message: '',
      messageTime: 0,
      overReason: '',
    });
    run.mode = MODE_PLAY;
  }

  function start() {
    reset();
    message('Plant a seed with E. Grow a bridge. Find the shards.');
  }

  function restart() {
    reset();
    message('A fresh sky. Six shards are waiting.');
  }

  /** A shard is picked up by walking through it. */
  function collectShards() {
    const cx = player.pos.x;
    const cy = player.pos.y + PLAYER.height * 0.5;
    const cz = player.pos.z;
    for (const shard of world.state.shards) {
      if (shard.taken) continue;
      if (Math.hypot(shard.x - cx, shard.y - cy, shard.z - cz) > 1.75) continue;
      shard.taken = true;
      run.shards += 1;
      if (audio) audio.pickup();
      message(run.shards >= SHARD_TOTAL ? 'The last shard! The sky is yours.' : `Sky Shard ${run.shards} of ${SHARD_TOTAL}`);
      if (run.shards >= SHARD_TOTAL) {
        run.mode = MODE_WON;
        if (audio) audio.win();
      }
    }
  }

  function fall() {
    run.lives -= 1;
    if (audio) audio.fall();
    if (run.lives <= 0) {
      run.lives = 0;
      run.mode = MODE_OVER;
      run.overReason = 'The clouds took you.';
      if (audio) audio.over();
      return;
    }
    player.spawn();
    message(`You fell through the clouds. ${run.lives} ${run.lives === 1 ? 'life' : 'lives'} left.`);
  }

  /** One fixed step of play: grow, walk, fall, collect. */
  function step(dt, controls = {}) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    if (run.messageTime > 0) run.messageTime = Math.max(0, run.messageTime - dt);
    growth.update(dt);
    player.update(dt, controls);
    if (player.pos.y < FALL_Y) {
      fall();
      return;
    }
    collectShards();
  }

  function breakBlock(target) {
    if (run.mode !== MODE_PLAY || !target) return AIR;
    const id = world.dig(target.x, target.y, target.z);
    if (id === AIR) return AIR;
    run.dug += 1;
    if (id === GLOWCAP || id === CRYSTAL || id === VINE) {
      run.seeds += 1;
      message(`Recovered a ${BLOCKS[id].name} seed.`);
    } else {
      run.carried[id] = (run.carried[id] || 0) + 1;
      message(`Pocketed ${BLOCKS[id].name}.`);
    }
    if (audio) audio.breakBlock();
    return id;
  }

  function placeBlock(target, slot) {
    if (run.mode !== MODE_PLAY || !target) return false;
    const id = HOTBAR[slot];
    if (id === GLOWCAP || id === CRYSTAL || id === VINE) return false;
    if (!run.carried[id] || run.carried[id] <= 0) return false;
    const x = target.x + target.normal.x;
    const y = target.y + target.normal.y;
    const z = target.z + target.normal.z;
    if (world.get(x, y, z) !== AIR || player.inBlock(x, y, z)) return false;
    if (!world.place(x, y, z, id)) return false;
    run.carried[id] -= 1;
    run.placed += 1;
    if (audio) audio.placeBlock();
    return true;
  }

  function plantCell(x, y, z, type, dir, silent = false) {
    if (!SEEDS[type] || run.seeds < SEEDS[type].cost) return null;
    if (world.get(x, y, z) !== AIR) return null;
    if (!world.isSoil(x, y - 1, z)) return null;
    if (player.inBlock(x, y, z)) return null;
    const seed = growth.plant(type, x, y, z, dir);
    if (!seed) return null;
    run.seeds -= SEEDS[type].cost;
    run.planted += 1;
    if (!silent) message(`Planted a ${SEEDS[type].name.toLowerCase()}.`);
    return seed;
  }

  /** Plant the selected seed on the top face the player aims at. */
  function plantSeed(target, slot) {
    if (run.mode !== MODE_PLAY || !target) return null;
    const type = HOTBAR[slot];
    if (!SEEDS[type]) {
      message('Pick a seed slot (4, 5 or 6) to plant.');
      return null;
    }
    if (target.normal.y !== 1) {
      message('Seeds need the mossy top of an island.');
      return null;
    }
    const x = target.x + target.normal.x;
    const y = target.y + target.normal.y;
    const z = target.z + target.normal.z;
    return plantCell(x, y, z, type, player.facing());
  }

  /** A deterministic stage for a screenshot: plant at a known cell, no ray needed. */
  function stagePlant(x, y, z, type, dir) {
    return growth.plant(type, x, y, z, dir);
  }

  function setSlot(slot) {
    if (slot >= 0 && slot < HOTBAR.length) run.slot = slot;
  }

  function height() {
    return Math.round(player.pos.y - CLOUD_Y);
  }

  function blockName(id) {
    return BLOCKS[id]?.name ?? 'Air';
  }

  function tickClock(seconds) {
    run.time += seconds;
  }

  function advance(seconds) {
    for (let t = 0; t < seconds; t += STEP) step(STEP, { forward: 0, strafe: 0, jump: false, sprint: false });
  }

  return {
    world,
    player,
    growth,
    run,
    camera,
    reset,
    start,
    restart,
    step,
    breakBlock,
    placeBlock,
    plantSeed,
    plantCell,
    stagePlant,
    setSlot,
    height,
    blockName,
    message,
    tickClock,
    advance,
    baseSeed,
  };
}

export { CLOUDLEAF, CLOUDSTONE, CRYSTAL, GLOWCAP, MOSS, SKYWOOD, VINE };
