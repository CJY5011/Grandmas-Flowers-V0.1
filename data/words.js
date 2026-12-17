'use strict';

// ============================================================================
// WORDS
// Every line of text the player can read. Change the wording here, save, and
// refresh index.html. Entries written as functions fill in a flower name,
// price or stage, for example: WORDS.shop.buy('12') -> 'BUY 12C'.
// ============================================================================

const WORDS = {
  menu: {
    brand: "GRANDMA'S",
    title: 'FLOWERS',
    start: 'START FARM',
    resume: 'CONTINUE FARM',
    howTo: 'HOW TO FARM',
    waiting: 'YOUR GARDEN GROWS WHILE YOU ARE AWAY.',
    version: "GRANDMA'S FLOWERS V0.3",
    pressEnter: 'PRESS ENTER TO BEGIN',
    pressEnterContinue: 'PRESS ENTER TO CONTINUE',
  },

  hud: {
    day: (n) => `DAY ${n}`,
    shop: 'SHOP',
    settings: 'SETTINGS',
    inventory: 'INVENTORY',
    count: (n) => `X${n}`,
    full: 'FULL',
    noWater: 'NO WATER',
    planted: (name) => `${name} PLANTED`,
  },

  inventory: {
    title: 'INVENTORY',
    subtitle: 'DRAG AN ITEM INTO A HOTBAR SLOT BELOW.',
    empty: 'YOUR INVENTORY IS EMPTY.',
    emptyHint: 'PRESS B TO VISIT THE SHOP AND BUY SEEDS.',
  },

  granny: {
    name: 'GRANDMA',
    thirsty: (name) => `THIS POOR ${name} IS THIRSTY, DEAR. CLICK IT ONCE TO WATER IT.`,
    firstBloom: (name) => `YOUR FIRST ${name} IS IN BLOOM! WHAT A BEAUTY. GRANDMA IS SO PROUD.`,
    allBlooms: 'EVERY BLOOM IN THE GARDEN! WHAT A GARDEN YOU HAVE GROWN. I COULD NOT BE PROUDER.',
    stuckHotbar: 'DRAG A SEED INTO THE HOTBAR, DEAR.',
    stuckShop: 'OUT OF SEEDS, DEAR? PRESS B TO VISIT THE SHOP AND BUY A FEW MORE.',
    stuckRescue: 'NO SEEDS OR COINS, DEAR? CLICK A BED AND I WILL LEAVE A SPARE DAISY.',
    readyBlooms: 'YOUR BLOOMS ARE READY, DEAR. CLICK A SPARKLING FLOWER TO HARVEST IT.',
    spareSeed: 'THERE YOU GO, DEAR. A SPARE DAISY SEED, JUST FOR YOU.',
  },

  shop: {
    title: 'SEED SHOP',
    subtitle: 'RARE BLOOMS, FAIR PRICES, AND A LITTLE PATIENCE.',
    grow: (seconds) => `GROW ${seconds}S`,
    sell: (price) => `SELL ${price}C`,
    own: (n) => `OWN ${n}`,
    buy: (price) => `BUY ${price}`,
    hotbarSlot: (n) => `HOTBAR ${n}`,
    notEnough: (name) => `NOT ENOUGH COINS FOR ${name}. HARVEST A FEW MORE BLOOMS!`,
    added: (name) => `${name} SEED ADDED.`,
  },

  help: {
    title: 'HOW TO FARM',
    steps: [
      'CLICK A GRASSY BED TO TILL THE SOIL.',
      'OPEN THE INVENTORY AND DRAG A SEED INTO A HOTBAR SLOT.',
      'CLICK A HOTBAR SLOT OR PRESS 1-6 TO SELECT IT.',
      'CLICK A TILLED BED TO PLANT THE SELECTED SEED.',
      'CLICK A SPROUT ONCE TO WATER IT.',
      'HARVEST BLOOMS FOR COINS. NIGHT GROWTH IS X0.5.',
    ],
    controls: [
      ['I', 'INVENTORY'],
      ['B', 'SHOP'],
      ['H', 'HELP'],
      ['ESC', 'SETTINGS'],
      ['F', 'FULLSCREEN'],
    ],
    back: 'BACK',
  },

  settings: {
    title: 'SETTINGS',
    resume: 'BACK TO FARM',
    sound: 'CONTROLS',
    music: 'MUSIC',
    masterVolume: 'MASTER VOLUME',
    language: 'LANGUAGE',
    clearData: 'CLEAR SAVE DATA',
    clearTitle: 'CLEAR SAVE DATA?',
    clearLine1: 'THIS DELETES YOUR FARM AND COINS',
    clearLine2: 'FROM THIS DEVICE FOR GOOD.',
    clearYes: 'ERASE EVERYTHING',
    clearNo: 'CANCEL',
    back: 'BACK',
    howTo: 'HOW TO FARM',
    returnTitle: 'RETURN TO TITLE',
  },

  tooltips: {
    till: 'TILL SOIL',
    noSeeds: 'NO SEEDS  •  PRESS B TO SHOP',
    hotbarEmpty: 'DRAG A SEED INTO A HOTBAR SLOT',
    plant: (name) => `PLANT ${name}`,
    harvest: (name, price) => `HARVEST ${name}  +${price}C`,
    water: (name) => `WATER ${name}`,
    growing: (name, stage) => `${name}  •  ${stage}`,
    rustle: 'RUSTLE THE TREE',
    wildCoin: 'WILD COIN  •  COLLECT',
  },

  stages: {
    inBloom: 'IN BLOOM',
    seed: 'SEED',
    sprout: 'SPROUT',
    seedling: 'SEEDLING',
    leafing: 'LEAFING',
    budding: 'BUDDING',
    opening: 'OPENING',
  },

  toasts: {
    welcome: 'WELCOME HOME! OPEN THE INVENTORY AND DRAG YOUR SEEDS ONTO THE HOTBAR.',
    tillHint: 'CLICK A GRASSY BED TO TILL IT. THEN DRAG A SEED INTO A HOTBAR SLOT.',
    back: 'BACK TO THE GARDEN.',
    welcomeBack: 'WELCOME BACK  •  YOUR GARDEN KEPT GROWING.',
    noSeedsHint: 'NO SEEDS IN YOUR INVENTORY. PRESS B TO VISIT THE SHOP.',
    hotbarEmptyWithSeeds: 'THAT HOTBAR SLOT IS EMPTY. DRAG A SEED INTO IT FROM THE INVENTORY.',
    emptySlot: (n) => `HOTBAR SLOT ${n} IS EMPTY.`,
    slotSelected: (name, n) => `${name} READY IN SLOT ${n}.`,
    itemToHotbar: (name, n) => `${name} PLACED IN HOTBAR SLOT ${n}.`,
    dragToHotbar: 'DRAG THIS ITEM INTO A HOTBAR SLOT BELOW.',
    notPlantable: (name) => `${name} CANNOT BE PLANTED HERE.`,
    tilled: 'SOIL TILLED. DRAG A SEED INTO A HOTBAR SLOT, THEN CLICK AGAIN.',
    planted: (name) => `${name} PLANTED. WATCH IT GROW, LEAF BY LEAF.`,
    spareSeed: 'GRANDMA LEFT A SPARE DAISY SEED BY THE GATE. PLANTED FOR YOU!',
    waterHint: 'WATER A SPROUT ONCE FOR A SMALL GROWTH BOOST.',
    watered: 'WATERED. THIS BLOOM WILL GROW A LITTLE FASTER.',
    harvestHint: 'WHEN IT SPARKLES, CLICK TO HARVEST AND EARN COINS.',
    growing: 'THIS FLOWER IS GROWING. CHECK BACK SOON.',
    firstBloom: 'YOUR FIRST BLOOM IS READY! CLICK IT TO HARVEST.',
    harvested: (name, price) => `${name} HARVESTED  •  +${price} COINS`,
    nightfall: 'NIGHTFALL  •  FLOWERS GROW AT HALF SPEED UNTIL MORNING.',
    morning: 'MORNING LIGHT  •  FULL GROWTH SPEED RESTORED.',
    fullscreenUnavailable: 'FULLSCREEN IS NOT AVAILABLE HERE.',
    treeTip: 'A SHOWER OF LEAVES RUSTLES DOWN.',
  },
};

// ------------------------------------------------------------
// Language switching (Settings > Sound). WORDS below is the English
// text; data/words-zh.js overlays Chinese equivalents onto it when the
// player picks Chinese. The choice persists in localStorage. Species
// and item names swap along via their nameEn/nameZh fields.
// ------------------------------------------------------------
let currentLanguage = 'en';
try {
  if (localStorage.getItem('grandmas-flowers-language') === 'zh') currentLanguage = 'zh';
} catch (e) { /* storage unavailable: default English */ }

function cloneLeaves(value) {
  if (Array.isArray(value)) return value.map(cloneLeaves);
  if (value && typeof value === 'object') {
    const out = {};
    for (const k of Object.keys(value)) out[k] = cloneLeaves(value[k]);
    return out;
  }
  return value;
}
const WORDS_EN = cloneLeaves(WORDS);

function assignLeaves(target, source) {
  for (const k of Object.keys(source)) {
    const sv = source[k];
    const tv = target[k];
    if (sv && typeof sv === 'object' && !Array.isArray(sv)
      && tv && typeof tv === 'object' && !Array.isArray(tv)) {
      assignLeaves(tv, sv);
    } else {
      target[k] = Array.isArray(sv) ? cloneLeaves(sv) : sv;
    }
  }
}

function applyLanguage(lang) {
  currentLanguage = lang === 'zh' ? 'zh' : 'en';
  assignLeaves(WORDS, WORDS_EN);
  if (currentLanguage === 'zh' && typeof WORDS_ZH !== 'undefined') assignLeaves(WORDS, WORDS_ZH);
  if (typeof SPECIES !== 'undefined') {
    for (const id of Object.keys(SPECIES)) {
      const sp = SPECIES[id];
      sp.name = currentLanguage === 'zh' && sp.nameZh ? sp.nameZh : sp.nameEn;
      if (typeof ITEMS !== 'undefined' && ITEMS[id]) ITEMS[id].name = sp.name;
    }
  }
  try { localStorage.setItem('grandmas-flowers-language', currentLanguage); } catch (e) { /* ignore */ }
  // Page titles follow the language too (browser tab + rotate notice).
  try {
    document.title = currentLanguage === 'zh' ? '奶奶的花' : "Grandma's FLOWERS";
    const kicker = document.querySelector('.notice-kicker');
    if (kicker) kicker.textContent = currentLanguage === 'zh' ? '奶奶的花' : "GRANDMA'S FLOWERS";
  } catch (e) { /* no DOM (headless tests) */ }
  return currentLanguage;
}

function setLanguage(lang) {
  return applyLanguage(lang);
}

// First-run gate: new players pick a language on the title screen before
// the game starts. Shown once only — the chosen flag is separate from
// the language itself and is set by chooseLanguage (prompt buttons and
// the Sound panel switch alike).
let languageChosen = false;
try {
  languageChosen = localStorage.getItem('grandmas-flowers-language-chosen') === '1';
} catch (e) { /* storage unavailable: ask each visit */ }

function chooseLanguage(lang) {
  languageChosen = true;
  try { localStorage.setItem('grandmas-flowers-language-chosen', '1'); } catch (e) { /* ignore */ }
  return applyLanguage(lang);
}
