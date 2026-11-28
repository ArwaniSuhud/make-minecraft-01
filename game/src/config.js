// All of SKYROOT's tuning in one place: the block palette, the floating islands, the player's
// body and reach, the seed growth times and the cloud line. One block is one world unit; seconds
// are the unit of time.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface, in pixels. The canvas is stretched to the window. */
export const VIEW = { width: 1280, height: 720 };
/** The world volume: a dense grid from these minimums, so the islands float inside known bounds. */
export const WORLD = { minX: -64, minZ: -64, sizeX: 128, sizeZ: 128, minY: -24, sizeY: 96 };
/** Clouds drift below the islands; a fall past FALL_Y costs a life. */
export const CLOUD_Y = 10;
export const FALL_Y = -17;

export const AIR = 0;
export const CLOUDSTONE = 1;
export const MOSS = 2;
export const SKYWOOD = 3;
export const CLOUDLEAF = 4;
export const GLOWCAP = 5;
export const CRYSTAL = 6;
export const VINE = 7;

/**
 * Every block kind: its name, its flat face colour, whether it stops the player, whether it is a
 * soil a seed can take root in, and whether it glows (and so is drawn unlit).
 */
export const BLOCKS = [
  { name: 'Air', hex: '#000000', solid: false, soil: false, glow: false },
  { name: 'Cloudstone', hex: '#8fa5c7', solid: true, soil: false, glow: false },
  { name: 'Moss', hex: '#4f9f4a', solid: true, soil: true, glow: false },
  { name: 'Skywood', hex: '#7d5639', solid: true, soil: false, glow: false },
  { name: 'Cloudleaf', hex: '#3eb392', solid: true, soil: false, glow: false },
  { name: 'Glowcap', hex: '#a8ffe8', solid: true, soil: false, glow: true },
  { name: 'Crystal', hex: '#b78cff', solid: true, soil: false, glow: true },
  { name: 'Vine', hex: '#4f9f3f', solid: true, soil: false, glow: false },
];

/** The six hotbar slots: three blocks to build with and three seeds to grow with. */
export const HOTBAR = [CLOUDSTONE, MOSS, SKYWOOD, GLOWCAP, CRYSTAL, VINE];

/** What each seed becomes, how long it takes and how far a vine reaches. */
export const SEEDS = {
  [GLOWCAP]: { name: 'Glowcap seed', block: GLOWCAP, grow: 2.4, cost: 1 },
  [CRYSTAL]: { name: 'Crystal seed', block: CRYSTAL, grow: 3.0, cost: 1 },
  [VINE]: { name: 'Vine seed', block: VINE, grow: 3.8, cost: 1, length: 14, step: 0.34 },
};

/** Every hotbar slot is one of these: a plain block carried in a pocket, or a seed in the pouch. */
export function isSeedSlot(id) {
  return id === GLOWCAP || id === CRYSTAL || id === VINE;
}

export const PLAYER = {
  width: 0.62,
  height: 1.78,
  eye: 1.62,
  speed: 5.4,
  sprint: 8.2,
  jump: 8.4,
  gravity: 24,
  reach: 6.2,
};

export const START_SEEDS = 34;
export const START_BLOCKS = { [CLOUDSTONE]: 18, [MOSS]: 10, [SKYWOOD]: 8 };
export const LIVES = 3;
export const SHARD_TOTAL = 6;

/**
 * The five sky islands, all with their crowns near y = 44 so a level vine bridge can cross the
 * gaps between them. `rx`, `ry` and `rz` are the ellipsoid radii before the rim noise.
 */
export const ISLANDS = [
  { x: 0, z: 0, y: 36, rx: 16, rz: 15, ry: 8, trees: 5, name: 'Homecloud' },
  { x: 32, z: -5, y: 37, rx: 13, rz: 12, ry: 7, trees: 4, name: 'Amber Reach' },
  { x: -29, z: 12, y: 38, rx: 13, rz: 12, ry: 6.5, trees: 4, name: 'Mosslight' },
  { x: -38, z: -21, y: 37, rx: 12, rz: 11, ry: 7, trees: 3, name: 'Hollow Crown' },
  { x: 17, z: -35, y: 39, rx: 13, rz: 12, ry: 6, trees: 4, name: 'Far Lantern' },
];

/** Where the six shards sit: island index and an offset from its centre, in blocks. */
export const SHARD_SPOTS = [
  { island: 1, dx: -2, dz: 1 },
  { island: 2, dx: 2, dz: -2 },
  { island: 3, dx: -3, dz: 2 },
  { island: 3, dx: 3, dz: -3 },
  { island: 4, dx: 1, dz: 3 },
  { island: 4, dx: -4, dz: -2 },
];

export const SKY_TOP = '#72c6f2';
export const SKY_BOTTOM = '#e8f7ff';
export const FOG_COLOR = '#c9ecff';
