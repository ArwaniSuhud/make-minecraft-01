// The skywalker: a small AABB body with first-person look, walking, sprinting, jumping and falling
// against the block grid. Each axis is swept separately, so a wall stops sideways motion without
// stopping a jump, and the body never sinks into a block.
import { PLAYER } from './config.js';

const EPS = 0.0015;

export function createPlayer(world) {
  const pos = { x: 0.5, y: 0, z: 0.5 };
  const vel = { x: 0, y: 0, z: 0 };
  const look = { yaw: 0, pitch: -0.12 };
  let onGround = false;
  let walkTime = 0;

  function collides(x, y, z) {
    const half = PLAYER.width / 2;
    const x0 = Math.floor(x - half + EPS);
    const x1 = Math.floor(x + half - EPS);
    const z0 = Math.floor(z - half + EPS);
    const z1 = Math.floor(z + half - EPS);
    const y0 = Math.floor(y + EPS);
    const y1 = Math.floor(y + PLAYER.height - EPS);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cz = z0; cz <= z1; cz += 1) {
        for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy, cz)) return true;
      }
    }
    return false;
  }

  function spawn(point = world.state.spawn) {
    pos.x = point.x;
    pos.y = point.y;
    pos.z = point.z;
    vel.x = 0;
    vel.y = 0;
    vel.z = 0;
    look.yaw = 0;
    look.pitch = -0.12;
    onGround = false;
  }

  /** One fixed step: walk and strafe relative to the yaw, jump while grounded, then fall. */
  function update(dt, controls) {
    const forward = controls.forward || 0;
    const strafe = controls.strafe || 0;
    const speed = controls.sprint ? PLAYER.sprint : PLAYER.speed;
    let dx = -Math.sin(look.yaw) * forward + Math.cos(look.yaw) * strafe;
    let dz = -Math.cos(look.yaw) * forward - Math.sin(look.yaw) * strafe;
    const len = Math.hypot(dx, dz);
    if (len > 0) {
      dx /= len;
      dz /= len;
      walkTime += dt * (controls.sprint ? 12 : 8);
    }
    vel.x = dx * speed;
    vel.z = dz * speed;
    if (controls.jump && onGround) {
      vel.y = PLAYER.jump;
      onGround = false;
    }
    vel.y = Math.max(vel.y - PLAYER.gravity * dt, -34);

    const nx = pos.x + vel.x * dt;
    if (!collides(nx, pos.y, pos.z)) pos.x = nx;
    else vel.x = 0;
    const nz = pos.z + vel.z * dt;
    if (!collides(pos.x, pos.y, nz)) pos.z = nz;
    else vel.z = 0;

    const ny = pos.y + vel.y * dt;
    if (!collides(pos.x, ny, pos.z)) {
      pos.y = ny;
      if (vel.y < 0) onGround = false;
    } else if (vel.y < 0) {
      pos.y = Math.floor(ny + EPS) + 1;
      vel.y = 0;
      onGround = true;
    } else if (vel.y > 0) {
      pos.y = Math.floor(ny + PLAYER.height) - PLAYER.height - EPS;
      vel.y = 0;
    }
    if (collides(pos.x, pos.y, pos.z)) pos.y += Math.max(0, 0.5);
    return onGround;
  }

  /** The eye point the camera and the block ray start from, with a gentle walk bob. */
  function eye() {
    const bob = onGround ? Math.sin(walkTime) * 0.035 : 0;
    return { x: pos.x, y: pos.y + PLAYER.eye + bob, z: pos.z };
  }

  /** A unit vector along the camera's look direction. */
  function direction() {
    const cp = Math.cos(look.pitch);
    return { x: -Math.sin(look.yaw) * cp, y: Math.sin(look.pitch), z: -Math.cos(look.yaw) * cp };
  }

  /** The cardinal direction the player faces on the ground plane, for growing a vine bridge. */
  function facing() {
    const fx = -Math.sin(look.yaw);
    const fz = -Math.cos(look.yaw);
    if (Math.abs(fx) >= Math.abs(fz)) return { x: Math.sign(fx) || 1, z: 0 };
    return { x: 0, z: Math.sign(fz) || 1 };
  }

  function inBlock(x, y, z) {
    const half = PLAYER.width / 2;
    return (
      x + 1 > pos.x - half && x < pos.x + half &&
      z + 1 > pos.z - half && z < pos.z + half &&
      y + 1 > pos.y && y < pos.y + PLAYER.height
    );
  }

  spawn();
  return { pos, vel, look, spawn, update, eye, direction, facing, inBlock, collides, get onGround() { return onGround; } };
}
