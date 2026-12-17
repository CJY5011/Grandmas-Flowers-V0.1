'use strict';

// ============================================================================
// Input wiring, resize handling, the frame loop and boot.
// ============================================================================


let pan = null;
let sliderDrag = null;
let shopDrag = null;

function sliderRatioAt(slider, x) {
  return clamp((x - slider.trackX) / slider.trackW, 0, 1);
}

// Press-and-pull exploration: grabbing the meadow (not the well or any
// UI) and pulling pans the camera over the wider world to the east and
// south. A still press falls through to a normal click on release, so
// beds and trees keep their clicks and only dragged presses pan.
function canStartPan(x, y) {
  if (state.scene !== 'playing' || !state.game || state.overlay) return false;
  if (y < HUD_H || y > TRAY_Y) return false;
  if (ui.some((b) => !b.blocker && pointInRect(x, y, b))) return false;
  if (pointInRect(x + camera.x, y + camera.y, WELL)) return false;
  return true;
}

canvas.addEventListener('pointermove', (e) => {
  const p = toGameCoords(e);
  mouse.x = p.x;
  mouse.y = p.y;
  mouse.inside = true;
  if (drag) {
    if (Math.abs(p.x - drag.startX) > 3 || Math.abs(p.y - drag.startY) > 3) drag.moved = true;
  }
  if (pan) {
    if (!pan.active && (Math.abs(p.x - pan.startX) > 4 || Math.abs(p.y - pan.startY) > 4)) pan.active = true;
    if (pan.active) {
      // Pull the world with the pointer; clampCamera stops at the east
      // and south edges of the world (and never scrolls back past 0,0).
      camera.x = pan.camX + (pan.startX - p.x);
      camera.y = pan.camY + (pan.startY - p.y);
      clampCamera();
    }
  }
  if (sliderDrag) sliderDrag.set(sliderRatioAt(sliderDrag, p.x));
  if (shopDrag) {
    if (!shopDrag.active && Math.abs(p.y - shopDrag.startY) > 4) shopDrag.active = true;
    if (shopDrag.active) {
      shopScroll = clamp(shopDrag.startScroll + (shopDrag.startY - p.y), 0, shopMaxScroll());
    }
  }
});

canvas.addEventListener('pointerleave', () => {
  mouse.inside = false;
  wellHeld = false;
  pan = null;
  sliderDrag = null;
  shopDrag = null;
});

canvas.addEventListener('pointerenter', () => {
  mouse.inside = true;
});

function startDrag(itemId, from, fromSlot, x, y) {
  drag = { itemId, from, fromSlot, startX: x, startY: y, moved: false };
}

function finishDrag(x, y) {
  if (!drag) return;
  const finished = drag;
  drag = null;
  if (state.scene !== 'playing' || !state.game) return;
  if (state.overlay && state.overlay !== 'inventory') return;
  if (!finished.moved) {
    if (finished.from === 'inventory') showToast(WORDS.toasts.dragToHotbar, 2.4);
    return;
  }
  const slot = hotbarAt(x, y);
  if (slot < 0) return;
  if (finished.from === 'inventory') {
    if (setHotbarItem(state.game, slot, finished.itemId)) {
      const def = itemDef(finished.itemId);
      showToast(WORDS.toasts.itemToHotbar(def ? def.name : 'ITEM', slot + 1), 2.0);
      saveGameState();
    }
  } else if (moveHotbarItem(state.game, finished.fromSlot, slot)) {
    saveGameState();
  }
}

function handleMouseDown(x, y) {
  if (drag) drag = null;
  const game = state.game;
  if (game) grannyPlayerActive(game);
  // Pressing (and holding) the well refills the water meter.
  if (state.scene === 'playing' && game && !state.overlay && pointInRect(x + camera.x, y + camera.y, WELL)) {
    wellHeld = true;
    waterDropTimer = 0;
    if (waterAmount(game) >= WATER.max) {
      // Full meter: the well stays silent and dry — just say FULL.
      game.floaters.push({ text: WORDS.hud.full, x: WELL.x + WELL.w / 2, y: WELL.y - 8, life: 1.2, max: 1.2, color: C.waterLight });
    } else {
      // Start the windlass synchronously inside the press gesture so
      // strict autoplay policies accept it, with an instant splash.
      playWaterSound();
      for (let i = 0; i < 5; i++) {
        addAmbientParticle({
          type: 'drop',
          x: WELL.x + WELL.w / 2 + (Math.random() - 0.5) * 8,
          y: WELL.y + 34,
          vx: (Math.random() - 0.5) * 10, vy: 14,
          gravity: 70, drag: 0.3, life: 0.5, max: 0.5, size: 1,
          color: '#bfe3f5',
        });
      }
    }
    return;
  }
  const canDrag = state.scene === 'playing' && game && (!state.overlay || state.overlay === 'inventory');
  if (canDrag) {
    if (state.overlay === 'inventory') {
      const hit = inventoryItemAt(game, x, y);
      if (hit) {
        startDrag(hit.id, 'inventory', -1, x, y);
        return;
      }
    }
    const slot = hotbarAt(x, y);
    if (slot >= 0) {
      const id = hotbarItem(game, slot);
      if (id) {
        selectHotbarSlot(slot);
        startDrag(id, 'hotbar', slot, x, y);
        return;
      }
    }
  }
  handleClick(x, y);
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  const p = toGameCoords(e);
  const slider = volumeSliders.find((s) => pointInRect(p.x, p.y, s));
  if (slider) {
    sliderDrag = slider;
    slider.set(sliderRatioAt(slider, p.x));
    return;
  }
  // Shop scrolling: press-and-pull on the card area (but not on a card
  // button) drags the list; a still press falls through to a click.
  if (state.overlay === 'shop' && p.y >= 68 && p.y <= 322
    && !ui.some((b) => b.action && !b.blocker && pointInRect(p.x, p.y, b))) {
    shopDrag = { startX: p.x, startY: p.y, startScroll: shopScroll, active: false };
    return;
  }
  if (canStartPan(p.x, p.y)) {
    pan = { startX: p.x, startY: p.y, camX: camera.x, camY: camera.y, active: false };
    return;
  }
  handleMouseDown(p.x, p.y);
});

window.addEventListener('pointerup', (e) => {
  if (e.button !== 0) return;
  const p = toGameCoords(e);
  if (shopDrag) {
    const wasShopDrag = shopDrag;
    shopDrag = null;
    if (wasShopDrag.active) return;
    if (state.overlay === 'shop') handleMouseDown(wasShopDrag.startX, wasShopDrag.startY);
    return;
  }
  if (sliderDrag) { sliderDrag = null; return; }
  if (pan) {
    const wasPan = pan;
    pan = null;
    if (wasPan.active) return;
    handleMouseDown(wasPan.startX, wasPan.startY);
    return;
  }
  if (wellHeld) {
    wellHeld = false;
    saveGameState();
  }
  finishDrag(p.x, p.y);
});

window.addEventListener('pointercancel', () => {
  pan = null;
  sliderDrag = null;
  shopDrag = null;
  wellHeld = false;
});

// Mouse wheel scrolls the seed shop list.
canvas.addEventListener('wheel', (e) => {
  if (state.overlay !== 'shop') return;
  e.preventDefault();
  shopScroll = clamp(shopScroll + Math.sign(e.deltaY) * 44, 0, shopMaxScroll());
}, { passive: false });

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  keys[key] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(key)) e.preventDefault();

  if (key === 'f') {
    toggleFullscreen();
    return;
  }
  if (key === 'escape') { drag = null; pan = null; }

  if (state.scene === 'menu') {
    if (state.overlay === 'help') {
      if (key === 'escape' || key === 'h') closeHelp();
      return;
    }
    if (!languageChosen) return; // first-run: pick a language before starting
    if (key === 'enter') {
      if (state.menuHasGame) resumeFarm();
      else newGame();
    }
    if (key === 'h') openHelp('menu');
    return;
  }

  if (state.overlay) {
    if (key === 'escape') {
      if (state.overlay === 'settings' && state.settingsPage === 'clear') {
        state.settingsPage = 'sound';
      } else if (state.overlay === 'settings' && state.settingsPage === 'sound') {
        state.settingsPage = 'main';
      } else if (state.overlay === 'help' && state.helpBack === 'settings') {
        state.overlay = 'settings';
      } else {
        state.overlay = null;
      }
    } else if (key === 'b' && state.overlay === 'shop') {
      state.overlay = null;
    } else if (key === 'b' && state.overlay === 'inventory') {
      drag = null;
      state.overlay = 'shop';
    } else if (key === 'i' && state.overlay === 'inventory') {
      drag = null;
      state.overlay = null;
    } else if (key === 'i' && state.overlay === 'shop') {
      state.overlay = 'inventory';
    } else if (key === 'h' && state.overlay === 'help') {
      if (state.helpBack === 'settings') state.overlay = 'settings';
      else state.overlay = null;
    } else if (state.overlay === 'shop' && (key === 'arrowdown' || key === 'arrowup')) {
      shopScroll = clamp(shopScroll + (key === 'arrowdown' ? 44 : -44), 0, shopMaxScroll());
    }
    return;
  }

  if (key === 'escape') {
    state.settingsPage = 'main';
    state.overlay = 'settings';
  } else if (key === 'i') {
    state.overlay = 'inventory';
  } else if (key === 'b') {
    state.overlay = 'shop';
  } else if (key === 'h') {
    openHelp('playing');
  } else if (key >= '1' && key <= '6') {
    selectHotbarSlot(Number(key) - 1);
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
});

window.addEventListener('blur', () => {
  if (state.scene === 'playing' && !state.overlay) {
    state.settingsPage = 'main';
    state.overlay = 'settings';
  }
  saveGameState();
});

window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', () => setTimeout(resizeCanvas, 60));
document.addEventListener('fullscreenchange', () => {
  document.body.classList.toggle('is-fullscreen', !!document.fullscreenElement);
  resizeCanvas();
});


let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

loadSavedGame();
startAutoSave();
resizeCanvas();
requestAnimationFrame(frame);
