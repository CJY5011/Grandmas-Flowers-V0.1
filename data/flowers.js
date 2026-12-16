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
    cost: 2, sell: 4, grow: 39, height: 19,
    blurb: 'CHEERFUL AND EASY',
    ...TEXTURES.flowers.daisy,
  },
  tulip: {
    name: 'TULIP', nameEn: 'TULIP', nameZh: '郁金香', shape: 'tulip',
    cost: 4, sell: 8, grow: 54, height: 24,
    blurb: 'A SPRING CLASSIC',
    ...TEXTURES.flowers.tulip,
  },
  lavender: {
    name: 'LAVENDER', nameEn: 'LAVENDER', nameZh: '薰衣草', shape: 'lavender',
    cost: 8, sell: 16, grow: 72, height: 28,
    blurb: 'SWEET SUMMER SCENT',
    ...TEXTURES.flowers.lavender,
  },
  sunflower: {
    name: 'SUNFLOWER', nameEn: 'SUNFLOWER', nameZh: '向日葵', shape: 'sunflower',
    cost: 16, sell: 32, grow: 96, height: 34,
    blurb: 'TALL AND SUNNY',
    ...TEXTURES.flowers.sunflower,
  },
  rose: {
    name: 'ROSE', nameEn: 'ROSE', nameZh: '玫瑰', shape: 'rose',
    cost: 32, sell: 64, grow: 123, height: 25,
    blurb: 'A LITTLE ROMANCE',
    ...TEXTURES.flowers.rose,
  },
  moonflower: {
    name: 'MOONFLOWER', nameEn: 'MOONFLOWER', nameZh: '月光花', shape: 'moonflower',
    cost: 64, sell: 128, grow: 165, height: 30,
    blurb: 'GLOWS AFTER DUSK',
    ...TEXTURES.flowers.moonflower,
  },
  poppy: {
    name: 'POPPY', nameEn: 'POPPY', nameZh: '虞美人', shape: 'daisy',
    cost: 128, sell: 256, grow: 198, height: 21,
    blurb: 'BRIGHT SUMMER FLAME',
    ...TEXTURES.flowers.poppy,
  },
  iris: {
    name: 'IRIS', nameEn: 'IRIS', nameZh: '鸢尾', shape: 'tulip',
    cost: 256, sell: 512, grow: 238, height: 27,
    blurb: 'ROYAL SPRING SPIRES',
    ...TEXTURES.flowers.iris,
  },
  hydrangea: {
    name: 'HYDRANGEA', nameEn: 'HYDRANGEA', nameZh: '绣球花', shape: 'moonflower',
    cost: 512, sell: 1024, grow: 286, height: 26,
    blurb: 'SOFT BLUE CLUSTERS',
    ...TEXTURES.flowers.hydrangea,
  },
  orchid: {
    name: 'ORCHID', nameEn: 'ORCHID', nameZh: '兰花', shape: 'rose',
    cost: 1024, sell: 2048, grow: 343, height: 29,
    blurb: 'RARE AND GRACIOUS',
    ...TEXTURES.flowers.orchid,
  },
};

const SEED_ORDER = ['daisy', 'tulip', 'lavender', 'sunflower', 'rose', 'moonflower', 'poppy', 'iris', 'hydrangea', 'orchid'];
