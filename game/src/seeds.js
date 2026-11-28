// Seeds that grow into blocks: the twist. A planted seed keeps a little timer, shows a sprout, and
// when it matures it writes its block into the world. A vine seed lays a walkable bridge outward,
// one block at a time, along the direction the planter faced.
import { AIR, SEEDS, VINE } from './config.js';

export function createGrowth(world, audio) {
  const list = [];
  let nextId = 1;

  /**
   * Plant a seed in the empty cell (x, y, z). For a vine the first block appears at once and the
   * rest follow; for glowcap and crystal nothing appears until the seed matures.
   */
  function plant(type, x, y, z, dir) {
    const info = SEEDS[type];
    if (!info || world.get(x, y, z) !== AIR) return null;
    const seed = {
      id: nextId++,
      type,
      x,
      y,
      z,
      dir: dir || { x: 1, z: 0 },
      elapsed: 0,
      progress: 0,
      placed: 0,
      nextAt: info.step || 0,
      done: false,
    };
    if (type === VINE) {
      if (!world.place(x, y, z, VINE)) return null;
      seed.placed = 1;
      seed.progress = 1 / info.length;
    }
    list.push(seed);
    if (audio) audio.plant();
    return seed;
  }

  /** Advance every growing seed; write the blocks whose time has come. */
  function update(dt) {
    for (const seed of list) {
      if (seed.done) continue;
      seed.elapsed += dt;
      const info = SEEDS[seed.type];
      if (seed.type === VINE) {
        while (!seed.done && seed.placed < info.length && seed.elapsed >= seed.nextAt) {
          const x = seed.x + seed.dir.x * seed.placed;
          const z = seed.z + seed.dir.z * seed.placed;
          if (world.get(x, seed.y, z) !== AIR || !world.place(x, seed.y, z, VINE)) {
            seed.done = true;
            break;
          }
          seed.placed += 1;
          seed.nextAt += info.step;
        }
        seed.progress = Math.min(1, seed.placed / info.length);
        if (seed.placed >= info.length) seed.done = true;
      } else {
        seed.progress = Math.min(1, seed.elapsed / info.grow);
        if (seed.progress >= 1) {
          if (world.get(seed.x, seed.y, seed.z) === AIR) world.place(seed.x, seed.y, seed.z, info.block);
          seed.done = true;
          if (audio) audio.grow();
        }
      }
    }
    for (let i = list.length - 1; i >= 0; i -= 1) if (list[i].done) list.splice(i, 1);
  }

  function clear() {
    list.length = 0;
  }

  return { list, plant, update, clear };
}
