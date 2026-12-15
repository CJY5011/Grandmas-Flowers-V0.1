'use strict';

// ============================================================================
// Sky, sun, clouds, meadow texture, farm base and title-screen background.
// ============================================================================

// The camera pans over a world that is larger than the screen, extending
// only right and down from the original view (camera 0,0 shows the farm
// exactly as before). Dragging empty ground moves it; HUD and dock are
// screen-fixed and never pan.
function cameraMax() {
  return {
    x: Math.max(0, WORLD_W - W),
    y: Math.max(0, WORLD_H - TRAY_Y),
  };
}

function clampCamera() {
  const max = cameraMax();
  camera.x = clamp(Math.round(camera.x), 0, max.x);
  camera.y = clamp(Math.round(camera.y), 0, max.y);
}


// ------------------------------------------------------------
// Countryside scenery.
// ------------------------------------------------------------
function drawSun(x, y, radius, time) {
  const sun = T.sky.sun;
  const pulse = Math.round(Math.sin(time * 0.45) * 1);
  ctx.globalAlpha = 0.12;
  pixelCircle(x, y, radius + 7 + pulse, C.goldLight);
  ctx.globalAlpha = 0.22;
  pixelCircle(x, y, radius + 3, C.goldLight);
  ctx.globalAlpha = 1;
  pixelCircle(x, y, radius + 1, sun.edge);
  pixelCircle(x, y, radius, sun.face);
  pixelCircle(x - 3, y - 3, Math.max(2, radius - 5), sun.core);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + time * 0.05;
    const rx = Math.cos(a) * (radius + 11);
    const ry = Math.sin(a) * (radius + 11);
    if (Math.sin(time * 1.1 + i) > -0.4) {
      px(x + Math.round(rx) - 2, y + Math.round(ry), 4, 2, sun.ray);
    }
  }
}

function drawCloud(x, y, s, color = T.sky.cloud.color, shade = T.sky.cloud.shade) {
  // Towering cumulus inspired by real cloud photos: a broad base of big
  // puffs, a middle tier, and small cauliflower bumps crowning the top,
  // with grey shade pooled in the crevices and along the underside and
  // bright sunlit tops. Drawn as merged passes like the tree canopies:
  // soft shadow, shade silhouette, crevice shading, lit body, highlights.
  const puffs = [
    // Base row: the wide foundation puffs.
    [16, 34, 11], [34, 28, 14], [54, 30, 15], [72, 28, 13], [86, 36, 10],
    // Middle tier rising off the base.
    [26, 18, 10], [46, 12, 13], [64, 16, 11],
    // Cauliflower bumps on top.
    [38, 4, 7], [55, 0, 8], [70, 5, 6],
  ];
  const P = (cx, cy, r, fill, grow = 0, ox = 0, oy = 0) => {
    pixelCircle(x + (cx + ox) * s, y + (cy + oy) * s, Math.max(1, (r + grow) * s), fill);
  };
  // Soft drop shadow.
  for (const [cx, cy, r] of puffs) P(cx, cy, r, 'rgba(90, 104, 112, 0.20)', 3, 3, 6);
  px(x + 8 * s, y + 38 * s, 78 * s, 9 * s, 'rgba(90, 104, 112, 0.20)');
  // Shade silhouette (slightly grown) plus the flat base.
  for (const [cx, cy, r] of puffs) P(cx, cy, r, shade, 2);
  px(x + 5 * s, y + 33 * s, 80 * s, 10 * s, shade);
  // Grey shade pooled in the crevices between puffs and at their bases.
  for (const [cx, cy, r] of puffs) P(cx, cy + r * 0.55, r * 0.52, shade, 1, 1, 2);
  // Lit body: puffs nudged up-left over the shade.
  for (const [cx, cy, r] of puffs) P(cx, cy, r, color, 0, -1, -3);
  px(x + 6 * s, y + 32 * s, 78 * s, 10 * s, color);
  // Sunlit crowns, then tiny bright bumps for the cauliflower texture.
  const bright = mix(color, '#ffffff', 0.6);
  for (const [cx, cy, r] of puffs) P(cx, cy, r * 0.5, bright, 0, -3, -6);
  for (const [cx, cy, r] of puffs) P(cx - r * 0.3, cy - r * 0.45, r * 0.3, bright, 0, -2, -4);
  // Darker billowing underside: a shade band plus front-bottom puffs.
  px(x + 10 * s, y + 41 * s, 70 * s, 2 * s, shade);
  for (const [cx, cy, r] of puffs.slice(0, 5)) P(cx, cy + r * 0.4, r * 0.45, shade, 0, 1, 4);
}

// A canopy is drawn as one union of heavily overlapping discs: the outline
// pass merges into a single silhouette, and the inner tones are inset so no
// leaf cluster ever looks like a detached bubble.

// ------------------------------------------------------------
// Organic meadow floor. A value-noise field is baked once into an
// off-screen canvas, so the grass gets broad drifts of colour and
// scattered blades instead of repeating horizontal bands.
// ------------------------------------------------------------
function hash2(x, y, seed) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function valueNoise(x, y, seed, cell) {
  const gx = x / cell;
  const gy = y / cell;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = smoothstep(0, 1, gx - x0);
  const fy = smoothstep(0, 1, gy - y0);
  const a = hash2(x0, y0, seed);
  const b = hash2(x0 + 1, y0, seed);
  const c = hash2(x0, y0 + 1, seed);
  const d = hash2(x0 + 1, y0 + 1, seed);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

let groundTexture = null;
let groundTextureAt = 0;

function ensureGroundTexture() {
  // Baked once at world size (960x480), so every camera position and every
  // viewport width is covered; the coordinate-based noise extends the same
  // meadow pattern seamlessly into the new east and south ground.
  if (groundTexture && groundTexture.width === WORLD_W && groundTexture.height === WORLD_H) return groundTexture;
  if (groundTexture && performance.now() - groundTextureAt < 300) return groundTexture;
  groundTextureAt = performance.now();
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_W;
  canvas.height = WORLD_H;
  const g = canvas.getContext('2d');
  const img = g.createImageData(WORLD_W, WORLD_H);
  const data = new Uint32Array(img.data.buffer);
  const pack = (hex) => {
    const { r, g: gg, b } = hexToRgb(hex);
    return (255 << 24) | (b << 16) | (gg << 8) | r;
  };
  const tones = GROUND_TONES.map(pack);
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      const broad = valueNoise(x, y, 131, T.grass.noise.broad);
      const drift = valueNoise(x, y, 311, T.grass.noise.drift);
      const mid = valueNoise(x, y, 977, T.grass.noise.mid);
      const fine = valueNoise(x, y, 4211, T.grass.noise.fine);
      const n = clamp((broad * 0.42 + drift * 0.2 + mid * 0.26 + fine * 0.12 - 0.28) / 0.46, 0, 0.999);
      const v = n * (tones.length - 1);
      const base = Math.floor(v);
      const frac = v - base;
      // Ordered dither broken up with a little blue-noise jitter so the
      // 4px threshold grid never shows as a regular crosshatch.
      const ordered = (bayer[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      const threshold = ordered * 0.66 + hash2(x, y, 5227) * 0.34;
      data[y * WORLD_W + x] = tones[Math.min(tones.length - 1, base + (frac > threshold ? 1 : 0))];
    }
  }
  const bladeTones = T.grass.blades.map(pack);
  const rng = mulberry32(7331);
  // Loose clumps of short blades, clover and little seed heads. The world
  // has twice the pixels of the old screen, so scatter twice as many clumps
  // to keep the same density.
  for (let i = 0; i < T.grass.clumps * 2; i++) {
    const cx = Math.floor(rng() * WORLD_W);
    const cy = Math.floor(rng() * WORLD_H);
    const count = 2 + Math.floor(rng() * 6);
    for (let k = 0; k < count; k++) {
      const x = cx + Math.floor((rng() - 0.5) * 16);
      const y = cy + Math.floor((rng() - 0.5) * 10);
      if (x < 0 || x >= WORLD_W || y < 1 || y >= WORLD_H) continue;
      const col = bladeTones[Math.floor(rng() * bladeTones.length)];
      const len = 1 + Math.floor(rng() * 3);
      const lean = rng() < 0.35 ? 1 : 0;
      for (let h = 0; h < len; h++) {
        const yy = y - h;
        const xx = x + (h > 0 ? lean : 0);
        if (xx >= 0 && xx < WORLD_W && yy >= 0) data[yy * WORLD_W + xx] = col;
      }
    }
  }
  g.putImageData(img, 0, 0);
  groundTexture = canvas;
  return canvas;
}

const worldTufts = [];
const worldWildflowers = [];
(function buildWorldDetails() {
  const rng = mulberry32(4419);
  const inFarm = (x, y) => x > FARM.x - 34 && x < FARM.x + FARM.width + 34 && y > FARM.y - 34 && y < FARM.y + FARM.height + 24;
  const inCottage = (x, y) => x > 28 && x < 140 && y > 198 && y < 268;
  const tryTuft = (x, y) => {
    if (x < 4 || x > WORLD_W - 4 || y < HUD_H + 4 || y > WORLD_H - 2) return;
    if (inFarm(x, y) || inCottage(x, y)) return;
    worldTufts.push({ x, y, k: Math.floor(rng() * 6), a: rng() * 6.28 });
  };
  // Loose clumps of grass, with a scatter of singles between them. Counts
  // are doubled for the larger world so density stays the same everywhere.
  for (let c = 0; c < T.grass.worldPatches * 2; c++) {
    const cx = 8 + Math.floor(rng() * (WORLD_W - 16));
    const cy = HUD_H + 8 + Math.floor(rng() * (WORLD_H - HUD_H - 18));
    const count = 2 + Math.floor(rng() * 5);
    for (let i = 0; i < count; i++) {
      tryTuft(Math.round(cx + (rng() - 0.5) * 26), Math.round(cy + (rng() - 0.5) * 14));
    }
  }
  for (let i = 0; i < T.grass.worldSingles * 2; i++) {
    tryTuft(8 + Math.floor(rng() * (WORLD_W - 16)), HUD_H + 8 + Math.floor(rng() * (WORLD_H - HUD_H - 18)));
  }
  const colors = T.grass.wildflowers;
  for (let i = 0; i < T.grass.wildflowerCount * 2; i++) {
    const x = 7 + Math.floor(rng() * (WORLD_W - 14));
    const y = HUD_H + 20 + Math.floor(rng() * (WORLD_H - HUD_H - 30));
    if (inFarm(x, y) || inCottage(x, y)) continue;
    worldWildflowers.push({ x, y, c: colors[Math.floor(rng() * colors.length)], s: 1 + (i % 2) * 0.6, a: rng() * 6 });
  }
})();

function drawGrassTuft(x, y, k, a, time) {
  const sway = Math.sin(time * 1.3 + a) > 0 ? 1 : 0;
  const style = ((k % 6) + 6) % 6;
  if (style === 0) {
    px(x, y - 4, 1, 5, C.grassDark);
    px(x - 1, y - 2, 1, 3, '#628c48');
    px(x + 2, y - 3 + sway, 1, 4, C.grassDeep);
    px(x + 3, y - 1, 2, 1, C.grassDeep);
  } else if (style === 1) {
    px(x - 2, y - 2, 1, 3, '#5d8444');
    px(x, y - 4 + sway, 1, 5, C.grassDeep);
    px(x + 1, y - 1, 1, 2, C.grassDark);
    px(x - 1, y, 3, 1, C.grassDark);
  } else if (style === 2) {
    // Low clover tuft.
    px(x, y - 2, 1, 3, C.grassDark);
    px(x - 2, y - 1, 2, 2, C.grassDark);
    px(x + 1, y - 1, 2, 2, '#628c48');
    px(x - 1, y - 3, 2, 2, C.grassDeep);
  } else if (style === 3) {
    // A taller, leaning blade.
    px(x, y - 5 + sway, 1, 6, C.grassDark);
    px(x - 1, y - 3, 1, 4, C.grassDeep);
    px(x + 1, y - 2, 1, 3, '#628c48');
    px(x - 3, y, 2, 1, C.grassDeep);
    px(x + 2, y, 2, 1, '#5d8444');
  } else if (style === 4) {
    // Wide, low grass with a sunlit tip.
    px(x - 3, y - 1, 2, 2, C.grassDark);
    px(x - 1, y - 2, 1, 3, '#628c48');
    px(x + 1, y - 1, 1, 2, C.grassDeep);
    px(x + 3, y - 2 + sway, 1, 3, C.grassDark);
    px(x - 1, y - 3, 1, 1, C.grassLight);
  } else {
    // Seeded stalks.
    px(x, y - 6 + sway, 1, 7, '#5d8444');
    px(x - 1, y - 4, 1, 5, C.grassDeep);
    px(x + 1, y - 5, 1, 6, C.grassDark);
    px(x - 1, y - 7 + sway, 2, 1, C.grassLight);
    px(x + 2, y - 3, 1, 2, '#628c48');
  }
}

const clearingSpeckles = (() => {
  const rng = mulberry32(5150);
  const pts = [];
  const cx = FARM.x + FARM.width / 2;
  const cy = FARM.y + FARM.height / 2;
  for (let i = 0; i < 240; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng());
    pts.push([
      cx + Math.cos(a) * d * FARM.width * 0.52,
      cy + Math.sin(a) * d * FARM.height * 0.56,
      rng() < 0.5 ? 'rgba(183, 172, 112, 0.16)' : 'rgba(58, 92, 44, 0.14)',
    ]);
  }
  return pts;
})();

function drawGameBase(time, litCottage = false) {
  ensureGroundTexture();
  // Drawn in world space (drawFarm translates by the camera): the whole
  // baked meadow is blitted and the canvas clips it to the screen.
  ctx.drawImage(groundTexture, 0, 0);

  // path from cottage to garden
  for (const [x, y, s, shade, variant] of pathStones) {
    drawPathStone(x, y, s, shade, variant);
  }
  pixelEllipse(118, 158, 54, 36, 'rgba(167, 148, 102, 0.12)');

  // A soft worn clearing keeps the garden beds from floating on the lawn.
  const clearCX = FARM.x + FARM.width / 2;
  const clearCY = FARM.y + FARM.height / 2;
  pixelEllipse(clearCX, clearCY, FARM.width * 0.56, FARM.height * 0.62, 'rgba(58, 92, 44, 0.1)');
  pixelEllipse(clearCX, clearCY, FARM.width * 0.5, FARM.height * 0.54, 'rgba(58, 92, 44, 0.09)');
  pixelEllipse(clearCX, clearCY, FARM.width * 0.44, FARM.height * 0.46, 'rgba(183, 172, 112, 0.05)');
  for (const [sx, sy, scol] of clearingSpeckles) {
    px(sx, sy, 1, 1, scol);
  }
  for (let i = 0; i < 16; i++) {
    const ang = i * 2.4;
    const ex = FARM.x + FARM.width / 2 + Math.cos(ang) * (FARM.width * 0.52 + (i % 3) * 5);
    const ey = FARM.y + FARM.height / 2 + Math.sin(ang) * (FARM.height * 0.56 + (i % 2) * 6);
    drawGrassTuft(ex, ey, i % 6, i * 1.7, time);
  }

  // Ground detail sits under every standing object.
  for (const tuft of worldTufts) drawGrassTuft(tuft.x, tuft.y, tuft.k, tuft.a, time);
  for (const flower of worldWildflowers) drawWildflower(flower.x, flower.y, flower.c, time, flower.s);

  // Everything with height goes into one back-to-front list so trees,
  // buildings, fences and props layer by where they meet the ground.
  const props = [];

  props.push({
    base: FARM.y + 2,
    draw: () => {
      const fenceX = FARM.x - 22;
      const fenceLen = FARM.width + 44;
      const fenceTopY = FARM.y - 20;
      const fenceBotY = FARM.y + FARM.height + 10;
      // Side fences: plank strips under the end posts, seamed and grained,
      // running between the top and bottom ranch fences that cap them.
      const edgeTop = fenceTopY;
      const edgeBottom = fenceBotY + 20;
      for (const ex of [fenceX, fenceX + Math.floor((fenceLen - 1) / 22) * 22]) {
        px(ex - 1, edgeTop, 5, edgeBottom - edgeTop, OUTLINE);
        px(ex, edgeTop + 1, 3, edgeBottom - edgeTop - 2, C.woodDark);
        px(ex, edgeTop + 1, 1, edgeBottom - edgeTop - 2, C.woodLight);
        for (let sy = edgeTop + 11; sy < edgeBottom - 2; sy += 11) {
          px(ex - 1, sy, 5, 1, '#54381f');
        }
        for (let gy = edgeTop + 4; gy < edgeBottom - 9; gy += 13) {
          px(ex + 2, gy + ((ex + gy) % 5), 1, 5, '#54381f');
        }
        for (let sy = edgeTop + 16; sy < edgeBottom - 6; sy += 34) {
          px(ex - 2, sy, 7, 2, OUTLINE);
          px(ex - 1, sy, 5, 1, C.wood);
          px(ex + 1, sy, 1, 1, '#2e2013');
        }
      }
      drawFence(fenceX, fenceTopY, fenceLen, time);
      drawFence(fenceX, fenceBotY, fenceLen, time);
    },
  });

  // Corner lanterns mounted on the fence posts, drawn late in the sort
  // so no nearby canopy can bury them; lit with the house (litCottage
  // carries that window).
  for (const lamp of FARM_LAMPS) {
    props.push({ base: lamp.y + (lamp.y < 150 ? 120 : 60), draw: () => drawCornerLamp(lamp.x, lamp.y, litCottage, time) });
  }

  props.push({
    base: WELL.y + WELL.h,
    draw: () => drawWell(
      WELL.x + WELL.w / 2,
      WELL.y + WELL.h,
      time,
      wellHeld && !state.overlay,
      state.game ? waterAmount(state.game) / WATER.max : 1,
    ),
  });

  props.push({
    base: GAME_COTTAGE.y + 81 * GAME_COTTAGE.s,
    draw: () => {
      drawCottage(GAME_COTTAGE.x, GAME_COTTAGE.y, GAME_COTTAGE.s, time, litCottage);
      drawSmoke(GAME_COTTAGE.x + 75 * GAME_COTTAGE.s, GAME_COTTAGE.y + 1, time);
    },
  });

  for (const tree of GAME_TREES) {
    // Skip trees outside the camera view (with a generous margin for the
    // canopy above the trunk) so panning never costs extra blits.
    if (tree.x < camera.x - 90 || tree.x > camera.x + W + 90 ||
        tree.y < camera.y - 30 || tree.y > camera.y + H + 90) continue;
    props.push({
      base: tree.y,
      draw: () => drawTree(tree.x, tree.y, tree.s, tree.v, time, tree.x < 15 || tree.x > WORLD_W - 20),
    });
  }

  props.push({ base: 191, draw: () => drawBush(130, 191, 0.6, time, false) });
  props.push({ base: 229, draw: () => drawBush(519, 229, 0.9, time, true) });
  props.push({ base: 195, draw: () => drawBush(715, 195, 0.8, time, true) });
  props.push({ base: 455, draw: () => drawBush(250, 455, 0.9, time, false) });
  props.push({ base: 452, draw: () => drawBush(865, 452, 0.7, time, false) });

  // A loose stone for a little rustic texture.
  props.push({
    base: 255,
    draw: () => {
      px(508, 249, 8, 6, OUTLINE);
      px(509, 250, 6, 4, C.stoneDark);
      px(510, 249, 4, 2, C.stoneLight);
    },
  });

  props.sort((a, b) => a.base - b.base);
  for (const prop of props) prop.draw();

  drawAmbientParticles();
}

function drawFarm(game, sky, time) {
  // World space: everything in the meadow is drawn through the camera
  // offset. Screen-fixed effects (the day tint) come after the restore.
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawGameBase(time, sky.night && sky.hour < 21);
  drawWildCoin(time);

  // Soil beds and flowers, front rows correctly overlapping back rows.
  for (let row = 0; row < FARM.rows; row++) {
    for (let col = 0; col < FARM.cols; col++) {
      const index = row * FARM.cols + col;
      drawBed(index, game, false);
    }
    for (let col = 0; col < FARM.cols; col++) {
      const index = row * FARM.cols + col;
      const plot = game.plots[index];
      if (!plot.plant) continue;
      const r = plotRect(index);
      drawPlant(plot.plant, r.x + r.w / 2, r.y + r.h - 7, time);
    }
  }

  // Daytime visitors.
  if (!sky.night) {
    const visitors = [
      { x: 208 + Math.sin(time * 0.31) * 58, y: 135 + Math.cos(time * 0.47) * 22, c: C.goldLight },
      { x: 390 + Math.sin(time * 0.23 + 2) * 49, y: 218 + Math.cos(time * 0.38) * 15, c: C.pink },
      { x: 108 + Math.sin(time * 0.27 + 4) * 33, y: 188 + Math.cos(time * 0.31) * 13, c: C.blue },
    ];
    for (let i = 0; i < visitors.length; i++) {
      const v = visitors[i];
      drawButterfly(v.x, v.y, v.c, time, i * 2.4);
    }
    // drifting pollen / seed fluff
    for (let i = 0; i < 9; i++) {
      const x = camera.x + ((time * (5 + i % 3) + i * 83) % (W - 30)) + 14;
      const y = camera.y + 80 + ((i * 59 + Math.sin(time * 0.5 + i) * 18) % 190);
      ctx.globalAlpha = 0.35 + Math.sin(time + i) * 0.12;
      px(x, y, 1, 1, C.cream);
      ctx.globalAlpha = 1;
    }
  }

  ctx.restore();

  // Color grade for dusk and night (screen-fixed, drawn over the world).
  if (sky.tint) {
    px(0, HUD_H, W, TRAY_Y - HUD_H, sky.tint);
    if (sky.night) dither(0, HUD_H, W, TRAY_Y - HUD_H, 'rgba(8, 14, 42, 0.28)', 4, 1);
  }

  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawNightLights(game, sky, time);
  drawReadyGlints(game, time);
  drawParticles(game);
  ctx.restore();
}

function drawReadyGlints(game, time) {
  for (let i = 0; i < game.plots.length; i++) {
    const plot = game.plots[i];
    if (!plot.plant || !plot.plant.ready) continue;
    const r = plotRect(i);
    const spec = SPECIES[plot.plant.type];
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h - 7 - spec.height;
    const phase = plot.plant.phase || i;
    const pulse = (Math.sin(time * 2.3 + phase) + 1) / 2;
    ctx.globalAlpha = 0.025 + pulse * 0.035;
    pixelCircle(cx, cy + 2, 12, C.goldLight);
    ctx.globalAlpha = 1;
    if (pulse > 0.42) {
      ctx.globalAlpha = 0.35 + pulse * 0.45;
      px(cx - 10, cy + 2, 1, 3, C.goldLight);
      px(cx - 11, cy + 3, 3, 1, C.goldLight);
      px(cx + 8, cy + 7, 1, 2, C.cream);
      px(cx + 7, cy + 8, 3, 1, C.cream);
      ctx.globalAlpha = 1;
    }
  }
}

function drawHillLayer(baseY, amplitude, phase, color, step = 4) {
  const rim = mix(color, '#4a5a3e', 0.3);
  const glow = mix(color, T.sky.fog.light, 0.28);
  for (let x = -step; x < W + step; x += step) {
    const h = Math.sin(x * 0.012 + phase) * amplitude + Math.sin(x * 0.031 + phase * 2) * amplitude * 0.4;
    const y = Math.round(baseY + h);
    px(x, y, step + 1, 230 - y, color);
    px(x, y, step + 1, 1, rim);
    px(x, y + 1, step + 1, 2, glow);
    dither(x, y - 2, step + 1, 2, mix(color, T.sky.fog.light, 0.36), 2, 0);
  }
}

function paintDistantConifer(tx, baseY, h, half, color, grow = 0) {
  for (let yy = 0; yy < h; yy++) {
    const t = yy / h;
    const tier = (t * 4) % 1;
    const w = Math.max(2, Math.round(t * half * 2 * (0.8 + tier * 0.22))) + grow * 2;
    px(tx - w / 2, baseY - h + yy - grow, w, 1, color);
  }
}

function paintDistantBroadleaf(tx, baseY, h, half, color, grow = 0) {
  const cy = baseY - h * 0.68;
  const rx = Math.max(1.5, half + grow);
  const ry = Math.max(1.5, h * 0.42 + grow);
  pixelEllipse(tx, cy, rx, ry, color);
  pixelEllipse(tx - rx * 0.55, cy + ry * 0.28, rx * 0.66, ry * 0.72, color);
  pixelEllipse(tx + rx * 0.55, cy + ry * 0.28, rx * 0.66, ry * 0.72, color);
  pixelEllipse(tx, baseY - 1, rx * 0.85, Math.max(2, ry * 0.3), color);
}

// Distant woodland is drawn as clusters with one shared outline pass, then one
// fill pass. Neighbouring trees weld together into ridges and copses instead of
// standing in a row of identical cut-outs.
function drawForestRidge(baseY, time, seed, tones, opts = {}) {
  const rng = mulberry32(seed);
  const minH = opts.minH ?? 8;
  const maxH = opts.maxH ?? 24;
  const halfMin = opts.halfMin ?? 0.18;
  const halfMax = opts.halfMax ?? 0.32;
  const broadChance = opts.broadChance ?? 0.24;
  const groups = opts.groups ?? 26;
  const gapMin = opts.gapMin ?? 1;
  const gapMax = opts.gapMax ?? 9;
  const maxGroup = opts.maxGroup ?? 3;
  const trees = [];
  let x = -12;
  for (let g = 0; g < groups && x < W + 20; g++) {
    const count = 1 + Math.floor(rng() * maxGroup);
    let tx = x;
    for (let k = 0; k < count; k++) {
      const h = minH + rng() * (maxH - minH);
      const broad = rng() < broadChance;
      const half = Math.max(1.2, h * (halfMin + rng() * (halfMax - halfMin)));
      trees.push({
        x: Math.round(tx),
        y: baseY + Math.round((rng() - 0.5) * 2),
        h: Math.round(h),
        half,
        broad,
      });
      tx += Math.max(2, (broad ? half * 1.2 : half * 0.7) + rng() * 3);
    }
    x = tx + gapMin + rng() * gapMax;
  }

  const paint = (color, grow) => {
    for (const t of trees) {
      if (t.broad) paintDistantBroadleaf(t.x, t.y, t.h, t.half, color, grow);
      else paintDistantConifer(t.x, t.y, t.h, t.half, color, grow);
    }
  };
  paint(tones.outline, 1);
  paint(tones.fill, 0);
  // Undergrowth welds the trunks into the hill and hides the base line.
  for (const t of trees) {
    pixelEllipse(t.x, t.y - 1, t.half * (t.broad ? 1.15 : 0.85), 2.5, tones.under);
  }
  for (let i = 0; i < trees.length; i += 2) {
    const t = trees[i];
    const top = t.y - t.h;
    px(t.x - 1, top + 1, 2, 1, tones.light);
    if (!t.broad) px(t.x - t.half * 0.5, top + t.h * 0.4, 1, 2, tones.shade);
  }
}

function drawFogBank(baseY, bandH, time, seed, alpha = 0.1, count = 7) {
  const rng = mulberry32(seed);
  const puffs = [];
  for (let i = 0; i < count; i++) {
    const width = 42 + rng() * 70;
    puffs.push({
      x: (i / count) * (W + 160) - 80 + (rng() - 0.5) * 70,
      y: baseY + rng() * bandH,
      rx: width / 2,
      ry: 2 + rng() * 4,
      drift: 1 + rng() * 2,
      tone: rng() < 0.55 ? T.sky.fog.light : T.sky.fog.shade,
      strength: 0.5 + rng() * 0.5,
    });
  }
  for (const p of puffs) {
    const x = ((p.x + time * p.drift) % (W + 220)) - 110;
    const a = alpha * p.strength;
    // A long soft body with tapered tails reads as mist; a single wide ellipse
    // reads as a painted band.
    ctx.globalAlpha = a;
    pixelEllipse(x, p.y, p.rx, p.ry, p.tone);
    ctx.globalAlpha = a * 0.6;
    pixelEllipse(x + p.rx * 0.62, p.y + (p.ry > 3 ? 1 : 0), p.rx * 0.42, p.ry * 0.62, p.tone);
    ctx.globalAlpha = a * 0.4;
    pixelEllipse(x - p.rx * 0.72, p.y - (p.ry > 3 ? 1 : 0), p.rx * 0.34, p.ry * 0.52, p.tone);
  }
  ctx.globalAlpha = 1;
}

// A few ragged blades along the top of the lawn hide the straight seam where
// the baked meadow texture begins.
function drawMeadowEdge(time) {
  const rng = mulberry32(6091);
  // An uneven turf lip rolls the lawn up into the woodland shadow, so the
  // baked ground texture no longer starts on a ruler-straight line.
  for (let x = -2; x < W + 2; x += 2) {
    const wobble = Math.sin(x * 0.029 + 0.8) * 1.7 + Math.sin(x * 0.11) * 0.9;
    const lip = 163 - Math.max(0, Math.round(1 + wobble));
    px(x, lip, 2, 164 - lip, T.grass.tones[1]);
    px(x, lip, 2, 1, T.grass.tones[2]);
    if (rng() < 0.4) px(x, lip - 1, 2, 1, T.grass.blades[2]);
  }
  for (let x = -2; x < W + 2; x += 2) {
    const edge = 163 + Math.round(Math.sin(x * 0.035) * 1.2 + Math.sin(x * 0.11) * 0.6);
    if (rng() < 0.66) {
      const h = 1 + Math.floor(rng() * 3);
      px(x, edge - h, 1, h, rng() < 0.5 ? T.grass.tones[2] : T.grass.blades[1]);
    }
    if (rng() < 0.3) px(x - 1, edge - 1, 1, 1, T.grass.tones[3]);
    if (rng() < 0.22) {
      const sway = Math.sin(time * 0.8 + x) * 0.5;
      px(x + sway, edge - 4, 1, 4, T.grass.blades[0]);
    }
  }
}

function drawMenuBackground(time) {
  // Pixel-banded sky, with dithered seams so the bands melt into each other.
  const skyBands = T.sky.bands;
  for (let i = 0; i < skyBands.length; i++) {
    px(0, i * 27, W, 28, skyBands[i]);
  }
  for (let i = 1; i < skyBands.length; i++) {
    dither(0, i * 27 - 2, W, 4, rgba(skyBands[i], 0.55), 2, i % 2);
  }
  // Warm haze gradient near the horizon, stepped and dithered instead of a
  // single flat stripe.
  for (let y = 108; y < 166; y += 2) {
    const t = Math.min(1, Math.max(0, (y - 108) / 58));
    const tone = mix(skyBands[skyBands.length - 1], T.sky.horizon, t);
    px(0, y, W, 2, tone);
    if (y % 8 === 0) {
      dither(0, y, W, 2, mix(skyBands[skyBands.length - 1], T.sky.horizon, Math.min(1, t + 0.1)), 2, (y / 2) % 2);
    }
  }
  dither(0, 104, W, 8, rgba(skyBands[skyBands.length - 1], 0.5), 2, 0);
  dither(0, 164, W, 8, rgba(T.sky.hillsFar[0], 0.55), 2, 1);
  dither(0, 0, W, 160, 'rgba(255, 255, 255, 0.09)', 5, 1);

  drawSun(507, 51, 18, time);
  // Slowly drifting clouds (speeds reduced 70% from the original).
  const cloud1 = ((time * 1.02 + 40) % 880) - 110;
  const cloud2 = ((time * 0.63 + 470) % 940) - 110;
  const cloud3 = ((time * 0.45 + 240) % 980) - 110;
  drawCloud(cloud1, 35, 1.2);
  drawCloud(cloud2, 77, 0.8, T.sky.cloud.far, T.sky.cloud.farShade);
  drawCloud(cloud3, 111, 0.55, T.sky.cloud.far, T.sky.cloud.farShade);

  // Hazy layered valley: a far ridge, a soft treeline, then the near hills.
  dither(0, 120, W, 48, rgba(T.sky.fog.light, 0.12), 3, 0);
  dither(0, 124, W, 42, rgba(T.sky.fog.shade, 0.07), 4, 1);
  drawHillLayer(134, 8, 0.7, T.sky.hillsFar[0], 5);
  drawFogBank(128, 12, time, 551, 0.07, 6);
  drawHillLayer(147, 9, 1.3, T.sky.hills[0], 4);
  drawForestRidge(150, time, 9107, T.sky.forestRows[0], {
    minH: 7, maxH: 18, groups: 34, gapMin: 0, gapMax: 5, maxGroup: 3, broadChance: 0.34,
  });
  drawFogBank(138, 12, time, 733, 0.06, 7);
  drawForestRidge(155, time, 7331, T.sky.forestRows[1], {
    minH: 10, maxH: 24, groups: 32, gapMin: 0, gapMax: 6, maxGroup: 2, broadChance: 0.3,
  });
  drawFogBank(146, 12, time, 611, 0.05, 7);
  drawHillLayer(158, 7, 4.5, T.sky.hills[1], 4);
  drawForestRidge(164, time, 4177, T.sky.forestRows[2], {
    minH: 12, maxH: 28, groups: 30, gapMin: 0, gapMax: 7, maxGroup: 2, broadChance: 0.24,
  });
  drawFogBank(150, 14, time, 812, 0.06, 8);

  // Meadow floor.
  ensureGroundTexture();
  ctx.drawImage(groundTexture, 0, 163, W, H - 163, 0, 163, W, H - 163);

  // A thin mist settles over the seam between woodland and lawn, and a
  // ragged fringe of blades breaks the straight edge of the ground texture.
  drawFogBank(161, 10, time, 933, 0.05, 6);
  drawMeadowEdge(time);

  // Cottage in the midground, surrounded by flowers.
  drawCottage(48, 142, 0.78, time, false);
  drawSmoke(48 + 75 * 0.78, 143, time);
  drawBush(150, 223, 0.9, time, true);
  drawBush(24, 232, 1.1, time, true);

  // A rustic fence and winding path.
  for (let i = 0; i < 8; i++) {
    const x = 188 + i * 26;
    const y = 176 + Math.round(Math.sin(i * 0.8) * 2);
    px(x, y, 3, 20, C.woodDark);
    px(x, y + 1, 2, 18, C.woodLight);
    px(x, y + 4, 4, 2, C.cream3);
  }
  px(188, 183, 205, 2, C.woodDark);
  px(188, 184, 205, 1, C.woodLight);
  for (let i = 0; i < 8; i++) {
    const sx = 305 + i * 16 + Math.round(Math.sin(i * 0.9) * 6);
    const sy = 197 + i * 8 + Math.round(Math.cos(i * 1.3) * 3);
    drawPathStone(sx, sy, 1, i % 2 === 0, i % 3 === 0 ? 2 : 0);
    if (i > 1 && i % 3 === 1) drawPathStone(sx + 9, sy + 4, 1, i % 2 === 0, 1);
  }

  // Foreground wildflower meadow.
  const rng = mulberry32(202609);
  const meadowColors = [C.cream, C.pink, C.goldLight, C.purple, '#b5d6df', '#e9aca1'];
  for (let i = 0; i < 75; i++) {
    const x = Math.floor(rng() * W);
    const y = 181 + Math.floor(rng() * 172);
    if (x > 195 && x < 445 && y > 173 && y < 289) continue;
    if (x > 50 && x < 151 && y > 183 && y < 237) continue;
    drawWildflower(x, y, meadowColors[i % meadowColors.length], time, 1 + (i % 2) * 0.3);
  }
  for (let i = 0; i < 42; i++) {
    const x = Math.floor(rng() * W);
    const y = 178 + Math.floor(rng() * 170);
    if (x > 195 && x < 445 && y > 173 && y < 289) continue;
    drawGrassTuft(x, y, Math.floor(rng() * 6), i, time);
  }

  // Framing trees, ordered for a little depth.
  const trees = MENU_TREES.slice().sort((a, b) => a.y - b.y);
  for (const tree of trees) drawTree(tree.x, tree.y, tree.s, tree.v, time, tree.x <= 8 || tree.x >= 600);

  // Butterflies over the flowers.
  drawButterfly(216 + Math.sin(time * 0.5) * 32, 258 + Math.cos(time * 0.7) * 18, C.goldLight, time, 1);
  drawButterfly(402 + Math.sin(time * 0.4 + 2) * 36, 204 + Math.cos(time * 0.5) * 12, C.pink, time, 3);
  drawButterfly(109 + Math.sin(time * 0.6 + 4) * 21, 247 + Math.cos(time * 0.8) * 14, C.blue, time, 5);

  // Drifting seed fluff and falling petals.
  for (let i = 0; i < 18; i++) {
    const x = ((time * (4 + (i % 4)) + i * 71) % (W + 40)) - 20;
    const y = 100 + ((i * 43 + Math.sin(time * 0.4 + i) * 17) % 230);
    ctx.globalAlpha = 0.32 + Math.sin(time + i) * 0.14;
    px(x, y, 1, 1, C.cream);
    if (i % 5 === 0) px(x - 1, y, 3, 1, 'rgba(247, 235, 200, 0.35)');
    ctx.globalAlpha = 1;
  }

  drawAmbientParticles();
}

