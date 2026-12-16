'use strict';

// ============================================================================
// SETTINGS
// Numbers that shape the whole farm. Edit, save, refresh index.html.
// ============================================================================

let W = 640;                  // internal canvas width in pixels (grows only sideways on ultrawide)
let H = 360;                  // internal canvas height in pixels (always landscape)
const WORLD_W = 960;          // explorable farm world: the original 640x360 view
const WORLD_H = 480;          // extended rightward and downward only (pan range)
const camera = { x: 0, y: 0 }; // world-space offset of the top-left of the screen
const HUD_H = 36;             // top bar height
let TRAY_Y = 290;             // where the hotbar dock starts (kept 70px above H)
const HOTBAR_SLOTS = 6;       // fixed number of hotbar slots

const REAL_TIME = true;       // follow the computer clock: 1 real second = 1 game second
const DAY_SECONDS = 300;      // day length used only when REAL_TIME is false
const START_HOUR = 8;         // starting hour used only when REAL_TIME is false
const HOURS_PER_SECOND = 24 / DAY_SECONDS;

// Automatic progress saving (browser localStorage).
const SAVE = {
  key: 'grandmas-flowers-save',
  backupKey: 'grandmas-flowers-save-backup',
  version: 4,
  autosaveSeconds: 1,
};

const FARM = {
  x: 179,
  y: 96,
  cols: 6,
  rows: 3,
  tw: 42,                     // bed width
  th: 34,                     // bed height
  gapX: 6,
  gapY: 8,
};
FARM.width = FARM.cols * FARM.tw + (FARM.cols - 1) * FARM.gapX;
FARM.height = FARM.rows * FARM.th + (FARM.rows - 1) * FARM.gapY;

const GROWTH = {
  nightMultiplier: 0.5,       // plants grow at half speed at night
  wateredMultiplier: 1.25,    // watering speeds growth by 25%
  grassRegrowSeconds: 90,     // alone time for a tilled bed to turn back to grass
};

// The watering can: a shared water meter, spent watering plants and
// refilled by holding the well on the right side of the farm.
const WATER = {
  max: 100,
  waterCost: 10,              // units spent per watering
  refillPerSecond: 40,        // units gained while holding the well
};

const WELL = { x: 492, y: 136, w: 40, h: 54 };

// Grandma only visits when something needs attention or is worth celebrating.
// Thirst and idle timers count seconds of active play; repeat visits are also
// spaced out in real time so they never stack up while browsing a menu.
const GRANNY = {
  thirstSeconds: 14,          // dry growing time before a thirsty-plant visit
  eventCooldownSeconds: 24,   // minimum gap between repeatable visits
  stuckWindowSeconds: 12,     // failed clicks must happen this close together
  stuckClicks: 2,             // failed clicks before a stuck hint
  stuckCooldownSeconds: 50,   // minimum gap between stuck hints
  idleSeconds: 45,            // quiet time before a gentle nudge
  popupSeconds: 8.5,          // how long a visit stays on screen
  portraitHeight: 91,         // on-screen height of Grandma's portrait in pixels
};

// What a brand-new farm starts with.
const STARTING = {
  coins: 10,
  seeds: { daisy: 2, tulip: 1, lavender: 0, sunflower: 0, rose: 0, moonflower: 0 },
  tilledPlots: 6,
  plants: [
    { plot: 0, type: 'daisy', progress: 0.52, watered: true, wet: true, phase: 0.2 },
    { plot: 1, type: 'daisy', progress: 0.26, watered: false, wet: false, phase: 2.1 },
    { plot: 2, type: 'tulip', progress: 0.78, watered: true, wet: true, phase: 4.2 },
  ],
};
