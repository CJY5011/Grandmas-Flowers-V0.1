'use strict';

// ============================================================================
// WORDS (Simplified Chinese)
// Overlay applied onto WORDS when the player picks Chinese in the SOUND
// panel (see applyLanguage in data/words.js). Missing keys keep English,
// so this file only needs the strings it translates. The title sign and
// version footer are proper names and stay in English in both languages.
// ============================================================================

const WORDS_ZH = {
  menu: {
    // The sign proper name: brand over the big title reads 奶奶的花.
    brand: '奶奶的',
    title: '花',
    version: '奶奶的花 V0.3',
    start: '开始游戏',
    resume: '继续游戏',
    howTo: '如何种植',
    waiting: '你的花园在你离开时也在生长。',
    pressEnter: '按回车开始',
    pressEnterContinue: '按回车继续',
  },

  hud: {
    day: (n) => `第${n}天`,
    shop: '商店',
    settings: '设置',
    inventory: '背包',
    full: '满了',
    noWater: '没水了',
    planted: (name) => `${name}已种下`,
  },

  inventory: {
    title: '背包',
    subtitle: '把物品拖到下方的快捷栏里。',
    empty: '你的背包是空的。',
    emptyHint: '按B去商店买种子。',
  },

  granny: {
    name: '奶奶',
    thirsty: (name) => `这株${name}好渴啊，亲爱的。点一下它来浇水。`,
    firstBloom: (name) => `你的第一株${name}开花了！真美丽。奶奶为你骄傲。`,
    allBlooms: '花全开啦！你种的花园真美，我骄傲极了。',
    stuckHotbar: '把种子拖到快捷栏里，亲爱的。',
    stuckShop: '没种子了吗？按B去商店买几颗。',
    stuckRescue: '没有种子也没有金币吗？点一块土地，我会留一颗备用雏菊种子。',
    readyBlooms: '你的花开好啦，亲爱的。点闪亮的花来收获。',
    spareSeed: '给你，亲爱的。一颗备用雏菊种子。',
  },

  shop: {
    title: '种子商店',
    subtitle: '珍稀花朵，公平价格，耐心等待。',
    grow: (seconds) => `生长 ${seconds}秒`,
    sell: (price) => `售价 ${price}金币`,
    own: (n) => `拥有 ${n}`,
    buy: (price) => `购买 ${price}`,
    hotbarSlot: (n) => `快捷栏 ${n}`,
    notEnough: (name) => `金币不够买${name}。多收获一些花吧！`,
    added: (name) => `${name}种子已加入。`,
  },

  help: {
    title: '如何种植',
    steps: [
      '点一块草地开垦土壤。',
      '打开背包，把种子拖到快捷栏。',
      '点击快捷栏或按1-6选择种子。',
      '点击已开垦的土地种下选中的种子。',
      '点击嫩芽浇一次水。',
      '收获花朵赚取金币。夜间生长速度减半。',
    ],
    controls: [
      ['I', '背包'],
      ['B', '商店'],
      ['H', '帮助'],
      ['ESC', '设置'],
      ['F', '全屏'],
    ],
    back: '返回',
  },

  settings: {
    title: '设置',
    resume: '回到花园',
    sound: '控制',
    music: '音乐',
    masterVolume: '主音量',
    language: '语言',
    clearData: '清除存档',
    clearTitle: '清除存档？',
    clearLine1: '这将永久删除你的农场和金币',
    clearLine2: '（包括本设备上的存档文件）。',
    clearYes: '全部删除',
    clearNo: '取消',
    back: '返回',
    howTo: '如何种植',
    returnTitle: '回到标题',
  },

  tooltips: {
    till: '开垦土壤',
    noSeeds: '没种子了  •  按B去商店',
    hotbarEmpty: '把种子拖到快捷栏里',
    plant: (name) => `种植${name}`,
    harvest: (name, price) => `收获${name}  +${price}金币`,
    water: (name) => `浇水${name}`,
    growing: (name, stage) => `${name}  •  ${stage}`,
    rustle: '摇晃树木',
    wildCoin: '野生金币  •  收集',
  },

  stages: {
    inBloom: '盛开中',
    seed: '种子',
    sprout: '嫩芽',
    seedling: '幼苗',
    leafing: '长叶中',
    budding: '花苞中',
    opening: '绽放中',
  },

  toasts: {
    welcome: '欢迎回家！打开背包，把种子拖到快捷栏上。',
    tillHint: '点一块草地开垦它。然后把种子拖到快捷栏，再点一次。',
    back: '回到花园。',
    welcomeBack: '欢迎回来  •  你的花园一直在生长。',
    noSeedsHint: '背包里没有种子。按B去商店。',
    hotbarEmptyWithSeeds: '这个快捷栏是空的。把背包里的种子拖进来。',
    emptySlot: (n) => `快捷栏${n}是空的。`,
    slotSelected: (name, n) => `${name}已在快捷栏${n}准备好。`,
    itemToHotbar: (name, n) => `${name}已放入快捷栏${n}。`,
    dragToHotbar: '把这个物品拖到下方的快捷栏里。',
    notPlantable: (name) => `${name}不能种在这里。`,
    tilled: '土壤已开垦。把种子拖到快捷栏，再点一次。',
    planted: (name) => `${name}已种下。看着它一片片叶子长大。`,
    spareSeed: '奶奶在门口留了一颗备用雏菊种子，已经种好了！',
    waterHint: '给嫩芽浇一次水，生长会快一点。',
    watered: '已浇水。这朵花会长得稍快一些。',
    harvestHint: '它闪亮时，点击收获并赚取金币。',
    growing: '这朵花正在生长。过一会儿再来看看。',
    firstBloom: '你的第一朵花开好了！点它收获吧。',
    harvested: (name, price) => `${name}已收获  •  +${price}金币`,
    nightfall: '夜幕降临  •  天亮前花朵生长减半。',
    morning: '晨光到了  •  生长恢复全速。',
    fullscreenUnavailable: '这里不支持全屏。',
    treeTip: '一片叶子哗啦啦落下。',
  },
};

// Apply the saved language (English by default) now that both catalogs exist.
applyLanguage(currentLanguage);
