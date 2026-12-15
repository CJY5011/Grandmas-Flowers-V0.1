'use strict';

// ============================================================================
// Saving and loading.
// The whole farm lives in browser localStorage. It is written periodically,
// whenever the page is hidden or closed, and after important actions.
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
  // Device-file mirror (Android APK): survives install-over updates and
  // even uninstall/reinstall, unlike WebView localStorage. The mirror
  // wraps the save text with the language choice so a reinstall also
  // restores language without re-asking on first launch.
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

function startAutoSave() {
  if (autosaveTimer !== null) return;
  const seconds = Math.max(1, saveNumber(SAVE.autosaveSeconds, 1));
  autosaveTimer = window.setInterval(() => {
    saveGameState();
    // Mirror to the device file at most every 15s (and on pagehide below):
    // cheap insurance that survives WebView storage loss entirely.
    const now = Date.now();
    if (saveMirrorDirty && now - lastSaveMirrorAt >= 15000) {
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
    if (document.visibilityState === 'hidden') saveGameState();
  });
}

// Writes the current localStorage save to the APK's device-file mirror
// (Downloads/GrandmasFlowers-save.json via the AndroidSave bridge).
// No-op in desktop browsers, where localStorage is the device save.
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

// ------------------------------------------------------------
// Save export/import codes: a base64 snapshot the player can copy out
// of the game (e.g. before uninstalling or updating the phone app) and
// paste back in afterwards. Stored saves survive install-over updates
// by themselves; this covers reinstalls and device moves.
// ------------------------------------------------------------
// Short save codes: the full JSON save is renamed to single-letter keys
// and gzipped (when CompressionStream exists) before base64url encoding,
// which makes the code roughly 4x shorter than the raw JSON. Old-style
// codes (plain base64 of the raw JSON) still import fine.
const SAVE_CODE_KEYS = {
  version: 'V', savedAt: 'A', game: 'G',
  coins: 'c', water: 'w', inventory: 'i', hotbar: 'h', selectedSlot: 's',
  time: 't', startedAt: 'a', lastGrowthAt: 'l', day: 'd', lastNight: 'n',
  tutorialStep: 'u', granny: 'g', discovered: 'v', lastEventAt: 'e',
  lastStuckAt: 'k', plots: 'p', tilled: 'T', wet: 'W', grass: 'r',
  plant: 'P', type: 'y', progress: 'o', watered: 'm', ready: 'b',
  phase: 'f', thirst: 'q', warned: 'z', playerPlanted: 'j',
};
const SAVE_CODE_KEYS_REVERSE = {};
for (const [longKey, shortKey] of Object.entries(SAVE_CODE_KEYS)) {
  SAVE_CODE_KEYS_REVERSE[shortKey] = longKey;
}

function renameSaveKeys(value, map) {
  if (Array.isArray(value)) return value.map((v) => renameSaveKeys(v, map));
  if (value && typeof value === 'object') {
    const out = {};
    for (const k of Object.keys(value)) out[map[k] || k] = renameSaveKeys(value[k], map);
    return out;
  }
  return value;
}

function bytesToBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(text) {
  const b64 = String(text).replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function gzipBytes(bytes) {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch (e) { return null; }
}

async function gunzipBytes(bytes) {
  if (typeof DecompressionStream === 'undefined') return null;
  try {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch (e) { return null; }
}

async function exportSaveCode() {
  saveGameState();
  let raw = null;
  try { raw = localStorage.getItem(SAVE.key) || localStorage.getItem(SAVE.backupKey); } catch (e) { /* ignore */ }
  if (!raw) return '';
  try {
    const payload = JSON.parse(raw);
    const compact = renameSaveKeys(
      { version: 2, savedAt: payload.savedAt, game: payload.game },
      SAVE_CODE_KEYS,
    );
    let bytes = new TextEncoder().encode(JSON.stringify(compact));
    const gz = await gzipBytes(bytes);
    if (gz) bytes = gz;
    return bytesToBase64Url(bytes);
  } catch (e) {
    return btoa(unescape(encodeURIComponent(raw))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
}

async function importSaveCode(code) {
  try {
    let bytes = base64UrlToBytes(String(code || '').trim());
    if (bytes.length > 1 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
      const out = await gunzipBytes(bytes);
      if (!out) return false;
      bytes = out;
    }
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    let normalized = payload;
    if (payload && typeof payload === 'object' && ('G' in payload || payload.V === 2)) {
      const expanded = renameSaveKeys(payload, SAVE_CODE_KEYS_REVERSE);
      normalized = { version: expanded.version, savedAt: expanded.savedAt, game: expanded.game };
    }
    const game = restoreGame(normalized && normalized.game, normalized && normalized.savedAt);
    if (!game) return false;
    const text = JSON.stringify({
      version: SAVE.version,
      savedAt: Date.now(),
      game: serializeGame(game),
    });
    localStorage.setItem(SAVE.key, text);
    try { localStorage.setItem(SAVE.backupKey, text); } catch (e) { /* ignore */ }
    return true;
  } catch (e) {
    return false;
  }
}

function openSavePanel(mode) {
  const panel = document.getElementById('save-panel');
  if (!panel) return;
  const text = document.getElementById('save-text');
  const title = document.getElementById('save-panel-title');
  const msg = document.getElementById('save-panel-msg');
  const copyBtn = document.getElementById('save-copy');
  const importBtn = document.getElementById('save-import-btn');
  const exporting = mode === 'export';
  title.textContent = exporting
    ? 'Export save — copy this code somewhere safe, then paste it back after reinstalling or updating.'
    : 'Import save — paste a code you exported earlier, then press Import.';
  copyBtn.style.display = exporting ? '' : 'none';
  importBtn.style.display = exporting ? 'none' : '';
  text.value = exporting ? 'Compressing…' : '';
  msg.textContent = '';
  panel.hidden = false;
  if (exporting) {
    exportSaveCode().then((code) => {
      text.value = code;
      text.focus();
      text.select();
      try { document.execCommand('copy'); msg.textContent = 'Copied!'; } catch (e) { /* manual copy still works */ }
    });
  } else {
    text.focus();
  }
}

(function wireSavePanel() {
  const panel = document.getElementById('save-panel');
  if (!panel) return;
  const text = document.getElementById('save-text');
  const msg = document.getElementById('save-panel-msg');
  document.getElementById('save-copy').addEventListener('click', () => {
    text.focus();
    text.select();
    try {
      document.execCommand('copy');
      msg.textContent = 'Copied!';
    } catch (e) {
      msg.textContent = 'Long-press the code above to copy it.';
    }
  });
  document.getElementById('save-import-btn').addEventListener('click', async () => {
    if (await importSaveCode(text.value)) {
      msg.textContent = 'Imported! Reloading…';
      setTimeout(() => location.reload(), 400);
    } else {
      msg.textContent = 'That code did not work — check you pasted the whole thing.';
    }
  });
  document.getElementById('save-close').addEventListener('click', () => {
    panel.hidden = true;
  });
})();
