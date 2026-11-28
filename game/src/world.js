// The voxel world: five seeded sky islands of cloudstone, moss and skywood, crystal caves carved
// through their sides, and the six shards waiting on the far islands. It owns the dense block grid,
// top-surface queries, shard positions and every edit the player or a growing seed makes.
import {
  AIR,
  CLOUDLEAF,
  CLOUDSTONE,
  CRYSTAL,
  GLOWCAP,
  ISLANDS,
  MOSS,
  SHARD_SPOTS,
  SKYWOOD,
  VINE,
  WORLD,
} from './config.js';
import { createRandom, hash3 } from './random.js';

export function createWorld() {
  const { minX, minZ, sizeX, sizeZ, minY, sizeY } = WORLD;
  const cells = new Uint8Array(sizeX * sizeZ * sizeY);
  const state = { seed: 0, shards: [], version: 0, spawn: { x: 0.5, y: 0, z: 0.5 } };

  const index = (x, y, z) => (y - minY) * sizeX * sizeZ + (z - minZ) * sizeX + (x - minX);
  const inside = (x, y, z) => x >= minX && y >= minY && z >= minZ && x < minX + sizeX && y < minY + sizeY && z < minZ + sizeZ;
  const get = (x, y, z) => (inside(x, y, z) ? cells[index(x, y, z)] : AIR);
  const solid = (x, y, z) => get(x, y, z) !== AIR;

  /** Write a block and note the change, so the renderer rebuilds its mesh on the next frame. */
  function set(x, y, z, id) {
    if (!inside(x, y, z)) return;
    cells[index(x, y, z)] = id;
    state.version += 1;
  }

  /** Put a block back without marking a change: generation only. */
  function put(x, y, z, id) {
    if (inside(x, y, z)) cells[index(x, y, z)] = id;
  }

  /** The highest solid block in a column, or minY - 1 for empty sky. */
  function topAt(x, z) {
    for (let y = minY + sizeY - 1; y >= minY; y -= 1) if (solid(x, y, z)) return y;
    return minY - 1;
  }

  /** Whether an island's ellipsoid holds a point, with a gently wobbling rim. */
  function inIsland(island, x, y, z) {
    const nx = (x + 0.5 - island.x) / island.rx;
    const ny = (y + 0.5 - island.y) / island.ry;
    const nz = (z + 0.5 - island.z) / island.rz;
    const rim =
      1 +
      0.16 * Math.sin(x * 0.51 + island.x * 0.3) +
      0.11 * Math.cos(z * 0.57 - island.z * 0.2) +
      0.07 * Math.sin(y * 0.83 + island.z * 0.4);
    return nx * nx + ny * ny + nz * nz <= rim;
  }

  function carve(cx, cy, cz, radius) {
    const r = Math.ceil(radius);
    for (let y = cy - r; y <= cy + r; y += 1) {
      for (let z = cz - r; z <= cz + r; z += 1) {
        for (let x = cx - r; x <= cx + r; x += 1) {
          const dx = x + 0.5 - cx;
          const dy = y + 0.5 - cy;
          const dz = z + 0.5 - cz;
          if (dx * dx + dy * dy + dz * dz <= radius * radius) put(x, y, z, AIR);
        }
      }
    }
  }

  /** Line the stone around a carved pocket with glowing crystal. */
  function seedCrystals(cx, cy, cz, radius) {
    const r = Math.ceil(radius) + 1;
    for (let y = cy - r; y <= cy + r; y += 1) {
      for (let z = cz - r; z <= cz + r; z += 1) {
        for (let x = cx - r; x <= cx + r; x += 1) {
          if (get(x, y, z) !== CLOUDSTONE) continue;
          const touchesAir =
            get(x + 1, y, z) === AIR || get(x - 1, y, z) === AIR || get(x, y + 1, z) === AIR ||
            get(x, y - 1, z) === AIR || get(x, y, z + 1) === AIR || get(x, y, z - 1) === AIR;
          if (touchesAir && hash3(x, y, z) < 0.24) put(x, y, z, CRYSTAL);
        }
      }
    }
  }

  /** Carve radial crystal caves into one island, each opening to the sky. */
  function carveCaves(island, random) {
    const caves = 2 + Math.floor(random() * 2);
    for (let c = 0; c < caves; c += 1) {
      const angle = random() * Math.PI * 2;
      const y = Math.round(island.y - 2 + random() * 4);
      const sx = island.x + Math.cos(angle) * island.rx * 1.08;
      const sz = island.z + Math.sin(angle) * island.rz * 1.08;
      const steps = Math.floor(6 + random() * 9);
      const dx = -Math.cos(angle);
      const dz = -Math.sin(angle);
      for (let step = 0; step < steps; step += 1) {
        const px = Math.round(sx + dx * step);
        const pz = Math.round(sz + dz * step);
        const radius = 1.5 + random() * 0.7;
        if (inIsland(island, px, y, pz) || step < 2) {
          carve(px, y, pz, radius);
          if (step % 3 === 0) seedCrystals(px, y, pz, radius);
        }
      }
    }
  }

  /**
   * Split Homecloud with a clean chasm from crown to cloud, so the first vine bridge has a real
   * gap to cross and the canyon walls show a few crystal veins.
   */
  function carveHomeChasm() {
    const home = ISLANDS[0];
    for (let z = -home.rz - 1; z <= home.rz + 1; z += 1) {
      for (let x = 8; x <= 13; x += 1) {
        for (let y = minY; y <= minY + sizeY - 1; y += 1) put(x, y, z, AIR);
      }
      for (const x of [7, 14]) {
        for (let y = home.y - 4; y <= home.y + home.ry; y += 1) {
          if (get(x, y, z) === CLOUDSTONE && hash3(x, y, z) < 0.12) put(x, y, z, CRYSTAL);
        }
        const top = topAt(x, z);
        if (top > minY && get(x, top, z) === CLOUDSTONE) put(x, top, z, MOSS);
      }
    }
  }

  /** A skywood tree with a cloudleaf crown, standing on the island's mossy crown. */
  function growTree(x, z, random) {
    const top = topAt(x, z);
    if (top < minY || get(x, top, z) !== MOSS) return;
    const height = 4 + Math.floor(random() * 3);
    for (let i = 1; i <= height; i += 1) put(x, top + i, z, SKYWOOD);
    const crownY = top + height;
    for (let dy = -1; dy <= 2; dy += 1) {
      for (let dz = -2; dz <= 2; dz += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          if (dx * dx + dz * dz + dy * dy * 1.7 > 6.2) continue;
          if (get(x + dx, crownY + dy, z + dz) === AIR) put(x + dx, crownY + dy, z + dz, CLOUDLEAF);
        }
      }
    }
    // A short branch, so the crowns do not read as plain balls.
    const branch = random() < 0.5 ? 1 : -1;
    for (let i = 1; i <= 2; i += 1) put(x + branch * i, top + height - 1, z, SKYWOOD);
  }

  function generate(seed) {
    state.seed = seed | 0;
    const random = createRandom(seed);
    cells.fill(AIR);
    state.shards.length = 0;

    for (const island of ISLANDS) {
      const x0 = Math.floor(island.x - island.rx - 3);
      const x1 = Math.ceil(island.x + island.rx + 3);
      const z0 = Math.floor(island.z - island.rz - 3);
      const z1 = Math.ceil(island.z + island.rz + 3);
      const y0 = Math.floor(island.y - island.ry - 3);
      const y1 = Math.ceil(island.y + island.ry + 3);
      for (let y = y0; y <= y1; y += 1) {
        for (let z = z0; z <= z1; z += 1) {
          for (let x = x0; x <= x1; x += 1) {
            if (inIsland(island, x, y, z)) put(x, y, z, CLOUDSTONE);
          }
        }
      }
    }

    // Moss the exposed crowns: the top block and a patchy second layer.
    for (const island of ISLANDS) {
      for (let z = Math.floor(island.z - island.rz - 2); z <= Math.ceil(island.z + island.rz + 2); z += 1) {
        for (let x = Math.floor(island.x - island.rx - 2); x <= Math.ceil(island.x + island.rx + 2); x += 1) {
          const top = topAt(x, z);
          if (top <= minY || get(x, top, z) !== CLOUDSTONE) continue;
          put(x, top, z, MOSS);
          if (hash3(x, top, z) < 0.3) put(x, top - 1, z, MOSS);
        }
      }
    }

    for (const island of ISLANDS) carveCaves(island, random);

    // Keep the six shard columns clear of trees, so every shard sits within walking reach.
    const reserved = SHARD_SPOTS.map((spot) => {
      const island = ISLANDS[spot.island];
      return { island, x: island.x + spot.dx, z: island.z + spot.dz };
    });

    for (const island of ISLANDS) {
      for (let i = 0; i < island.trees; i += 1) {
        for (let attempt = 0; attempt < 18; attempt += 1) {
          const angle = random() * Math.PI * 2;
          const reach = Math.sqrt(random()) * 0.62;
          const x = Math.round(island.x + Math.cos(angle) * island.rx * reach);
          const z = Math.round(island.z + Math.sin(angle) * island.rz * reach);
          if (island === ISLANDS[0] && Math.hypot(x, z) < 8.5) continue;
          if (island === ISLANDS[0] && x > 0 && Math.abs(z) < 8) continue;
          if (reserved.some((spot) => spot.island === island && Math.hypot(spot.x - x, spot.z - z) < 3.5)) continue;
          if (get(x, topAt(x, z), z) !== MOSS) continue;
          growTree(x, z, random);
          break;
        }
      }
    }

    carveHomeChasm();

    // A few glowcap caps and crystal shards already growing on the far islands, so their crowns
    // read differently from Homecloud even before the player plants anything.
    for (let i = 1; i < ISLANDS.length; i += 1) {
      const island = ISLANDS[i];
      for (let n = 0; n < 4; n += 1) {
        const angle = random() * Math.PI * 2;
        const reach = 0.3 + random() * 0.45;
        const x = Math.round(island.x + Math.cos(angle) * island.rx * reach);
        const z = Math.round(island.z + Math.sin(angle) * island.rz * reach);
        const top = topAt(x, z);
        if (top < minY || get(x, top + 1, z) !== AIR || get(x, top, z) !== MOSS) continue;
        put(x, top + 1, z, n % 2 === 0 ? GLOWCAP : CRYSTAL);
      }
    }

    for (const spot of SHARD_SPOTS) {
      const island = ISLANDS[spot.island];
      const wantX = island.x + spot.dx;
      const wantZ = island.z + spot.dz;
      let best = null;
      for (let radius = 0; radius <= 3 && best === null; radius += 1) {
        for (let dz = -radius; dz <= radius && best === null; dz += 1) {
          for (let dx = -radius; dx <= radius && best === null; dx += 1) {
            if (Math.abs(dx) !== radius && Math.abs(dz) !== radius) continue;
            const x = wantX + dx;
            const z = wantZ + dz;
            const top = topAt(x, z);
            if (top < minY) continue;
            if (get(x, top, z) !== MOSS) continue;
            if (get(x, top + 1, z) !== AIR || get(x, top + 2, z) !== AIR) continue;
            best = { x, y: top + 1.35, z };
          }
        }
      }
      if (best === null) {
        const top = topAt(wantX, wantZ);
        best = { x: wantX, y: (top > minY ? top : island.y) + 2.2, z: wantZ };
      }
      state.shards.push({ x: best.x + 0.5, y: best.y, z: best.z + 0.5, taken: false, phase: random() * Math.PI * 2 });
    }

    // Keep the spawn clear: a small flat shelf on Homecloud's crown.
    const spawnX = 0;
    const spawnZ = 0;
    const spawnTop = topAt(spawnX, spawnZ);
    for (let dz = -2; dz <= 2; dz += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        for (let dy = 1; dy <= 5; dy += 1) put(spawnX + dx, spawnTop + dy, spawnZ + dz, AIR);
        if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) put(spawnX + dx, spawnTop, spawnZ + dz, MOSS);
      }
    }
    state.spawn = { x: spawnX + 0.5, y: spawnTop + 1.02, z: spawnZ + 0.5, top: spawnTop };
    state.version += 1;
  }

  /** Dig out a block; returns its id, or AIR when there was nothing to dig. */
  function dig(x, y, z) {
    const id = get(x, y, z);
    if (id === AIR) return AIR;
    set(x, y, z, AIR);
    return id;
  }

  /** Place a block in empty space; false when the cell is full or outside the world. */
  function place(x, y, z, id) {
    if (id === AIR || get(x, y, z) !== AIR || !inside(x, y, z)) return false;
    if (y < minY + 1) return false;
    set(x, y, z, id);
    return true;
  }

  /** Every solid block of one island, for seeding trees or finding edges. */
  function islandAt(x, z) {
    for (const island of ISLANDS) {
      if (Math.abs(x - island.x) <= island.rx + 3 && Math.abs(z - island.z) <= island.rz + 3) return island;
    }
    return null;
  }

  /** The block just under a growing seed must be soil. */
  function isSoil(x, y, z) {
    const id = get(x, y, z);
    return id === MOSS || id === CLOUDSTONE;
  }

  return {
    state,
    get,
    set,
    solid,
    dig,
    place,
    topAt,
    islandAt,
    isSoil,
    generate,
    width: sizeX,
    height: sizeY,
    depth: sizeZ,
    minX,
    minZ,
    minY,
    VINE,
  };
}
