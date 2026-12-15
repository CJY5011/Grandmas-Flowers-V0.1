'use strict';

// ============================================================================
// Coins, wood panels, buttons, flower portraits, HUD, hotbar and tooltips.
// ============================================================================

// ------------------------------------------------------------
// Shared pixel-UI pieces.
// ------------------------------------------------------------
function addButton(x, y, w, h, action, opts = {}) {
  ui.push({ x, y, w, h, action, ...opts });
}

// Volume sliders register their hit rect here each frame (rebuilt with the
// button list in render); main.js turns presses and drags on them into
// 0..1 ratios passed to the `set` callback.
let volumeSliders = [];
function drawVolumeSlider(x, y, w, label, ratio, onChange) {
  const r = clamp(ratio, 0, 1);
  drawText(label, x, y, 1, C.cream, { shadow: '#3c2516' });
  drawText(`${Math.round(r * 100)}%`, x + w, y, 1, C.goldLight, { align: 'right', shadow: '#3c2516' });
  const by = y + 11;
  const bh = 10;
  px(x - 1, by - 1, w + 2, bh + 2, OUTLINE);
  px(x, by, w, bh, C.woodDeep);
  const fw = Math.round(w * r);
  if (fw > 0) {
    px(x, by, fw, bh, C.gold);
    px(x, by, fw, 2, C.goldLight);
  }
  // Knob riding the fill edge.
  const kx = clamp(x + fw - 3, x - 2, x + w - 4);
  px(kx, by - 3, 7, bh + 6, C.woodDark);
  px(kx + 1, by - 2, 5, bh + 4, C.woodLight);
  px(kx + 3, by - 2, 1, bh + 4, C.cream2);
  volumeSliders.push({ x: x - 4, y: by - 6, w: w + 8, h: bh + 12, trackX: x, trackW: w, set: onChange });
}

// Fixed layouts shared by drawing and pointer hit-testing.
const HOTBAR_LAYOUT = { x: 210, y: 300, w: 40, h: 44, step: 44 };
// Dock-left area geometry (Grandma sits on top of it; holds the SHOP button).
const HOTBAR_INFO_PANEL = { x: 8, y: 294, w: 190, h: 54 };
const INVENTORY_LAYOUT = { x: 96, y: 110, w: 68, h: 58, cols: 6, rows: 2, gapX: 8, gapY: 8 };

function hotbarRect(slot) {
  return {
    x: HOTBAR_LAYOUT.x + slot * HOTBAR_LAYOUT.step,
    y: HOTBAR_LAYOUT.y,
    w: HOTBAR_LAYOUT.w,
    h: HOTBAR_LAYOUT.h,
  };
}

function hotbarAt(x, y) {
  for (let i = 0; i < HOTBAR_SLOTS; i++) {
    if (pointInRect(x, y, hotbarRect(i))) return i;
  }
  return -1;
}

function inventoryRect(index) {
  const col = index % INVENTORY_LAYOUT.cols;
  const row = Math.floor(index / INVENTORY_LAYOUT.cols);
  return {
    x: INVENTORY_LAYOUT.x + col * (INVENTORY_LAYOUT.w + INVENTORY_LAYOUT.gapX),
    y: INVENTORY_LAYOUT.y + row * (INVENTORY_LAYOUT.h + INVENTORY_LAYOUT.gapY),
    w: INVENTORY_LAYOUT.w,
    h: INVENTORY_LAYOUT.h,
  };
}

function inventoryItemAt(game, x, y) {
  const items = inventoryItems(game);
  const slots = INVENTORY_LAYOUT.cols * INVENTORY_LAYOUT.rows;
  for (let i = 0; i < Math.min(items.length, slots); i++) {
    if (pointInRect(x, y, inventoryRect(i))) {
      const id = items[i];
      return { id, index: i, count: inventoryCount(game, id) };
    }
  }
  return null;
}

// Seed sprites are the only item art today. New item kinds can add their own
// branch here without touching the inventory or hotbar layout.
function drawItemIcon(id, x, y, scale = 1) {
  const def = itemDef(id);
  if (!def) return;
  if (def.kind === 'seed') {
    drawFlowerIcon(def.seed || id, x, y, scale);
    return;
  }
  const size = 20 * scale;
  px(x, y, size, size, OUTLINE);
  px(x + scale, y + scale, size - scale * 2, size - scale * 2, C.wood);
  drawText((def.name || '?').slice(0, 1), x + size / 2, y + size / 2 - 3 * scale, scale, C.cream, {
    align: 'center',
  });
}

// Textured gold coin. The pixel grid and its legend live in data/textures.js
// under `sprites.coin`.
function drawCoin(x, y, scale = 1) {
  const sprite = T.sprites.coin;
  for (let row = 0; row < sprite.rows.length; row++) {
    const line = sprite.rows[row];
    for (let col = 0; col < line.length; col++) {
      const color = sprite.legend[line[col]];
      if (color) px(x + col * scale, y + row * scale, scale, scale, color);
    }
  }
}

function drawWoodPanel(x, y, w, h, opts = {}) {
  const border = opts.border || C.woodDeep;
  px(x + 4, y + 5, w, h, 'rgba(20, 14, 10, 0.28)');
  if (opts.outline) px(x - 1, y - 1, w + 2, h + 2, opts.outline);
  px(x, y, w, h, border);
  px(x + 2, y + 2, w - 4, h - 4, C.woodDark);
  px(x + 3, y + 3, w - 6, h - 6, opts.fill || C.wood);
  px(x + 5, y + 5, w - 10, 2, opts.highlight || C.woodLight);
  px(x + 5, y + h - 7, w - 10, 2, 'rgba(45, 26, 16, 0.35)');

  // Plank seams and tiny grain knots.
  for (let yy = y + 18; yy < y + h - 8; yy += 17) {
    px(x + 4, yy, w - 8, 1, 'rgba(62, 35, 20, 0.45)');
    px(x + 4, yy + 1, w - 8, 1, 'rgba(182, 125, 74, 0.16)');
  }
  const grain = [[8, 11], [17, 26], [27, 8], [36, 31], [49, 20]];
  for (let i = 0; i < grain.length; i++) {
    const gx = x + 8 + ((grain[i][0] * 13) % Math.max(10, w - 20));
    const gy = y + 10 + ((grain[i][1] * 7) % Math.max(10, h - 20));
    if (gx < x + w - 10 && gy < y + h - 12) {
      px(gx, gy, 3, 1, 'rgba(61, 36, 21, 0.5)');
      px(gx + 1, gy + 1, 1, 1, 'rgba(184, 126, 74, 0.28)');
    }
  }

  // Corner nails.
  const nail = opts.nail || C.goldDark;
  px(x + 5, y + 5, 2, 2, nail);
  px(x + w - 7, y + 5, 2, 2, nail);
  px(x + 5, y + h - 7, 2, 2, nail);
  px(x + w - 7, y + h - 7, 2, 2, nail);
}

function drawPaperPanel(x, y, w, h, opts = {}) {
  px(x + 4, y + 5, w, h, 'rgba(20, 14, 10, 0.25)');
  if (opts.outline) px(x - 1, y - 1, w + 2, h + 2, opts.outline);
  outlineBox(x, y, w, h, C.woodDeep, 3);
  px(x + 3, y + 3, w - 6, h - 6, C.cream2);
  px(x + 5, y + 5, w - 10, h - 10, C.cream);
  dither(x + 7, y + 7, w - 14, h - 14, 'rgba(120, 91, 58, 0.12)', 4);
  if (!opts.noRule) px(x + 7, y + h - 9, w - 14, 1, 'rgba(90, 60, 34, 0.25)');
}

function drawButton(x, y, w, h, label, action, opts = {}) {
  const hover = mouse.inside && pointInRect(mouse.x, mouse.y, { x, y, w, h });
  const disabled = !!opts.disabled;
  addButton(x, y, w, h, action, { disabled });
  const fill = disabled ? T.ui.buttonDisabled : hover
    ? (opts.primary ? T.ui.buttonPrimaryHover : T.ui.buttonHover)
    : (opts.primary ? T.ui.buttonPrimary : T.ui.button);
  const edge = opts.outline || (disabled ? T.ui.buttonDisabledEdge : opts.primary ? C.goldDark : C.woodDark);
  const top = disabled ? T.ui.buttonDisabledTop : hover ? T.ui.buttonTop : C.woodLight;
  const scale = opts.scale || 1;
  // Chinese glyphs sit in a taller cell than the 7px Latin font; centre
  // on the taller cell so CJK labels sit strictly centred in the button.
  const textH = [...String(label)].some(isCjkChar) ? 10 * scale : 7 * scale;

  px(x + 2, y + 3, w, h, 'rgba(24, 16, 11, 0.28)');
  px(x, y, w, h, edge);
  px(x + 2, y + 2, w - 4, h - 4, fill);
  px(x + 2, y + 2, w - 4, 2, top);
  px(x + 2, y + h - 5, w - 4, 2, 'rgba(46, 27, 16, 0.5)');
  if (opts.primary) {
    px(x + 4, y + 4, w - 8, 1, 'rgba(255, 223, 155, 0.42)');
    px(x + 4, y + h - 7, w - 8, 1, 'rgba(105, 65, 31, 0.6)');
    px(x + 5, y + 5, 2, 2, C.goldLight);
    px(x + w - 7, y + 5, 2, 2, C.goldLight);
  }
  const textColor = disabled ? T.ui.buttonDisabledText : opts.textColor || C.cream;
  drawText(label, x + w / 2, y + Math.floor((h - textH) / 2) + (hover && !disabled ? 1 : 0), scale, textColor, {
    align: 'center',
    shadow: disabled ? null : 'rgba(48, 29, 17, 0.7)',
  });
  if (hover && !disabled && !opts.noSpark) {
    const tw = (Math.sin(globalTime * 7) > 0) ? C.goldLight : C.cream2;
    // Sit the sparkle just left of the label; skip it when a wide label
    // (like SETTINGS in the narrow HUD button) leaves no room, instead of
    // striking through the first letter.
    const sparkX = Math.round(x + w / 2 - textWidth(label, scale) / 2 - 7);
    if (sparkX >= x + 3) {
      px(sparkX, y + h / 2 - 2, 1, 5, tw);
      px(sparkX - 2, y + h / 2, 5, 1, tw);
    }
  }
  return hover;
}

// Static flower portraits for the inventory, hotbar and shop. They never sway or
// twinkle, so the art stays perfectly still while you browse and buy.
function drawFlowerIcon(type, x, y, scale = 1) {
  const p = (dx, dy, w, h, color) => px(x + dx * scale, y + dy * scale, w * scale, h * scale, color);
  const spec = SPECIES[type];
  const TAU = Math.PI * 2;
  // Rounded scanline shapes read much softer than stacked rectangles.
  const oval = (cx, cy, rx, ry, color) => {
    for (let dy = -ry; dy <= ry; dy++) {
      const span = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.001))));
      if (span > 0) p(cx - span, cy + dy, span * 2 + 1, 1, color);
    }
  };
  const line = (x0, y0, x1, y1, color) => {
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    for (;;) {
      p(x0, y0, 1, 1, color);
      if (x0 === x1 && y0 === y1) break;
      const e2 = err * 2;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  };
  const stem = (topY, bend = 0) => {
    for (let yy = topY; yy <= 19; yy++) {
      const t = (yy - topY) / Math.max(1, 19 - topY);
      const off = Math.round(bend * (1 - t) * (1 - t));
      p(7 + off, yy, 1, 1, OUTLINE_GREEN);
      p(8 + off, yy, 1, 1, C.leafDark);
    }
  };
  const leaf = (bx, by, dir, len, drop = 0.7) => {
    const tx = bx + dir * len;
    const ty = by - Math.round(len * drop) + 1;
    line(bx, by, tx, ty, OUTLINE_GREEN);
    line(bx, by - 1, tx - dir, ty + 1, OUTLINE_GREEN);
    line(bx + dir, by - 1, tx - dir, ty + 1, C.leaf);
    p(tx - dir * 2, ty + 1, 1, 1, C.leafLight);
  };

  p(6, 19, 7, 1, 'rgba(40, 28, 18, 0.25)');

  if ((spec.shape || type) === 'daisy') {
    stem(10, -1);
    leaf(7, 16, -1, 5, 0.7);
    leaf(8, 14, 1, 4, 0.8);
    oval(9, 6, 6, 5, OUTLINE_GREEN);
    oval(9, 6, 5, 4, spec.petalShade);
    oval(9, 5, 4, 3, spec.petal);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.31;
      for (let r = 3; r <= 5; r++) {
        p(9 + Math.round(Math.cos(a) * r), 6 + Math.round(Math.sin(a) * r * 0.85), 1, 1, OUTLINE_GREEN);
      }
    }
    p(9, 1, 2, 2, spec.petal);
    p(13, 4, 2, 3, spec.petalShade);
    p(4, 7, 2, 2, spec.petalShade);
    oval(9, 6, 2, 2, OUTLINE_GREEN);
    oval(9, 6, 1, 1, spec.center);
    p(8, 5, 1, 1, spec.accent);
    p(9, 6, 1, 1, '#b8812d');
    // A second little bloom on a side stem.
    p(13, 12, 1, 5, C.leafDark);
    oval(14, 12, 2, 2, OUTLINE_GREEN);
    oval(14, 12, 1, 1, spec.petal);
    p(14, 12, 1, 1, spec.center);
  } else if ((spec.shape || type) === 'tulip') {
    stem(10, 0);
    line(6, 19, 2, 13, OUTLINE_GREEN);
    line(7, 19, 3, 13, OUTLINE_GREEN);
    line(7, 18, 3, 14, C.leaf);
    line(8, 18, 4, 15, C.leafDark);
    line(10, 19, 14, 14, OUTLINE_GREEN);
    line(9, 19, 13, 14, OUTLINE_GREEN);
    line(9, 18, 13, 15, C.leaf);
    line(8, 17, 12, 15, C.leafDark);
    p(6, 1, 2, 2, OUTLINE_GREEN);
    p(6, 1, 1, 2, spec.petalShade);
    p(9, 0, 2, 3, OUTLINE_GREEN);
    p(9, 0, 1, 2, spec.petal);
    p(12, 1, 2, 2, OUTLINE_GREEN);
    p(13, 1, 1, 2, spec.petalShade);
    oval(9, 6, 4, 4, OUTLINE_GREEN);
    oval(9, 6, 3, 3, spec.petal);
    p(5, 4, 2, 5, spec.petalShade);
    p(12, 4, 2, 5, spec.petalShade);
    p(8, 3, 2, 5, spec.accent);
    p(9, 4, 1, 3, spec.petal);
    line(7, 4, 7, 8, '#b95572');
    line(11, 4, 11, 8, '#b95572');
    p(7, 9, 5, 1, '#b95572');
    p(9, 3, 1, 2, C.cream);
  } else if ((spec.shape || type) === 'lavender') {
    stem(11, 0);
    const spike = (sx, baseY, topY, thick, accentSide) => {
      for (let yy = baseY; yy >= topY; yy--) {
        const w = yy > baseY - 3 ? thick + 1 : thick;
        p(sx - (w >> 1) - 1, yy, w + 2, 1, OUTLINE_GREEN);
        p(sx - (w >> 1), yy, w, 1, (baseY - yy) % 3 === 1 ? spec.petalShade : spec.petal);
        if ((baseY - yy) % 4 === 2) p(sx + accentSide, yy, 1, 1, spec.accent);
      }
      p(sx, topY - 1, 1, 1, spec.accent);
    };
    spike(9, 11, 1, 3, 1);
    line(4, 19, 4, 15, OUTLINE_GREEN);
    line(5, 19, 5, 15, C.leafDark);
    spike(5, 15, 6, 2, 0);
    line(13, 19, 13, 16, OUTLINE_GREEN);
    line(12, 19, 12, 16, C.leafDark);
    spike(12, 16, 8, 2, 0);
    leaf(7, 17, -1, 4, 0.6);
    leaf(8, 15, 1, 4, 0.7);
  } else if ((spec.shape || type) === 'sunflower') {
    p(7, 10, 1, 10, OUTLINE_GREEN);
    p(8, 10, 2, 10, C.leafDark);
    p(9, 11, 1, 9, '#4f7a3a');
    line(7, 16, 2, 13, OUTLINE_GREEN);
    line(7, 17, 2, 14, OUTLINE_GREEN);
    line(7, 16, 3, 14, C.leaf);
    line(8, 15, 4, 14, C.leafLight);
    line(10, 14, 15, 11, OUTLINE_GREEN);
    line(10, 15, 15, 12, OUTLINE_GREEN);
    line(10, 14, 14, 12, C.leaf);
    line(9, 13, 13, 12, C.leafDark);
    oval(9, 7, 7, 7, OUTLINE_GREEN);
    oval(9, 7, 6, 6, spec.petal);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + 0.1;
      p(9 + Math.round(Math.cos(a) * 5.6) - 1, 7 + Math.round(Math.sin(a) * 5.6) - 1, 2, 2,
        i % 3 === 0 ? spec.accent : i % 2 === 0 ? spec.petal : '#e0ac3e');
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + TAU / 24;
      line(9 + Math.round(Math.cos(a) * 4), 7 + Math.round(Math.sin(a) * 4),
        9 + Math.round(Math.cos(a) * 6.4), 7 + Math.round(Math.sin(a) * 6.4), OUTLINE_GREEN);
    }
    oval(9, 7, 3, 3, OUTLINE_GREEN);
    oval(9, 7, 2, 2, spec.center);
    p(9, 6, 1, 1, '#9d6a41');
    p(10, 8, 1, 1, '#4e3021');
    p(8, 8, 1, 1, '#8e5c36');
    p(11, 6, 1, 1, '#4e3021');
    p(8, 6, 1, 1, '#c08a52');
  } else if ((spec.shape || type) === 'rose') {
    stem(10, 1);
    leaf(7, 16, -1, 5, 0.5);
    leaf(9, 13, 1, 4, 0.8);
    p(6, 15, 1, 1, OUTLINE_GREEN);
    p(10, 17, 1, 1, OUTLINE_GREEN);
    oval(9, 6, 5, 5, OUTLINE_GREEN);
    oval(9, 6, 4, 4, spec.petalShade);
    oval(8, 5, 4, 4, spec.petal);
    oval(9, 6, 3, 3, spec.petalShade);
    oval(8, 5, 3, 3, spec.petal);
    p(8, 4, 2, 2, spec.accent);
    p(10, 5, 2, 2, '#e98287');
    p(8, 7, 2, 2, spec.petalShade);
    p(9, 6, 2, 2, spec.accent);
    p(10, 7, 1, 1, '#7e2d3f');
    p(8, 6, 1, 1, '#f4b2a2');
    oval(4, 7, 2, 2, OUTLINE_GREEN);
    oval(4, 7, 1, 1, spec.petal);
    oval(14, 8, 2, 2, OUTLINE_GREEN);
    oval(14, 8, 1, 1, spec.petalShade);
  } else if ((spec.shape || type) === 'moonflower') {
    stem(11, 0);
    leaf(7, 16, -1, 4, 0.7);
    leaf(9, 14, 1, 4, 0.6);
    const petals = [[0, -4], [4, -2], [3, 3], [-2, 4], [-4, -1]];
    for (const [dx, dy] of petals) oval(9 + dx, 7 + dy, 3, 3, OUTLINE_GREEN);
    for (const [dx, dy] of petals) {
      oval(9 + dx, 7 + dy, 2, 2, spec.petalShade);
      oval(9 + dx, 6 + dy, 2, 2, spec.petal);
    }
    p(5, 8, 2, 2, '#d7e8e0');
    p(11, 11, 2, 1, '#d7e8e0');
    oval(9, 7, 2, 2, OUTLINE_GREEN);
    oval(9, 7, 1, 1, spec.center);
    p(9, 6, 1, 1, C.cream);
    // Soft still sparkles, fixed in place around the bloom.
    p(15, 2, 1, 3, 'rgba(255, 252, 224, 0.7)');
    p(14, 3, 3, 1, 'rgba(255, 252, 224, 0.7)');
    p(2, 5, 1, 2, 'rgba(255, 252, 224, 0.5)');
    p(3, 6, 1, 1, 'rgba(255, 252, 224, 0.5)');
  }
}



function drawCursor(overButton = false, plotKind = '') {
  if (!mouse.inside) return;
  const x = Math.round(mouse.x);
  const y = Math.round(mouse.y);
  const fill = plotKind === 'harvest' || plotKind === 'tree' || overButton ? C.goldLight : T.sprites.cursor.light;
  for (let row = 0; row < CURSOR.length; row++) {
    for (let col = 0; col < CURSOR[row].length; col++) {
      const ch = CURSOR[row][col];
      if (ch === '.') continue;
      px(x + col, y + row, 1, 1, ch === '1' ? fill : T.sprites.cursor.dark);
    }
  }
  if (overButton) {
    px(x + 10, y - 2, 1, 2, C.cream);
    px(x + 9, y - 1, 3, 1, C.cream);
  }
  if (plotKind === 'water') {
    px(x + 9, y + 4, 2, 4, C.waterLight);
    px(x + 9, y + 3, 3, 1, C.waterMid);
    px(x + 10, y + 8, 1, 1, C.waterDark);
  } else if (plotKind === 'seed') {
    px(x + 9, y + 5, 4, 4, C.wood);
    px(x + 10, y + 4, 2, 1, C.leafLight);
    px(x + 10, y + 6, 2, 2, C.gold);
  } else if (plotKind === 'harvest') {
    px(x + 9, y + 4, 5, 2, C.goldDark);
    px(x + 10, y + 6, 3, 3, C.gold);
    px(x + 11, y + 7, 1, 1, C.goldLight);
  } else if (plotKind === 'hoe') {
    px(x + 9, y + 3, 2, 6, C.woodLight);
    px(x + 11, y + 3, 4, 2, C.stoneLight);
  } else if (plotKind === 'tree') {
    px(x + 9, y + 4, 4, 2, C.leafLight);
    px(x + 10, y + 6, 3, 1, C.leaf);
    px(x + 11, y + 3, 1, 1, C.leafDark);
  }
}

// ------------------------------------------------------------
// HUD and hotbar.
// ------------------------------------------------------------
function drawSkyIcon(x, y, phase) {
  if (phase === 'DAWN') {
    // Sunrise: a half sun lifting over the horizon.
    px(x + 3, y + 2, 4, 1, '#ffd9a0');
    px(x + 1, y + 3, 8, 2, '#f7b267');
    px(x + 1, y + 5, 8, 2, '#ee8f3d');
    px(x + 2, y + 3, 3, 2, '#ffe3b3');
    px(x, y + 2, 1, 1, '#ffd9a0');
    px(x + 9, y + 2, 1, 1, '#ffd9a0');
    px(x, y + 7, 10, 1, '#8a5a3c');
    px(x + 1, y + 8, 8, 2, '#6d5230');
  } else if (phase === 'DUSK') {
    // Sunset: the sun sinking to the horizon in deep orange-red.
    px(x + 1, y + 3, 8, 2, '#e07b39');
    px(x + 1, y + 5, 8, 2, '#d95d39');
    px(x + 3, y + 7, 4, 1, '#c24e33');
    px(x + 2, y + 3, 3, 1, '#f5a65b');
    px(x, y + 3, 1, 1, '#f5a65b');
    px(x + 9, y + 3, 1, 1, '#f5a65b');
    px(x, y + 8, 10, 1, '#6d4a3a');
    px(x + 1, y + 9, 8, 1, '#54382c');
  } else if (phase === 'NIGHT') {
    px(x + 2, y, 6, 2, '#d9e5ef');
    px(x, y + 2, 7, 6, '#d9e5ef');
    px(x + 2, y + 8, 5, 2, '#aec5dc');
    px(x + 5, y + 1, 3, 7, '#384b68');
    px(x + 8, y + 3, 2, 3, '#384b68');
    px(x + 1, y + 3, 2, 2, '#f4f5e9');
    px(x + 2, y + 7, 1, 1, '#f4f5e9');
  } else {
    // Morning and day: the full sun.
    px(x + 2, y, 6, 2, C.goldLight);
    px(x, y + 2, 10, 6, C.goldLight);
    px(x + 2, y + 8, 6, 2, C.goldLight);
    px(x + 2, y + 2, 3, 3, '#fff3bf');
    px(x + 1, y + 6, 2, 2, C.gold);
    px(x + 7, y + 3, 2, 2, C.gold);
  }
}

function drawHUD(game, sky) {
  // top wooden bar
  px(0, 0, W, HUD_H, '#332117');
  px(0, 1, W, HUD_H - 4, '#6c472c');
  px(0, 2, W, 2, '#9a6b40');
  px(0, HUD_H - 3, W, 2, '#27180f');
  for (let x = 8; x < W; x += 37) {
    px(x, 5, 3, 1, 'rgba(50, 29, 17, 0.42)');
    px(x + 18, 26, 2, 1, 'rgba(204, 151, 91, 0.25)');
  }
  dither(0, 3, W, HUD_H - 5, 'rgba(200, 146, 88, 0.1)', 3, 0);

  // Coins sit on a translucent plaque so the gold reads against the wood.
  // Only the amount is shown, at double font size, centered in the plaque:
  // equal 6px padding around the icon and number on both sides.
  const coinsLabel = String(game.coins);
  const coinAmountW = textWidth(coinsLabel, 2);
  const coinBarW = 6 + 15 + 6 + coinAmountW + 6;
  px(6, 4, coinBarW, 28, T.ui.plaque);
  px(6, 4, coinBarW, 1, T.ui.plaqueTop);
  drawCoin(12, 11, 1);
  drawText(coinsLabel, 33, 11, 2, C.goldLight, { shadow: '#4a2e1b' });

  // Center clock inset, shortened to fit the icon and centered text.
  const clockBox = { x: Math.round(W / 2) - 38, y: 7, w: 76, h: 24 };
  px(clockBox.x, clockBox.y, clockBox.w, clockBox.h, T.ui.clock);
  px(clockBox.x + 1, clockBox.y + 1, clockBox.w - 2, clockBox.h - 2, T.ui.clockInset);
  px(clockBox.x + 2, clockBox.y + 2, clockBox.w - 4, 2, 'rgba(210, 173, 112, 0.16)');
  drawSkyIcon(clockBox.x + 6, 14, sky.phase);
  const clockCenterX = clockBox.x + 45;
  drawText(sky.clock, clockCenterX, 15, 1, sky.night ? '#dbe7f2' : C.cream, {
    align: 'center', shadow: '#2c2119',
  });
  // Day count sits plainly to the right of the clock box (no plaque).
  drawText(WORDS.hud.day(sky.day), clockBox.x + clockBox.w + 6, 15, 1, C.cream2, {
    shadow: 'rgba(47, 32, 22, 0.8)',
  });

  // Water meter just left of the clock: droplet icon and a filled bar that
  // drains as plants are watered (hold the well on the right to refill).
  const waterBarX = clockBox.x - 108;
  const waterBarW = 102;
  px(waterBarX, 7, waterBarW, 24, T.ui.clock);
  px(waterBarX + 1, 8, waterBarW - 2, 22, T.ui.clockInset);
  px(waterBarX + 2, 9, waterBarW - 4, 2, 'rgba(210, 173, 112, 0.16)');
  const dropX = waterBarX + 6;
  const dropY = 12;
  px(dropX + 3, dropY, 2, 2, '#7fb8d8');
  px(dropX + 1, dropY + 2, 6, 2, '#5aa7d6');
  px(dropX, dropY + 4, 8, 3, '#5aa7d6');
  px(dropX + 1, dropY + 7, 6, 2, '#4a94c4');
  px(dropX + 2, dropY + 9, 4, 1, '#4a94c4');
  px(dropX + 2, dropY + 3, 2, 2, '#d8f0fb');
  const trackX = waterBarX + 20;
  const trackW = waterBarW - 28;
  const trackY = 15;
  px(trackX, trackY, trackW, 8, '#20303e');
  const waterRatio = waterAmount(game) / WATER.max;
  const fillW = Math.round(trackW * clamp(waterRatio, 0, 1));
  if (fillW > 0) {
    px(trackX, trackY, fillW, 8, waterRatio <= 0.15 ? '#c47a4a' : '#5aa7d6');
    px(trackX, trackY, fillW, 2, 'rgba(190, 230, 250, 0.7)');
  }
  for (let tx = trackX + 22; tx < trackX + trackW; tx += 22) {
    px(tx, trackY, 1, 8, 'rgba(10, 16, 22, 0.55)');
  }

  // HUD actions. (Shop lives in the dock and inventory panel now;
  // help is on the H key and in Settings.)
  drawButton(W - 68, 9, 56, 20, WORDS.hud.settings, () => { state.settingsPage = 'main'; state.overlay = 'settings'; });
}

function drawHotbar(game) {
  // Wooden dock with a dark top rail.
  px(0, TRAY_Y, W, H - TRAY_Y, '#2f2016');
  px(0, TRAY_Y, W, 1, '#0f0a06');
  px(0, TRAY_Y + 1, W, 2, '#7a4f30');
  px(0, TRAY_Y + 3, W, 2, '#5b3b26');
  px(0, TRAY_Y + 5, W, 1, 'rgba(25, 15, 9, 0.5)');
  dither(0, TRAY_Y + 6, W, H - TRAY_Y - 7, 'rgba(191, 132, 80, 0.08)', 4, 1);
  for (let x = 24; x < W; x += 88) px(x, TRAY_Y + 6, 1, H - TRAY_Y - 8, 'rgba(40, 24, 15, 0.25)');

  // Dock-left corner: a permanent SHOP shortcut filling the space the old
  // selected-item information plaque used to occupy, with even margins.
  drawButton(14, TRAY_Y + 10, 178, 42, WORDS.hud.shop, () => { state.overlay = 'shop'; }, {
    primary: true, outline: OUTLINE, scale: 2,
  });

  // Six fixed slots. Empty slots stay visible; zero-count stacks are removed.
  for (let i = 0; i < HOTBAR_SLOTS; i++) {
    const r = hotbarRect(i);
    const x = r.x;
    const y = r.y;
    const w = r.w;
    const h = r.h;
    const id = hotbarItem(game, i);
    const selected = game.selectedSlot === i;
    const hover = mouse.inside && pointInRect(mouse.x, mouse.y, r);
    const dropTarget = drag && mouse.inside && pointInRect(mouse.x, mouse.y, r);
    addButton(x, y, w, h, () => selectHotbarSlot(i));

    px(x + 2, y + 3, w, h, 'rgba(10, 6, 4, 0.3)');
    px(x, y, w, h, OUTLINE);
    px(x + 2, y + 2, w - 4, h - 4, selected ? '#7b5a37' : hover || dropTarget ? '#5c412c' : '#4a3324');
    px(x + 3, y + 3, w - 6, h - 6, '#2b1d14');
    px(x + 3, y + 3, w - 6, 1, selected ? 'rgba(236, 190, 112, 0.5)' : 'rgba(220, 170, 110, 0.2)');
    px(x + 3, y + h - 4, w - 6, 1, 'rgba(10, 6, 4, 0.55)');
    if (selected || dropTarget) {
      const glow = dropTarget && !selected && Math.sin(globalTime * 8) > 0 ? C.goldLight : C.gold;
      px(x + 1, y + 1, w - 2, 1, glow);
      px(x + 1, y + h - 2, w - 2, 1, glow);
      px(x + 1, y + 1, 1, h - 2, glow);
      px(x + w - 2, y + 1, 1, h - 2, glow);
      px(x + 2, y + 2, 2, 2, C.goldLight);
      px(x + w - 4, y + 2, 2, 2, C.goldLight);
    }

    // Keycap number.
    px(x + 3, y + 3, 10, 9, OUTLINE);
    px(x + 4, y + 4, 8, 7, '#1f140e');
    drawText(String(i + 1), x + 8, y + 4, 1, selected ? C.goldLight : 'rgba(245, 231, 194, 0.62)', {
      align: 'center',
    });

    if (id) {
      drawItemIcon(id, x + 10, y + 8, 1);

      // Count plate.
      px(x + w - 18, y + h - 13, 15, 10, OUTLINE);
      px(x + w - 17, y + h - 12, 13, 8, '#1f140e');
      drawText(String(inventoryCount(game, id)), x + w - 5, y + h - 11, 1, C.cream, {
        align: 'right', shadow: 'rgba(35, 23, 15, 0.8)',
      });
    } else {
      // Faint empty marker.
      px(x + 16, y + 23, 8, 1, 'rgba(245, 231, 194, 0.12)');
      px(x + 19, y + 20, 2, 7, 'rgba(245, 231, 194, 0.12)');
    }
  }

  drawButton(W - 152, TRAY_Y + 15, 140, 30, WORDS.hud.inventory, () => {
    state.overlay = state.overlay === 'inventory' ? null : 'inventory';
  }, {
    primary: true, outline: OUTLINE, noSpark: true,
  });
}

function hoverInfo(game, index) {
  if (index < 0) return null;
  const plot = game.plots[index];
  if (!plot.tilled) return { kind: 'hoe', text: WORDS.tooltips.till };
  if (!plot.plant) {
    const id = selectedHotbarItem(game);
    const def = itemDef(id);
    if (def && def.kind === 'seed') {
      return { kind: 'seed', text: WORDS.tooltips.plant(SPECIES[def.seed].name) };
    }
    if (inventoryItems(game).length > 0) return { kind: '', text: WORDS.tooltips.hotbarEmpty };
    return { kind: '', text: WORDS.tooltips.noSeeds };
  }
  const plant = plot.plant;
  const spec = SPECIES[plant.type];
  if (plant.ready) return { kind: 'harvest', text: WORDS.tooltips.harvest(spec.name, spec.sell) };
  if (!plant.watered) return { kind: 'water', text: WORDS.tooltips.water(spec.name) };
  return { kind: '', text: WORDS.tooltips.growing(spec.name, stageName(plant)) };
}

function buySeed(type) {
  const game = state.game;
  if (!game) return;
  const spec = SPECIES[type];
  if (game.coins < spec.cost) {
    game.shopNotice = WORDS.shop.notEnough(spec.name);
    return;
  }
  game.coins -= spec.cost;
  addInventoryItem(game, type, 1);
  game.shopNotice = WORDS.shop.added(spec.name);
  saveGameState();
}

function drawDragGhost() {
  if (!drag || !mouse.inside || state.scene !== 'playing') return;
  if (state.overlay && state.overlay !== 'inventory') return;
  const def = itemDef(drag.itemId);
  if (!def) return;
  const x = Math.round(mouse.x) + 8;
  const y = Math.round(mouse.y) + 8;
  ctx.globalAlpha = 0.88;
  px(x - 3, y - 3, 28, 28, 'rgba(20, 14, 10, 0.35)');
  drawItemIcon(drag.itemId, x, y, 1);
  const count = inventoryCount(state.game, drag.itemId);
  px(x + 11, y + 12, 14, 10, OUTLINE);
  px(x + 12, y + 13, 12, 8, '#1f140e');
  drawText(String(count), x + 23, y + 14, 1, C.cream, {
    align: 'right', shadow: 'rgba(35, 23, 15, 0.8)',
  });
  ctx.globalAlpha = 1;
}

