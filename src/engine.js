'use strict';

// ============================================================================
// Canvas, bitmap font, colour helpers and pixel drawing primitives.
// ============================================================================


const canvas = document.getElementById('game');
let ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;


// ------------------------------------------------------------
// Tiny bitmap font. Every character is a 5x7 pixel grid.
// ------------------------------------------------------------


function textWidth(text, scale = 1, tracking = 1) {
  const s = String(text).toUpperCase();
  if (!s.length) return 0;
  return s.length * (5 + tracking) * scale - tracking * scale;
}

function drawGlyphLine(ch, x, y, scale, color) {
  const glyph = GLYPHS[ch] || GLYPHS['?'];
  ctx.fillStyle = color;
  for (let row = 0; row < 7; row++) {
    const line = glyph[row];
    let runStart = -1;
    for (let col = 0; col <= 5; col++) {
      const on = col < 5 && line[col] === '1';
      if (on && runStart === -1) runStart = col;
      if (!on && runStart !== -1) {
        ctx.fillRect(x + runStart * scale, y + row * scale, (col - runStart) * scale, scale);
        runStart = -1;
      }
    }
  }
}

function drawText(text, x, y, scale = 1, color = C.cream, opts = {}) {
  const s = String(text).toUpperCase();
  const tracking = opts.tracking === undefined ? 1 : opts.tracking;
  const width = textWidth(s, scale, tracking);
  let dx = Math.round(x);
  if (opts.align === 'center') dx = Math.round(x - width / 2);
  if (opts.align === 'right') dx = Math.round(x - width);
  const dy = Math.round(y);
  if (opts.outline) {
    const o = opts.outline;
    drawTextRaw(s, dx - scale, dy, scale, tracking, o);
    drawTextRaw(s, dx + scale, dy, scale, tracking, o);
    drawTextRaw(s, dx, dy - scale, scale, tracking, o);
    drawTextRaw(s, dx, dy + scale, scale, tracking, o);
  }
  if (opts.shadow) {
    const sy = opts.shadowY === undefined ? scale : opts.shadowY;
    drawTextRaw(s, dx + scale, dy + sy, scale, tracking, opts.shadow);
  }
  drawTextRaw(s, dx, dy, scale, tracking, color);
  return width;
}

function drawTextRaw(s, x, y, scale, tracking, color) {
  const step = (5 + tracking) * scale;
  for (let i = 0; i < s.length; i++) {
    drawGlyphLine(s[i], x + i * step, y, scale, color);
  }
}

// ------------------------------------------------------------
// Color and drawing helpers.
// ------------------------------------------------------------
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function mix(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const r = Math.round(ca.r + (cb.r - ca.r) * t);
  const g = Math.round(ca.g + (cb.g - ca.g) * t);
  const bl = Math.round(ca.b + (cb.b - ca.b) * t);
  return `rgb(${r},${g},${bl})`;
}

function rgba(hex, alpha) {
  const c = hexToRgb(hex);
  return `rgba(${c.r},${c.g},${c.b},${alpha})`;
}

function px(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function pixelCircle(cx, cy, radius, color) {
  ctx.fillStyle = color;
  const r = Math.round(radius);
  for (let y = -r; y <= r; y++) {
    const span = Math.floor(Math.sqrt(r * r - y * y));
    if (span >= 0) ctx.fillRect(Math.round(cx - span), Math.round(cy + y), span * 2 + 1, 1);
  }
}

function pixelEllipse(cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  const r = Math.max(1, Math.round(ry));
  const sx = Math.round(rx);
  for (let y = -r; y <= r; y++) {
    const span = Math.floor(sx * Math.sqrt(Math.max(0, 1 - (y * y) / (r * r))));
    if (span >= 0) ctx.fillRect(Math.round(cx - span), Math.round(cy + y), span * 2 + 1, 1);
  }
}

function dither(x, y, w, h, color, step = 2, offset = 0) {
  ctx.fillStyle = color;
  for (let yy = 0; yy < h; yy += step) {
    for (let xx = (yy / step + offset) % 2 === 0 ? 0 : step; xx < w; xx += step * 2) {
      ctx.fillRect(Math.round(x + xx), Math.round(y + yy), 1, 1);
    }
  }
}

function outlineBox(x, y, w, h, border = C.ink, inset = 1) {
  px(x, y, w, inset, border);
  px(x, y + h - inset, w, inset, border);
  px(x, y, inset, h, border);
  px(x + w - inset, y, inset, h, border);
}

function pointInRect(pxx, pyy, r) {
  return pxx >= r.x && pxx <= r.x + r.w && pyy >= r.y && pyy <= r.y + r.h;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const staticRng = mulberry32(923741);

function toGameCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * W,
    y: ((e.clientY - rect.top) / rect.height) * H,
  };
}

function resizeCanvas() {
  // Strictly horizontal on every device: the internal canvas is always in
  // landscape (360px tall; on ultrawide windows it grows sideways so the
  // meadow extends instead of letterboxing). Portrait windows fit the
  // 16:9 canvas by width, and touch devices in portrait get the rotate
  // prompt. In true fullscreen on a 16:9 display this fills the screen
  // exactly with correct proportions and no distortion.
  const viewAspect = window.innerWidth / Math.max(1, window.innerHeight);
  H = 360;
  W = viewAspect > 16 / 9 ? Math.min(960, Math.round(H * viewAspect)) : 640;
  TRAY_Y = 290;
  canvas.width = W;
  canvas.height = H;
  ctx.imageSmoothingEnabled = false;
  if (typeof clampCamera === 'function') clampCamera();
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
  if (typeof HOTBAR_LAYOUT !== 'undefined') HOTBAR_LAYOUT.y = TRAY_Y + 10;
  if (typeof INVENTORY_LAYOUT !== 'undefined') {
    // Keep the inventory slot grid centered with its panel (see screens.js).
    INVENTORY_LAYOUT.x = Math.round((W - 500) / 2) + 26;
    INVENTORY_LAYOUT.y = Math.round((H - 232) / 2) + 62;
  }
}

let autoFullscreenTried = false;

function requestAutoFullscreen() {
  if (autoFullscreenTried || document.fullscreenElement) return;
  if (!document.documentElement.requestFullscreen) return;
  autoFullscreenTried = true;
  const p = document.documentElement.requestFullscreen();
  if (p && p.catch) p.catch(() => {});
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    const p = document.documentElement.requestFullscreen ? document.documentElement.requestFullscreen() : null;
    if (p && p.catch) p.catch(() => showToast(WORDS.toasts.fullscreenUnavailable, 2.2));
  } else if (document.exitFullscreen) {
    document.exitFullscreen();
  }
}

