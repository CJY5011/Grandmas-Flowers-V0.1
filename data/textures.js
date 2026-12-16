'use strict';

// ============================================================================
// TEXTURES
// Shared colour palettes, tone ramps and fixed pixel sprites live here.
// Change a colour, pattern or sprite, save the file, then refresh index.html.
// No build step, no dependencies.
//
// Sections
//   palette   shared named colours used all over the game
//   grass     meadow tones, blade colours and density
//   foliage   oak / pine / bush tone sets and bark colours
//   flowers   petal colours for each species
//   sky       sky bands, sun, clouds, distant hills and forest
//   cottage   walls, roof, timber, glass, chimney stone
//   wood      panels, sign, fence and general woodwork
//   soil      bed rims and tilled earth
//   stone     path stone tints
//   ui        panels, buttons, disabled states and HUD plaques
//   sprites   editable pixel grids: coin, cursor and the 5x7 font
//
// Tip: colours are ordinary CSS hex strings. Keep them 6 digits long.
// ============================================================================

const PALETTE = {
  ink: '#241b16',
  inkSoft: '#3a2a1f',
  cream: '#f7ebc8',
  cream2: '#e7d2a1',
  cream3: '#c8ac77',
  gold: '#efbd4d',
  goldDark: '#a76d2b',
  goldLight: '#ffe39a',
  wood: '#7d5130',
  woodLight: '#a87345',
  woodDark: '#4b2f1e',
  woodDeep: '#312016',
  grass: '#6f9c50',
  grassLight: '#8ab45d',
  grassDark: '#527c3e',
  grassDeep: '#3d6134',
  leaf: '#4f7f3e',
  leafLight: '#78a24d',
  leafDark: '#315b34',
  soil: '#755036',
  soilLight: '#936844',
  soilDark: '#523724',
  soilDeep: '#3b281c',
  water: '#4f8d95',
  waterMid: '#67a8a5',
  waterLight: '#9cd4c6',
  waterDark: '#376b78',
  stone: '#8c8a76',
  stoneLight: '#b4ad91',
  stoneDark: '#646658',
  pink: '#e58ba0',
  red: '#bd4b55',
  purple: '#8e6ab4',
  blue: '#84b9d9',
  white: '#f7f1d9',
  shadow: 'rgba(24, 19, 15, 0.25)',
  nightTint: '#111a3d',
  danger: '#c45d4d',
};

const TEXTURES = {
  palette: PALETTE,

  outline: {
    ink: '#221a13',
    leaf: '#22301f',
  },

  grass: {
    tones: ['#4c773c', '#5d8a46', '#6f9c50', '#7fab58', '#8ab45d'],
    blades: ['#406736', '#557f40', '#7fab58', '#93bb66'],
    bed: '#5b8746',
    wildflowers: ['#f7ebc8', '#e58ba0', '#ffe39a', '#8e6ab4', '#a9cce0', '#e8b0a4'],
    clumps: 260,
    noise: { broad: 61, drift: 150, mid: 23, fine: 9 },
    worldPatches: 46,
    worldSingles: 52,
    wildflowerCount: 34,
  },

  foliage: {
    shadow: 'rgba(26, 45, 27, 0.2)',
    // Three tone sets per tree type; each seed picks one, so trees vary.
    oak: [
      { base: '#35613c', shade: '#2c5335', mid: '#477a44', light: '#5b8e50', fleck: '#82ad63' },
      { base: '#38633b', shade: '#2e5534', mid: '#4b7d45', light: '#5f9151', fleck: '#87b166' },
      { base: '#315c3b', shade: '#294f34', mid: '#43744a', light: '#57894e', fleck: '#7ca85f' },
    ],
    oakDark: [
      { base: '#294834', shade: '#223c2c', mid: '#31563d', light: '#3d6647', fleck: '#507a56' },
      { base: '#294834', shade: '#223c2c', mid: '#31563d', light: '#3d6647', fleck: '#507a56' },
      { base: '#294834', shade: '#223c2c', mid: '#31563d', light: '#3d6647', fleck: '#507a56' },
    ],
    pine: [
      { base: '#2f5a3c', shade: '#274c33', mid: '#3f7048', light: '#578850', fleck: '#76a35c' },
      { base: '#315d3e', shade: '#294e35', mid: '#42734a', light: '#5b8c53', fleck: '#76a35c' },
      { base: '#2d563a', shade: '#264a32', mid: '#3b6b46', light: '#53834d', fleck: '#76a35c' },
    ],
    pineDark: [
      { base: '#294a35', shade: '#233f2e', mid: '#355a3e', light: '#3f6648', fleck: '#4c7652' },
      { base: '#294a35', shade: '#233f2e', mid: '#355a3e', light: '#3f6648', fleck: '#4c7652' },
      { base: '#294a35', shade: '#233f2e', mid: '#355a3e', light: '#3f6648', fleck: '#4c7652' },
    ],
    bush: { base: '#3f6b3d', shade: '#30563a', mid: '#4e7b43', light: '#5d8b4a', fleck: '#79a55c' },
    birch: { base: '#5c8643', shade: '#4b7338', mid: '#73a04f', light: '#8fba60', fleck: '#b4d783' },
    willow: { base: '#4c6b4d', shade: '#3f5c42', mid: '#5f7f57', light: '#799868', fleck: '#9bb587' },
    poplar: { base: '#3c663c', shade: '#315534', mid: '#4a7a45', light: '#5f9050', fleck: '#83ab66' },
    maple: { base: '#7d6a2e', shade: '#655526', mid: '#9a8238', light: '#b89b45', fleck: '#d3b45e' },
    bark: {
      trunk: '#62442c',
      trunkLight: '#8b623d',
      knot: '#3a281c',
      rootShade: '#5b412c',
      rootLight: '#8b623d',
      darkTrunk: '#3a2b20',
      darkTrunkLight: '#5b4533',
      darkRootShade: '#433327',
    },
    // Distinct bark for the newer tree shapes. Anything missing falls back
    // to the default bark colours above.
    barkVariants: {
      birch: {
        trunk: '#a99c7c',
        trunkLight: '#c7bb9c',
        knot: '#3f3527',
        rootShade: '#948869',
        rootLight: '#bdb191',
      },
      willow: {
        trunk: '#6f5a3e',
        trunkLight: '#96794f',
        knot: '#3d2f20',
        rootShade: '#5a4934',
        rootLight: '#8c7248',
      },
      poplar: {
        trunk: '#7c6b4e',
        trunkLight: '#a28e64',
        knot: '#413425',
        rootShade: '#66573e',
        rootLight: '#94805a',
      },
      maple: {
        trunk: '#6d4b30',
        trunkLight: '#96683d',
        knot: '#39261a',
        rootShade: '#5a3d28',
        rootLight: '#8a5c35',
      },
    },
  },

  flowers: {
    daisy: { petal: '#f8f0d4', petalShade: '#d9cda7', center: '#e6b845', accent: '#f0d36c' },
    tulip: { petal: '#e58a9d', petalShade: '#b95572', center: '#f1c66a', accent: '#ffc4ca' },
    lavender: { petal: '#9a76c5', petalShade: '#6c4b98', center: '#c5a7e3', accent: '#d8c2ee' },
    sunflower: { petal: '#f1c44c', petalShade: '#c68b2c', center: '#71452a', accent: '#ffe07b' },
    rose: { petal: '#d65b64', petalShade: '#8f3548', center: '#f09a8b', accent: '#f4b0a0' },
    moonflower: { petal: '#d5e7f2', petalShade: '#83a9c9', center: '#f5dc8b', accent: '#fdf8df' },
    poppy: { petal: '#e85d3c', petalShade: '#b73e26', center: '#2e2430', accent: '#ffb27a' },
    iris: { petal: '#7a5fd0', petalShade: '#54398f', center: '#f2c14e', accent: '#cbb8ff' },
    hydrangea: { petal: '#7fb2dd', petalShade: '#4f7fb3', center: '#dceeff', accent: '#bcd9f5' },
    orchid: { petal: '#e58ac0', petalShade: '#b3558f', center: '#fff0f7', accent: '#ffd7ec' },
  },

  sky: {
    bands: ['#7fb6c5', '#8cc1c8', '#9dcbc6', '#b4d4bf', '#ccd8b4', '#e1d5a5'],
    horizon: '#e6d7a6',
    hillsFar: ['#b2bf9f', '#a3b491'],
    hills: ['#92aa79', '#7c9c6e'],
    forestRows: [
      { fill: '#96aa89', shade: '#8b9f7f', light: '#a4b696', outline: '#8da081', under: '#91a585' },
      { fill: '#68886b', shade: '#5e7e62', light: '#789777', outline: '#607d63', under: '#648468' },
      { fill: '#456d53', shade: '#3b5f48', light: '#517b5d', outline: '#3a5946', under: '#486f55' },
    ],
    fog: { light: '#f1ecd6', shade: '#d6e0c9' },
    sun: { edge: '#e6b94f', face: '#efbd4d', core: '#fff3bd', ray: '#f5d677' },
    cloud: { color: '#f4edd7', shade: '#d8d3c2', far: '#f7f1de', farShade: '#d8d6c6' },
  },

  cottage: {
    wood: '#7a5436',
    woodLight: '#a06a40',
    woodDark: '#5a3c29',
    plaster: '#e8d8ad',
    plasterLight: '#f2e4bd',
    plasterShade: '#cdb98e',
    stone: '#8d8371',
    stoneLight: '#9b917e',
    stoneTop: '#b8ab93',
    stoneDark: '#6f6657',
    roof: {
      tiles: ['#8a493a', '#95503f'],
      light: ['#a75d48', '#b0674f'],
      seam: '#5e3129',
      shadow: '#68372d',
    },
    glassDay: '#7f9fa0',
    glassNight: '#f4cb6d',
    glassTopDay: '#adc4bc',
    glassTopNight: '#ffeaa0',
    glassShineDay: 'rgba(220, 240, 235, 0.7)',
    glassShineNight: 'rgba(255, 244, 187, 0.75)',
  },

  wood: {
    dark: '#4b2f1e',
    deep: '#312016',
    mid: '#7d5130',
    light: '#a87345',
  },

  soil: {
    base: PALETTE.soil,
    light: PALETTE.soilLight,
    dark: PALETTE.soilDark,
    deep: PALETTE.soilDeep,
    rim: '#4f3421',
    rimInner: '#5f3f29',
    rimLight: '#8d5e37',
    rimHover: '#b88751',
    rimShadow: '#64402a',
    rimBottom: '#67432b',
    wet: '#5b3c28',
    wetLight: '#6b4830',
    wetDark: '#3f2a1c',
    wetFurrow: '#745039',
    wetFleck: '#8b7252',
  },

  stone: {
    pathTints: [
      ['#a39a7e', '#c2b99c', '#7d735c'],
      ['#8b9084', '#aab0a1', '#646a5e'],
      ['#b1a588', '#d0c4a5', '#877a60'],
      ['#95917f', '#b3af9c', '#6e6a5a'],
      ['#8b9097', '#aab0b7', '#62676e'],
      ['#9d8f78', '#bcae94', '#756854'],
    ],
  },

  ui: {
    plaque: 'rgba(8, 6, 3, 0.46)',
    plaqueTop: 'rgba(255, 238, 190, 0.08)',
    button: '#775033',
    buttonPrimary: '#895b37',
    buttonHover: '#93633c',
    buttonPrimaryHover: '#a67543',
    buttonTop: '#d7a264',
    buttonDisabled: '#806b52',
    buttonDisabledEdge: '#9e8a70',
    buttonDisabledTop: '#b9a78b',
    buttonDisabledText: '#d7c9ad',
    clock: '#2d2118',
    clockInset: '#4b3928',
  },

  sprites: {
    coin: {
      legend: {
        '.': null,
        A: '#2a1c10', B: '#ffe68a', C: '#bf8c0f', D: '#eab017',
        E: '#ffe98c', F: '#775309', G: '#f9c91f', H: '#fff3bd',
        I: '#dca516', J: '#ffdb5c', K: '#b07f0e',
      },
      rows: [
        '...............',
        '....AABBBAA....',
        '...ABBCCCDDA...',
        '..ABECCFGGGDA..',
        '.ABHCGFFFGGGDA.',
        '.ABCGFGGGGGGDA.',
        '.BCCGFGGGGGGDA.',
        'ABGGGGFFFGGGGDA',
        '.ADGGGGGGFGIDA.',
        '.ADGGGGGGFIIDA.',
        '.ADGGGFFFIIJDA.',
        '..AJJGIFIKJJA..',
        '...AJJJJJJJA...',
        '....AAAAAAA....',
        '...............',
      ],
    },
    cursor: {
      // 1 = light pointer pixels, 2 = dark outline pixels.
      light: '#f7ebc8',
      dark: '#241b16',
      rows: [
        '2.........',
        '22........',
        '212.......',
        '2112......',
        '21112.....',
        '211112....',
        '2111112...',
        '21111112..',
        '21112222..',
        '2112......',
        '212.......',
        '22........',
        '2.........',
      ],
    },
    glyphs: {
      A: ['01110','10001','10001','11111','10001','10001','10001'],
      B: ['11110','10001','10001','11110','10001','10001','11110'],
      C: ['01110','10001','10000','10000','10000','10001','01110'],
      D: ['11100','10010','10001','10001','10001','10010','11100'],
      E: ['11111','10000','10000','11110','10000','10000','11111'],
      F: ['11111','10000','10000','11110','10000','10000','10000'],
      G: ['01110','10001','10000','10111','10001','10001','01111'],
      H: ['10001','10001','10001','11111','10001','10001','10001'],
      I: ['11111','00100','00100','00100','00100','00100','11111'],
      J: ['00111','00010','00010','00010','00010','10010','01100'],
      K: ['10001','10010','10100','11000','10100','10010','10001'],
      L: ['10000','10000','10000','10000','10000','10000','11111'],
      M: ['10001','11011','10101','10101','10001','10001','10001'],
      N: ['10001','11001','10101','10011','10001','10001','10001'],
      O: ['01110','10001','10001','10001','10001','10001','01110'],
      P: ['11110','10001','10001','11110','10000','10000','10000'],
      Q: ['01110','10001','10001','10001','10101','10010','01101'],
      R: ['11110','10001','10001','11110','10100','10010','10001'],
      S: ['01111','10000','10000','01110','00001','00001','11110'],
      T: ['11111','00100','00100','00100','00100','00100','00100'],
      U: ['10001','10001','10001','10001','10001','10001','01110'],
      V: ['10001','10001','10001','10001','10001','01010','00100'],
      W: ['10001','10001','10001','10101','10101','11011','10001'],
      X: ['10001','10001','01010','00100','01010','10001','10001'],
      Y: ['10001','10001','01010','00100','00100','00100','00100'],
      Z: ['11111','00001','00010','00100','01000','10000','11111'],
      0: ['01110','10001','10011','10101','11001','10001','01110'],
      1: ['00100','01100','00100','00100','00100','00100','01110'],
      2: ['01110','10001','00001','00010','00100','01000','11111'],
      3: ['11110','00001','00001','01110','00001','00001','11110'],
      4: ['00010','00110','01010','10010','11111','00010','00010'],
      5: ['11111','10000','10000','11110','00001','00001','11110'],
      6: ['01110','10000','10000','11110','10001','10001','01110'],
      7: ['11111','00001','00010','00100','01000','01000','01000'],
      8: ['01110','10001','10001','01110','10001','10001','01110'],
      9: ['01110','10001','10001','01111','00001','00001','01110'],
      "'": ['00100','00100','00000','00000','00000','00000','00000'],
      ':': ['00000','00100','00100','00000','00100','00100','00000'],
      '.': ['00000','00000','00000','00000','00000','00100','00100'],
      ',': ['00000','00000','00000','00000','00100','00100','01000'],
      '-': ['00000','00000','00000','11111','00000','00000','00000'],
      '_': ['00000','00000','00000','00000','00000','00000','11111'],
      '/': ['00001','00010','00010','00100','01000','01000','10000'],
      '!': ['00100','00100','00100','00100','00100','00000','00100'],
      '?': ['01110','10001','00001','00010','00100','00000','00100'],
      '+': ['00000','00100','00100','11111','00100','00100','00000'],
      '=': ['00000','00000','11111','00000','11111','00000','00000'],
      '*': ['00000','10101','01110','11111','01110','10101','00000'],
      '&': ['01100','10010','10100','01000','10101','10010','01101'],
      '%': ['11001','11010','00100','01000','10110','00110','00000'],
      '(': ['00010','00100','01000','01000','01000','00100','00010'],
      ')': ['01000','00100','00010','00010','00010','00100','01000'],
      '>': ['10000','01000','00100','00010','00100','01000','10000'],
      '<': ['00001','00010','00100','01000','00100','00010','00001'],
      '•': ['00000','00000','00100','01110','00100','00000','00000'],
      ' ': ['00000','00000','00000','00000','00000','00000','00000'],
    },
  },
};

// ---------------------------------------------------------------------------
// Identities used by the drawing code. Edit the values above, not these lines.
// ---------------------------------------------------------------------------
const C = PALETTE;
const T = TEXTURES;
const OUTLINE = TEXTURES.outline.ink;
const OUTLINE_GREEN = TEXTURES.outline.leaf;
const GLYPHS = TEXTURES.sprites.glyphs;
const CURSOR = TEXTURES.sprites.cursor.rows;
const GROUND_TONES = TEXTURES.grass.tones;
const STONE_TINTS = TEXTURES.stone.pathTints;
