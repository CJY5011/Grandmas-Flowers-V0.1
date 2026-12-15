'use strict';

// ============================================================================
// Trees, bushes, cottage, fence, stepping stones and critters.
// ============================================================================

const wellImage = new Image();
wellImage.src = 'assets/well.png';

function drawFoliageMass(clumps, tones, size, rand) {
  for (const c of clumps) {
    pixelCircle(c.x + 2 * size, c.y + 3 * size, c.r, 'rgba(26, 45, 27, 0.2)');
  }
  for (const c of clumps) pixelCircle(c.x, c.y, c.r + 1, OUTLINE_GREEN);
  // Fill each clump fully — base, its own shade, mid tone and a sunlit cap —
  // before moving to the next. Overlaps therefore read as layered leaf
  // balls inside one silhouette, with no outlines cutting through the mass.
  const ordered = clumps.slice().sort((a, b) => a.y - b.y);
  for (const c of ordered) {
    pixelCircle(c.x, c.y, c.r, tones.base);
    pixelCircle(c.x + c.r * 0.1, c.y + c.r * 0.16, c.r * 0.8, tones.shade);
    pixelCircle(c.x - c.r * 0.08, c.y - c.r * 0.16, c.r * 0.64, tones.mid);
    if (c.y < tones.lightLimit) {
      pixelCircle(c.x - c.r * 0.16, c.y - c.r * 0.24, c.r * 0.4, tones.light);
    }
  }
  // Speckles and soft leaf marks stay inside the silhouette.
  for (let i = 0; i < tones.flecks; i++) {
    const c = clumps[Math.floor(rand() * clumps.length)];
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * c.r * 0.8;
    px(
      c.x + Math.cos(a) * d,
      c.y + Math.sin(a) * d,
      rand() < 0.3 ? 2 : 1,
      1,
      rand() < 0.55 ? tones.mid : tones.fleck,
    );
  }
  for (let i = 0; i < tones.edgeLeaves; i++) {
    const c = clumps[Math.floor(rand() * clumps.length)];
    const a = rand() * Math.PI * 2;
    const lx = c.x + Math.cos(a) * c.r * 0.72;
    const ly = c.y + Math.sin(a) * c.r * 0.72;
    px(lx - 1, ly, 3, 1, tones.mid);
    px(lx, ly + 1, 2, 1, tones.light);
  }
}

function treeLeafTones(variant, dark, seed) {
  const entry = T.foliage[variant] || T.foliage.oak;
  const sets = Array.isArray(entry) ? entry : [entry];
  const set = sets[Math.abs(Math.round(seed)) % sets.length];
  if (!dark) return set;
  const darkEntry = T.foliage[variant + 'Dark'];
  if (darkEntry) {
    const darkSets = Array.isArray(darkEntry) ? darkEntry : [darkEntry];
    return darkSets[Math.abs(Math.round(seed)) % darkSets.length];
  }
  // New species can skip hand-made dark ramps: mix their tones toward the
  // outline green so edge-of-screen trees still sit back in shadow.
  return {
    base: mix(set.base, OUTLINE_GREEN, 0.4),
    shade: mix(set.shade, OUTLINE_GREEN, 0.5),
    mid: mix(set.mid, OUTLINE_GREEN, 0.36),
    light: mix(set.light, OUTLINE_GREEN, 0.3),
    fleck: mix(set.fleck, OUTLINE_GREEN, 0.24),
  };
}

function treeBark(variant, dark) {
  const variantBark = T.foliage.barkVariants ? T.foliage.barkVariants[variant] : null;
  const bark = Object.assign({}, T.foliage.bark, variantBark || {});
  if (!dark) return bark;
  return {
    trunk: mix(bark.trunk, OUTLINE, 0.55),
    trunkLight: mix(bark.trunkLight, OUTLINE, 0.45),
    knot: mix(bark.knot, OUTLINE, 0.4),
    rootShade: mix(bark.rootShade, OUTLINE, 0.55),
    rootLight: mix(bark.rootLight, OUTLINE, 0.45),
  };
}

function drawTreeArt(x, baseY, size, variant, dark = false) {
  const pine = variant === 'pine';
  const profile = {
    oak: { trunkW: 6, trunkH: 29, crownR: 15, rise: 6, spreadY: 0.68, shadow: 38 },
    birch: { trunkW: 5, trunkH: 27, crownR: 16, rise: 5, spreadY: 0.92, shadow: 35 },
    willow: { trunkW: 7, trunkH: 26, crownR: 16, rise: 4, spreadY: 0.58, shadow: 43 },
    poplar: { trunkW: 5, trunkH: 32, crownR: 11, rise: 12, spreadY: 1.05, shadow: 30 },
    maple: { trunkW: 6, trunkH: 28, crownR: 14, rise: 6, spreadY: 0.74, shadow: 37 },
    pine: { trunkW: 5, trunkH: 25, crownR: 0, rise: 0, spreadY: 0, shadow: 32 },
  }[variant] || { trunkW: 6, trunkH: 29, crownR: 15, rise: 6, spreadY: 0.68, shadow: 38 };
  const variantSalt = { oak: 7, pine: 19, birch: 31, willow: 43, poplar: 59, maple: 71 }[variant] || 7;
  const seed = (Math.round(x) * 73 + Math.round(baseY) * 37 + Math.round(size * 100) * 11 + variantSalt) >>> 0;
  const rand = mulberry32(seed);
  const baseX = x;
  // Trees are still: foliage is drawn with no sway offset at all.
  const sway = 0;
  // Every trunk is a slightly different thickness, height and lean.
  const trunkW = Math.max(2, Math.round(profile.trunkW * size * (0.7 + rand() * 0.7)));
  const trunkH = Math.round(profile.trunkH * size * (0.8 + rand() * 0.45));
  const lean = Math.round((rand() - 0.5) * (pine ? 3 : 5) * size);
  const crownY = Math.round(baseY - trunkH - profile.rise * size);
  const crownR = profile.crownR * size * (0.9 + rand() * 0.2);
  const shadowW = Math.round(profile.shadow * size);
  const bark = treeBark(variant, dark);
  px(baseX - shadowW / 2, baseY - 2, shadowW, 3, 'rgba(35, 44, 24, 0.22)');

  // Roots come in a few shapes so no two trunks meet the grass the same way.
  const rootStyle = Math.floor(rand() * 4);
  const rootShade = bark.rootShade;
  const rootLight = bark.rootLight;
  if (rootStyle === 0) {
    // A tapered flare that steps out into the grass.
    px(baseX - trunkW - 3, baseY - 4, trunkW * 2 + 6, 2, OUTLINE);
    px(baseX - trunkW - 1, baseY - 3, trunkW * 2 + 2, 2, rootShade);
    px(baseX - trunkW - 6, baseY - 1, trunkW * 2 + 12, 1, OUTLINE);
    px(baseX - trunkW - 5, baseY, trunkW * 2 + 10, 1, rootShade);
    px(baseX - trunkW - 1, baseY - 3, 3, 1, rootLight);
  } else if (rootStyle === 1) {
    // Two roots that step outward and down from the trunk.
    px(baseX - trunkW - 3, baseY - 5, 6, 3, OUTLINE);
    px(baseX - trunkW - 6, baseY - 3, 5, 4, OUTLINE);
    px(baseX + trunkW - 3, baseY - 4, 6, 4, OUTLINE);
    px(baseX + trunkW + 2, baseY - 2, 5, 3, OUTLINE);
    px(baseX - trunkW - 2, baseY - 4, 5, 2, rootShade);
    px(baseX - trunkW - 5, baseY - 2, 4, 2, rootShade);
    px(baseX + trunkW - 2, baseY - 3, 5, 3, rootShade);
    px(baseX + trunkW + 3, baseY - 1, 4, 2, rootShade);
    px(baseX - trunkW - 2, baseY - 4, 2, 1, rootLight);
    px(baseX + trunkW - 2, baseY - 3, 2, 1, rootLight);
  } else if (rootStyle === 2) {
    // Knobbly, half-buried roots.
    for (const [dx, w, h] of [[-trunkW - 4, 6, 3], [-3, 5, 2], [trunkW - 3, 6, 3]]) {
      px(baseX + dx - 1, baseY - h - 1, w + 2, h + 1, OUTLINE);
      px(baseX + dx, baseY - h, w, h, rootShade);
      px(baseX + dx, baseY - h, 2, 1, rootLight);
    }
  } else {
    // One long root creeping to one side and a small knot opposite.
    px(baseX - trunkW - 4, baseY - 3, 8, 3, OUTLINE);
    px(baseX - trunkW - 9, baseY - 1, 8, 2, OUTLINE);
    px(baseX - trunkW - 3, baseY - 2, 8, 2, rootShade);
    px(baseX - trunkW - 8, baseY, 8, 1, rootShade);
    px(baseX - trunkW - 3, baseY - 2, 3, 1, rootLight);
    px(baseX + trunkW - 1, baseY - 3, 5, 3, OUTLINE);
    px(baseX + trunkW, baseY - 2, 4, 2, rootShade);
    px(baseX + trunkW + 1, baseY - 2, 2, 1, rootLight);
  }

  // Tapered trunk that follows the lean.
  for (let yy = 0; yy < trunkH; yy++) {
    const t = yy / Math.max(1, trunkH);
    const w = Math.max(2, Math.round(trunkW * (1 - t * 0.35)));
    const rowX = Math.round(baseX + lean * t);
    px(rowX - w / 2 - 1, baseY - yy, w + 2, 1, OUTLINE);
    px(rowX - w / 2, baseY - yy, w, 1, bark.trunk);
    px(rowX - w / 2, baseY - yy, 1, 1, bark.trunkLight);
    if (variant === 'birch') {
      if (yy > 2 && yy % 8 === 3) px(rowX - w / 2, baseY - yy, Math.max(1, w - 1), 1, bark.knot);
    } else if (yy > 2 && yy % 9 === 0) {
      px(rowX + (rand() < 0.5 ? -1 : 1), baseY - yy, 1, 2, bark.knot);
    }
  }

  // The crown sits over the top of the leaning trunk.
  const crownX = baseX + lean;
  const branchCount = (pine ? 2 : 3) + (rand() < 0.4 ? 1 : 0);
  for (let i = 0; i < branchCount; i++) {
    const dir = i % 2 === 0 ? -1 : 1;
    const fromT = 0.58 + i * 0.07;
    const fromX = baseX + lean * fromT;
    const fromY = baseY - trunkH * fromT;
    const toX = crownX + dir * crownR * (0.4 + i * 0.1);
    const toY = crownY + crownR * profile.spreadY * (0.25 + i * 0.1);
    const steps = 7;
    for (let s = 0; s <= steps; s++) {
      const p = s / steps;
      const bx = fromX + (toX - fromX) * p;
      const by = fromY + (toY - fromY) * p;
      px(bx - 1, by - 1, 3, 3, OUTLINE);
      px(bx, by, 2, 2, bark.trunk);
    }
  }
  x = crownX;

  const tones = treeLeafTones(variant, dark, seed + Math.round(x));

  if (pine) {
    const pineStyle = Math.floor(rand() * 3);
    const pineH = Math.round([50, 60, 46][pineStyle] * size);
    const topY = baseY - Math.round([55, 62, 51][pineStyle] * size);
    const spread = [16, 12, 19][pineStyle] * size;
    const clumps = [{ x: x + sway, y: topY + 2 * size, r: 3.6 * size }];
    // Tiers are spaced closer than their radii so the cone stays one mass.
    const tiers = pineStyle === 1 ? 8 : 6;
    for (let tier = 0; tier < tiers; tier++) {
      const t = (tier + 0.3) / tiers;
      const half = 2 + t * spread;
      const ty = topY + 3 * size + t * (pineH - 4 * size);
      const count = 3 + Math.round(t * (pineStyle === 2 ? 3 : 2));
      for (let j = 0; j < count; j++) {
        const off = count === 1 ? 0 : (j / (count - 1)) * 2 - 1;
        clumps.push({
          x: x + sway + off * half * (0.94 + rand() * 0.12),
          y: ty + (rand() - 0.5) * 2.2 * size,
          r: (3.2 + t * (pineStyle === 1 ? 1.8 : 2.5)) * size * (0.92 + rand() * 0.16),
        });
      }
      // Ragged side tips keep the silhouette from being a clean triangle.
      if (pineStyle !== 1 && tier > 1 && tier % 2 === 0) {
        const side = rand() < 0.5 ? -1 : 1;
        clumps.push({
          x: x + sway + side * half * (1.02 + rand() * 0.12),
          y: ty + (3 + rand() * 2) * size,
          r: (2.4 + t * 1.7) * size,
        });
      }
    }
    // Drooping lower branches that still touch the main cone.
    for (let i = 0; i < 4; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      clumps.push({
        x: x + sway + side * (spread * 0.92 + Math.floor(i / 2) * 3 * size),
        y: topY + (41 + (i % 2) * 4) * size,
        r: (3 + rand() * 1.5) * size,
      });
    }
    drawFoliageMass(clumps, {
      base: tones.base,
      shade: tones.shade,
      mid: tones.mid,
      light: tones.light,
      fleck: tones.fleck,
      lightLimit: topY + pineH * 0.58,
      flecks: 44,
      edgeLeaves: 9,
    }, size, rand);
  } else if (variant === 'birch') {
    const centerY = crownY + crownR * 0.1;
    // Airy birch crown: upright rather than a ball, with a pointed top and
    // loose tufts around the lower rim.
    const clumps = [{ x: x + sway, y: centerY, r: crownR * 0.5 }];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + (rand() - 0.5) * 0.6;
      const dist = crownR * (0.4 + rand() * 0.2);
      clumps.push({
        x: x + sway + Math.cos(a) * dist * 0.82,
        y: centerY + Math.sin(a) * dist * 1.12,
        r: crownR * (0.3 + rand() * 0.16),
      });
    }
    clumps.push({ x: x + sway - crownR * 0.18, y: centerY - crownR * 0.9, r: crownR * 0.3 });
    clumps.push({ x: x + sway - crownR * 0.82, y: centerY - crownR * 0.08, r: crownR * 0.3 });
    clumps.push({ x: x + sway + crownR * 0.8, y: centerY - crownR * 0.16, r: crownR * 0.28 });
    for (let i = 0; i < 7; i++) {
      const a = rand() * Math.PI * 2;
      const dist = crownR * (0.74 + rand() * 0.2);
      clumps.push({
        x: x + sway + Math.cos(a) * dist * 0.8,
        y: centerY + Math.sin(a) * dist * 1.02,
        r: crownR * (0.16 + rand() * 0.13),
      });
    }
    for (let i = 0; i < 4; i++) {
      clumps.push({
        x: x + sway + (i - 1.5) * crownR * 0.5,
        y: centerY + crownR * (0.64 + rand() * 0.14),
        r: crownR * (0.16 + rand() * 0.1),
      });
    }
    drawFoliageMass(clumps, {
      base: tones.base,
      shade: tones.shade,
      mid: tones.mid,
      light: tones.light,
      fleck: tones.fleck,
      lightLimit: centerY - crownR * 0.1,
      flecks: 38,
      edgeLeaves: 12,
    }, size, rand);
  } else if (variant === 'willow') {
    const centerY = crownY + crownR * 0.1;
    // A broad, low canopy with a fringe of drooping clusters that hang down
    // toward the trunk, like a willow in still summer air.
    const clumps = [{ x: x + sway, y: centerY, r: crownR * 0.56 }];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + (rand() - 0.5) * 0.45;
      const dist = crownR * (0.46 + rand() * 0.14);
      clumps.push({
        x: x + sway + Math.cos(a) * dist,
        y: centerY + Math.sin(a) * dist * 0.54,
        r: crownR * (0.34 + rand() * 0.14),
      });
    }
    for (let i = 0; i < 8; i++) {
      const a = rand() * Math.PI * 2;
      const dist = crownR * (0.8 + rand() * 0.14);
      clumps.push({
        x: x + sway + Math.cos(a) * dist,
        y: centerY + Math.sin(a) * dist * 0.5,
        r: crownR * (0.16 + rand() * 0.13),
      });
    }
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      clumps.push({
        x: x + sway + (t * 2 - 1) * crownR * 0.82,
        y: centerY + crownR * (0.46 + (i % 3) * 0.1 + rand() * 0.06) + (rand() - 0.5) * 2 * size,
        r: crownR * (0.16 + rand() * 0.1),
      });
    }
    drawFoliageMass(clumps, {
      base: tones.base,
      shade: tones.shade,
      mid: tones.mid,
      light: tones.light,
      fleck: tones.fleck,
      lightLimit: centerY - crownR * 0.04,
      flecks: 42,
      edgeLeaves: 12,
    }, size, rand);
    for (let i = 0; i < 14; i++) {
      const sx = Math.round(x + sway + (rand() * 2 - 1) * crownR * 0.84);
      const sy = Math.round(centerY + crownR * (0.4 + rand() * 0.22));
      const len = Math.round((5 + rand() * 10) * size);
      for (let k = 0; k < len; k++) {
        const bx = sx + Math.round(Math.sin(k * 0.7 + i) * 1.1);
        const by = sy + k;
        px(bx, by, 1, 1, k < 2 ? tones.shade : tones.mid);
        if (k % 3 === 2) px(bx + (k % 2 ? 1 : -1), by, 1, 1, tones.light);
        if (k > 3 && k % 4 === 0) px(bx, by + 1, 2, 1, tones.shade);
      }
    }
  } else if (variant === 'poplar') {
    const centerY = crownY + crownR * 0.08;
    // A tall, narrow column of overlapping leaf balls.
    const column = [
      [0, -0.95, 0.3], [-0.22, -0.76, 0.36], [0.24, -0.56, 0.4],
      [-0.2, -0.28, 0.45], [0.22, 0.0, 0.46], [-0.18, 0.28, 0.43],
      [0.2, 0.54, 0.38], [-0.12, 0.78, 0.32], [0.12, 0.96, 0.25],
    ];
    const clumps = [];
    for (const [dx, dy, rr] of column) {
      clumps.push({
        x: x + sway + dx * crownR,
        y: centerY + dy * crownR * 1.1 + (rand() - 0.5) * 2 * size,
        r: crownR * (rr + rand() * 0.06),
      });
    }
    for (let i = 0; i < 5; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const t = i / 4;
      clumps.push({
        x: x + sway + side * crownR * (0.42 + rand() * 0.18),
        y: centerY + (t * 1.7 - 0.65) * crownR * 1.1,
        r: crownR * (0.13 + rand() * 0.1),
      });
    }
    drawFoliageMass(clumps, {
      base: tones.base,
      shade: tones.shade,
      mid: tones.mid,
      light: tones.light,
      fleck: tones.fleck,
      lightLimit: centerY - crownR * 0.12,
      flecks: 38,
      edgeLeaves: 9,
    }, size, rand);
  } else if (variant === 'maple') {
    const centerY = crownY + crownR * 0.05;
    const clumps = [{ x: x + sway, y: centerY + 1.5 * size, r: crownR * 0.6 }];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + (rand() - 0.5) * 0.55;
      const dist = crownR * (0.46 + rand() * 0.16);
      clumps.push({
        x: x + sway + Math.cos(a) * dist,
        y: centerY + Math.sin(a) * dist * 0.74,
        r: crownR * (0.34 + rand() * 0.16),
      });
    }
    for (let i = 0; i < 7; i++) {
      const a = rand() * Math.PI * 2;
      const dist = crownR * (0.76 + rand() * 0.16);
      clumps.push({
        x: x + sway + Math.cos(a) * dist,
        y: centerY + Math.sin(a) * dist * 0.72,
        r: crownR * (0.16 + rand() * 0.13),
      });
    }
    for (let i = 0; i < 5; i++) {
      clumps.push({
        x: x + sway + (i - 2) * crownR * 0.38,
        y: centerY + crownR * (0.56 + rand() * 0.1),
        r: crownR * (0.15 + rand() * 0.08),
      });
    }
    drawFoliageMass(clumps, {
      base: tones.base,
      shade: tones.shade,
      mid: tones.mid,
      light: tones.light,
      fleck: tones.fleck,
      lightLimit: centerY + 1.5 * size,
      flecks: 44,
      edgeLeaves: 11,
    }, size, rand);
  } else {
    // Oak: a ring of overlapping lobes, not one big disc, so the union
    // outline stays lumpy and no tree reads as a perfect circle.
    const centerY = crownY + 1.5 * size;
    const clumps = [{ x: x + sway, y: centerY + 1.5 * size, r: crownR * 0.62 }];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + (rand() - 0.5) * 0.5;
      const dist = crownR * (0.46 + rand() * 0.15);
      clumps.push({
        x: x + sway + Math.cos(a) * dist,
        y: centerY + Math.sin(a) * dist * 0.68,
        r: crownR * (0.35 + rand() * 0.16),
      });
    }
    for (let i = 0; i < 7; i++) {
      const a = rand() * Math.PI * 2;
      const dist = crownR * (0.78 + rand() * 0.14);
      clumps.push({
        x: x + sway + Math.cos(a) * dist,
        y: centerY + Math.sin(a) * dist * 0.66,
        r: crownR * (0.16 + rand() * 0.13),
      });
    }
    // Hanging leaf tufts that share the lower lobes' mass.
    for (let i = 0; i < 4; i++) {
      clumps.push({
        x: x + sway + (i - 1.5) * crownR * 0.46,
        y: centerY + crownR * (0.6 + rand() * 0.08),
        r: crownR * (0.18 + rand() * 0.08),
      });
    }
    drawFoliageMass(clumps, {
      base: tones.base,
      shade: tones.shade,
      mid: tones.mid,
      light: tones.light,
      fleck: tones.fleck,
      lightLimit: centerY + 2 * size,
      flecks: 46,
      edgeLeaves: 11,
    }, size, rand);
  }
}

const treeSpriteCache = new Map();

function getTreeSprite(x, baseY, size, variant, dark) {
  const key = [variant, x, baseY, size, dark ? 1 : 0].join('|');
  let sprite = treeSpriteCache.get(key);
  if (sprite) return sprite;
  const w = Math.ceil(110 * size);
  const h = Math.ceil(105 * size);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const mainCtx = ctx;
  ctx = g;
  try {
    g.translate(Math.round(w / 2) - x, Math.round(h) - 2 - baseY);
    drawTreeArt(x, baseY, size, variant, dark);
  } finally {
    ctx = mainCtx;
  }
  sprite = { canvas: c, w, h };
  treeSpriteCache.set(key, sprite);
  return sprite;
}

function drawTree(x, baseY, size, variant, time, dark = false) {
  // Trees are still: the cached sprite is blitted at a fixed spot and the
  // time argument is ignored, so neither trunk nor crown ever moves.
  const sprite = getTreeSprite(x, baseY, size, variant, dark);
  ctx.drawImage(sprite.canvas, Math.round(x - sprite.w / 2), Math.round(baseY + 2 - sprite.h));
}

function drawBush(x, baseY, s, time, flowers = false) {
  const bob = Math.sin(time * 0.8 + x) * 0.5;
  px(x - 13 * s, baseY - 2, 26 * s, 3, 'rgba(35, 44, 24, 0.2)');
  const rand = mulberry32((Math.round(x * 91 + baseY * 17 + s * 100) >>> 0));
  // Same merged-canopy treatment as the trees: tight, heavily overlapping
  // clumps so the bush reads as one leafy mass with a single outline.
  drawFoliageMass([
    { x, y: baseY - 7 * s + bob, r: 10.5 * s },
    { x: x - 7 * s, y: baseY - 5.5 * s + bob, r: 7 * s },
    { x: x + 7 * s, y: baseY - 6 * s + bob, r: 8 * s },
    { x: x - 3 * s, y: baseY - 11 * s + bob, r: 5.5 * s },
    { x: x + 4 * s, y: baseY - 10 * s + bob, r: 5 * s },
  ], {
    base: T.foliage.bush.base,
    shade: T.foliage.bush.shade,
    mid: T.foliage.bush.mid,
    light: T.foliage.bush.light,
    fleck: T.foliage.bush.fleck,
    lightLimit: baseY - 6 * s,
    flecks: 18,
    edgeLeaves: 6,
  }, s, rand);
  if (flowers) {
    const colors = [C.cream, C.pink, C.goldLight, C.purple];
    for (let i = 0; i < 5; i++) {
      const fx = Math.round(x - 8 * s + i * 4 * s + (rand() - 0.5) * 2);
      const fy = Math.round(baseY - 10 * s + (i % 2) * 3 * s + (rand() - 0.5) * 2);
      const col = colors[i % colors.length];
      // A four-petal cross with a pale heart reads as a blossom even at 3px.
      px(fx - 1, fy, 3, 1, col);
      px(fx, fy - 1, 1, 3, col);
      px(fx, fy, 1, 1, mix(col, C.cream, 0.45));
      px(fx + 1, fy + 1, 1, 1, mix(col, '#2c5335', 0.35));
    }
  }
}

// Lantern mounted on top of a fence corner post: a short mount block
// over the post tip (tip sits at fenceY-3) carrying a framed glass head.
// The glass glows warm (gentle flicker) only while `lit` — the same
// window as the cottage lights, 19:00-21:00 — dark blue-grey otherwise.
function drawCornerLamp(x, fenceY, lit, time) {
  const flicker = lit && Math.sin(time * 7 + x * 0.7) > 0.25;
  const cx = x + 1; // post centre
  // Mount block bridging the post tip.
  px(cx - 2, fenceY - 6, 5, 4, OUTLINE);
  px(cx - 1, fenceY - 6, 3, 3, C.woodDark);
  // Lantern knob and cap.
  px(cx - 1, fenceY - 19, 3, 3, OUTLINE);
  px(cx - 5, fenceY - 16, 11, 3, OUTLINE);
  px(cx - 4, fenceY - 16, 9, 1, C.woodDeep);
  // Framed glass over the mount.
  px(cx - 4, fenceY - 14, 9, 9, OUTLINE);
  px(cx - 3, fenceY - 13, 7, 7, lit ? (flicker ? '#ffe39a' : '#ffd97a') : '#5d707c');
  if (lit) px(cx - 1, fenceY - 11, 3, 3, flicker ? '#fff3c4' : '#ffeeb2');
}

function drawFence(x, y, length, time, vertical = false) {
  const rnd = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const segments = Math.ceil(length / 22);
  for (let i = 0; i < segments; i++) {
    const sx = vertical ? x : x + i * 22;
    const sy = vertical ? y + i * 22 : y;
    if (vertical) {
      px(sx - 1, sy - 1, 5, 22, OUTLINE);
      px(sx, sy, 3, 20, C.woodDark);
      px(sx, sy, 2, 18, C.woodLight);
      px(sx - 1, sy + 2, 5, 2, C.cream3);
    } else {
      // Pointed post tip, then the post body with grain streak and knot.
      px(sx, sy - 3, 3, 2, OUTLINE);
      px(sx + 1, sy - 3, 1, 1, C.woodLight);
      px(sx - 1, sy - 1, 5, 22, OUTLINE);
      px(sx, sy, 3, 20, C.woodDark);
      px(sx, sy, 1, 20, C.woodLight);
      px(sx + 2, sy + 3 + Math.floor(rnd(i * 7 + 2) * 9), 1, 4, '#54381f');
      if (rnd(i * 11 + 3) > 0.55) {
        const ky = sy + 6 + Math.floor(rnd(i * 13 + 4) * 9);
        px(sx + 1, ky, 1, 1, '#3a2a1a');
        px(sx + 2, ky, 1, 1, '#8d6a42');
      }
    }
  }
  if (!vertical) {
    px(x - 1, y + 6, length + 2, 4, OUTLINE);
    px(x - 1, y + 13, length + 2, 4, OUTLINE);
    px(x, y + 7, length, 2, C.woodDark);
    px(x, y + 8, length, 1, C.woodLight);
    px(x, y + 14, length, 2, C.woodDark);
    px(x, y + 15, length, 1, C.wood);
    // Wood-grain dashes along both rails, varying per fence run.
    for (let gx = x + 3; gx < x + length - 4; gx += 11) {
      const n = gx * 0.37 + length;
      if (rnd(n) > 0.4) px(gx, y + 8, 3 + Math.floor(rnd(n * 2) * 3), 1, rnd(n * 3) > 0.5 ? '#54381f' : C.woodLight);
      if (rnd(n * 5) > 0.45) px(gx + 4, y + 15, 3 + Math.floor(rnd(n * 7) * 3), 1, rnd(n * 11) > 0.5 ? '#54381f' : C.woodLight);
    }
    // Nail heads where the rails cross each post.
    for (let i = 0; i < segments; i++) {
      const sx = x + i * 22;
      px(sx + 1, y + 7, 1, 1, '#2e2013');
      px(sx + 1, y + 14, 1, 1, '#2e2013');
    }
  }
}

function drawWell(cx, baseY, time, refilling, fill) {
  // Ground shadow under the stone ring.
  px(cx - 17, baseY, 34, 3, 'rgba(30, 30, 20, 0.2)');
  if (!wellImage.complete || !wellImage.naturalWidth) return;
  // Fitted to the old well's footprint: 47px tall, its grass-tuft bottom at
  // the ground line, centered on cx — exactly where the old well sat. The
  // bucket in the artwork stays full; `fill` only drives the splash drops.
  const targetH = 47;
  const scale = targetH / wellImage.naturalHeight;
  const dw = Math.round(wellImage.naturalWidth * scale);
  const dh = Math.round(wellImage.naturalHeight * scale);
  const dx = Math.round(cx - dw / 2);
  const dy = baseY + 1 - dh;
  ctx.drawImage(wellImage, dx, dy, dw, dh);
  if (refilling) {
    // Droplets falling from the bucket while the meter fills.
    const by = dy + Math.round(dh * 0.62);
    for (let k = 0; k < 3; k++) {
      const off = Math.floor((time * 16 + k * 5) % 9);
      px(cx - 4 + k * 4, by + 4 + off, 1, 2, 'rgba(191, 227, 245, 0.9)');
    }
  }
}

function drawCottage(x, y, scale, time, lit = false) {
  const p = (dx, dy, w, h, color) => px(x + dx * scale, y + dy * scale, w * scale, h * scale, color);
  const woodDark = T.cottage.woodDark;
  const wood = T.cottage.wood;
  const woodLight = T.cottage.woodLight;
  const plaster = T.cottage.plaster;
  const plasterLight = T.cottage.plasterLight;
  const plasterShade = T.cottage.plasterShade;
  const glass = lit ? T.cottage.glassNight : T.cottage.glassDay;
  const glassTop = lit ? T.cottage.glassTopNight : T.cottage.glassTopDay;
  const glassShine = lit ? T.cottage.glassShineNight : T.cottage.glassShineDay;

  // Soft contact shadow in the grass.
  p(-8, 78, 118, 4, 'rgba(33, 35, 22, 0.2)');

  // Stone chimney, drawn first so the roof hides its lower half.
  p(67, 1, 15, 32, OUTLINE);
  p(68, 2, 13, 30, T.cottage.stone);
  p(68, 2, 4, 30, T.cottage.stoneLight);
  p(69, 3, 11, 2, T.cottage.stoneTop);
  p(65, 1, 19, 3, OUTLINE);
  p(66, 2, 17, 1, '#c4b79e');
  p(71, 4, 7, 2, '#3b352d');
  for (let i = 0; i < 5; i++) {
    const by = 9 + i * 5;
    p(69, by, 11, 1, '#6f6657');
    p(70 + (i % 2) * 3, by + 1, 4, 1, '#9a907d');
    p(76 - (i % 2) * 2, by + 2, 3, 1, '#7a7161');
  }

  // Plastered walls with timber framing.
  p(7, 29, 86, 41, OUTLINE);
  p(8, 31, 84, 38, plaster);
  p(9, 33, 82, 34, plasterLight);
  p(8, 62, 84, 7, plasterShade);
  p(8, 31, 84, 2, '#f7ecc8');
  p(8, 31, 3, 38, woodDark);
  p(89, 31, 3, 38, woodDark);
  p(8, 31, 84, 2, wood);
  p(8, 66, 84, 2, woodDark);
  p(11, 36, 1, 1, 'rgba(120, 95, 60, 0.22)');
  p(14, 41, 1, 1, 'rgba(120, 95, 60, 0.2)');
  p(22, 38, 1, 1, 'rgba(120, 95, 60, 0.18)');
  p(31, 39, 1, 1, 'rgba(120, 95, 60, 0.2)');
  p(63, 37, 1, 7, 'rgba(110, 88, 58, 0.32)');
  p(64, 43, 2, 1, 'rgba(110, 88, 58, 0.28)');
  p(73, 38, 1, 1, 'rgba(120, 95, 60, 0.18)');
  p(81, 40, 1, 1, 'rgba(120, 95, 60, 0.22)');

  // Staggered stone foundation.
  p(3, 66, 94, 15, OUTLINE);
  p(4, 67, 92, 13, T.cottage.stoneDark);
  const stoneTones = ['#938e7b', '#a19b86', '#89846f', '#ada790'];
  for (let row = 0; row < 2; row++) {
    const sy = 67 + row * 6;
    let sx = 5 + (row ? 5 : 0);
    let k = row * 3;
    while (sx < 95) {
      let w = 9 + ((sx * 7 + row * 11) % 7);
      if (sx + w > 95) w = 95 - sx;
      if (w < 4) break;
      p(sx, sy, w - 1, 5, stoneTones[k % 4]);
      p(sx, sy, w - 1, 1, '#c3bca6');
      p(sx, sy + 4, w - 1, 1, '#615c4d');
      p(sx + w - 1, sy, 1, 5, '#5d5849');
      sx += w;
      k++;
    }
  }
  p(4, 79, 92, 2, '#5f5a4b');

  // Gabled roof with stepped, overlapping shingles.
  const ridgeY = 5;
  for (let row = 0; row < 8; row++) {
    const ry = ridgeY + row * 4;
    const half = 4 + row * 6;
    p(50 - half - 1, ry, half * 2 + 2, 4, OUTLINE);
    p(50 - half, ry, half * 2, 3, row % 2 ? T.cottage.roof.tiles[0] : T.cottage.roof.tiles[1]);
    p(50 - half + 1, ry, half * 2 - 2, 1, row % 2 ? T.cottage.roof.light[0] : T.cottage.roof.light[1]);
    p(50 - half, ry + 3, half * 2, 1, T.cottage.roof.shadow);
    for (let sx = 50 - half + 3; sx < 50 + half - 2; sx += 7) {
      p(sx + (row % 2) * 3, ry, 1, 4, T.cottage.roof.seam);
    }
    if (row % 3 === 1) {
      p(50 - half + 10, ry + 1, 2, 1, T.cottage.roof.light[0]);
      p(50 + half - 16, ry + 1, 2, 1, T.cottage.roof.light[1]);
    }
    if (row > 5) {
      p(50 - half + 7, ry + 1, 3, 1, '#6f7a4a');
      p(50 + half - 12, ry + 1, 2, 1, '#66713e');
    }
  }
  p(44, ridgeY - 1, 12, 2, OUTLINE);
  p(45, ridgeY - 1, 10, 1, '#6d3a2f');
  p(-1, 35, 102, 3, OUTLINE);
  p(0, 36, 100, 1, '#5b3a29');
  p(0, 37, 100, 1, '#8a5a3c');
  p(8, 39, 84, 2, 'rgba(40, 30, 20, 0.16)');
  for (let i = 0; i < 10; i++) {
    p(5 + i * 10, 38, 2, 3, OUTLINE);
    p(5 + i * 10, 38, 1, 2, '#7a4d33');
  }

  // Windows with mullions, outer shutters and flower boxes.
  const drawWindow = (wx) => {
    if (lit) p(wx - 2, 40, 22, 22, 'rgba(255, 219, 120, 0.16)');
    p(wx - 1, 42, 20, 18, OUTLINE);
    p(wx, 43, 18, 16, wood);
    p(wx + 2, 45, 14, 12, glass);
    p(wx + 2, 45, 14, 2, glassTop);
    if (lit) {
      p(wx + 2, 53, 14, 4, '#e9b85b');
      p(wx + 3, 47, 12, 9, 'rgba(255, 236, 160, 0.32)');
    }
    p(wx + 3, 46, 3, 9, glassShine);
    p(wx + 8, 45, 2, 12, woodDark);
    p(wx + 2, 50, 14, 1, woodDark);
    p(wx - 2, 59, 22, 2, OUTLINE);
    p(wx - 1, 59, 20, 1, '#b9a37d');
    // shutters on the outer edge
    if (wx < 40) {
      p(9, 43, 6, 16, OUTLINE);
      p(10, 44, 4, 14, '#5c7350');
      p(10, 44, 4, 1, '#738a60');
      p(12, 46, 1, 10, '#4a6041');
    } else {
      p(85, 43, 6, 16, OUTLINE);
      p(86, 44, 4, 14, '#5c7350');
      p(86, 44, 4, 1, '#738a60');
      p(87, 46, 1, 10, '#4a6041');
    }
    // flower box
    p(wx, 61, 18, 4, OUTLINE);
    p(wx + 1, 62, 16, 2, woodLight);
    p(wx + 1, 62, 16, 1, '#c08455');
    p(wx + 2, 60, 1, 1, C.leafLight);
    p(wx + 5, 59, 1, 2, C.leafLight);
    p(wx + 9, 60, 1, 1, C.leaf);
    p(wx + 13, 59, 1, 2, C.leaf);
    p(wx + 3, 58, 2, 2, C.pink);
    p(wx + 7, 58, 2, 2, C.cream);
    p(wx + 11, 58, 2, 2, C.goldLight);
    p(wx + 15, 59, 1, 1, C.purple);
  };
  drawWindow(16);
  drawWindow(66);

  // Front door with glass pane, plank seams, hinges and a stone step.
  p(40, 43, 20, 35, OUTLINE);
  p(41, 44, 18, 33, woodDark);
  p(42, 45, 16, 31, '#8a5936');
  p(42, 45, 16, 1, woodLight);
  p(44, 47, 12, 8, glass);
  p(44, 47, 12, 1, glassTop);
  if (lit) p(45, 48, 10, 6, 'rgba(255, 236, 160, 0.28)');
  p(49, 47, 2, 8, woodDark);
  p(44, 50, 12, 1, woodDark);
  p(45, 57, 1, 17, '#714829');
  p(49, 57, 1, 17, '#714829');
  p(53, 57, 1, 17, '#714829');
  p(44, 58, 12, 1, '#714829');
  p(42, 62, 7, 1, '#4b3b28');
  p(42, 70, 9, 1, '#4b3b28');
  p(55, 63, 2, 2, '#e2c268');
  p(55, 63, 1, 1, '#f6e39a');
  p(36, 76, 28, 4, OUTLINE);
  p(37, 77, 26, 2, '#a7a08b');
  p(37, 77, 26, 1, '#c2baa2');
  p(38, 79, 24, 1, '#7c7664');

  // Wall lantern beside the door.
  p(35, 43, 5, 2, '#4a3d2f');
  p(36, 45, 4, 2, OUTLINE);
  p(37, 47, 2, 6, OUTLINE);
  p(37, 48, 2, 4, lit ? '#ffd98a' : '#c9b06a');
  p(37, 48, 1, 1, lit ? '#fff1b8' : '#e4ce8e');
  p(36, 53, 4, 1, OUTLINE);

  // Ivy creeps up the stone base as one continuous little vine, so every
  // leaf stays attached to a stem instead of floating on the plaster.
  const ivyLeaf = (ix, iy, flip) => {
    p(ix, iy, 3, 2, C.leafDark);
    p(ix + (flip ? 0 : 1), iy - 1, 2, 1, C.leaf);
    p(ix + 1, iy, 1, 1, C.leafLight);
    p(ix + 1, iy + 1, 1, 1, '#2f5230');
  };
  // Left vine.
  p(9, 57, 1, 10, '#2f5230');
  p(8, 60, 2, 1, '#2f5230');
  p(10, 64, 3, 1, '#2f5230');
  ivyLeaf(8, 58, false);
  ivyLeaf(9, 61, true);
  ivyLeaf(8, 63, false);
  ivyLeaf(11, 65, false);
  // Right vine.
  p(88, 57, 1, 10, '#2f5230');
  p(88, 61, 2, 1, '#2f5230');
  p(86, 65, 3, 1, '#2f5230');
  ivyLeaf(87, 59, true);
  ivyLeaf(88, 62, false);
  ivyLeaf(86, 64, true);
  ivyLeaf(85, 66, true);

  // Rain barrel tucked against the right wall, plus weeds at the base.
  p(92, 71, 9, 10, OUTLINE);
  p(93, 72, 7, 8, '#8a5a36');
  p(93, 72, 7, 1, '#a97043');
  p(92, 75, 9, 1, '#5a3c29');
  p(92, 78, 9, 1, '#5a3c29');
  p(94, 73, 1, 6, '#714829');
  p(5, 78, 1, 3, C.leafDark);
  p(7, 77, 1, 2, C.leaf);
  p(96, 78, 1, 3, C.leafDark);
  p(94, 77, 1, 2, C.leaf);

  // Smoke puffs are drawn separately so they can animate.
}

function drawSmoke(x, y, time) {
  for (let i = 0; i < 5; i++) {
    const cycle = (time * 0.13 + i * 0.2) % 1;
    const puff = Math.floor(cycle * 8);
    const sx = x + Math.sin(cycle * 5 + i) * 6;
    const sy = y - cycle * 27;
    ctx.globalAlpha = (1 - cycle) * 0.34;
    pixelCircle(sx, sy, 2 + puff * 0.65, '#d8d1bf');
    ctx.globalAlpha = 1;
  }
}

function drawButterfly(x, y, color, time, phase) {
  const flap = Math.sin(time * 12 + phase) > 0;
  const wingY = flap ? 0 : 1;
  px(x - 4, y - wingY - 1, 3, 5, OUTLINE);
  px(x + 2, y - wingY - 1, 3, 5, OUTLINE);
  px(x - 3, y - wingY, 2, 3, color);
  px(x + 2, y - wingY, 2, 3, color);
  px(x - 2, y - 1, 2, 2, color);
  px(x + 1, y - 1, 2, 2, color);
  px(x, y, 1, 2, C.inkSoft);
  px(x - 3, y + wingY, 1, 1, C.cream);
  px(x + 3, y + wingY, 1, 1, C.cream);
}

// Meadow flowers are tiny, but no two should read as the same stamped square.
// Each one picks a silhouette from its position, then adds a bent stem, small
// leaves and a two-tone blossom. The taller sizes stay under a dozen pixels.
function drawWildflower(x, y, color, time, scale = 1) {
  const big = scale >= 1.5;
  const tall = scale >= 1.2;
  const stemH = big ? 6 : tall ? 5 : 4;
  const seed = Math.abs(Math.round(x * 73 + y * 131));
  const rand = (n) => {
    const v = Math.sin(seed * 0.017 + n * 12.9898) * 43758.5453;
    return v - Math.floor(v);
  };
  const variant = Math.floor(rand(1) * 5);
  const dir = rand(2) < 0.5 ? -1 : 1;
  const sway = Math.sin(time * 1.8 + x * 0.21 + y * 0.07);
  const lean = sway > 0.55 ? 1 : sway < -0.55 ? -1 : 0;
  const topX = x + lean;
  const topY = y - stemH;
  const petalLight = mix(color, C.cream, 0.42);
  const petalShade = mix(color, '#3d6134', 0.34);

  // A soft anchor shadow and a stem that bends toward the light.
  px(x - 1, y, 2, 1, 'rgba(35, 44, 24, 0.16)');
  px(x, topY + 2, 1, stemH - 2, C.leafDark);
  px(topX, topY, 1, 3, C.leafDark);
  if (lean !== 0) px(x + lean, topY + 2, 1, 1, C.leafDark);
  px(x, y - 2, 1, 1, C.leafLight);

  // Two leaves, one low and one high, with sunlit tips. The hanging bell sits
  // low enough that a high leaf would read as a wing, so it keeps one low leaf.
  const leafY = y - Math.max(2, Math.floor(stemH * 0.45));
  const lowLeafY = variant === 1 ? leafY + 2 : leafY;
  px(x + dir, lowLeafY, 2, 1, C.leafDark);
  px(x + dir * 2, lowLeafY - 1, 1, 1, C.leafLight);
  if (variant !== 1) {
    px(x - dir, leafY - 2, 2, 1, C.leafDark);
    px(x - dir * 2, leafY - 3, 1, 1, C.leafLight);
  }
  if (big) px(x + dir * 2, lowLeafY + 1, 1, 1, C.grassDeep);

  if (variant === 0) {
    // Open daisy: a dark diamond outline with four petals reaching its tips.
    const r = big ? 3 : 2;
    const by = topY - r;
    pixelCircle(topX, by, r, OUTLINE_GREEN);
    pixelCircle(topX, by, r - 1, color);
    px(topX, by - r, 1, 1, petalLight);
    px(topX - r, by, 1, 1, petalLight);
    px(topX + r, by, 1, 1, petalShade);
    px(topX, by + r, 1, 1, petalShade);
    px(topX - 1, by - 1, 1, 1, petalLight);
    px(topX + 1, by + 1, 1, 1, petalShade);
    px(topX, by, 1, 1, C.gold);
    px(topX, by - 1, 1, 1, C.goldLight);
    if (big) {
      px(topX + 1, by, 1, 1, C.gold);
      px(topX, by + 1, 1, 1, C.gold);
    }
  } else if (variant === 1) {
    // Hanging bell: narrow at the stem, flared at the lip, with a clapper.
    const by = topY + 1;
    if (!big) {
      px(topX, by - 2, 1, 1, OUTLINE_GREEN);
      px(topX - 1, by - 1, 3, 1, OUTLINE_GREEN);
      px(topX - 1, by, 3, 1, OUTLINE_GREEN);
      px(topX - 2, by + 1, 5, 1, OUTLINE_GREEN);
      px(topX - 1, by + 2, 3, 1, OUTLINE_GREEN);
      px(topX, by - 1, 1, 1, petalLight);
      px(topX, by, 1, 1, color);
      px(topX - 1, by + 1, 3, 1, color);
      px(topX + 1, by + 1, 1, 1, petalShade);
      px(topX, by + 2, 1, 1, petalShade);
      px(topX, by + 3, 1, 1, C.gold);
    } else {
      px(topX, by - 3, 1, 1, OUTLINE_GREEN);
      px(topX - 1, by - 2, 3, 1, OUTLINE_GREEN);
      px(topX - 1, by - 1, 3, 1, OUTLINE_GREEN);
      px(topX - 2, by, 5, 1, OUTLINE_GREEN);
      px(topX - 2, by + 1, 5, 1, OUTLINE_GREEN);
      px(topX - 1, by + 2, 3, 1, OUTLINE_GREEN);
      px(topX, by - 2, 1, 1, petalLight);
      px(topX, by - 1, 1, 1, color);
      px(topX - 1, by, 3, 1, color);
      px(topX + 1, by, 1, 1, petalShade);
      px(topX - 1, by + 1, 3, 1, petalShade);
      px(topX, by + 2, 1, 1, petalShade);
      px(topX, by + 3, 1, 1, C.gold);
    }
  } else if (variant === 2) {
    // Lavender-like spike: alternating light and shaded florets.
    const top = topY - (big ? 5 : 4);
    if (!big) {
      px(topX, top, 1, 1, petalLight);
      px(topX - 1, top + 1, 2, 1, color);
      px(topX, top + 2, 1, 1, petalShade);
      px(topX - 1, top + 3, 2, 1, color);
      px(topX, top + 4, 1, 1, petalLight);
      px(topX - 1, top + 2, 1, 1, OUTLINE_GREEN);
      px(topX + 1, top + 3, 1, 1, OUTLINE_GREEN);
    } else {
      px(topX, top, 1, 1, petalLight);
      px(topX - 1, top + 1, 3, 1, color);
      px(topX, top + 2, 1, 1, petalShade);
      px(topX - 1, top + 3, 3, 1, color);
      px(topX, top + 4, 1, 1, petalLight);
      px(topX - 1, top + 5, 3, 1, petalShade);
      px(topX - 2, top + 2, 1, 1, OUTLINE_GREEN);
      px(topX + 2, top + 4, 1, 1, OUTLINE_GREEN);
    }
  } else if (variant === 3) {
    // A closed bud, with a sunlit edge and a dark sepal tip.
    const by = topY - 1;
    if (!big) {
      px(topX, by - 2, 1, 1, OUTLINE_GREEN);
      px(topX - 1, by - 1, 3, 1, OUTLINE_GREEN);
      px(topX - 1, by, 3, 2, OUTLINE_GREEN);
      px(topX, by + 2, 1, 1, OUTLINE_GREEN);
      px(topX, by - 1, 1, 1, petalLight);
      px(topX - 1, by, 1, 1, color);
      px(topX + 1, by, 1, 1, petalShade);
      px(topX, by, 1, 2, color);
      px(topX, by + 1, 1, 1, petalShade);
      px(topX, by + 2, 1, 1, C.gold);
    } else {
      px(topX, by - 3, 1, 1, OUTLINE_GREEN);
      px(topX - 1, by - 2, 3, 1, OUTLINE_GREEN);
      px(topX - 2, by - 1, 5, 3, OUTLINE_GREEN);
      px(topX - 1, by + 2, 3, 1, OUTLINE_GREEN);
      px(topX, by + 3, 1, 1, OUTLINE_GREEN);
      px(topX - 1, by - 2, 3, 1, petalLight);
      px(topX - 2, by - 1, 1, 2, petalLight);
      px(topX + 2, by - 1, 1, 2, petalShade);
      px(topX - 1, by - 1, 3, 4, color);
      px(topX - 1, by + 1, 3, 2, petalShade);
      px(topX, by - 1, 1, 1, petalLight);
    }
  } else {
    // An open poppy cup with a dark centre.
    const by = topY;
    if (!big) {
      px(topX - 2, by - 2, 5, 1, OUTLINE_GREEN);
      px(topX - 1, by - 2, 1, 1, petalLight);
      px(topX + 1, by - 2, 1, 1, petalLight);
      px(topX - 2, by - 1, 5, 1, OUTLINE_GREEN);
      px(topX - 1, by - 1, 3, 1, petalLight);
      px(topX, by - 1, 1, 1, C.gold);
      px(topX - 2, by, 5, 1, OUTLINE_GREEN);
      px(topX - 1, by, 3, 1, color);
      px(topX + 1, by, 1, 1, petalShade);
      px(topX - 1, by + 1, 3, 1, OUTLINE_GREEN);
      px(topX, by, 1, 1, OUTLINE_GREEN);
      px(topX, by + 1, 1, 1, petalShade);
    } else {
      px(topX - 3, by - 2, 7, 1, OUTLINE_GREEN);
      px(topX - 2, by - 2, 1, 1, petalLight);
      px(topX, by - 2, 1, 1, petalLight);
      px(topX + 2, by - 2, 1, 1, petalLight);
      px(topX - 3, by - 1, 7, 1, OUTLINE_GREEN);
      px(topX - 2, by - 1, 5, 1, petalLight);
      px(topX, by - 1, 1, 1, C.gold);
      px(topX - 3, by, 7, 1, OUTLINE_GREEN);
      px(topX - 2, by, 5, 1, color);
      px(topX + 2, by, 1, 1, petalShade);
      px(topX - 2, by + 1, 5, 1, OUTLINE_GREEN);
      px(topX - 1, by + 1, 3, 1, color);
      px(topX + 1, by + 1, 1, 1, petalShade);
      px(topX - 1, by + 2, 3, 1, OUTLINE_GREEN);
      px(topX, by + 2, 1, 1, petalShade);
      px(topX, by, 1, 1, OUTLINE_GREEN);
    }
  }
}

// A little library of irregular stones. Every stone picks its own silhouette,
// tint and flecks from its position, so the walk reads as a natural scatter
// of cobbles, flags and pebbles instead of a row of rectangles.
function drawPathStone(x, y, s, shade = false, variant = 0) {
  const seed = Math.abs(Math.round(x * 73 + y * 131 + variant * 977));  const hash = (n) => {
    const v = Math.sin(seed * 0.017 + n * 12.9898) * 43758.5453;
    return v - Math.floor(v);
  };
  const tint = STONE_TINTS[(seed >> 2) % STONE_TINTS.length];
  const kind = (variant + ((seed >> 4) % 4)) % 6;
  const base = shade ? tint[2] : tint[0];
  const light = tint[1];
  const dark = tint[2];

  let rx = 5;
  let ry = 2;
  if (kind === 1) { rx = 3; ry = 3; }
  else if (kind === 2) { rx = 7; ry = 2; }
  else if (kind === 3) { rx = 4; ry = 2; }
  else if (kind === 5) { rx = 4; ry = 3; }

  let painted;
  if (kind === 2) {
    // Flat flagstone with clipped corners.
    const widths = [3, 5, 7, 7, 5, 3];
    painted = widths.map((w, i) => [i - 2, w + Math.round((hash(i + 5) - 0.5) * 1.2)]);
  } else if (kind === 4) {
    // Angular wedge, wider on one flank.
    const widths = [2, 4, 6, 5, 3];
    painted = widths.map((w, i) => [i - 2, w]);
  } else {
    painted = [];
    for (let dy = -ry; dy <= ry; dy++) {
      const span = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.001))));
      const jitter = Math.round((hash(dy + 9) - 0.5) * 1.6);
      painted.push([dy, Math.max(1, span + jitter)]);
    }
  }

  const halfW = Math.max(...painted.map((row) => row[1]));
  const cx = x + Math.round(halfW * 0.5);
  const cy = y + 2;
  const minDy = painted[0][0];
  const maxDy = painted[painted.length - 1][0];

  px(cx - halfW, cy + maxDy + 2, halfW * 2, 1, 'rgba(42, 36, 24, 0.16)');
  for (const [dy, w] of painted) px(cx - w - 1, cy + dy, w * 2 + 2, 1, OUTLINE);
  for (const [dy, w] of painted) {
    const t = (dy - minDy) / Math.max(1, maxDy - minDy);
    px(cx - w, cy + dy, w * 2, 1, t < 0.33 ? light : t > 0.66 ? dark : base);
  }

  // Crisp top light, low shadow and a few mineral flecks.
  px(cx - Math.max(1, halfW - 2), cy + minDy + 1, Math.max(2, halfW), 1, light);
  px(cx - Math.max(1, halfW - 1), cy + maxDy - 1, Math.max(2, halfW), 1, dark);
  for (let i = 0; i < 3; i++) {
    const fx = cx + Math.round((hash(i + 31) - 0.5) * halfW * 1.2);
    const fy = cy + Math.round((hash(i + 47) - 0.5) * (maxDy - minDy) * 0.7);
    px(fx, fy, 1, 1, hash(i + 63) > 0.5 ? light : dark);
  }
  if (hash(77) > 0.7) px(cx - halfW + 1, cy + maxDy - 1, 2, 1, '#71894f');
  if (hash(91) > 0.66) {
    px(cx - halfW - 2, cy + maxDy, 1, 2, C.grassDark);
    px(cx - halfW - 3, cy + maxDy - 1, 1, 1, C.grass);
  }

  if (kind === 3) {
    // A little pebble huddles against the main stone.
    const ox = cx + halfW + 2;
    const oy = cy + 1;
    for (let dy = -1; dy <= 1; dy++) {
      const w = dy === 0 ? 2 : 1;
      px(ox - w - 1, oy + dy, w * 2 + 2, 1, OUTLINE);
    }
    px(ox - 1, oy - 1, 2, 1, light);
    px(ox - 1, oy, 2, 1, base);
    px(ox - 1, oy + 1, 2, 1, dark);
  } else if (kind === 5) {
    // A hairline crack splits the round stone.
    px(cx + 1, cy - 1, 1, 2, dark);
    px(cx + 2, cy + 1, 1, 2, dark);
    px(cx + 3, cy + 3, 1, 1, dark);
  } else if (kind === 0 && hash(103) > 0.6) {
    // A chip of stone just off the edge.
    px(cx + halfW + 2, cy + maxDy, 2, 1, OUTLINE);
    px(cx + halfW + 2, cy + maxDy - 1, 1, 1, light);
  }
}

// Companion stones and jitter keep it from reading as one straight line.
const pathStones = (() => {
  const rng = mulberry32(7412);
  const spine = PATH_SPINE;
  const stones = [];
  for (let i = 0; i < spine.length; i++) {
    const [sx, sy] = spine[i];
    stones.push([
      Math.round(sx + (rng() - 0.5) * 5),
      Math.round(sy + (rng() - 0.5) * 3),
      1,
      rng() < 0.5,
      i % 4 === 1 ? 2 : i % 4 === 3 ? 1 : 0,
    ]);
    if (i > 1 && i < spine.length - 3 && rng() < 0.4) {
      stones.push([
        Math.round(sx + 8 + rng() * 8),
        Math.round(sy + 4 + rng() * 4),
        1,
        rng() < 0.5,
        rng() < 0.5 ? 1 : 0,
      ]);
    }
  }
  // A few loose stones drifted to either side of the walk.
  for (const [dx, dy] of PATH_EXTRAS) {
    const anchor = spine[4 + Math.floor(rng() * 6)];
    stones.push([anchor[0] + dx, anchor[1] + dy, 1, rng() < 0.5, 1]);
  }
  return stones;
})();

