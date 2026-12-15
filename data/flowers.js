'use strict';

// ============================================================================
// FLOWERS
// Stats and shop copy for each species. Petal colours live in
// data/textures.js under `flowers`.
//
// `shape` picks the blossom drawing style: daisy, tulip, lavender, sunflower,
// rose or moonflower. Clone a species and reuse a shape to add a new flower.
// ============================================================================

const SPECIES = {
  daisy: {
    name: 'DAISY', nameEn: 'DAISY', nameZh: '雏菊', shape: 'daisy',
    cost: 6, sell: 16, grow: 39, height: 19,
    blurb: 'CHEERFUL AND EASY',
    ...TEXTURES.flowers.daisy,
  },
  tulip: {
    name: 'TULIP', nameEn: 'TULIP', nameZh: '郁金香', shape: 'tulip',
    cost: 16, sell: 38, grow: 54, height: 24,
    blurb: 'A SPRING CLASSIC',
    ...TEXTURES.flowers.tulip,
  },
  lavender: {
    name: 'LAVENDER', nameEn: 'LAVENDER', nameZh: '薰衣草', shape: 'lavender',
    cost: 30, sell: 74, grow: 72, height: 28,
    blurb: 'SWEET SUMMER SCENT',
    ...TEXTURES.flowers.lavender,
  },
  sunflower: {
    name: 'SUNFLOWER', nameEn: 'SUNFLOWER', nameZh: '向日葵', shape: 'sunflower',
    cost: 52, sell: 128, grow: 96, height: 34,
    blurb: 'TALL AND SUNNY',
    ...TEXTURES.flowers.sunflower,
  },
  rose: {
    name: 'ROSE', nameEn: 'ROSE', nameZh: '玫瑰', shape: 'rose',
    cost: 85, sell: 210, grow: 123, height: 25,
    blurb: 'A LITTLE ROMANCE',
    ...TEXTURES.flowers.rose,
  },
  moonflower: {
    name: 'MOONFLOWER', nameEn: 'MOONFLOWER', nameZh: '月光花', shape: 'moonflower',
    cost: 130, sell: 340, grow: 165, height: 30,
    blurb: 'GLOWS AFTER DUSK',
    ...TEXTURES.flowers.moonflower,
  },
};

const SEED_ORDER = ['daisy', 'tulip', 'lavender', 'sunflower', 'rose', 'moonflower'];
