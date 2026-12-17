'use strict';

// ============================================================================
// Game state, time of day, plot logic, ambient life and the main update step.
// ============================================================================


const state = {
  scene: 'menu',
  overlay: null,
  helpBack: null,
  game: null,
  menuHasGame: false,
  resumedFromSave: false,
  time: 0,
};

const mouse = { x: W / 2, y: H / 2, inside: false };
const keys = Object.create(null);
let ui = [];
let toast = null;
let globalTime = 0;
let drag = null;
let wellHeld = false;
let waterDropTimer = 0;


// Small living things in the countryside. Butterflies and fireflies are the
// only creatures here; everything else in the world is flowers and scenery.
const ambient = {
  particles: [],
  tips: { tree: false },
};

// ------------------------------------------------------------
// Wild coin: a spinning prize that only spawns while the player is out
// of the farm (title screen / game closed). It then waits in the forest
// where it landed until the player returns and clicks to collect it.
// The schedule is timestamp-based, so time spent away counts too.
// ------------------------------------------------------------
const WILD_COIN_KEY = 'grandmas-flowers-wild-coin';
const WILD_COIN_MIN_DELAY = 120000;   // 2 minutes
const WILD_COIN_MAX_DELAY = 300000;   // 5 minutes
let wildCoin = null;
let wildCoinNextAt = 0;
try {
  const saved = JSON.parse(localStorage.getItem(WILD_COIN_KEY) || 'null');
  if (saved) {
    wildCoin = saved.coin || null;
    wildCoinNextAt = saved.nextAt || 0;
  }
} catch (e) { /* storage unavailable: start fresh */ }

function saveWildCoin() {
  try {
    localStorage.setItem(WILD_COIN_KEY, JSON.stringify({ coin: wildCoin, nextAt: wildCoinNextAt }));
  } catch (e) { /* ignore */ }
}

function scheduleNextWildCoin() {
  wildCoinNextAt = Date.now() + WILD_COIN_MIN_DELAY
    + Math.random() * (WILD_COIN_MAX_DELAY - WILD_COIN_MIN_DELAY);
  saveWildCoin();
}

function spawnWildCoin() {
  // Land near a random forest tree anywhere in the world (including the
  // east and south meadow), but never inside the fenced beds or cottage.
  for (let tries = 0; tries < 12; tries++) {
    const tree = GAME_TREES[Math.floor(Math.random() * GAME_TREES.length)];
    const x = clamp(Math.round(tree.x + (Math.random() - 0.5) * 52), 12, WORLD_W - 12);
    const y = clamp(Math.round(tree.y + (Math.random() - 0.5) * 14), HUD_H + 12, WORLD_H - 8);
    const inFarm = x > FARM.x - 26 && x < FARM.x + FARM.width + 26
      && y > FARM.y - 24 && y < FARM.y + FARM.height + 16;
    const inCottage = x > 24 && x < 150 && y > 40 && y < 145;
    if (inFarm || inCottage) continue;
    wildCoin = { x, y, amount: 1 };
    saveWildCoin();
    return;
  }
}

function updateWildCoin() {
  if (wildCoin) return;
  if (state.scene === 'playing') return; // spawns only while out of the farm
  if (!wildCoinNextAt) { scheduleNextWildCoin(); return; }
  if (Date.now() >= wildCoinNextAt) spawnWildCoin();
}

function wildCoinAt(x, y) {
  return wildCoin && Math.hypot(x - wildCoin.x, y - (wildCoin.y - 7)) <= 11 ? wildCoin : null;
}

function collectWildCoin() {
  if (!wildCoin || !state.game) return false;
  const amount = 1; // always exactly one coin, even for older saves
  state.game.coins += amount;
  burstHarvest(state.game, wildCoin.x, wildCoin.y - 6, amount);
  playCoinSound();
  wildCoin = null;
  scheduleNextWildCoin();
  saveGameState();
  return true;
}

function drawWildCoin(time) {
  if (!wildCoin) return;
  const x = wildCoin.x;
  const y = wildCoin.y - 7 - (Math.sin(time * 2.2 + x * 0.1) > 0 ? 0 : 1);
  pixelEllipse(x, y, 11, 11, 'rgba(255, 227, 154, 0.20)');
  drawCoin(x - 7, y - 7, 1);
  // Twinkling sparkles so the prize catches the eye.
  if (Math.sin(time * 2.7 + x * 0.3) > 0.55) {
    px(x + 9, y - 10, 1, 5, C.cream);
    px(x + 7, y - 8, 5, 1, C.cream);
  }
  if (Math.sin(time * 3.4 + x * 0.7) > 0.75) {
    px(x - 11, y + 3, 1, 3, C.goldLight);
    px(x - 12, y + 4, 3, 1, C.goldLight);
  }
}

function addAmbientParticle(p) {
  if (ambient.particles.length > 150) ambient.particles.shift();
  ambient.particles.push(p);
}

function showToast() {
  // Toast text boxes were removed: actions give visual feedback only
  // (particles, sounds of the garden, Grandma's bubble), never a text box.
}

function makePlot(tilled = false) {
  return { tilled, plant: null, wet: false, grass: 0, hover: 0 };
}

function waterAmount(game) {
  if (!game) return 0;
  const w = Number(game.water);
  return Number.isFinite(w) ? clamp(w, 0, WATER.max) : WATER.max;
}

// ------------------------------------------------------------
// Inventory and hotbar.
// Counts live in the inventory; hotbar slots only reference item ids.
// ------------------------------------------------------------
function makeInventory(source = {}) {
  const inventory = {};
  for (const id of ITEM_ORDER) {
    const count = Math.max(0, Math.floor(Number(source[id]) || 0));
    if (count > 0) inventory[id] = count;
  }
  return inventory;
}

function inventoryCount(game, id) {
  if (!game || !game.inventory) return 0;
  return Math.max(0, Math.floor(Number(game.inventory[id]) || 0));
}

function inventoryItems(game) {
  return ITEM_ORDER.filter((id) => inventoryCount(game, id) > 0);
}

function addInventoryItem(game, id, count = 1) {
  if (!game || !itemDef(id)) return false;
  const amount = Math.max(1, Math.floor(Number(count) || 1));
  game.inventory[id] = inventoryCount(game, id) + amount;
  // Collected items land on the hotbar first: an existing stack stays put, a
  // new item takes the first free slot (and becomes selected). Only when all
  // six slots hold other items does the extra stack live in the inventory.
  if (hotbarSlotOf(game, id) < 0) {
    const free = game.hotbar.findIndex((slotId, i) => !slotId || !hotbarItem(game, i));
    if (free >= 0) {
      game.hotbar[free] = id;
      game.selectedSlot = free;
    }
  }
  return true;
}

function hotbarSlotOf(game, id) {
  if (!game || !id) return -1;
  for (let i = 0; i < HOTBAR_SLOTS; i++) {
    if (game.hotbar[i] === id) return i;
  }
  return -1;
}

function hotbarItem(game, slot) {
  if (!game || slot < 0 || slot >= HOTBAR_SLOTS) return null;
  const id = game.hotbar[slot];
  if (!itemDef(id) || inventoryCount(game, id) <= 0) return null;
  return id;
}

function selectedHotbarItem(game) {
  if (!game) return null;
  return hotbarItem(game, game.selectedSlot);
}

function clearItemFromHotbar(game, id) {
  if (!game || !game.hotbar) return;
  for (let i = 0; i < HOTBAR_SLOTS; i++) {
    if (game.hotbar[i] === id) game.hotbar[i] = null;
  }
}

// A zero count must disappear everywhere, so hotbar references are pruned at
// the same moment the stack leaves the inventory.
function takeInventoryItem(game, id, count = 1) {
  const amount = Math.max(1, Math.floor(Number(count) || 1));
  if (inventoryCount(game, id) < amount) return false;
  game.inventory[id] = inventoryCount(game, id) - amount;
  if (game.inventory[id] <= 0) {
    delete game.inventory[id];
    clearItemFromHotbar(game, id);
  }
  return true;
}

function setHotbarItem(game, slot, id) {
  if (!game || slot < 0 || slot >= HOTBAR_SLOTS) return false;
  if (!itemDef(id) || inventoryCount(game, id) <= 0) return false;
  const previous = hotbarSlotOf(game, id);
  if (previous >= 0 && previous !== slot) game.hotbar[previous] = null;
  game.hotbar[slot] = id;
  game.selectedSlot = slot;
  return true;
}

function moveHotbarItem(game, from, to) {
  if (!game || from === to) return false;
  const id = hotbarItem(game, from);
  if (!id) return false;
  if (to < 0 || to >= HOTBAR_SLOTS) return false;
  const target = hotbarItem(game, to);
  game.hotbar[to] = id;
  game.hotbar[from] = target;
  game.selectedSlot = to;
  return true;
}

function newGame() {
  camera.x = 0;
  camera.y = 0;
  const plots = Array.from({ length: FARM.cols * FARM.rows }, () => makePlot(false));
  for (let i = 0; i < STARTING.tilledPlots; i++) plots[i].tilled = true;

  for (const starter of STARTING.plants) {
    plots[starter.plot].plant = {
      type: starter.type,
      progress: starter.progress,
      watered: starter.watered,
      ready: false,
      phase: starter.phase,
      thirst: 0,
      warned: false,
      playerPlanted: false,
    };
    plots[starter.plot].wet = starter.wet;
  }

  state.game = {
    coins: STARTING.coins,
    water: WATER.max,
    inventory: makeInventory(STARTING.seeds),
    hotbar: Array.from({ length: HOTBAR_SLOTS }, () => null),
    selectedSlot: -1,
    plots,
    granny: makeGrannyState(),
    time: 0,
    startedAt: Date.now(),
    lastGrowthAt: Date.now(),
    day: 1,
    lastNight: false,
    particles: [],
    floaters: [],
    tutorialStep: 0,
    shopNotice: '',
  };
  const sky = getSkyState(state.game);
  state.game.day = sky.day;
  state.game.lastNight = sky.night;
  state.menuHasGame = true;
  state.scene = 'playing';
  state.overlay = null;
  toast = null;
  showToast(WORDS.toasts.welcome, 4.6);
  saveGameState();
  startMusic();
  requestAutoFullscreen();
  setTimeout(() => {
    if (state.scene === 'playing') showToast(WORDS.toasts.tillHint, 4.4);
  }, 2600);
}

// ------------------------------------------------------------
// Time of day.
// ------------------------------------------------------------
function localHourAt(ms) {
  const d = new Date(ms);
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
}

function isNightAt(ms) {
  const hour = localHourAt(ms);
  return hour >= 19 || hour < 6;
}

// Grandma's hours: she is asleep (and the cottage lights are out) from
// 21:00 until 07:00. No visits during that window; Zs drift from the
// house chimney while she sleeps.
function isSleepHour(hour) {
  return hour >= 21 || hour < 7;
}

// The time a plant would have spent growing between two moments, with the
// night hours counted at the slower overnight rate. Anything longer than a
// day is capped because it is already more than enough to finish every flower.
function weightedGrowthSeconds(fromMs, toMs) {
  const cap = 24 * 60 * 60 * 1000;
  const start = Math.max(fromMs, toMs - cap);
  const step = 60 * 1000;
  let total = 0;
  for (let cursor = start; cursor < toMs; cursor += step) {
    const end = Math.min(cursor + step, toMs);
    const night = isNightAt((cursor + end) / 2);
    total += ((end - cursor) / 1000) * (night ? GROWTH.nightMultiplier : 1);
  }
  return total;
}

function getSkyState(game) {
  let hour;
  let day;

  if (REAL_TIME) {
    // The garden keeps the same clock as the player's computer, so the sky
    // outside the window always matches the sky over the farm.
    const now = new Date();
    hour = localHourAt(now.getTime());
    const first = new Date(game.startedAt || now.getTime());
    const firstMidnight = new Date(first.getFullYear(), first.getMonth(), first.getDate()).getTime();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    day = 1 + Math.max(0, Math.round((todayMidnight - firstMidnight) / 86400000));
  } else {
    const absolute = START_HOUR + game.time * HOURS_PER_SECOND;
    hour = absolute % 24;
    day = 1 + Math.floor(absolute / 24);
  }

  const night = hour >= 19 || hour < 6;
  let phase = 'DAY';
  if (hour >= 5 && hour < 7) phase = 'DAWN';
  else if (hour >= 7 && hour < 11) phase = 'MORNING';
  else if (hour >= 11 && hour < 17) phase = 'DAY';
  else if (hour >= 17 && hour < 19) phase = 'DUSK';
  else phase = 'NIGHT';

  let tint = null;
  if (hour >= 18 && hour < 19) {
    tint = `rgba(112, 64, 94, ${0.1 + (hour - 18) * 0.12})`;
  } else if (hour >= 19 || hour < 5) {
    const depth = hour >= 19
      ? smoothstep(19, 22, hour) * 0.32 + 0.2
      : hour < 4 ? 0.52 : 0.32 + ((5 - hour) / 4) * 0.2;
    tint = `rgba(13, 21, 49, ${clamp(depth, 0, 0.56)})`;
  } else if (hour >= 5 && hour < 7) {
    tint = `rgba(250, 144, 92, ${(1 - smoothstep(5, 7, hour)) * 0.12})`;
  }

  const mins = Math.floor((hour % 1) * 60);
  const hh = String(Math.floor(hour)).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  return { hour, day, night, phase, tint, clock: `${hh}:${mm}`, growth: night ? GROWTH.nightMultiplier : 1 };
}


function resumeFarm() {
  camera.x = 0;
  camera.y = 0;
  if (!state.game) {
    newGame();
    return;
  }
  state.scene = 'playing';
  state.overlay = null;
  startMusic();
  requestAutoFullscreen();
  if (state.resumedFromSave) {
    state.resumedFromSave = false;
    showToast(WORDS.toasts.welcomeBack, 3.4, C.goldLight);
  } else {
    showToast(WORDS.toasts.back, 2.0);
  }
}

function openHelp(from) {
  state.helpBack = from;
  state.overlay = 'help';
}

function closeHelp() {
  if (state.helpBack === 'settings') state.overlay = 'settings';
  else state.overlay = null;
}

function selectHotbarSlot(slot) {
  const game = state.game;
  if (!game) return;
  if (slot < 0 || slot >= HOTBAR_SLOTS) return;
  grannyPlayerActive(game);
  game.selectedSlot = slot;
  saveGameState();
  const id = hotbarItem(game, slot);
  if (!id) {
    showToast(WORDS.toasts.emptySlot(slot + 1), 1.6);
  } else {
    showToast(WORDS.toasts.slotSelected(itemDef(id).name, slot + 1), 1.2);
  }
}

// ------------------------------------------------------------
// Farm interactions.
// ------------------------------------------------------------
function plotRect(index) {
  const col = index % FARM.cols;
  const row = Math.floor(index / FARM.cols);
  return {
    x: FARM.x + col * (FARM.tw + FARM.gapX),
    y: FARM.y + row * (FARM.th + FARM.gapY),
    w: FARM.tw,
    h: FARM.th,
  };
}

function plotAt(x, y) {
  for (let i = 0; i < FARM.cols * FARM.rows; i++) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y - 8 && y <= r.y + r.h) return i;
  }
  return -1;
}

function stageName(plant) {
  if (!plant) return '';
  if (plant.ready) return WORDS.stages.inBloom;
  if (plant.progress < 0.1) return WORDS.stages.seed;
  if (plant.progress < 0.28) return WORDS.stages.sprout;
  if (plant.progress < 0.5) return WORDS.stages.seedling;
  if (plant.progress < 0.7) return WORDS.stages.leafing;
  if (plant.progress < 0.9) return WORDS.stages.budding;
  return WORDS.stages.opening;
}

function addParticle(game, p) {
  if (game.particles.length > 180) game.particles.shift();
  game.particles.push(p);
}

function burstDirt(game, x, y) {
  for (let i = 0; i < 13; i++) {
    addParticle(game, {
      type: 'pixel', x, y, vx: (Math.random() - 0.5) * 38,
      vy: -12 - Math.random() * 24, gravity: 80, life: 0.45 + Math.random() * 0.35,
      max: 0.8, size: 1 + Math.floor(Math.random() * 2),
      color: [C.soil, C.soilLight, C.soilDark, C.soilDeep][i % 4],
    });
  }
}

function burstWater(game, x, y) {
  for (let i = 0; i < 12; i++) {
    addParticle(game, {
      type: 'drop', x: x + (Math.random() - 0.5) * 10, y,
      vx: (Math.random() - 0.5) * 26, vy: -20 - Math.random() * 22,
      gravity: 110, life: 0.4 + Math.random() * 0.35, max: 0.75,
      size: 1 + Math.floor(Math.random() * 2),
      color: i % 3 === 0 ? C.waterLight : C.waterMid,
    });
  }
}

function burstHarvest(game, x, y, amount) {
  for (let i = 0; i < 9; i++) {
    addParticle(game, {
      type: 'spark', x, y: y - 8,
      vx: (Math.random() - 0.5) * 42, vy: -18 - Math.random() * 26,
      gravity: 45, life: 0.7 + Math.random() * 0.45, max: 1.15,
      size: 1 + Math.floor(Math.random() * 2),
      color: i % 2 ? C.gold : C.goldLight,
    });
  }
  for (let i = 0; i < 4; i++) {
    addParticle(game, {
      type: 'coin', x: x + (Math.random() - 0.5) * 14, y: y - 6,
      vx: (Math.random() - 0.5) * 26, vy: -30 - Math.random() * 18,
      gravity: 120, life: 0.65 + Math.random() * 0.45, max: 1.1,
      size: 2, color: C.gold,
    });
  }
  game.floaters.push({ text: `+${amount}`, x, y: y - 19, life: 1.4, max: 1.4, color: C.goldLight });
}

function burstBloom(game, x, y) {
  for (let i = 0; i < 7; i++) {
    addParticle(game, {
      type: 'spark', x, y: y - 12, vx: (Math.random() - 0.5) * 23,
      vy: -8 - Math.random() * 18, gravity: 18, life: 0.9 + Math.random() * 0.5,
      max: 1.4, size: 1, color: i % 2 ? C.goldLight : C.cream,
    });
  }
}

function harvestPlot(game, index) {
  const plot = game.plots[index];
  const plant = plot.plant;
  if (!plant) return;
  const spec = SPECIES[plant.type];
  const r = plotRect(index);
  game.coins += spec.sell;
  burstHarvest(game, r.x + r.w / 2, r.y + 28, spec.sell);
  playCoinSound();
  plot.plant = null;
  plot.wet = false;
  plot.tilled = true;
  showToast(WORDS.toasts.harvested(spec.name, spec.sell), 3.1, C.goldLight);
  saveGameState();
}

function handleClick(x, y) {
  const buttons = ui;
  for (let i = buttons.length - 1; i >= 0; i--) {
    if (pointInRect(x, y, buttons[i])) {
      if (buttons[i].action) {
        // Button click sound: real buttons only — not panel blockers or
        // disabled buttons, and never for field/plot/tree clicks below.
        if (!buttons[i].blocker && !buttons[i].disabled) playButtonClick();
        buttons[i].action();
      }
      return;
    }
  }

  if (state.scene === 'menu') {
    if (!state.overlay) handleAmbientClick(x, y, 'menu');
    return;
  }

  if (state.scene !== 'playing' || state.overlay) return;
  const game = state.game;
  grannyPlayerActive(game);
  // Buttons above are screen-space; the field itself is world-space.
  const wx = x + camera.x;
  const wy = y + camera.y;
  if (wildCoinAt(wx, wy)) { collectWildCoin(); return; }
  const index = plotAt(wx, wy);
  if (index < 0) {
    handleAmbientClick(wx, wy, 'game');
    return;
  }
  const plot = game.plots[index];
  const r = plotRect(index);

  if (!plot.tilled) {
    plot.tilled = true;
    plot.grass = 0;
    burstDirt(game, r.x + r.w / 2, r.y + 30);
    playTillSound();
    showToast(WORDS.toasts.tilled, 3.0);
    saveGameState();
    return;
  }

  if (!plot.plant) {
    let itemId = selectedHotbarItem(game);
    let rescued = false;
    if (!itemId) {
      const hasSeeds = inventoryItems(game).some((id) => {
        const def = itemDef(id);
        return def && def.kind === 'seed';
      });
      const hasGrowing = game.plots.some((p) => p.plant);
      if (!hasSeeds && !hasGrowing && game.coins < SPECIES.daisy.cost) {
        // Grandma's safety seed goes straight onto the hotbar so a new farm
        // can never dead-end with an empty inventory and no coins.
        addInventoryItem(game, 'daisy', 1);
        itemId = 'daisy';
        rescued = true;
      } else {
        if (!grannyStuckAttempt(game, hasSeeds ? 'hotbar' : 'shop')) {
          showToast(hasSeeds ? WORDS.toasts.hotbarEmptyWithSeeds : WORDS.toasts.noSeedsHint, 3.0, C.goldLight);
        }
        return;
      }
    }
    const def = itemDef(itemId);
    if (!def || def.kind !== 'seed') {
      showToast(WORDS.toasts.notPlantable(def ? def.name : 'ITEM'), 2.6, C.goldLight);
      return;
    }
    takeInventoryItem(game, itemId, 1);
    const type = def.seed || itemId;
    plot.plant = {
      type,
      progress: 0.015,
      watered: false,
      ready: false,
      phase: Math.random() * Math.PI * 2,
      thirst: 0,
      warned: false,
      playerPlanted: true,
    };
    plot.wet = false;
    plot.grass = 0;
    const spec = SPECIES[type];
    burstDirt(game, r.x + r.w / 2, r.y + 29);
    playPlantSound();
    game.floaters.push({
      text: WORDS.hud.planted(spec.name), x: r.x + r.w / 2, y: r.y - 2,
      life: 1.5, max: 1.5, color: C.cream,
    });
    const grannySpoke = rescued && showGranny('happy', WORDS.granny.spareSeed, {
      force: true, queue: true, duration: 8.0,
    });
    const rescueToast = rescued && !grannySpoke;
    showToast(
      rescueToast ? WORDS.toasts.spareSeed : WORDS.toasts.planted(spec.name),
      rescueToast ? 3.5 : 2.7,
      rescueToast ? C.goldLight : C.cream,
    );
    if (game.tutorialStep === 0) {
      game.tutorialStep = 1;
      setTimeout(() => {
        if (state.scene === 'playing' && state.game === game) {
          showToast(WORDS.toasts.waterHint, 4.0);
        }
      }, 1800);
    }
    saveGameState();
    return;
  }

  if (plot.plant.ready) {
    harvestPlot(game, index);
    return;
  }

  if (!plot.plant.watered) {
    if (waterAmount(game) < WATER.waterCost) {
      game.floaters.push({
        text: WORDS.hud.noWater, x: r.x + r.w / 2, y: r.y - 2,
        life: 1.5, max: 1.5, color: C.waterLight,
      });
      return;
    }
    game.water = waterAmount(game) - WATER.waterCost;
    plot.plant.watered = true;
    plot.plant.thirst = 0;
    plot.plant.warned = false;
    plot.wet = true;
    burstWater(game, r.x + r.w / 2, r.y + 24);
    playWaterPlantSound();
    showToast(WORDS.toasts.watered, 2.7, C.waterLight);
    if (game.tutorialStep <= 1) {
      game.tutorialStep = 2;
      setTimeout(() => {
        if (state.scene === 'playing' && state.game === game) {
          showToast(WORDS.toasts.harvestHint, 4.2);
        }
      }, 1800);
    }
    saveGameState();
  } else {
    showToast(WORDS.toasts.growing, 2.0);
  }
}

function updateParticles(game, dt) {
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      game.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.gravity || 0) * dt;
    if (p.type === 'coin' || p.type === 'spark') p.vx *= 0.985;
  }
  for (let i = game.floaters.length - 1; i >= 0; i--) {
    const f = game.floaters[i];
    f.life -= dt;
    f.y -= 15 * dt;
    if (f.life <= 0) game.floaters.splice(i, 1);
  }
}

// Advance every plant using real elapsed time, not animation frames. This is
// what lets the garden keep growing while the tab is hidden or the game is
// closed, and it also counts time spent paused or browsing the shop.
function advanceGarden(game, now) {
  const from = game.lastGrowthAt || now;
  if (now <= from) {
    game.lastGrowthAt = now;
    return;
  }

  const growthSeconds = weightedGrowthSeconds(from, now);
  for (let i = 0; i < game.plots.length; i++) {
    const plot = game.plots[i];
    const plant = plot.plant;
    if (plant) {
      if (plant.ready) continue;
      const spec = SPECIES[plant.type];
      if (!spec) continue;
      // Unwatered plants do not grow at all until they are watered.
      const waterBoost = plant.watered ? GROWTH.wateredMultiplier : 0;
      plant.progress += (growthSeconds / spec.grow) * waterBoost;
      if (plant.progress >= 1) {
        plant.progress = 1;
        plant.ready = true;
        const r = plotRect(i);
        burstBloom(game, r.x + r.w / 2, r.y + 25);
        noteGrannyBloom(game, plant);
        if (game.tutorialStep === 2) {
          game.tutorialStep = 3;
          showToast(WORDS.toasts.firstBloom, 4.2, C.goldLight);
        }
      }
    } else if (plot.tilled) {
      // Left alone, tilled soil slowly grows back to grass.
      plot.grass = clamp(
        (plot.grass || 0) + growthSeconds / GROWTH.grassRegrowSeconds, 0, 1,
      );
      if (plot.grass >= 1) {
        plot.tilled = false;
        plot.wet = false;
        plot.grass = 0;
      }
    }
  }
  game.lastGrowthAt = now;
}

function updateGame(dt) {
  const game = state.game;
  if (!game) return;
  const sky = getSkyState(game);
  game.day = sky.day;

  if (sky.night !== game.lastNight) {
    if (sky.night) {
      showToast(WORDS.toasts.nightfall, 4.6, '#b9d3f0');
    } else {
      showToast(WORDS.toasts.morning, 4.0, C.goldLight);
    }
    game.lastNight = sky.night;
  }

  advanceGarden(game, Date.now());
  updateGrannyMoments(game, dt);
  updateParticles(game, dt);
}

// ------------------------------------------------------------
// Ambient life: rustling trees.
// ------------------------------------------------------------
function updateAmbient(dt) {
  for (let i = ambient.particles.length - 1; i >= 0; i--) {
    const p = ambient.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      ambient.particles.splice(i, 1);
      continue;
    }
    if (p.type === 'ring') continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.gravity || 0) * dt;
    p.vx *= Math.pow(p.drag || 0.55, dt);
  }
}

// The farm is a quiet meadow. Clicking the trees shakes loose a few leaves.
function treeAt(x, y, scene) {
  const trees = scene === 'menu' ? MENU_TREES : GAME_TREES;
  for (const tree of trees) {
    const v = tree.v;
    const pine = v === 'pine';
    const willow = v === 'willow';
    const poplar = v === 'poplar';
    const birch = v === 'birch';
    const canopyY = tree.y - (pine ? 28 : willow ? 30 : poplar ? 40 : birch ? 38 : 36) * tree.s;
    const rx = (pine ? 17 : willow ? 27 : poplar ? 14 : birch ? 16 : 24) * tree.s;
    const ry = (pine ? 26 : willow ? 17 : poplar ? 28 : 26) * tree.s;
    const dx = (x - tree.x) / rx;
    const dy = (y - canopyY) / ry;
    if (dx * dx + dy * dy <= 1) return tree;
  }
  return null;
}

function spawnLeaves(tree, count = 12, clickX = null, clickY = null) {
  // Leaves shake loose where the player clicked on the canopy, not from a
  // fixed spot on the tree; without a click point, use the canopy center.
  const cx = clickX === null ? tree.x : clickX;
  const cy = clickY === null ? tree.y - 45 * tree.s : clickY;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 11 * tree.s;
    const px0 = cx + Math.cos(a) * r;
    const py0 = cy + Math.sin(a) * r * 0.7;
    addAmbientParticle({
      type: 'leaf',
      x: px0,
      y: py0,
      vx: (Math.random() - 0.5) * 36 + Math.cos(a) * 9,
      vy: 6 + Math.random() * 16,
      gravity: 22, drag: 0.3, life: 1.0 + Math.random() * 0.7, max: 1.7,
      size: 1 + Math.floor(Math.random() * 2),
      color: i % 3 === 0 ? C.leafLight : i % 3 === 1 ? C.leaf : '#6f9a4f',
    });
  }
}

// Rare reward for rustling: 1 in 300 canopy clicks startles a bird out
// of the leaves and it flaps away across the meadow.
function spawnBird(tree, x, y) {
  const dir = Math.random() < 0.5 ? -1 : 1;
  addAmbientParticle({
    type: 'bird', x, y,
    vx: dir * (34 + Math.random() * 30),
    vy: -26 - Math.random() * 22,
    gravity: -6, drag: 0.12, life: 3.4, max: 3.4,
    flap: Math.random() * 6.28,
    color: [C.blue, C.pink, C.cream, C.grassLight][Math.floor(Math.random() * 4)],
  });
}

function noteAmbientTip(kind, text) {
  if (state.scene !== 'playing' || ambient.tips[kind]) return;
  ambient.tips[kind] = true;
  showToast(text, 2.8, C.cream);
}

function handleAmbientClick(x, y, scene) {
  const tree = treeAt(x, y, scene);
  if (tree) {
    spawnLeaves(tree, 14, x, y);
    playRustleSound();
    if (Math.random() < 1 / 300) spawnBird(tree, x, y);
    noteAmbientTip('tree', WORDS.toasts.treeTip);
    return true;
  }

  return false;
}

function ambientHoverInfo(x, y, scene) {
  if (scene === 'game' && wildCoinAt(x, y)) return { kind: 'harvest', text: WORDS.tooltips.wildCoin };
  if (treeAt(x, y, scene)) return { kind: 'tree', text: WORDS.tooltips.rustle };
  return null;
}

// While Grandma sleeps (21:00-07:00) little Zs drift out of the cottage
// chimney and float up into the night, mimicking her snoring inside.
function spawnSleepZ() {
  const c = GAME_COTTAGE;
  addAmbientParticle({
    type: 'z',
    x: c.x + 72 * c.s + Math.random() * 8,
    y: c.y + 26 * c.s,
    vx: 5 + Math.random() * 7,
    vy: -11 - Math.random() * 6,
    gravity: 0, drag: 0.95, life: 3.2, max: 3.2, size: 1,
    color: Math.random() < 0.5 ? C.cream : '#b9d3f0',
  });
}

function drawAmbientParticles() {
  for (const p of ambient.particles) {
    const alpha = clamp(p.life / p.max, 0, 1);
    ctx.globalAlpha = alpha;
    if (p.type === 'ring') {
      const t = 1 - p.life / p.max;
      const r = p.size + p.grow * t;
      const steps = Math.max(10, Math.round(r * 1.7));
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        px(Math.round(p.x + Math.cos(a) * r), Math.round(p.y + Math.sin(a) * r * p.squash), 2, 1, p.color);
      }
    } else if (p.type === 'z') {
      // Pixel Z that grows as it drifts up and fades.
      const prog = 1 - clamp(p.life / p.max, 0, 1);
      const sz = prog < 0.35 ? 1 : prog < 0.75 ? 2 : 3;
      const bx = Math.round(p.x + Math.sin(globalTime * 2 + p.y * 0.2) * 2);
      const by = Math.round(p.y);
      const rows = ['11111', '00010', '00100', '01000', '11111'];
      for (let rr = 0; rr < 5; rr++) {
        for (let cc = 0; cc < 5; cc++) {
          if (rows[rr][cc] === '1') px(bx + cc * sz, by + rr * sz, sz, sz, p.color);
        }
      }
    } else if (p.type === 'bird') {
      const flap = Math.sin(globalTime * 16 + p.flap) > 0;
      const dir = p.vx >= 0 ? 1 : -1;
      const bx = Math.round(p.x);
      const by = Math.round(p.y);
      // Tail, body and head in the flight direction, beak pointing ahead.
      px(bx - dir * 5, by - 1, 3, 1, p.color);
      px(bx - dir * 2, by - 1, 5, 3, p.color);
      px(bx + dir * 3, by - 2, 2, 2, p.color);
      px(bx + dir * 3, by - 1, 1, 1, OUTLINE);
      px(bx + dir * 5, by - 1, 2, 1, C.gold);
      // Wing beats up and down.
      if (flap) {
        px(bx - dir, by - 4, 4, 2, p.color);
        px(bx - dir * 3, by - 5, 2, 1, p.color);
      } else {
        px(bx - dir, by + 2, 4, 2, p.color);
      }
    } else if (p.type === 'leaf' || p.type === 'feather') {
      const flip = Math.sin(globalTime * 9 + p.x) > 0;
      px(p.x, p.y, flip ? 1 : 2, p.size, p.color);
      if (p.type === 'leaf') px(p.x + (flip ? 1 : -1), p.y + 1, 1, 1, C.leafDark);
    } else {
      px(p.x, p.y, p.size, p.size + (p.type === 'drop' ? 1 : 0), p.color);
    }
  }
  ctx.globalAlpha = 1;
}

// Update non-game UI timers and world clock.
function update(dt) {
  globalTime += dt;
  // Holding the well refills the water meter (droplets splash off the
  // bucket) to the sound of the windlass spinning; the spin stops the
  // moment the well is released.
  // A full meter stops the well entirely: no refill, no spin, no splashes.
  const refilling = wellHeld && state.scene === 'playing' && !state.overlay && state.game
    && waterAmount(state.game) < WATER.max;
  if (refilling) {
    const game = state.game;
    const beforeWater = waterAmount(game);
    game.water = Math.min(WATER.max, beforeWater + WATER.refillPerSecond * dt);
    if (beforeWater < WATER.max && game.water >= WATER.max) {
      game.floaters.push({ text: WORDS.hud.full, x: WELL.x + WELL.w / 2, y: WELL.y - 8, life: 1.2, max: 1.2, color: C.waterLight });
    }
    // Droplets on a steady timer (not a dice roll) so holding the well
    // always shows splashes — including at a full meter.
    waterDropTimer += dt;
    while (waterDropTimer >= 0.14) {
      waterDropTimer -= 0.14;
      addAmbientParticle({
        type: 'drop',
        x: WELL.x + WELL.w / 2 + (Math.random() - 0.5) * 8,
        y: WELL.y + 34,
        vx: (Math.random() - 0.5) * 10, vy: 14,
        gravity: 70, drag: 0.3, life: 0.5, max: 0.5, size: 1,
        color: '#bfe3f5',
      });
    }
  }
  updateWaterSound(refilling);
  // The garden keeps running behind the Settings panel; only the shop,
  // inventory and help overlays hold the simulation.
  if (state.scene === 'playing' && (!state.overlay || state.overlay === 'settings')) {
    const game = state.game;
    if (game) {
      game.time += dt;
      updateGame(dt);
    }
  }
  updateAmbient(dt);
  updateWildCoin();
  // Sleeping Grandma: Zs from the cottage chimney between 21:00 and 07:00.
  if (state.scene === 'playing' && state.game
    && isSleepHour(getSkyState(state.game).hour)
    && Math.random() < dt * 2.4) {
    spawnSleepZ();
  }
  updateGranny(dt);
}

