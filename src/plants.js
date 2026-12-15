'use strict';

// ============================================================================
// Leaves, stems, the six blossom shapes, beds and plant particles.
// ============================================================================

// ------------------------------------------------------------
// Plant sprites: growth is continuous, with hand-placed pixel detail.
// ------------------------------------------------------------
function drawLeaf(cx, cy, dir, len, thick, time, phase, highlight = true) {
  const width = Math.max(2, Math.round(thick));
  for (let c = 0; c < len; c++) {
    const p = c / Math.max(1, len - 1);
    const h = Math.max(1, Math.round(Math.sin(p * Math.PI) * width));
    const xx = cx + dir * c;
    const yy = cy - Math.round(p * 2) - Math.floor(h / 2);
    px(xx, yy - 1, 1, h + 2, OUTLINE_GREEN);
    px(xx, yy, 1, h, C.leafDark);
    if (h > 1) px(xx, yy + 1, 1, h - 2, C.leaf);
    if (highlight && c > 1 && c < len - 2) px(xx, yy + 1, 1, 1, C.leafLight);
  }
  const veinX = cx + dir * Math.floor(len / 2);
  const veinLen = Math.max(1, Math.floor(len * 0.36));
  px(veinX, cy - 1, veinLen, 1, C.leafDark);
}

function drawPlant(plant, cx, baseY, time) {
  const spec = SPECIES[plant.type];
  const shape = spec.shape || plant.type;
  const pr = clamp(plant.progress, 0, 1);
  const phase = plant.phase || 0;
  const ready = plant.ready;
  const emerge = smoothstep(0.02, 0.24, pr);
  const reach = smoothstep(0.03, 0.82, pr);
  const swayAmt = (0.5 + pr * 2.4) * (ready ? 1.0 : 0.7);
  const sway = Math.sin(time * 1.6 + phase) * swayAmt;
  const stemH = Math.max(1, Math.round(spec.height * reach));

  px(cx - 6, baseY, 13, 2, 'rgba(47, 35, 23, 0.22)');

  if (pr < 0.055) {
    px(cx - 5, baseY - 6, 10, 5, OUTLINE_GREEN);
    px(cx - 4, baseY - 4, 8, 3, C.soilDark);
    px(cx - 3, baseY - 5, 6, 2, C.soil);
    px(cx - 1, baseY - 5, 3, 1, C.soilLight);
    px(cx, baseY - 6, 2, 1, '#b5925e');
    return;
  }

  if (pr < 0.16) {
    const h = Math.max(2, Math.round(6 * smoothstep(0.055, 0.16, pr)));
    px(cx - 1, baseY - h - 1, 3, h + 1, OUTLINE_GREEN);
    px(cx, baseY - h, 1, h, C.leaf);
    px(cx + sway * 0.4, baseY - h, 2, 1, C.leafLight);
    px(cx - 2, baseY - h + 1, 2, 1, C.leafLight);
    px(cx + 2, baseY - h + 2, 2, 1, C.leaf);
    return;
  }

  // Stem: one dark column, one highlighted edge, gently curving with the breeze.
  let topX = cx;
  for (let y = 0; y < stemH; y++) {
    const p = y / Math.max(1, stemH);
    const x = cx + Math.round(sway * p * p);
    topX = x;
    px(x - 1, baseY - y, 1, 1, OUTLINE_GREEN);
    px(x, baseY - y, 1, 1, C.leafDark);
    if (y < stemH - 1) px(x + 1, baseY - y, 1, 1, C.leaf);
    if (y % 5 === 0 && y < stemH - 3) px(x + 1, baseY - y, 1, 1, C.leafLight);
  }

  const leafStages = [
    { threshold: 0.2, height: 0.26, dir: -1, len: 6 },
    { threshold: 0.34, height: 0.38, dir: 1, len: 7 },
    { threshold: 0.5, height: 0.24, dir: 1, len: 5 },
    { threshold: 0.62, height: 0.48, dir: -1, len: 6 },
  ];
  for (const leaf of leafStages) {
    if (pr < leaf.threshold) continue;
    const grow = smoothstep(leaf.threshold, Math.min(0.9, leaf.threshold + 0.17), pr);
    if (grow <= 0) continue;
    const ly = baseY - Math.max(2, Math.round(stemH * leaf.height));
    const lx = cx + Math.round(sway * leaf.height);
    drawLeaf(lx, ly, leaf.dir, Math.max(2, Math.round(leaf.len * grow)), 2 + Math.round(grow * 2), time, phase);
  }

  if (shape === 'sunflower' && pr > 0.35) {
    const ly = baseY - Math.round(stemH * 0.55);
    drawLeaf(cx + Math.round(sway * 0.55), ly, -1, Math.round(7 * smoothstep(0.35, 0.78, pr)), 5, time, phase);
    drawLeaf(cx + Math.round(sway * 0.55), ly + 5, 1, Math.round(7 * smoothstep(0.45, 0.82, pr)), 4, time, phase);
  }

  const headY = baseY - stemH;
  const bloomT = smoothstep(0.76, 0.985, pr);

  if (pr > 0.63 && bloomT <= 0) {
    // Closed buds, still full of texture.
    const bh = 3 + Math.round(4 * smoothstep(0.63, 0.76, pr));
    px(topX - 3, headY - bh - 1, 6, bh + 2, OUTLINE_GREEN);
    px(topX - 2, headY - bh, 4, bh, C.leafDark);
    px(topX - 1, headY - bh + 1, 2, bh - 1, C.leaf);
    px(topX, headY - bh + 1, 1, 1, spec.petalShade);
    px(topX - 1, headY - bh, 1, 1, spec.petal);
    px(topX + 1, headY - bh + 2, 1, 1, spec.accent);
  }

  if (bloomT > 0) {
    if (shape === 'daisy') drawDaisyBloom(topX, headY - 2, bloomT, time, phase, ready, spec);
    else if (shape === 'tulip') drawTulipBloom(topX, headY, bloomT, ready, spec);
    else if (shape === 'lavender') drawLavenderBloom(topX, headY, bloomT, time, phase, spec);
    else if (shape === 'sunflower') drawSunflowerBloom(topX, headY - 2, bloomT, time, phase, ready, spec);
    else if (shape === 'rose') drawRoseBloom(topX, headY, bloomT, time, ready, spec);
    else if (shape === 'moonflower') drawMoonflowerBloom(topX, headY, bloomT, time, phase, ready, spec);
  }

  if (ready) {
    const twinkle = Math.sin(time * 3.3 + phase);
    if (twinkle > 0.55) {
      px(cx + 7, baseY - stemH - 7, 1, 3, rgba(C.goldLight, 0.7));
      px(cx + 6, baseY - stemH - 6, 3, 1, rgba(C.goldLight, 0.7));
    }
  }
}

function drawDaisyBloom(cx, cy, t, time, phase, ready, spec = SPECIES.daisy) {
  const count = clamp(Math.floor(t * 8) + (t > 0.05 ? 1 : 0), 1, 8);
  const dirs = [
    [0, -4], [3, -3], [4, 0], [3, 3],
    [0, 4], [-3, 3], [-4, 0], [-3, -3],
  ];
  const wobble = Math.sin(time * 2 + phase) > 0 ? 1 : 0;
  for (let i = 0; i < count; i++) {
    const [dx, dy] = dirs[i];
    const petalW = t > 0.7 ? 3 : 2;
    const petalH = t > 0.7 ? 2 : 2;
    const x = cx + dx - 1;
    const y = cy + dy - 1 + (dy > 0 && wobble ? 1 : 0);
    px(x - 1, y - 2, petalW + 2, petalH + 2, OUTLINE_GREEN);
    px(x, y, petalW, petalH, spec.petalShade);
    px(x, y - 1, petalW, 1, spec.petal);
    px(x + 1, y, 1, 1, C.white);
  }
  const cw = Math.max(2, Math.round(2 + t * 2));
  px(cx - Math.floor(cw / 2) - 1, cy - Math.floor(cw / 2) - 1, cw + 3, cw + 3, OUTLINE_GREEN);
  px(cx - Math.floor(cw / 2), cy - Math.floor(cw / 2), cw + 1, cw + 1, spec.center);
  px(cx, cy - 1, 1, 1, spec.accent);
  if (ready && t >= 0.98) {
    px(cx - 2, cy, 1, 1, '#caa13f');
    px(cx + 2, cy, 1, 1, '#caa13f');
    px(cx, cy + 2, 1, 1, '#caa13f');
    // A second little blossom for a fuller daisy clump.
    const bx = cx - 7;
    const by = cy + 6;
    px(bx, by, 1, 3, C.leafDark);
    px(bx - 2, by - 1, 2, 2, C.cream);
    px(bx + 1, by - 1, 2, 2, C.cream);
    px(bx, by + 1, 2, 2, C.cream);
    px(bx - 1, by, 2, 2, spec.center);
  }
}

function drawTulipBloom(cx, cy, t, ready, spec = SPECIES.tulip) {
  const h = 3 + Math.round(t * 4);
  const w = 3 + Math.round(t * 3);
  const top = cy - h;
  px(cx - Math.floor(w / 2) - 2, top, w + 4, h + 3, OUTLINE_GREEN);
  px(cx - Math.floor(w / 2) - 1, top + 1, w + 2, h + 1, spec.petalShade);
  px(cx - Math.floor(w / 2), top, w, h, spec.petal);
  px(cx - Math.floor(w / 2) + 1, top - 1, 2, 3, spec.petalShade);
  px(cx + Math.ceil(w / 2) - 3, top - 1, 2, 3, spec.petalShade);
  px(cx - 1, top + 1, 2, h - 2, spec.accent);
  px(cx - Math.floor(w / 2) + 1, top + 2, 1, Math.max(1, h - 4), spec.accent);
  px(cx + Math.ceil(w / 2) - 2, top + 2, 1, Math.max(1, h - 4), '#b95b70');
  px(cx - Math.floor(w / 2), top + h - 2, w, 2, spec.petalShade);
  if (ready) px(cx, top + 1, 1, 2, C.cream);
}

function drawLavenderBloom(cx, cy, t, time, phase, spec = SPECIES.lavender) {
  const h = Math.round(4 + t * 5);
  // Central flower spike.
  for (let i = 0; i < h; i++) {
    const w = i < h * 0.55 ? 3 : 2;
    px(cx - 2, cy - i, w + 2, 1, OUTLINE_GREEN);
    px(cx - 1, cy - i, w, 1, i % 3 === 0 ? spec.petalShade : spec.petal);
    if (i % 4 === 1) px(cx, cy - i, 1, 1, spec.accent);
  }
  if (t > 0.45) {
    const side = Math.sin(time * 1.7 + phase) > 0 ? 1 : -1;
    px(cx - 5, cy - 1, 3, 8, OUTLINE_GREEN);
    px(cx - 4, cy + 2, 1, 5, spec.petalShade);
    for (let i = 0; i < 6; i++) {
      px(cx - 5 + (i % 2), cy - i - 1, 2, 1, i % 2 ? spec.petal : spec.petalShade);
    }
    px(cx + 3, cy + 1, 3, 7, OUTLINE_GREEN);
    px(cx + 4, cy + 4, 1, 4, spec.petalShade);
    for (let i = 0; i < 5; i++) {
      px(cx + 3 + (i % 2), cy - i + 2, 2, 1, i % 2 ? spec.accent : spec.petal);
    }
  }
  px(cx - 1, cy - h, 2, 1, spec.accent);
}

function drawSunflowerBloom(cx, cy, t, time, phase, ready, spec = SPECIES.sunflower) {
  const r = 2 + Math.round(t * 3);
  const petalCount = clamp(Math.floor(t * 12) + 1, 1, 12);
  pixelCircle(cx, cy, r + 5, OUTLINE_GREEN);
  for (let i = 0; i < petalCount; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2 + 0.026;
    const px1 = cx + Math.round(Math.cos(a) * (r + 3));
    const py1 = cy + Math.round(Math.sin(a) * (r + 3));
    const color = i % 3 === 0 ? spec.accent : i % 3 === 1 ? spec.petal : '#dca936';
    px(px1 - 2, py1 - 2, 5, 4, OUTLINE_GREEN);
    px(px1 - 1, py1 - 1, 3, 2, color);
    px(px1, py1, 1, 1, spec.accent);
  }
  pixelCircle(cx, cy, r + 2, OUTLINE_GREEN);
  pixelCircle(cx, cy, r + 1, spec.petalShade);
  pixelCircle(cx, cy, r, spec.petal);
  pixelCircle(cx, cy, Math.max(2, r - 2), spec.center);
  px(cx - 2, cy - 1, 1, 1, '#9d6a41');
  px(cx + 1, cy + 2, 1, 1, '#4e3021');
  px(cx + 2, cy - 2, 1, 1, '#4e3021');
  px(cx - 1, cy - 3, 1, 1, '#9d6a41');
  px(cx, cy, Math.max(1, r - 3), 1, '#8e5c36');
  if (ready) {
    px(cx - 4, cy - 4, 1, 1, C.cream);
    px(cx + 3, cy - 3, 1, 1, C.goldLight);
  }
}

function drawRoseBloom(cx, cy, t, time, ready, spec = SPECIES.rose) {
  const r = 2 + Math.round(t * 2);
  pixelCircle(cx, cy, r + 2, OUTLINE_GREEN);
  pixelCircle(cx, cy, r + 1, spec.petalShade);
  pixelCircle(cx, cy, r, spec.petal);
  // layered, swirling petals
  px(cx - r + 1, cy - r + 2, Math.max(2, r), 2, spec.petalShade);
  px(cx - r + 2, cy - r + 2, Math.max(1, r - 1), 1, spec.petal);
  px(cx + 1, cy - 2, Math.max(1, r - 2), 2, spec.accent);
  px(cx - 2, cy, 3, 2, spec.petalShade);
  px(cx - 1, cy - 1, 2, 1, '#f4b2a2');
  px(cx, cy, 1, 1, '#7e2d3f');
  if (t > 0.75) {
    px(cx + r - 1, cy - 1, 2, 1, '#e98287');
    px(cx - r + 1, cy + 2, 2, 1, '#e98287');
  }
  if (ready) {
    px(cx + 3, cy - 4, 1, 2, C.goldLight);
    px(cx + 2, cy - 3, 3, 1, C.goldLight);
    // tiny rosebud beside the main bloom
    const bx = cx - 8;
    const by = cy + 8;
    px(bx - 1, by, 3, 3, spec.petalShade);
    px(bx, by - 1, 2, 2, spec.petal);
    px(bx, by, 1, 1, spec.accent);
  }
}

function drawMoonflowerBloom(cx, cy, t, time, phase, ready, spec = SPECIES.moonflower) {
  const count = clamp(Math.floor(t * 6) + 1, 1, 6);
  const dirs = [[0, -4], [4, -2], [4, 3], [0, 4], [-4, 2], [-4, -2]];
  for (let i = 0; i < count; i++) {
    const [dx, dy] = dirs[i];
    px(cx + dx - 2, cy + dy - 2, 5, 4, OUTLINE_GREEN);
    px(cx + dx - 1, cy + dy - 1, 3, 2, spec.petalShade);
    px(cx + dx, cy + dy - 2, 2, 1, spec.petal);
    px(cx + dx + 1, cy + dy - 1, 1, 1, spec.accent);
  }
  pixelCircle(cx, cy, Math.max(1, Math.round(t * 2.5)) + 1, OUTLINE_GREEN);
  pixelCircle(cx, cy, Math.max(1, Math.round(t * 2.5)), spec.center);
  px(cx, cy, 1, 1, C.cream);
  if (t > 0.55) {
    const tw = (Math.sin(time * 2.1 + phase) + 1) / 2;
    ctx.globalAlpha = 0.4 + tw * 0.4;
    px(cx - 2, cy - 7, 1, 1, C.accent);
    px(cx + 5, cy - 2, 1, 1, C.accent);
    px(cx - 6, cy + 3, 1, 1, C.accent);
    ctx.globalAlpha = 1;
  }
  if (ready) {
    const bx = cx + 8;
    const by = cy + 10;
    px(bx, by - 2, 1, 5, C.leafDark);
    px(bx - 2, by - 2, 2, 2, spec.petalShade);
    px(bx + 1, by - 1, 2, 2, spec.petal);
    px(bx - 1, by, 2, 1, spec.center);
  }
}

function drawBed(index, game, hovered) {
  const r = plotRect(index);
  const plot = game.plots[index];
  const col = index % FARM.cols;
  const row = Math.floor(index / FARM.cols);
  const offset = (index * 7) % 5;
  const wobble = hovered ? 1 : 0;
  const y = r.y - wobble;
  // Stable per-bed variation so the detail never flickers between frames.
  const rnd = (n) => { const v = Math.sin(n * 127.1 + index * 311.7) * 43758.5453; return v - Math.floor(v); };

  px(r.x + 2, y + 4, r.w, r.h, 'rgba(34, 27, 17, 0.22)');
  px(r.x - 1, y - 1, r.w + 2, r.h + 2, OUTLINE);
  px(r.x, y, r.w, r.h, T.soil.rim);
  px(r.x + 1, y + 1, r.w - 2, r.h - 2, T.soil.rimInner);
  px(r.x + 2, y + 2, r.w - 4, 3, hovered ? C.woodLight : C.wood);
  px(r.x + 2, y + 2, 2, r.h - 4, hovered ? T.soil.rimHover : T.soil.rimLight);
  px(r.x + r.w - 4, y + 2, 2, r.h - 4, T.soil.rimShadow);
  px(r.x + 2, y + r.h - 5, r.w - 4, 3, T.soil.rimBottom);
  px(r.x + 5, y + r.h - 6, r.w - 10, 1, C.woodLight);
  // Rim plank joints, grain and corner nails.
  px(r.x + 15, y + 2, 1, 3, '#4a3220');
  px(r.x + 28, y + 2, 1, 3, '#4a3220');
  for (let gx = r.x + 6; gx < r.x + r.w - 9; gx += 9) {
    if (rnd(gx * 0.37) > 0.4) px(gx, y + 3, 3, 1, '#6f4e30');
  }
  px(r.x + 2, y + 8 + Math.floor(rnd(3) * 12), 1, 3, '#4a3220');
  px(r.x + r.w - 3, y + 10 + Math.floor(rnd(7) * 10), 1, 3, '#4a3220');
  px(r.x + 3, y + 3, 1, 1, '#2e2013');
  px(r.x + r.w - 4, y + 3, 1, 1, '#2e2013');
  px(r.x + 3, y + r.h - 4, 1, 1, '#2e2013');
  px(r.x + r.w - 4, y + r.h - 4, 1, 1, '#2e2013');

  if (!plot.tilled) {
    px(r.x + 4, y + 5, r.w - 8, r.h - 11, T.grass.bed);
    px(r.x + 4, y + 5, r.w - 8, 3, C.grass);
    dither(r.x + 5, y + 6, r.w - 10, r.h - 13, 'rgba(140, 176, 95, 0.34)', 3, index);
    // Moss flecks along the inner top rim.
    for (let gx = r.x + 6; gx < r.x + r.w - 7; gx += 5) {
      if (rnd(gx * 0.91) > 0.62) px(gx, y + 5, 1, 1, '#6f9a52');
    }
    // Grass tufts: one tall cluster plus two smaller sprigs.
    const tuftX = r.x + 11 + offset * 2;
    const tuftY = y + 19;
    px(tuftX, tuftY - 3, 1, 4, C.grassDeep);
    px(tuftX - 2, tuftY - 1, 2, 1, C.grassDeep);
    px(tuftX + 1, tuftY - 3, 1, 3, C.grassDeep);
    px(tuftX + 2, tuftY - 1, 2, 1, C.grassDeep);
    px(tuftX + 3, tuftY + 4, 3, 1, 'rgba(53, 85, 40, 0.4)');
    const tuft2X = r.x + 27 - offset;
    px(tuft2X, y + 11, 1, 3, C.grassDeep);
    px(tuft2X - 1, y + 12, 2, 1, C.grassDeep);
    px(tuft2X + 1, y + 11, 1, 2, C.grassDeep);
    const tuft3X = r.x + 8 + offset;
    px(tuft3X, y + 25, 1, 3, C.grassDeep);
    px(tuft3X + 1, y + 24, 1, 2, C.grassDeep);
    // The odd bed grows a tiny wildflower.
    if (index % 4 === 1) {
      const fx = r.x + 24 + offset * 2;
      px(fx, y + 14, 1, 4, C.grassDeep);
      px(fx - 1, y + 12, 3, 2, C.cream);
      px(fx, y + 12, 1, 1, C.gold);
    }
    if (hovered) {
      px(r.x + 9, y + 9, 1, 1, C.cream);
      px(r.x + r.w - 11, y + r.h - 12, 1, 1, C.cream);
    }
  } else {
    px(r.x + 4, y + 5, r.w - 8, r.h - 11, plot.wet ? T.soil.wet : C.soil);
    px(r.x + 4, y + 5, r.w - 8, 2, plot.wet ? T.soil.wetLight : C.soilLight);
    dither(r.x + 5, y + 7, r.w - 10, r.h - 14, plot.wet ? 'rgba(28, 37, 31, 0.32)' : 'rgba(163, 111, 66, 0.38)', 3, index + 2);
    // Furrow ridges: broken trough lines with a lit crest below each,
    // gaps and offsets varying per bed so the soil looks hand-churned.
    for (let f = 0; f < 3; f++) {
      const fy = y + 12 + f * 7;
      for (let sx = r.x + 8; sx < r.x + r.w - 11; sx += 6) {
        const n = sx * 3 + fy * 7 + f * 13;
        if (rnd(n) > 0.18) {
          px(sx, fy, 4, 1, plot.wet ? T.soil.wetDark : C.soilDark);
          if (rnd(n * 2) > 0.35) px(sx + 1, fy + 1, 3, 1, plot.wet ? T.soil.wetFurrow : C.soilLight);
        }
      }
      px(r.x + 13 + (f % 2) * 2, fy, 2, 1, plot.wet ? T.soil.wetFleck : '#ad7c4c');
    }
    // Grass creeping back over neglected soil: tufts thicken as the
    // regrowth advances toward a fully grassy bed again.
    const grassAmt = plot.grass || 0;
    if (grassAmt > 0.2) {
      const tuftSpots = [[10, 16], [30, 22], [18, 25], [34, 12]];
      for (let k = 0; k < tuftSpots.length; k++) {
        if (grassAmt < 0.25 + k * 0.2) continue;
        const tx = r.x + tuftSpots[k][0];
        const ty = y + tuftSpots[k][1];
        px(tx, ty - 2, 1, 3, C.grassDeep);
        px(tx - 1, ty - 1, 2, 1, C.grassDeep);
        px(tx + 1, ty - 2, 1, 2, C.grassDeep);
      }
      if (grassAmt > 0.5) {
        for (let k = 0; k < 6; k++) {
          const sx = r.x + 6 + Math.floor(rnd(k * 41 + 3) * (r.w - 12));
          const sy = y + 7 + Math.floor(rnd(k * 43 + 4) * (r.h - 14));
          px(sx, sy, 1, 1, '#6f9a52');
        }
      }
    }
    // Pebbles: a light cap over a dark base, placed per bed.
    for (let k = 0; k < 3; k++) {
      const sx = r.x + 7 + Math.floor(rnd(k * 17 + 1) * (r.w - 16));
      const sy = y + 8 + Math.floor(rnd(k * 23 + 2) * 15);
      px(sx, sy, 3, 1, plot.wet ? '#8d8471' : '#a68a68');
      px(sx, sy + 1, 3, 1, plot.wet ? '#4c3b2a' : '#5f4a33');
      px(sx, sy, 1, 1, '#d8c9a8');
    }
    // Churned crumbs sprinkled through the soil.
    for (let k = 0; k < 9; k++) {
      const sx = r.x + 6 + Math.floor(rnd(k * 29 + 5) * (r.w - 12));
      const sy = y + 7 + Math.floor(rnd(k * 31 + 6) * (r.h - 14));
      px(sx, sy, 1, 1, rnd(k * 37 + 7) > 0.5 ? (plot.wet ? '#706e55' : '#a67a4e') : '#4b3222');
    }
    if (plot.wet) {
      // Sheen streaks in the troughs and a small puddle in one corner.
      px(r.x + 16, y + 17, 3, 1, 'rgba(145, 193, 185, 0.45)');
      px(r.x + 31, y + 24, 2, 1, 'rgba(145, 193, 185, 0.35)');
      if (index % 2 === 0) {
        px(r.x + 6, y + r.h - 9, 6, 2, 'rgba(120, 160, 175, 0.35)');
        px(r.x + 7, y + r.h - 9, 2, 1, 'rgba(200, 230, 240, 0.5)');
      }
    }
  }

  // tiny corner blooms on the wooden rim
  if ((col + row) % 3 === 0) {
    px(r.x + 3, y + 3, 1, 1, C.cream3);
    px(r.x + 4, y + 2, 1, 1, '#a88751');
  }
}

function hoverKind(game, index) {
  if (index < 0) return '';
  const plot = game.plots[index];
  if (!plot.tilled) return 'hoe';
  if (!plot.plant) return 'seed';
  if (plot.plant.ready) return 'harvest';
  if (!plot.plant.watered) return 'water';
  return '';
}

function drawHoverHighlight(game, index, time) {
  if (index < 0) return;
  const r = plotRect(index);
  const y = r.y - 1;
  const pulse = Math.sin(time * 5) > -0.2;
  const color = pulse ? C.goldLight : C.cream;
  const len = 7 + (pulse ? 1 : 0);
  // Four corner brackets.
  px(r.x - 2, y - 2, len, 2, color);
  px(r.x - 2, y - 2, 2, len, color);
  px(r.x + r.w - len + 2, y - 2, len, 2, color);
  px(r.x + r.w, y - 2, 2, len, color);
  px(r.x - 2, y + r.h, len, 2, color);
  px(r.x - 2, y + r.h - len + 2, 2, len, color);
  px(r.x + r.w - len + 2, y + r.h, len, 2, color);
  px(r.x + r.w, y + r.h - len + 2, 2, len, color);
  const plot = game.plots[index];
  const plant = plot.plant;
  if (plant && plant.ready) {
    ctx.globalAlpha = 0.16 + Math.sin(time * 4) * 0.05;
    px(r.x + 2, y + 2, r.w - 4, r.h - 4, C.goldLight);
    ctx.globalAlpha = 1;
  }
}

function drawParticles(game) {
  for (const p of game.particles) {
    const alpha = clamp(p.life / p.max, 0, 1);
    ctx.globalAlpha = alpha;
    if (p.type === 'coin') {
      drawCoin(p.x - 7, p.y - 7, 1);
    } else if (p.type === 'spark') {
      px(p.x, p.y, p.size, p.size, p.color);
      px(p.x - p.size, p.y, p.size * 3, 1, p.color);
      px(p.x, p.y - p.size, 1, p.size * 3, p.color);
    } else {
      px(p.x, p.y, p.size, p.size + (p.type === 'drop' ? 1 : 0), p.color);
    }
  }
  ctx.globalAlpha = 1;
  for (const f of game.floaters) {
    ctx.globalAlpha = clamp(f.life / f.max, 0, 1);
    drawText(f.text, f.x, f.y, 1, f.color, { align: 'center', shadow: C.ink });
  }
  ctx.globalAlpha = 1;
}

