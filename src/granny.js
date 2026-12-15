'use strict';

// ============================================================================
// GRANNY
// Grandma visits only when something needs attention or is worth celebrating.
// She pops up from behind the hotbar dock on the left side of the farm, with
// the dock's top edge cutting off her lower body (see the placement reference).
// Her transparent portrait lives in assets/granny/grandma.png.
// ============================================================================

const GRANNY_EXPRESSIONS = ['happy', 'sad', 'cheerful'];
const grannyImage = new Image();
grannyImage.src = 'assets/granny/grandma.png';
// Kept for compatibility with older debugging snippets.
const grannyImages = { happy: grannyImage, sad: grannyImage, cheerful: grannyImage };

let grannyPopup = null;
let grannyQueue = [];
let grannyQueueDelay = 0;

function grannyTimestamp(value) {
  const time = Number(value);
  return Number.isFinite(time) ? Math.max(0, time) : 0;
}

function makeGrannyState(source = {}) {
  const discovered = Array.isArray(source.discovered)
    ? source.discovered.filter((id, index, list) => SPECIES[id] && list.indexOf(id) === index)
    : [];
  return {
    discovered,
    lastEventAt: grannyTimestamp(source.lastEventAt),
    lastStuckAt: grannyTimestamp(source.lastStuckAt),
    idleSeconds: 0,
    stuckClicks: 0,
    stuckWindowAt: 0,
  };
}

function grannyPlayerActive(game) {
  if (game && game.granny) game.granny.idleSeconds = 0;
}

function grannyIsVisiting() {
  return !!grannyPopup;
}

function showGranny(expression, text, opts = {}) {
  if (!GRANNY_EXPRESSIONS.includes(expression) || !text) return false;
  // Asleep 21:00-07:00: no visits at all, even forced/queued ones.
  if (isSleepHour(localHourAt(Date.now()))) return false;
  const game = state.game;
  const now = Date.now();
  if (!opts.force && game && game.granny
    && now - (game.granny.lastEventAt || 0) < GRANNY.eventCooldownSeconds * 1000) {
    return false;
  }

  const visit = {
    expression,
    text: String(text),
    duration: opts.duration || GRANNY.popupSeconds,
  };
  if (grannyPopup) {
    if (!opts.queue) return false;
    grannyQueue.push(visit);
    return true;
  }

  grannyPopup = { ...visit, age: 0 };
  if (game && game.granny) game.granny.lastEventAt = now;
  return true;
}

function startQueuedGranny() {
  if (!grannyQueue.length) return;
  const visit = grannyQueue.shift();
  grannyPopup = { ...visit, age: 0 };
  if (state.game && state.game.granny) state.game.granny.lastEventAt = Date.now();
}

function updateGranny(dt) {
  if (state.scene !== 'playing') {
    grannyPopup = null;
    grannyQueue = [];
    grannyQueueDelay = 0;
    return;
  }

  // Bedtime: dismiss any visit and drop queued ones so nothing pops
  // up again until 07:00.
  if (isSleepHour(localHourAt(Date.now()))) {
    grannyPopup = null;
    grannyQueue = [];
    grannyQueueDelay = 0;
    return;
  }

  if (!grannyPopup) {
    if (grannyQueue.length && !state.overlay) {
      grannyQueueDelay -= dt;
      if (grannyQueueDelay <= 0) startQueuedGranny();
    }
    return;
  }

  // Any overlay (shop, inventory, help, settings) covers her spot behind the
  // hotbar, so hold the visit on screen until it closes.
  if (state.overlay) return;

  grannyPopup.age += dt;
  if (grannyPopup.age >= grannyPopup.duration) {
    grannyPopup = null;
    grannyQueueDelay = 0.7;
  }
}

// A thirsty plant asks for help once. Watering clears the timer, and each
// plant can only cause one sad visit.
function updateGrannyMoments(game, dt) {
  if (!game || !game.granny) return;
  if (isSleepHour(localHourAt(Date.now()))) return; // she is asleep; timers wait for morning
  const granny = game.granny;

  for (let i = 0; i < game.plots.length; i++) {
    const plant = game.plots[i].plant;
    if (!plant || plant.ready) continue;
    if (plant.watered) {
      plant.thirst = 0;
      continue;
    }
    plant.thirst = Math.min(9999, (Number(plant.thirst) || 0) + dt);
    if (plant.thirst < GRANNY.thirstSeconds || plant.warned) continue;
    if (showGranny('sad', WORDS.granny.thirsty(SPECIES[plant.type].name))) {
      plant.warned = true;
      break;
    }
  }

  granny.idleSeconds = (Number(granny.idleSeconds) || 0) + dt;
  if (granny.idleSeconds < GRANNY.idleSeconds) return;
  const now = Date.now();
  if (now - (granny.lastStuckAt || 0) < GRANNY.stuckCooldownSeconds * 1000) return;

  const hint = grannyStuckHint(game, 'idle');
  if (!hint) return;
  if (showGranny('happy', hint)) {
    granny.lastStuckAt = now;
    granny.idleSeconds = 0;
  }
}

function grannyStuckHint(game, reason) {
  if (!game) return null;
  const seeds = ITEM_ORDER.filter((id) => {
    const def = itemDef(id);
    return def && def.kind === 'seed' && inventoryCount(game, id) > 0;
  });
  const anyPlants = game.plots.some((plot) => !!plot.plant);
  const readyBlooms = game.plots.some((plot) => plot.plant && plot.plant.ready);

  if (reason === 'hotbar') return WORDS.granny.stuckHotbar;
  if (reason === 'shop') return WORDS.granny.stuckShop;
  if (readyBlooms) return WORDS.granny.readyBlooms;
  if (seeds.length > 0 && !selectedHotbarItem(game)) return WORDS.granny.stuckHotbar;
  if (!anyPlants) {
    return game.coins >= SPECIES.daisy.cost ? WORDS.granny.stuckShop : WORDS.granny.stuckRescue;
  }
  return null;
}

// Two empty-handed clicks close together are a clear sign that the player
// needs a pointer, not another toast.
function grannyStuckAttempt(game, reason) {
  if (!game || !game.granny) return false;
  const granny = game.granny;
  const now = Date.now();
  if (now - (granny.stuckWindowAt || 0) > GRANNY.stuckWindowSeconds * 1000) {
    granny.stuckWindowAt = now;
    granny.stuckClicks = 0;
  }
  granny.stuckClicks = (Number(granny.stuckClicks) || 0) + 1;
  if (granny.stuckClicks < GRANNY.stuckClicks) return false;
  if (now - (granny.lastStuckAt || 0) < GRANNY.stuckCooldownSeconds * 1000) return false;

  const hint = grannyStuckHint(game, reason);
  if (!hint || !showGranny('happy', hint)) return false;
  granny.stuckClicks = 0;
  granny.lastStuckAt = now;
  granny.idleSeconds = 0;
  return true;
}

// The first bloom of every species the player planted is a small milestone.
// Starter flowers and old saved plants stay quiet, so a new farm is not buried
// under celebrations before the player has done anything. Each species is
// recorded in the save and celebrated once; later blooms stay quiet.
function noteGrannyBloom(game, plant) {
  if (!game || !game.granny || !plant || !plant.playerPlanted) return false;
  const type = plant.type;
  if (!SPECIES[type]) return false;
  const granny = game.granny;
  if (!Array.isArray(granny.discovered)) granny.discovered = [];
  if (granny.discovered.includes(type)) return false;
  granny.discovered.push(type);

  const allBlooms = SEED_ORDER.every((id) => granny.discovered.includes(id));
  const text = allBlooms
    ? WORDS.granny.allBlooms
    : WORDS.granny.firstBloom(SPECIES[type].name);
  showGranny('cheerful', text, { force: true, queue: true, duration: 9.0 });
  saveGameState();
  return true;
}

function wrapGrannyText(text, maxWidth) {
  // Tokenize by words, but every Chinese character is its own token:
  // Chinese text has no spaces to break on.
  const s = String(text).toUpperCase();
  const tokens = [];
  let cur = '';
  const flush = () => { if (cur) { tokens.push(cur); cur = ''; } };
  for (const ch of s) {
    if (isCjkChar(ch)) { flush(); tokens.push(ch); }
    else if (/\s/.test(ch)) flush();
    else cur += ch;
  }
  flush();
  const lines = [];
  let line = '';
  for (const token of tokens) {
    const needsSpace = line && !isCjkChar(token) && !isCjkChar(line[line.length - 1]);
    const candidate = line ? line + (needsSpace ? ' ' : '') + token : token;
    if (!line || textWidth(candidate, 1) <= maxWidth) {
      line = candidate;
    } else {
      lines.push(line);
      line = token;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function grannyImageRect() {
  const naturalW = grannyImage.naturalWidth || 873;
  const naturalH = grannyImage.naturalHeight || 855;
  const h = Math.max(1, Math.round(GRANNY.portraitHeight || 91));
  const w = Math.max(1, Math.round((naturalW * h) / naturalH));
  // Exact placement from the reference picture: she sits on top of the hotbar
  // information menu on the left, with the dock's top edge cutting off her
  // lower body (she is drawn before the dock, her bottom on TRAY_Y). In the
  // picture her width is about half the info panel's width and her left edge
  // sits about a third of the way across the panel, which at this height
  // (91px) reproduces those proportions in game pixels.
  const panel = HOTBAR_INFO_PANEL;
  const x = panel.x + Math.round(panel.w * 0.32);
  return {
    x,
    y: TRAY_Y - h,
    w,
    h,
    // Face centre inside the cropped portrait, used for the bubble tail.
    headCenterX: x + Math.round(w * 0.44),
  };
}

function drawGrannyPopup() {
  if (!grannyPopup || state.scene !== 'playing') return;
  if (state.overlay) return;

  const visit = grannyPopup;
  const fadeIn = clamp(visit.age / 0.22, 0, 1);
  const fadeOut = clamp((visit.duration - visit.age) / 0.45, 0, 1);
  const alpha = Math.min(fadeIn, fadeOut);
  if (alpha <= 0) return;

  const rect = grannyImageRect();
  // She rises from behind the dock: early on she sits lower, so the hotbar
  // (drawn after her) hides her lower body, then she settles flush on TRAY_Y.
  const risePx = Math.round((1 - smoothstep(0, 0.35, visit.age)) * rect.h * 0.25);
  const drawX = rect.x;
  const drawY = rect.y + risePx;
  const lines = wrapGrannyText(visit.text, 148);
  const bubbleW = 168;
  // Tight leading keeps the bubble small: 7px glyphs on an 8px pitch is the
  // game's smallest crisp text size, with the same readable letter shapes.
  // Chinese glyphs are a touch taller, so they get an 11px pitch.
  const leading = currentLanguage === 'zh' ? 11 : 8;
  const bubbleH = 20 + (lines.length - 1) * leading;
  // Keep the whole bubble left of the farm fence so her words never cover
  // the plots: it hugs the left edge, above her head at the hotbar's left.
  const bubbleX = clamp(
    Math.round(rect.x + (rect.w - bubbleW) / 2),
    6,
    Math.max(6, FARM.x - bubbleW - 4),
  );
  const bubbleY = clamp(rect.y - bubbleH - 8, HUD_H + 8, TRAY_Y - 100);
  const label = WORDS.granny.name;
  const labelW = textWidth(label, 1) + 12;

  ctx.globalAlpha = alpha;

  if (grannyImage.complete && grannyImage.naturalWidth) {
    ctx.drawImage(grannyImage, drawX, drawY, rect.w, rect.h);
  }

  drawPaperPanel(bubbleX, bubbleY, bubbleW, bubbleH, { outline: OUTLINE, noRule: true });

  // Name tab tucked into the top edge of the speech bubble.
  px(bubbleX + 8, bubbleY - 6, labelW, 13, OUTLINE);
  px(bubbleX + 9, bubbleY - 5, labelW - 2, 11, '#5c412c');
  drawText(label, bubbleX + 8 + labelW / 2, bubbleY - 4, 1, C.goldLight, {
    align: 'center', shadow: '#2a1c13',
  });

  for (let i = 0; i < lines.length; i++) {
    drawText(lines[i], bubbleX + 10, bubbleY + 8 + i * leading, 1, C.inkSoft);
  }

  // Small stepped tail pointing down toward her head.
  const tailX = clamp(rect.headCenterX, bubbleX + 12, bubbleX + 156);
  const tailY = bubbleY + bubbleH;
  px(tailX - 6, tailY, 12, 2, OUTLINE);
  px(tailX - 4, tailY + 2, 8, 2, OUTLINE);
  px(tailX - 1, tailY + 4, 3, 2, OUTLINE);
  px(tailX - 4, tailY, 8, 1, C.cream2);
  px(tailX - 3, tailY + 1, 6, 1, C.cream2);
  px(tailX - 2, tailY + 2, 4, 1, C.cream2);
  px(tailX - 1, tailY + 3, 2, 1, C.cream2);

  ctx.globalAlpha = 1;
}
