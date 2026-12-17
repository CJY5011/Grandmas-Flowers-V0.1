'use strict';

// ============================================================================
// Title menu, shop, help, settings, toasts and the render pass.
// ============================================================================

function drawMenuSign(time) {
  const x = Math.round(W / 2) - 175;
  const y = 25;
  const w = 350;
  const h = 72;

  // Hanging posts peeking out behind the sign.
  px(x + 32, y - 31, 9, 42, C.woodDark);
  px(x + 34, y - 30, 4, 38, C.woodLight);
  px(x + w - 44, y - 31, 9, 42, C.woodDark);
  px(x + w - 42, y - 30, 4, 38, C.woodLight);
  px(x + 34, y - 37, 35, 4, 'rgba(34, 23, 15, 0.25)');

  drawWoodPanel(x, y, w, h, { primary: true, border: '#332116' });
  px(x + 7, y + 7, w - 14, 2, 'rgba(255, 220, 158, 0.23)');
  px(x + 7, y + h - 11, w - 14, 3, 'rgba(49, 30, 18, 0.35)');

  // carved vine border
  for (let i = 0; i < 12; i++) {
    const vx = x + 14 + i * 29;
    px(vx, y + 8, 2, 2, '#5d3a25');
    px(vx + 2, y + 10, 1, 1, '#9a713f');
    if (i % 2 === 0) {
      px(vx - 1, y + 13, 1, 2, C.leaf);
      px(vx + 1, y + 14, 2, 1, C.leafLight);
    }
  }

  if (currentLanguage === 'zh') {
    // Chinese title sits on ONE horizontal line across the board,
    // sized to fill it: 奶奶的花 at scale 5 (~270px of the 350px board).
    drawText('奶奶的花', x + w / 2, y + 14, 5, C.cream, {
      align: 'center', shadow: '#5b3820', outline: '#382317', tracking: 1,
    });
  } else {
    drawText(WORDS.menu.brand, x + w / 2, y + 15, 1, C.cream2, {
      align: 'center', shadow: 'rgba(49, 29, 17, 0.8)', tracking: 4,
    });
    drawText(WORDS.menu.title, x + w / 2, y + 27, 3, C.cream, {
      align: 'center', shadow: '#5b3820', outline: '#382317', tracking: 1,
    });
  }

  // Painted daisies on the sign corners.
  const flowers = [
    [x + 22, y + 34], [x + w - 27, y + 34],
    [x + 39, y + 58], [x + w - 43, y + 58],
  ];
  for (const [fx, fy] of flowers) {
    px(fx, fy, 2, 2, C.cream);
    px(fx - 3, fy + 1, 2, 2, C.cream2);
    px(fx + 3, fy + 1, 2, 2, C.cream2);
    px(fx - 1, fy - 2, 2, 2, C.white);
    px(fx - 1, fy + 3, 2, 2, C.cream2);
    px(fx, fy + 1, 2, 2, C.gold);
  }
  const sway = Math.sin(time * 1.2) > 0 ? 1 : 0;
  px(x - 4, y + 19, 6, 3, C.leafDark);
  px(x - 10, y + 24, 5, 2, C.leaf);
  px(x + w - 11, y + 18, 9, 2, C.leafDark);
  px(x + w - 5, y + 23, 4, 2, C.leafLight);
  px(x + 12, y + h - 7, 4, 2 + sway, C.leaf);
}

function drawLanguagePrompt() {
  // One-time first-run choice, shown in place of the menu buttons until
  // the player picks English or 中文 (see languageChosen in words.js).
  // Bilingual on purpose: it must be readable before any choice is made.
  const w = 300;
  const h = 118;
  const x = Math.round(W / 2) - w / 2;
  const y = 132;
  addButton(x, y, w, h, null, { blocker: true });
  drawWoodPanel(x, y, w, h, { primary: true, border: '#332116' });
  drawText('Choose your language', W / 2, y + 12, 2, C.cream, {
    align: 'center', shadow: '#3c2516', outline: 'rgba(45, 28, 17, 0.5)',
  });
  drawText('选择你的语言', W / 2, y + 33, 2, C.cream2, {
    align: 'center', shadow: '#3c2516',
  });
  drawButton(x + 24, y + 62, 118, 34, 'ENGLISH', () => chooseLanguage('en'), { primary: true, scale: 2 });
  drawButton(x + w - 142, y + 62, 118, 34, '中文', () => chooseLanguage('zh'), { primary: true, scale: 2 });
}

function drawMenuUI() {
  if (!languageChosen) {
    drawLanguagePrompt();
  } else {
    const primaryLabel = state.menuHasGame ? WORDS.menu.resume : WORDS.menu.start;
    const primaryAction = state.menuHasGame ? resumeFarm : newGame;
    const y1 = state.menuHasGame ? 168 : 176;
    const y2 = y1 + 38;

    drawButton(Math.round(W / 2) - 80, y1, 160, 26, primaryLabel, primaryAction, {
      primary: true,
    });

    drawButton(Math.round(W / 2) - 68, y2, 136, 24, WORDS.menu.howTo, () => openHelp('menu'), {
      textColor: C.cream2,
    });

    if (state.menuHasGame) {
      drawText(WORDS.menu.waiting, W / 2, 246, 1, C.cream2, {
        align: 'center', shadow: 'rgba(36, 34, 20, 0.8)', tracking: 1,
      });
    }
  }

  drawText(WORDS.menu.version, 16, H - 14, 1, 'rgba(240, 228, 195, 0.62)', {
    shadow: 'rgba(27, 35, 20, 0.75)',
  });
  if (languageChosen) {
    drawText(state.menuHasGame ? WORDS.menu.pressEnterContinue : WORDS.menu.pressEnter, W - 16, H - 14, 1, 'rgba(240, 228, 195, 0.62)', {
      align: 'right', shadow: 'rgba(27, 35, 20, 0.75)',
    });
  }
}

function drawMenu(time) {
  drawMenuBackground(time);
  drawMenuSign(time);
  drawMenuUI();
}

function drawNightLights(game, sky, time) {
  if (!sky.night) return;

  // House lights go out at 21:00 while Grandma sleeps. The moonflower
  // lanterns and fireflies below are not house lights and stay on.
  if (sky.hour < 21) {

  // Cottage windows throw a soft, warm pool onto the wall and flower boxes.
  // The cottage itself is already drawn with its lit glass; these extra layers
  // only add glow after the night tint.
  const c = GAME_COTTAGE;
  const p = (dx, dy, w, h, color) => px(
    c.x + dx * c.s,
    c.y + dy * c.s,
    Math.max(1, w * c.s),
    Math.max(1, h * c.s),
    color,
  );
  const windowXs = [16, 66];
  for (const wx of windowXs) {
    const gx = c.x + (wx + 9) * c.s;
    const gy = c.y + 51 * c.s;
    const pulse = 0.92 + Math.sin(time * 1.35 + wx * 0.4) * 0.08;
    ctx.globalAlpha = 0.05 * pulse;
    pixelEllipse(gx, gy, 26, 18, '#f5c85d');
    ctx.globalAlpha = 0.07 * pulse;
    pixelEllipse(gx, gy, 18, 12, '#ffdf8f');
    ctx.globalAlpha = 0.1 * pulse;
    pixelEllipse(gx, gy, 10, 7, '#ffe9b0');
  }
  ctx.globalAlpha = 1;

  // Re-light the glass panes after the tint. The frame and mullions are left
  // alone, so they stay visible as dark bars over the warm interior.
  for (const wx of windowXs) {
    const pulse = 0.9 + Math.sin(time * 1.6 + wx * 0.35) * 0.1;
    ctx.globalAlpha = 0.32 * pulse;
    p(wx + 2, 45, 6, 5, '#ffe9a8');
    p(wx + 10, 45, 6, 5, '#ffe4a0');
    ctx.globalAlpha = 0.22 * pulse;
    p(wx + 2, 51, 6, 6, '#f5c66f');
    p(wx + 10, 51, 6, 6, '#f5c66f');
  }

  // The door pane catches the same light.
  ctx.globalAlpha = 0.16;
  p(44, 47, 5, 3, '#ffe9a8');
  p(51, 47, 5, 3, '#ffe9a8');
  p(44, 51, 5, 3, '#f5c66f');
  p(51, 51, 5, 3, '#f5c66f');
  ctx.globalAlpha = 1;
  }

  // Fence-corner lanterns share the house lights' window (19:00-21:00):
  // warm halos over roads and beds while lit, dark after bedtime.
  if (sky.hour < 21) {
    for (const lamp of FARM_LAMPS) {
      const ly = lamp.y - 10;
      ctx.globalAlpha = 0.10;
      pixelEllipse(lamp.x, ly, 20, 15, '#ffd678');
      ctx.globalAlpha = 0.12;
      pixelEllipse(lamp.x, ly, 12, 9, '#ffe39a');
      ctx.globalAlpha = 1;
    }
  }

  // Moonflowers become lanterns after dark.
  for (let i = 0; i < game.plots.length; i++) {
    const plot = game.plots[i];
    if (!plot.plant || plot.plant.type !== 'moonflower' || !plot.plant.ready) continue;
    const r = plotRect(i);
    const spec = SPECIES[plot.plant.type];
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h - 7 - spec.height - 2;
    ctx.globalAlpha = 0.09 + Math.sin(time * 1.4 + i) * 0.02;
    pixelCircle(cx, cy, 16, '#caebff');
    ctx.globalAlpha = 0.15;
    pixelCircle(cx, cy, 8, '#dff5ff');
    ctx.globalAlpha = 1;
    drawMoonflowerBloom(cx, cy, 1, time, i, true, SPECIES[plot.plant.type]);
  }

  // Night pollen becomes a twinkling firefly cloud.
  for (let i = 0; i < 14; i++) {
    const fx = 22 + ((i * 97 + Math.sin(time * 0.3 + i) * 25 + 600) % 590);
    const fy = 74 + ((i * 61 + Math.cos(time * 0.4 + i * 1.7) * 20 + 200) % 190);
    if (fx > 252 && fx < 408 && fy > 50 && fy < 80) continue;
    const glow = (Math.sin(time * 2.2 + i * 2.1) + 1) / 2;
    if (glow < 0.2) continue;
    ctx.globalAlpha = 0.08 * glow;
    pixelCircle(fx, fy, 4, '#d9f7a8');
    ctx.globalAlpha = 0.5 + glow * 0.5;
    px(fx, fy, 1, 1, '#eaf7b1');
    px(fx + 1, fy + 2, 1, 1, 'rgba(231, 245, 160, 0.55)');
    ctx.globalAlpha = 1;
  }
}


// ------------------------------------------------------------
// Modal screens.
// ------------------------------------------------------------
function drawDim(alpha = 0.56, height = H) {
  px(0, 0, W, height, `rgba(18, 24, 15, ${alpha})`);
  addButton(0, 0, W, height, () => {}, { blocker: true });
}

let shopScroll = 0;
function shopMaxScroll() {
  const rows = Math.ceil(SEED_ORDER.length / 2);
  return Math.max(0, 72 + (rows - 1) * 83 + 76 - 322);
}
function clampShopScroll() {
  shopScroll = clamp(shopScroll, 0, shopMaxScroll());
}

function drawShop(game) {
  drawDim(0.6);
  const px0 = 20;
  const py0 = 10;
  const pw = 600;
  const ph = 340;
  drawWoodPanel(px0, py0, pw, ph, { border: OUTLINE, outline: OUTLINE });

  drawText(WORDS.shop.title, 40, 25, 2, C.cream, { shadow: '#3c2516', outline: 'rgba(45, 28, 17, 0.5)' });
  drawText(WORDS.shop.subtitle, 40, 50, 1, C.cream2, {
    shadow: 'rgba(45, 28, 17, 0.8)',
  });
  // Coin plaque balances the title and keeps the gold legible.
  const shopCoins = String(game.coins);
  const coinGroupW = 9 + 15 + 7 + textWidth(shopCoins, 1);
  const coinBarW = coinGroupW + 18;
  const coinBarX = 552 - coinBarW;
  px(coinBarX, 24, coinBarW, 24, T.ui.plaque);
  px(coinBarX, 24, coinBarW, 1, T.ui.plaqueTop);
  drawCoin(coinBarX + 9, 28, 1);
  drawText(shopCoins, coinBarX + 31, 32, 1, C.goldLight, { shadow: '#3e2817' });
  drawButton(584, 24, 20, 20, 'X', () => { state.overlay = null; }, {
    noSpark: true, outline: OUTLINE,
  });
  px(40, 64, 560, 1, 'rgba(30, 19, 12, 0.55)');
  px(40, 65, 560, 1, 'rgba(200, 150, 95, 0.18)');

  const cardW = 274;
  const cardH = 76;
  const xs = [40, 326];
  clampShopScroll();
  // Cards live in a clipped, scrollable viewport under the header.
  ctx.save();
  ctx.beginPath();
  ctx.rect(20, 68, 600, 254);
  ctx.clip();
  for (let i = 0; i < SEED_ORDER.length; i++) {
    const type = SEED_ORDER[i];
    const spec = SPECIES[type];
    const cx = xs[i % 2];
    const cy = 72 + Math.floor(i / 2) * 83 - shopScroll;
    if (cy + cardH < 68 || cy > 322) continue;
    const owned = inventoryCount(game, type);
    const onHotbar = owned > 0 ? hotbarSlotOf(game, type) : -1;
    const selected = selectedHotbarItem(game) === type;
    const hover = mouse.inside && pointInRect(mouse.x, mouse.y, { x: cx, y: cy, w: cardW, h: cardH });
    const affordable = game.coins >= spec.cost;

    // Card frame with a strong black outline.
    px(cx + 2, cy + 3, cardW, cardH, 'rgba(10, 6, 4, 0.35)');
    px(cx, cy, cardW, cardH, OUTLINE);
    px(cx + 2, cy + 2, cardW - 4, cardH - 4, selected ? '#7b5a37' : hover ? '#5c412c' : '#4a3324');
    px(cx + 3, cy + 3, cardW - 6, cardH - 6, '#34251a');
    px(cx + 3, cy + 3, cardW - 6, 1, selected ? 'rgba(236, 190, 112, 0.35)' : 'rgba(220, 170, 110, 0.18)');
    px(cx + 3, cy + cardH - 4, cardW - 6, 1, 'rgba(10, 6, 4, 0.55)');
    if (selected) {
      px(cx + 1, cy + 1, cardW - 2, 1, C.goldDark);
      px(cx + 1, cy + cardH - 2, cardW - 2, 1, C.goldDark);
      px(cx + 1, cy + 1, 1, cardH - 2, C.goldDark);
      px(cx + cardW - 2, cy + 1, 1, cardH - 2, C.goldDark);
    }

    // Centered flower portrait.
    const wx = cx + 9;
    const wy = cy + 14;
    px(wx, wy, 48, 48, OUTLINE);
    px(wx + 1, wy + 1, 46, 46, '#6b4529');
    px(wx + 3, wy + 3, 42, 42, '#241811');
    px(wx + 4, wy + 4, 40, 1, 'rgba(255, 223, 155, 0.08)');
    dither(wx + 4, wy + 5, 40, 38, 'rgba(130, 88, 54, 0.14)', 4, 1);
    drawFlowerIcon(type, wx + 5, wy + 3, 2);
    px(wx, wy + 47, 48, 1, 'rgba(255, 223, 155, 0.14)');

    drawText(spec.name, cx + 68, cy + 8, 1, C.cream, { shadow: 'rgba(31, 22, 15, 0.8)', tracking: 2 });
    drawText(spec.blurb, cx + 68, cy + 22, 1, 'rgba(232, 216, 178, 0.7)');
    drawText(WORDS.shop.grow(spec.grow), cx + 68, cy + 35, 1, C.cream2);
    drawText(WORDS.shop.sell(spec.sell), cx + 128, cy + 35, 1, C.goldLight);

    const ownLabel = WORDS.shop.own(owned);
    const ownW = textWidth(ownLabel, 1) + 12;
    const ox = cx + cardW - 8 - ownW;
    px(ox, cy + 6, ownW, 13, OUTLINE);
    px(ox + 1, cy + 7, ownW - 2, 11, '#241811');
    drawText(ownLabel, ox + ownW / 2, cy + 9, 1, selected ? C.goldLight : C.cream2, {
      align: 'center',
    });

    drawButton(cx + cardW - 88, cy + 50, 80, 20, WORDS.shop.buy(spec.cost), () => buySeed(type), {
      disabled: !affordable,
      primary: affordable,
      noSpark: true,
      outline: OUTLINE,
    });

    if (onHotbar >= 0) {
      drawSmallBloomBullet(cx + 13, cy + 66, C.goldLight);
      drawText(WORDS.shop.hotbarSlot(onHotbar + 1), cx + 22, cy + 63, 1, C.goldLight, {
        shadow: 'rgba(28, 20, 13, 0.75)',
      });
    }
  }
  ctx.restore();

  // Scrollbar on the panel's right edge: track + proportional thumb.
  const maxScroll = shopMaxScroll();
  if (maxScroll > 0) {
    const trackY = 72;
    const trackH = 250;
    px(606, trackY, 6, trackH, 'rgba(20, 12, 8, 0.45)');
    const thumbH = Math.max(24, Math.floor(trackH * trackH / (trackH + maxScroll)));
    const thumbY = trackY + Math.round((trackH - thumbH) * (shopScroll / maxScroll));
    px(606, thumbY, 6, thumbH, C.goldDark);
    px(607, thumbY + 1, 4, thumbH - 2, C.goldLight);
  }

  if (game.shopNotice) {
    drawText(game.shopNotice, W / 2, 326, 1, C.goldLight, {
      align: 'center', shadow: 'rgba(31, 21, 14, 0.8)',
    });
  }
}

function drawInventoryOverlay(game) {
  // Leave the dock bright: it is the drop target for every item.
  drawDim(0.5, TRAY_Y);
  const x = Math.round((W - 500) / 2);
  const y = Math.round((H - 232) / 2);
  const w = 500;
  const h = 232;
  drawWoodPanel(x, y, w, h, { border: OUTLINE, outline: OUTLINE });

  drawText(WORDS.inventory.title, x + 20, y + 14, 2, C.cream, { shadow: '#3c2516', outline: 'rgba(45, 28, 17, 0.5)' });
  const hoveredItem = mouse.inside ? inventoryItemAt(game, mouse.x, mouse.y) : null;
  drawText(
    hoveredItem ? `${itemDef(hoveredItem.id).name}  •  ${WORDS.hud.count(hoveredItem.count)}` : WORDS.inventory.subtitle,
    x + 20, y + 38, 1, hoveredItem ? C.goldLight : C.cream2, {
      shadow: 'rgba(45, 28, 17, 0.8)',
    },
  );

  const coins = String(game.coins);
  const coinGroupW = 9 + 15 + 7 + textWidth(coins, 1);
  const coinBarW = coinGroupW + 18;
  const coinBarX = x + 462 - coinBarW;
  px(coinBarX, y + 10, coinBarW, 24, T.ui.plaque);
  px(coinBarX, y + 10, coinBarW, 1, T.ui.plaqueTop);
  drawCoin(coinBarX + 9, y + 14, 1);
  drawText(coins, coinBarX + 31, y + 18, 1, C.goldLight, { shadow: '#3e2817' });
  drawButton(x + 476, y + 10, 24, 20, 'X', () => { state.overlay = null; }, {
    noSpark: true, outline: OUTLINE,
  });

  px(x + 20, y + 53, 460, 1, 'rgba(30, 19, 12, 0.55)');
  px(x + 20, y + 54, 460, 1, 'rgba(200, 150, 95, 0.18)');

  const items = inventoryItems(game);
  const slotCount = INVENTORY_LAYOUT.cols * INVENTORY_LAYOUT.rows;
  for (let i = 0; i < slotCount; i++) {
    const r = inventoryRect(i);
    const id = items[i];
    const hover = mouse.inside && pointInRect(mouse.x, mouse.y, r);
    addButton(r.x, r.y, r.w, r.h, null);

    px(r.x + 2, r.y + 3, r.w, r.h, 'rgba(10, 6, 4, 0.3)');
    px(r.x, r.y, r.w, r.h, OUTLINE);
    px(r.x + 2, r.y + 2, r.w - 4, r.h - 4, hover ? '#5c412c' : '#4a3324');
    px(r.x + 3, r.y + 3, r.w - 6, r.h - 6, id ? '#2b1d14' : '#382319');
    px(r.x + 3, r.y + 3, r.w - 6, 1, id || hover ? 'rgba(220, 170, 110, 0.28)' : 'rgba(220, 170, 110, 0.12)');
    px(r.x + 3, r.y + r.h - 4, r.w - 6, 1, 'rgba(10, 6, 4, 0.55)');

    if (!id) continue;
    drawItemIcon(id, r.x + 14, r.y + 4, 2);
    px(r.x + r.w - 20, r.y + r.h - 12, 17, 10, OUTLINE);
    px(r.x + r.w - 19, r.y + r.h - 11, 15, 8, '#1f140e');
    drawText(String(inventoryCount(game, id)), r.x + r.w - 5, r.y + r.h - 10, 1, C.cream, {
      align: 'right', shadow: 'rgba(35, 23, 15, 0.8)',
    });
  }

  if (!items.length) {
    drawText(WORDS.inventory.empty, W / 2, y + 198, 1, 'rgba(247, 235, 200, 0.72)', {
      align: 'center', shadow: 'rgba(31, 21, 14, 0.8)',
    });
    drawText(WORDS.inventory.emptyHint, W / 2, y + 212, 1, 'rgba(247, 235, 200, 0.52)', {
      align: 'center', shadow: 'rgba(31, 21, 14, 0.8)',
    });
  }

}

function drawSmallBloomBullet(x, y, color) {
  px(x, y, 1, 4, C.leafDark);
  px(x - 2, y + 1, 2, 2, color);
  px(x + 1, y + 1, 2, 2, color);
  px(x - 1, y, 2, 2, C.cream);
  px(x - 1, y - 1, 2, 2, color);
}

function drawHelpOverlay() {
  drawDim(0.58);
  const x = 60;
  const y = 18;
  const w = 520;
  const h = 324;
  drawWoodPanel(x, y, w, h, { border: OUTLINE, outline: OUTLINE });
  drawText(WORDS.help.title, W / 2, 32, 2, C.cream, { align: 'center', shadow: '#3a2415' });

  drawPaperPanel(x + 16, 58, w - 32, 218, { outline: OUTLINE });

  const lines = WORDS.help.steps;
  for (let i = 0; i < lines.length; i++) {
    const ly = 76 + i * 24;
    px(93, ly - 1, 14, 13, OUTLINE);
    px(94, ly, 12, 11, '#6b4529');
    px(94, ly, 12, 1, '#946b42');
    drawText(String(i + 1), 100, ly + 2, 1, C.goldLight, { align: 'center' });
    drawText(lines[i], 116, ly + 1, 1, C.inkSoft);
  }

  // Controls as compact keycaps so they are easy to scan.
  const controls = WORDS.help.controls;
  let groupW = 16 * (controls.length - 1);
  for (const [key, label] of controls) {
    groupW += Math.max(14, textWidth(key, 1) + 6) + 5 + textWidth(label, 1);
  }
  let kx = Math.round((W - groupW) / 2);
  for (const [key, label] of controls) {
    const kw = Math.max(14, textWidth(key, 1) + 6);
    px(kx, 232, kw, 14, OUTLINE);
    px(kx + 1, 233, kw - 2, 12, '#6b4529');
    px(kx + 1, 233, kw - 2, 1, '#946b42');
    drawText(key, kx + kw / 2, 236, 1, C.cream, { align: 'center' });
    drawText(label, kx + kw + 5, 236, 1, C.woodDark);
    kx += kw + 5 + textWidth(label, 1) + 16;
  }

  drawButton(274, 288, 92, 22, WORDS.help.back, closeHelp, {
    primary: true, outline: OUTLINE,
  });
}

function drawSettingsOverlay() {
  drawDim(0.6);
  const x = Math.round(W / 2) - 150;
  const y = 44;
  const w = 300;
  const h = 200;
  drawWoodPanel(x, y, w, h, { border: OUTLINE, outline: OUTLINE });
  const onClearPage = state.settingsPage === 'clear';
  const onSoundPage = state.settingsPage === 'sound' || onClearPage;
  drawText(onClearPage ? WORDS.settings.clearTitle : onSoundPage ? WORDS.settings.sound : WORDS.settings.title, W / 2, 54, 2, C.cream, { align: 'center', shadow: '#3c2516' });
  px(x + 30, 86, 240, 1, 'rgba(247, 235, 200, 0.14)');

  if (onClearPage) {
    drawText(WORDS.settings.clearLine1, W / 2, 96, 1, C.cream2, { align: 'center', shadow: 'rgba(36, 34, 20, 0.8)' });
    drawText(WORDS.settings.clearLine2, W / 2, 110, 1, C.cream2, { align: 'center', shadow: 'rgba(36, 34, 20, 0.8)' });
    drawButton(x + 36, 140, 228, 24, WORDS.settings.clearYes, clearAllProgress, { primary: true, outline: OUTLINE });
    drawButton(x + 36, 172, 228, 22, WORDS.settings.clearNo, () => { state.settingsPage = 'sound'; }, { outline: OUTLINE });
    return;
  }

  if (onSoundPage) {
    // Controls page: MUSIC and MASTER VOLUME bars, the language switch,
    // and clearing the save.
    drawVolumeSlider(x + 36, 90, 228, WORDS.settings.music, musicVolume, (r) => setMusicVolume(r));
    drawVolumeSlider(x + 36, 122, 228, WORDS.settings.masterVolume, masterVolume, (r) => setMasterVolume(r));
    drawButton(x + 36, 150, 228, 24, `${WORDS.settings.language} • ${currentLanguage === 'zh' ? '中文' : 'ENGLISH'}`, () => {
      chooseLanguage(currentLanguage === 'zh' ? 'en' : 'zh');
    }, { outline: OUTLINE });
    drawButton(x + 36, 180, 228, 24, WORDS.settings.clearData, () => { state.settingsPage = 'clear'; }, { outline: OUTLINE });
    drawButton(x + 36, 210, 228, 22, WORDS.settings.back, () => { state.settingsPage = 'main'; }, {
      outline: OUTLINE,
    });
    return;
  }

  drawButton(x + 36, 102, 228, 24, WORDS.settings.resume, () => { state.overlay = null; }, {
    primary: true, outline: OUTLINE,
  });
  drawButton(x + 36, 130, 228, 24, WORDS.settings.sound, () => { state.settingsPage = 'sound'; }, {
    outline: OUTLINE,
  });
  drawButton(x + 36, 158, 228, 24, WORDS.settings.howTo, () => openHelp('settings'), {
    outline: OUTLINE,
  });
  drawButton(x + 36, 186, 228, 24, WORDS.settings.returnTitle, () => {
    saveGameState();
    state.scene = 'menu';
    state.overlay = null;
    state.menuHasGame = true;
  }, { outline: OUTLINE, textColor: 'rgba(247, 235, 200, 0.82)' });
}


// ------------------------------------------------------------
// Render loop.
// ------------------------------------------------------------
function render() {
  ui = [];
  volumeSliders = [];
  if (state.overlay !== 'shop') shopScroll = 0;
  ctx.clearRect(0, 0, W, H);

  if (state.scene === 'menu') {
    drawMenu(globalTime);
    if (state.overlay === 'help') drawHelpOverlay();
    if (mouse.inside) {
      const overButton = ui.some((b) => !b.blocker && pointInRect(mouse.x, mouse.y, b));
      const ambientInfo = !state.overlay && !overButton ? ambientHoverInfo(mouse.x, mouse.y, 'menu') : null;
      drawCursor(overButton, ambientInfo ? ambientInfo.kind : '');
    }
    return;
  }

  const game = state.game;
  if (!game) {
    state.scene = 'menu';
    return;
  }

  const sky = getSkyState(game);
  drawFarm(game, sky, game.time);

  let hoverIndex = -1;
  let info = null;
  if (!state.overlay) {
    // The mouse is in screen space; plots live in world space.
    const wx = mouse.x + camera.x;
    const wy = mouse.y + camera.y;
    hoverIndex = plotAt(wx, wy);
    info = hoverInfo(game, hoverIndex);
    if (hoverIndex >= 0) {
      ctx.save();
      ctx.translate(-camera.x, -camera.y);
      drawHoverHighlight(game, hoverIndex, globalTime);
      ctx.restore();
    }
  }

  drawHUD(game, sky);
  // Grandma pops up from behind the hotbar dock: she is drawn first so the
  // dock's top edge cuts her off exactly at TRAY_Y, as in the reference.
  drawGrannyPopup();
  drawHotbar(game);

  if (state.overlay === 'shop') drawShop(game);
  if (state.overlay === 'inventory') drawInventoryOverlay(game);
  if (state.overlay === 'settings') drawSettingsOverlay();
  if (state.overlay === 'help') drawHelpOverlay();

  let ambientInfo = null;
  if (mouse.inside && !state.overlay) {
    const overButton = ui.some((b) => !b.blocker && pointInRect(mouse.x, mouse.y, b));
    if (!overButton && hoverIndex < 0) {
      ambientInfo = ambientHoverInfo(mouse.x + camera.x, mouse.y + camera.y, 'game');
    }
  }

  drawDragGhost();

  if (mouse.inside) {
    const overButton = ui.some((b) => !b.blocker && pointInRect(mouse.x, mouse.y, b));
    drawCursor(overButton, info ? info.kind : ambientInfo ? ambientInfo.kind : '');
  }
}

