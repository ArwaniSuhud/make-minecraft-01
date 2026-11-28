# SKYROOT project notes

SKYROOT is a 3D voxel sandbox that runs from static files in a desktop browser. Five seeded sky-islands float above a cloud sea; the player breaks and places blocks, plants seeds that grow into blocks, and gathers six Sky Shards from the far islands with three lives.

## Layout

- `game/index.html` — the page, its CSS overlay (title, HUD, end screens) and the classic three.js script.
- `game/vendor/three.min.js` — three.js 0.149.0 UMD build, vendored; never loaded from the network.
- `game/src/config.js` — tuning: block palette, island layout, player, seed growth times.
- `game/src/random.js` — seeded mulberry32 and stable noise.
- `game/src/world.js` — dense voxel grid, island/cave/tree/chasm generation, shard positions.
- `game/src/player.js` — first-person AABB movement and collision.
- `game/src/raycast.js` — voxel DDA for the aimed block and face.
- `game/src/seeds.js` — growing seeds, including vine bridges.
- `game/src/game.js` — run state: modes, lives, shards, breaking, placing, planting.
- `game/src/render.js` — three.js scene, merged block meshes, clouds, shards, sprouts.
- `game/src/hud.js` — HTML HUD and title/win/lose screens.
- `game/src/input.js` — keyboard, mouse, pointer lock.
- `game/src/audio.js` — WebAudio synthesis, no audio files.
- `game/src/shots.js` — `?shot=start|play|build|fall&seed=7` screenshot scenes.
- `game/src/main.js` — boot and the fixed-step loop.
- `screenshots/` — four real 1280×720 JPEG renders.
- `main.ts` — hands in `game/`, `screenshots/` and `dossier.json`.
- `serve.ts` — local static server for `game/` at http://localhost:8080.

## Run and check

```sh
node serve.ts
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Keep `vendor/makefun-game.ts` unchanged, and keep the game offline: no runtime network requests and no audio or image files beyond the four screenshots.
