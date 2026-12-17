'use strict';

// ============================================================================
// Saving and loading.
// The whole farm lives in browser localStorage. It is written periodically,
// whenever the page is hidden or closed, and after important actions. On the
// Android app a copy is also kept in a device file, which survives uninstalling
// or updating the app. Progress is only erased by CLEAR SAVE DATA in Settings.
// ============================================================================

let autosaveTimer = null;
let saveWarningShown = false;
let saveMirrorDirty = false;
let lastSaveMirrorAt = 0;

function saveNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function serializeGame(game) {
  const inventory = {};
  for (const id of ITEM_ORDER) {
    const count = Math.max(0, Math.floor(saveNumber(game.inventory && game.inventory[id], 0)));
    if (count > 0) inventory[id] = count;
  }
  const hotbar = [];
  for (let i = 0; i < HOTBAR_SLOTS; i++) {
    const id = game.hotbar && game.hotbar[i];
    hotbar.push(id && itemDef(id) && inventory[id] > 0 ? id : null);
  }
  const selectedSlot = Number.isInteger(game.selectedSlot)
    && game.selectedSlot >= 0 && game.selectedSlot < HOTBAR_SLOTS
    ? game.selectedSlot
    : -1;
  return {
    coins: Math.max(0, Math.floor(saveNumber(game.coins, 0))),
    water: clamp(saveNumber(game.water, WATER.max), 0, WATER.max),
    inventory,
    hotbar,
    selectedSlot,
    time: Math.max(0, saveNumber(game.time, 0)),
    startedAt: Math.max(0, saveNumber(game.startedAt, Date.now())),
    lastGrowthAt: Math.max(0, saveNumber(game.lastGrowthAt, Date.now())),
    day: Math.max(1, Math.floor(saveNumber(game.day, 1))),
    lastNight: !!game.lastNight,
    tutorialStep: clamp(Math.floor(saveNumber(game.tutorialStep, 0)), 0, 3),
    granny: {
      discovered: Array.isArray(game.granny && game.granny.discovered)
        ? game.granny.discovered.filter((id) => !!SPECIES[id])
        : [],
      lastEventAt: Math.max(0, saveNumber(game.granny && game.granny.lastEventAt, 0)),
      lastStuckAt: Math.max(0, saveNumber(game.granny && game.granny.lastStuckAt, 0)),
    },
    plots: game.plots.map((plot) => ({
      tilled: !!plot.tilled,
      wet: !!plot.wet,
      grass: clamp(saveNumber(plot.grass, 0), 0, 1),
      plant: plot.plant ? {
        type: plot.plant.type,
        progress: clamp(saveNumber(plot.plant.progress, 0), 0, 1),
        watered: !!plot.plant.watered,
        ready: !!plot.plant.ready,
        phase: saveNumber(plot.plant.phase, 0),
        thirst: Math.max(0, saveNumber(plot.plant.thirst, 0)),
        warned: !!plot.plant.warned,
        playerPlanted: !!plot.plant.playerPlanted,
      } : null,
    })),
  };
}

function restoreGame(raw, savedAt = Date.now()) {
  if (!raw || typeof raw !== 'object') return null;

  // Version 1 stored seeds and a selected species. Version 2 stores a generic
  // inventory plus hotbar references. Version 3 adds Grandma's discoveries,
  // per-plant thirst and the player-planted milestone flag. Version 4 adds
  // the water meter and per-bed grass regrowth, so older farms migrate
  // quietly on first load.
  const rawInventory = raw.inventory && typeof raw.inventory === 'object' ? raw.inventory : raw.seeds;
  const inventory = {};
  for (const id of ITEM_ORDER) {
    const count = Math.max(0, Math.floor(saveNumber(rawInventory && rawInventory[id], 0)));
    if (count > 0) inventory[id] = count;
  }

  const hotbar = Array.from({ length: HOTBAR_SLOTS }, () => null);
  let selectedSlot = -1;
  if (Array.isArray(raw.hotbar)) {
    for (let i = 0; i < HOTBAR_SLOTS; i++) {
      const id = raw.hotbar[i];
      if (id && itemDef(id) && inventory[id] > 0) hotbar[i] = id;
    }
    selectedSlot = Number.isInteger(raw.selectedSlot)
      && raw.selectedSlot >= 0 && raw.selectedSlot < HOTBAR_SLOTS
      ? raw.selectedSlot
      : -1;
  } else {
    // Old saves get their owned seeds placed on the hotbar, with the species
    // they had selected first, so their farm remains immediately playable.
    const owned = ITEM_ORDER.filter((id) => inventory[id] > 0);
    if (owned.includes(raw.selected)) {
      owned.splice(owned.indexOf(raw.selected), 1);
      owned.unshift(raw.selected);
    }
    for (let i = 0; i < Math.min(owned.length, HOTBAR_SLOTS); i++) hotbar[i] = owned[i];
    selectedSlot = hotbar[0] ? 0 : -1;
  }

  // Already-blooming flowers from an older save count as discovered, but they
  // must not fire a celebration the first time the garden is resumed.
  const savedGranny = raw.granny && typeof raw.granny === 'object' ? raw.granny : {};
  const discovered = new Set(
    Array.isArray(savedGranny.discovered)
      ? savedGranny.discovered.filter((id) => !!SPECIES[id])
      : [],
  );

  const sourcePlots = Array.isArray(raw.plots) ? raw.plots : [];
  const plots = [];
  const plotCount = FARM.cols * FARM.rows;
  for (let i = 0; i < plotCount; i++) {
    const source = sourcePlots[i] || {};
    let plant = null;
    if (source.plant && SPECIES[source.plant.type]) {
      const progress = clamp(saveNumber(source.plant.progress, 0), 0, 1);
      plant = {
        type: source.plant.type,
        progress,
        watered: !!source.plant.watered,
        ready: !!source.plant.ready || progress >= 1,
        phase: saveNumber(source.plant.phase, 0),
        thirst: Math.max(0, saveNumber(source.plant.thirst, 0)),
        warned: !!source.plant.warned,
        playerPlanted: !!source.plant.playerPlanted,
      };
      if (plant.ready) {
        plant.progress = 1;
        discovered.add(plant.type);
      }
    }
    const grass = plant ? 0 : clamp(saveNumber(source.grass, 0), 0, 1);
    plots.push({
      tilled: !!plant || (!!source.tilled && grass < 1),
      plant,
      wet: !!source.wet,
      grass,
    });
  }

  return {
    coins: Math.max(0, Math.floor(saveNumber(raw.coins, 0))),
    water: clamp(saveNumber(raw.water, WATER.max), 0, WATER.max),
    inventory,
    hotbar,
    selectedSlot,
    plots,
    granny: makeGrannyState({
      discovered: Array.from(discovered),
      lastEventAt: savedGranny.lastEventAt,
      lastStuckAt: savedGranny.lastStuckAt,
    }),
    time: Math.max(0, saveNumber(raw.time, 0)),
    startedAt: Math.max(0, saveNumber(raw.startedAt, Date.now())),
    lastGrowthAt: Math.max(0, saveNumber(raw.lastGrowthAt, saveNumber(savedAt, Date.now()))),
    day: Math.max(1, Math.floor(saveNumber(raw.day, 1))),
    lastNight: !!raw.lastNight,
    particles: [],
    floaters: [],
    tutorialStep: clamp(Math.floor(saveNumber(raw.tutorialStep, 0)), 0, 3),
    shopNotice: '',
  };
}

function saveGameState() {
  if (!state.game) return false;
  try {
    const text = JSON.stringify({
      version: SAVE.version,
      savedAt: Date.now(),
      game: serializeGame(state.game),
    });
    // Keep the previous save as a backup slot first, so a corrupt or
    // interrupted write can never destroy the only good copy.
    try {
      const prev = localStorage.getItem(SAVE.key);
      if (prev && prev !== text) localStorage.setItem(SAVE.backupKey, prev);
    } catch (e) { /* backup is best-effort */ }
    localStorage.setItem(SAVE.key, text);
    saveMirrorDirty = true;
    return true;
  } catch (error) {
    if (!saveWarningShown) {
      saveWarningShown = true;
      console.warn("Grandma's Flowers: progress could not be saved in this browser.", error);
    }
    return false;
  }
}

function tryRestoreSaveDetailed(text) {
  if (!text) return null;
  try {
    const payload = JSON.parse(text);
    // Accept any version >= 1, including saves from a NEWER build than
    // this one: restoreGame migrates known fields and ignores the rest,
    // which beats rejecting the save and starting the player over.
    if (!payload || typeof payload.version !== 'number' || payload.version < 1) return null;
    const game = restoreGame(payload.game, payload.savedAt);
    return game ? { game, savedAt: saveNumber(payload.savedAt, 0), text } : null;
  } catch (error) {
    return null;
  }
}

function tryRestoreSave(text) {
  const restored = tryRestoreSaveDetailed(text);
  return restored ? restored.game : null;
}

function loadSavedGame() {
  let mainText = null;
  let backupText = null;
  let fileText = '';
  try {
    mainText = localStorage.getItem(SAVE.key);
  } catch (error) {
    if (!saveWarningShown) {
      saveWarningShown = true;
      console.warn("Grandma's Flowers: browser storage is unavailable.", error);
    }
  }
  try { backupText = localStorage.getItem(SAVE.backupKey); } catch (e) { /* ignore */ }
  // Device-file copy (Android APK): survives install-over updates and
  // uninstall/reinstall, unlike WebView localStorage. The copy wraps the
  // save text with the language choice so a reinstall also restores the
  // language without asking again on first launch.
  let fileMeta = null;
  try {
    if (window.AndroidSave && typeof AndroidSave.read === 'function') {
      const rawFile = AndroidSave.read() || '';
      if (rawFile) {
        try {
          const parsed = JSON.parse(rawFile);
          if (parsed && typeof parsed.saveText === 'string') {
            fileText = parsed.saveText;
            fileMeta = parsed;
          } else {
            fileText = rawFile;
          }
        } catch (e) {
          fileText = rawFile;
        }
      }
    }
  } catch (e) { /* ignore */ }

  const candidates = [];
  for (const [text, source] of [[mainText, 'main'], [backupText, 'backup'], [fileText, 'file']]) {
    const restored = tryRestoreSaveDetailed(text);
    if (restored) candidates.push({ ...restored, source });
  }
  if (!candidates.length) return false;
  candidates.sort((a, b) => b.savedAt - a.savedAt);
  const best = candidates[0];
  const game = best.game;
  try { localStorage.setItem(SAVE.key, best.text); } catch (e) { /* ignore */ }
  let hasLocalLang = false;
  try { hasLocalLang = !!localStorage.getItem('grandmas-flowers-language'); } catch (e) { /* ignore */ }
  if (fileMeta && (best.source === 'file' || !hasLocalLang)) {
    if (fileMeta.language) setLanguage(fileMeta.language);
    if (fileMeta.chosen) {
      try { localStorage.setItem('grandmas-flowers-language-chosen', '1'); } catch (e) { /* ignore */ }
      languageChosen = true;
    }
  }

  // The real-world clock may have moved on since the save was written.
  // Sync the day and night state immediately so resuming does not replay
  // an old sunset toast.
  const sky = getSkyState(game);
  game.day = sky.day;
  game.lastNight = sky.night;
  state.game = game;
  state.menuHasGame = true;
  state.resumedFromSave = true;
  return true;
}

// Saves whenever the player leaves: every second while playing, when the
// page or app is hidden, frozen or closed. The device-file copy is written
// at most every 5 seconds while playing and right away on exit.
function startAutoSave() {
  if (autosaveTimer !== null) return;
  const seconds = Math.max(1, saveNumber(SAVE.autosaveSeconds, 1));
  autosaveTimer = window.setInterval(() => {
    saveGameState();
    const now = Date.now();
    if (saveMirrorDirty && now - lastSaveMirrorAt >= 5000) {
      lastSaveMirrorAt = now;
      if (mirrorSaveToDeviceFile()) saveMirrorDirty = false;
    }
  }, seconds * 1000);
  window.addEventListener('pagehide', saveGameState);
  window.addEventListener('pagehide', () => { mirrorSaveToDeviceFile(); });
  window.addEventListener('beforeunload', saveGameState);
  window.addEventListener('freeze', saveGameState);
  window.addEventListener('freeze', () => { mirrorSaveToDeviceFile(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      saveGameState();
      mirrorSaveToDeviceFile();
    }
  });
}

// Writes the current save to the Android app's device file
// (Downloads/GrandmasFlowers-save.json via the AndroidSave bridge).
// No-op in desktop browsers, where localStorage is the only copy.
function mirrorSaveToDeviceFile() {
  try {
    if (!window.AndroidSave || typeof AndroidSave.write !== 'function') return false;
    const text = localStorage.getItem(SAVE.key);
    if (!text) return false;
    const wrapped = JSON.stringify({
      saveText: text,
      language: currentLanguage,
      chosen: languageChosen,
    });
    return !!AndroidSave.write(wrapped);
  } catch (e) {
    return false;
  }
}

// CLEAR SAVE DATA: erases the farm from browser storage, the backup slot, the
// wild coin schedule and the device file. Language and volume settings stay.
// The page reloads so the title screen starts from a clean slate.
function clearAllProgress() {
  state.game = null;
  state.menuHasGame = false;
  state.resumedFromSave = false;
  saveMirrorDirty = false;
  wildCoin = null;
  wildCoinNextAt = 0;
  try {
    localStorage.removeItem(SAVE.key);
    localStorage.removeItem(SAVE.backupKey);
    localStorage.removeItem(WILD_COIN_KEY);
  } catch (e) { /* storage unavailable */ }
  try {
    if (window.AndroidSave && typeof AndroidSave.clear === 'function') AndroidSave.clear();
  } catch (e) { /* device file unavailable */ }
  location.reload();
}
