// The three.js view of SKYROOT: a gradient sky, a sea of low-poly clouds, the five islands as one
// merged mesh of visible block faces, glowing block and shard meshes, seed sprouts, the aimed block
// outline, a first-person seed staff and the two camera modes (first person and title orbit).
import {
  AIR,
  BLOCKS,
  CRYSTAL,
  CLOUD_Y,
  FOG_COLOR,
  GLOWCAP,
  HOTBAR,
  SKY_BOTTOM,
  SKY_TOP,
  VIEW,
  VINE,
  isSeedSlot,
} from './config.js';
import { createRandom } from './random.js';
import { MODE_PLAY, MODE_TITLE } from './game.js';

const THREE = window.THREE;
const FACE_SHADE = { px: 0.86, nx: 0.7, py: 1.0, ny: 0.46, pz: 0.8, nz: 0.92 };

/** The six cube faces, wound counter-clockwise seen from outside, with their normals. */
const FACES = [
  { key: 'px', dir: [1, 0, 0], shaded: 0.86, corners: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], normal: [1, 0, 0] },
  { key: 'nx', dir: [-1, 0, 0], shaded: 0.7, corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], normal: [-1, 0, 0] },
  { key: 'py', dir: [0, 1, 0], shaded: 1.0, corners: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]], normal: [0, 1, 0] },
  { key: 'ny', dir: [0, -1, 0], shaded: 0.46, corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], normal: [0, -1, 0] },
  { key: 'pz', dir: [0, 0, 1], shaded: 0.8, corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], normal: [0, 0, 1] },
  { key: 'nz', dir: [0, 0, -1], shaded: 0.92, corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], normal: [0, 0, -1] },
];

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const g = canvas.getContext('2d');
  const gradient = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.35, 'rgba(255,244,200,0.55)');
  gradient.addColorStop(1, 'rgba(255,244,200,0)');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(VIEW.width, VIEW.height, false);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.76;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(FOG_COLOR, 110, 320);

  const camera = new THREE.PerspectiveCamera(74, VIEW.width / VIEW.height, 0.08, 620);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(420, 24, 14),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color(SKY_TOP) },
        bottom: { value: new THREE.Color(SKY_BOTTOM) },
      },
      vertexShader: 'varying vec3 vPos; void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'uniform vec3 top; uniform vec3 bottom; varying vec3 vPos;' +
        'void main() { float h = clamp(normalize(vPos).y * 0.9 + 0.42, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, h), 1.0); }',
    }),
  );
  scene.add(sky);

  scene.add(new THREE.HemisphereLight(0xdff6ff, 0x5b6d84, 0.5));
  const key = new THREE.DirectionalLight(0xfff0ce, 1.05);
  key.position.set(62, 110, 38);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -105;
  key.shadow.camera.right = 105;
  key.shadow.camera.top = 105;
  key.shadow.camera.bottom = -105;
  key.shadow.camera.near = 5;
  key.shadow.camera.far = 260;
  key.shadow.bias = -0.0007;
  key.shadow.normalBias = 0.03;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fd8ff, 0.22);
  rim.position.set(-70, 30, -60);
  scene.add(rim);

  // ------------------------------------------------ clouds
  const cloudGroup = new THREE.Group();
  const puffGeometry = new THREE.SphereGeometry(1, 9, 6);
  const cloudMats = [
    new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, flatShading: true }),
    new THREE.MeshLambertMaterial({ color: 0xe9f9ff, transparent: true, opacity: 0.35, depthWrite: false, flatShading: true }),
  ];
  const cloudRandom = createRandom(4242);
  for (let i = 0; i < 74; i += 1) {
    const puff = new THREE.Mesh(puffGeometry, cloudMats[i % 2]);
    const ring = 24 + cloudRandom() * 150;
    const angle = cloudRandom() * Math.PI * 2;
    puff.position.set(Math.cos(angle) * ring, CLOUD_Y - 7 + cloudRandom() * 17, Math.sin(angle) * ring);
    const size = 7 + cloudRandom() * 17;
    puff.scale.set(size, 2.2 + cloudRandom() * 3.4, size * (0.65 + cloudRandom() * 0.6));
    puff.rotation.y = cloudRandom() * Math.PI;
    cloudGroup.add(puff);
  }
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(280, 48),
    new THREE.MeshBasicMaterial({ color: 0xeaf9ff, transparent: true, opacity: 0.28, depthWrite: false }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = CLOUD_Y - 9;
  cloudGroup.add(floor);
  scene.add(cloudGroup);

  // ------------------------------------------------ terrain
  const terrainMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
  const glowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });
  let terrain = null;
  let glow = null;
  let builtVersion = -1;

  const blockColor = BLOCKS.map((block) => new THREE.Color(block.hex));

  function buildGeometry(world, shouldGlow) {
    const positions = [];
    const normals = [];
    const colors = [];
    const indices = [];
    let vertex = 0;
    const { minX, minZ, minY, width, depth, height } = world;
    for (let y = minY; y < minY + height; y += 1) {
      for (let z = minZ; z < minZ + depth; z += 1) {
        for (let x = minX; x < minX + width; x += 1) {
          const id = world.get(x, y, z);
          if (id === AIR) continue;
          if (BLOCKS[id].glow !== shouldGlow) continue;
          for (const face of FACES) {
            const nx = x + face.dir[0];
            const ny = y + face.dir[1];
            const nz = z + face.dir[2];
            if (world.solid(nx, ny, nz)) continue;
            const shade = shouldGlow ? 1 : face.shaded * 0.6;
            const r = blockColor[id].r * shade;
            const g = blockColor[id].g * shade;
            const b = blockColor[id].b * shade;
            for (const corner of face.corners) {
              positions.push(x + corner[0], y + corner[1], z + corner[2]);
              normals.push(face.normal[0], face.normal[1], face.normal[2]);
              colors.push(r, g, b);
            }
            indices.push(vertex, vertex + 1, vertex + 2, vertex, vertex + 2, vertex + 3);
            vertex += 4;
          }
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeBoundingSphere();
    return geometry;
  }

  function rebuild(world) {
    if (terrain) {
      scene.remove(terrain);
      terrain.geometry.dispose();
      terrain = null;
    }
    if (glow) {
      scene.remove(glow);
      glow.geometry.dispose();
      glow = null;
    }
    terrain = new THREE.Mesh(buildGeometry(world, false), terrainMaterial);
    terrain.castShadow = true;
    terrain.receiveShadow = true;
    scene.add(terrain);
    glow = new THREE.Mesh(buildGeometry(world, true), glowMaterial);
    glow.castShadow = false;
    scene.add(glow);
    builtVersion = world.state.version;
  }

  // ------------------------------------------------ shards
  const halo = glowTexture();
  const shardGroups = [];

  function buildShards(world) {
    for (const group of shardGroups) scene.remove(group);
    shardGroups.length = 0;
    for (const shard of world.state.shards) {
      const group = new THREE.Group();
      group.position.set(shard.x, shard.y, shard.z);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffe29a }));
      const shell = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), new THREE.MeshBasicMaterial({ color: 0xffbf4d, transparent: true, opacity: 0.35, depthWrite: false }));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.045, 6, 22), new THREE.MeshBasicMaterial({ color: 0xfff2c4 }));
      ring.rotation.x = Math.PI / 2.4;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: 0xffd578, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
      sprite.scale.set(4.2, 4.2, 1);
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.42, 38, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffdc95, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      );
      beam.position.y = 17;
      const light = new THREE.PointLight(0xffc86b, 1.1, 12, 2);
      group.add(core, shell, ring, sprite, beam, light);
      group.userData = { shard, core, shell, ring, sprite, beam };
      scene.add(group);
      shardGroups.push(group);
    }
  }

  // ------------------------------------------------ aimed block outline
  const outline = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.008, 1.008, 1.008)),
    new THREE.LineBasicMaterial({ color: 0xdffff5, transparent: true, opacity: 0.9 }),
  );
  outline.visible = false;
  scene.add(outline);

  // ------------------------------------------------ seed sprouts
  const sproutGroups = new Map();

  function sproutFor(seed) {
    let group = sproutGroups.get(seed.id);
    if (group) return group;
    group = new THREE.Group();
    const color = seed.type === GLOWCAP ? 0x35bf9e : seed.type === CRYSTAL ? 0x8a67d8 : 0x63b34f;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.75, 6), new THREE.MeshLambertMaterial({ color: 0x3f6f36 }));
    stem.position.y = 0.375;
    const crown = new THREE.Mesh(
      seed.type === GLOWCAP ? new THREE.SphereGeometry(0.2, 8, 6) : seed.type === VINE ? new THREE.SphereGeometry(0.16, 8, 6) : new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshBasicMaterial({ color }),
    );
    crown.position.y = 0.8;
    if (seed.type === GLOWCAP) crown.scale.set(1.5, 0.72, 1.5);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.028, 6, 20),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.055;
    group.add(stem, crown, ring);
    group.userData = { stem, crown, ring };
    scene.add(group);
    sproutGroups.set(seed.id, group);
    return group;
  }

  function syncSprouts(growth) {
    const seen = new Set();
    for (const seed of growth.list) {
      seen.add(seed.id);
      const group = sproutFor(seed);
      const info = seed.type === VINE ? 1 : 0.55 + seed.progress * 0.45;
      const offset = seed.type === VINE ? Math.max(0, seed.placed - 1) : 0;
      group.position.set(seed.x + 0.5 + seed.dir.x * offset, seed.y + 0.02, seed.z + 0.5 + seed.dir.z * offset);
      group.scale.set(1, info, 1);
      group.userData.crown.material.color.setHex(seed.type === GLOWCAP ? 0x35bf9e : seed.type === CRYSTAL ? 0x8a67d8 : 0x63b34f);
      group.userData.ring.material.color.copy(group.userData.crown.material.color);
      group.userData.ring.scale.setScalar(0.75 + seed.progress * 0.35);
    }
    for (const [id, group] of sproutGroups) {
      if (seen.has(id)) continue;
      scene.remove(group);
      sproutGroups.delete(id);
    }
  }

  // ------------------------------------------------ first-person seed staff
  const staff = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.62, 0.065), new THREE.MeshLambertMaterial({ color: 0x7b563b }));
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.09), new THREE.MeshLambertMaterial({ color: 0x4a3327 }));
  grip.position.y = -0.2;
  const seedHead = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: 0xa8ffe8 }));
  seedHead.position.y = 0.39;
  const staffGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: 0xa8ffe8, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  staffGlow.position.y = 0.39;
  staffGlow.scale.set(0.8, 0.8, 1);
  staff.add(handle, grip, seedHead, staffGlow);
  staff.scale.setScalar(0.55);
  staff.position.set(0.58, -0.56, -0.98);
  staff.rotation.set(0.24, -0.32, -0.18);
  camera.add(staff);

  // ------------------------------------------------ camera modes
  function syncFirstPerson(game) {
    const eye = game.player.eye();
    camera.position.set(eye.x, eye.y, eye.z);
    camera.rotation.set(game.player.look.pitch, game.player.look.yaw, 0, 'YXZ');
  }

  function titleOrbit(time) {
    const a = 0.72 + time * 0.035;
    camera.position.set(Math.cos(a) * 38, 51 + Math.sin(time * 0.12) * 2, Math.sin(a) * 38);
    camera.lookAt(0, 39, -2);
  }

  function draw(game, time = 0, options = {}) {
    if (builtVersion !== game.world.state.version) rebuild(game.world);
    if (shardGroups.length !== game.world.state.shards.length) buildShards(game.world);

    const isTitle = game.run.mode === MODE_TITLE;
    if (!options.manual) {
      if (isTitle) titleOrbit(time);
      else syncFirstPerson(game);
    }
    staff.visible = game.run.mode === MODE_PLAY && options.tool !== false;

    const shardTime = time;
    for (const group of shardGroups) {
      const { shard, core, shell, ring, sprite, beam } = group.userData;
      group.visible = !shard.taken;
      if (shard.taken) continue;
      group.position.y = shard.y + Math.sin(shardTime * 1.7 + shard.phase) * 0.16;
      core.rotation.y = shardTime * 1.4 + shard.phase;
      core.rotation.x = shardTime * 0.6;
      shell.rotation.y = -shardTime * 0.9;
      ring.rotation.z = shardTime * 0.8 + shard.phase;
      const pulse = 0.8 + Math.sin(shardTime * 2.4 + shard.phase) * 0.15;
      sprite.scale.set(4.0 * pulse, 4.0 * pulse, 1);
      beam.material.opacity = 0.1 + (pulse - 0.8) * 0.5;
    }

    syncSprouts(game.growth);

    const target = options.target;
    outline.visible = Boolean(target);
    if (target) {
      outline.position.set(target.x + 0.5, target.y + 0.5, target.z + 0.5);
      const slotId = HOTBAR[game.run.slot];
      outline.material.color.setHex(isSeedSlot(slotId) ? 0xb6ff9c : 0xdffff5);
    }

    const wanted = game.run.slot;
    seedHead.material.color.setHex(HOTBAR[wanted] === CRYSTAL ? 0xb78cff : HOTBAR[wanted] === VINE ? 0x79c766 : 0xa8ffe8);
    staffGlow.material.color.copy(seedHead.material.color);

    renderer.render(scene, camera);
  }

  return {
    camera,
    scene,
    draw,
    rebuild: (world) => rebuild(world),
    buildShards: (world) => buildShards(world),
    renderer,
  };
}
