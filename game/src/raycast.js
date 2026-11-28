// A voxel ray march (Amanatides and Woo): from the player's eye along the look direction, through
// the block grid, until it enters a solid block. It returns that block and the face it entered
// through, which is what breaking, placing and planting aim at.

/** The face normal a ray crossed to enter a cell. */
function normalFor(axis, step) {
  if (axis === 0) return { x: -step, y: 0, z: 0 };
  if (axis === 1) return { x: 0, y: -step, z: 0 };
  return { x: 0, y: 0, z: -step };
}

/**
 * The first solid block within `range`, or null. `origin` and `direction` are plain {x,y,z};
 * direction is expected to be normalized.
 */
export function raycastVoxel(world, origin, direction, range = 6) {
  let x = Math.floor(origin.x);
  let y = Math.floor(origin.y);
  let z = Math.floor(origin.z);
  const stepX = Math.sign(direction.x);
  const stepY = Math.sign(direction.y);
  const stepZ = Math.sign(direction.z);
  const deltaX = stepX === 0 ? Infinity : Math.abs(1 / direction.x);
  const deltaY = stepY === 0 ? Infinity : Math.abs(1 / direction.y);
  const deltaZ = stepZ === 0 ? Infinity : Math.abs(1 / direction.z);
  let maxX = stepX > 0 ? (x + 1 - origin.x) / direction.x : stepX < 0 ? (x - origin.x) / direction.x : Infinity;
  let maxY = stepY > 0 ? (y + 1 - origin.y) / direction.y : stepY < 0 ? (y - origin.y) / direction.y : Infinity;
  let maxZ = stepZ > 0 ? (z + 1 - origin.z) / direction.z : stepZ < 0 ? (z - origin.z) / direction.z : Infinity;
  let normal = { x: 0, y: 1, z: 0 };

  if (world.solid(x, y, z)) return { x, y, z, normal };
  for (let guard = 0; guard < 96; guard += 1) {
    if (maxX <= maxY && maxX <= maxZ) {
      if (maxX > range) return null;
      x += stepX;
      maxX += deltaX;
      normal = normalFor(0, stepX);
    } else if (maxY <= maxZ) {
      if (maxY > range) return null;
      y += stepY;
      maxY += deltaY;
      normal = normalFor(1, stepY);
    } else {
      if (maxZ > range) return null;
      z += stepZ;
      maxZ += deltaZ;
      normal = normalFor(2, stepZ);
    }
    if (world.solid(x, y, z)) return { x, y, z, normal };
  }
  return null;
}

/** The block a face points into: where a new block or a seed would go. */
export function adjacent(target) {
  return {
    x: target.x + target.normal.x,
    y: target.y + target.normal.y,
    z: target.z + target.normal.z,
  };
}
