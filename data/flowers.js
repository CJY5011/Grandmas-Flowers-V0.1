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
    name: 'DAISY', shape: 'daisy',
    cost: 6, sell: 16, grow: 26, height: 19,
    blurb: 'CHEERFUL AND EASY',
    ...TEXTURES.flowers.daisy,
  },
  tulip: {
    name: 'TULIP', shape: 'tulip',
    cost: 16, sell: 38, grow: 36, height: 24,
    blurb: 'A SPRING CLASSIC',
    ...TEXTURES.flowers.tulip,
  },
  lavender: {
    name: 'LAVENDER', shape: 'lavender',
    cost: 30, sell: 74, grow: 48, height: 28,
    blurb: 'SWEET SUMMER SCENT',
    ...TEXTURES.flowers.lavender,
  },
  sunflower: {
    name: 'SUNFLOWER', shape: 'sunflower',
    cost: 52, sell: 128, grow: 64, height: 34,
    blurb: 'TALL AND SUNNY',
    ...TEXTURES.flowers.sunflower,
  },
  rose: {
    name: 'ROSE', shape: 'rose',
    cost: 85, sell: 210, grow: 82, height: 25,
    blurb: 'A LITTLE ROMANCE',
    ...TEXTURES.flowers.rose,
  },
  moonflower: {
    name: 'MOONFLOWER', shape: 'moonflower',
    cost: 130, sell: 340, grow: 110, height: 30,
    blurb: 'GLOWS AFTER DUSK',
    ...TEXTURES.flowers.moonflower,
  },
};

const SEED_ORDER = ['daisy', 'tulip', 'lavender', 'sunflower', 'rose', 'moonflower'];
