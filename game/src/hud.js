// The HTML heads-up display: shard pips, lives, altitude, the six-slot hotbar, the seed pouch, the
// toast line, and the title, win, game-over and click-to-resume screens. It only reads the run.
import { BLOCKS, HOTBAR, SHARD_TOTAL, isSeedSlot } from './config.js';
import { MODE_OVER, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function createHud() {
  const hud = document.getElementById('hud');
  const title = document.getElementById('title-screen');
  const end = document.getElementById('end-screen');
  const endEyebrow = document.getElementById('end-eyebrow');
  const endTitle = document.getElementById('end-title');
  const endText = document.getElementById('end-text');
  const endShards = document.getElementById('end-shards');
  const endTime = document.getElementById('end-time');
  const endSeeds = document.getElementById('end-seeds');
  const resume = document.getElementById('resume');
  const pips = document.getElementById('shard-pips');
  const shardCount = document.getElementById('shard-count');
  const lives = document.getElementById('lives');
  const height = document.getElementById('height');
  const seedCount = document.getElementById('seed-count');
  const toast = document.getElementById('toast');
  const hotbar = document.getElementById('hotbar');
  const shotReady = document.getElementById('shot-ready');
  const slots = [];

  for (let i = 0; i < SHARD_TOTAL; i += 1) {
    const pip = document.createElement('i');
    pip.className = 'pip';
    pips.appendChild(pip);
  }
  for (let i = 0; i < HOTBAR.length; i += 1) {
    const id = HOTBAR[i];
    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.innerHTML =
      `<span class="key">${i + 1}</span>` +
      `<div class="swatch" style="background:${BLOCKS[id].hex}"></div>` +
      `<div class="name">${isSeedSlot(id) ? `${BLOCKS[id].name} seed` : BLOCKS[id].name}</div>` +
      `<div class="count"></div>`;
    hotbar.appendChild(slot);
    slots.push(slot.querySelector('.count'));
  }

  let paused = false;

  function showScreen(name) {
    title.hidden = name !== 'title';
    end.hidden = name !== 'end';
    resume.hidden = name !== 'resume';
    hud.hidden = name === 'title';
  }

  function update(game) {
    const { run } = game;
    if (run.mode === MODE_TITLE) showScreen('title');
    else if (run.mode === MODE_WON || run.mode === MODE_OVER) showScreen('end');
    else if (paused) showScreen('resume');
    else showScreen('none');

    if (run.mode === MODE_WON) {
      endEyebrow.textContent = 'Sky cleared';
      endTitle.textContent = 'All six shards';
      endText.textContent = 'You grew a path across every island and gathered the whole crown of the sky. The clouds are yours.';
    } else if (run.mode === MODE_OVER) {
      endEyebrow.textContent = 'Run over';
      endTitle.textContent = 'The clouds took you';
      endText.textContent = 'Your last life slipped away beneath the islands. Press R to grow a new path from Homecloud.';
    }
    if (run.mode === MODE_WON || run.mode === MODE_OVER) {
      endShards.textContent = String(run.shards);
      endTime.textContent = formatTime(run.time);
      endSeeds.textContent = String(run.seeds);
    }

    const pipsOn = pips.children;
    for (let i = 0; i < pipsOn.length; i += 1) pipsOn[i].className = i < run.shards ? 'pip on' : 'pip';
    shardCount.textContent = `${run.shards} / ${SHARD_TOTAL}`;
    const full = Math.floor(run.lives);
    lives.textContent = `${'♥ '.repeat(full).trim()}${full < 3 ? ` ${'♡ '.repeat(3 - full).trim()}` : ''}`.trim();
    height.textContent = String(game.height());
    seedCount.textContent = String(run.seeds);
    for (let i = 0; i < HOTBAR.length; i += 1) {
      const id = HOTBAR[i];
      slots[i].textContent = isSeedSlot(id) ? 'seed' : String(run.carried[id] ?? 0);
      slots[i].parentElement.classList.toggle('sel', i === run.slot);
    }
    if (run.messageTime > 0 && run.mode === MODE_PLAY && run.message) {
      toast.hidden = false;
      toast.textContent = run.message;
    } else {
      toast.hidden = true;
    }
  }

  return {
    update,
    setPaused(value) {
      paused = value;
    },
    isPaused: () => paused,
    showShotReady() {
      shotReady.hidden = false;
      window.__shotReady = true;
    },
    formatTime,
  };
}
