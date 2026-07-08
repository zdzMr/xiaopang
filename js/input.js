// ============ 输入处理 ============
const { LEVELS } = require('./data');
const { SharedState } = require('./state');
const { SAFE_AREA } = require('./consts');
const { UI } = require('./ui-draw');

let renderer = null;
let gameCore = null;

function initInput(r, gc) {
  renderer = r; gameCore = gc;
}

function bottomBarY() { return renderer.winH - UI.BOTTOM_BAR_H; }

function onTouchStart(e) {
  const t = e.touches[0];
  SharedState._tx = t.clientX;
  SharedState._ty = t.clientY;
  SharedState._tt = Date.now();
  updateHoverCell(t.clientX, t.clientY);
}

function onTouchMove(e) {
  const t = e.touches[0];
  updateHoverCell(t.clientX, t.clientY);
}

function updateHoverCell(x, y) {
  if (SharedState.currentScreen !== 'game' || !SharedState.selectedTowerType) return;
  const cs = renderer.getCellSize();
  const go = renderer.getGridOffset();
  if (x >= go.x && x < go.x + cs * 9 && y >= go.y && y < go.y + cs * 9) {
    const col = Math.floor((x - go.x) / cs);
    const row = Math.floor((y - go.y) / cs);
    SharedState._hoverCell = { row, col };
  } else {
    SharedState._hoverCell = null;
  }
}

function onTouchEnd(e) {
  const t = e.changedTouches[0];
  const x = t.clientX, y = t.clientY;
  const dt = Date.now() - (SharedState._tt || 0);
  const isTap = Math.abs(x - (SharedState._tx || 0)) < 15 && Math.abs(y - (SharedState._ty || 0)) < 15 && dt < 400;
  if (!isTap) return;
  SharedState._hoverCell = null;
  switch (SharedState.currentScreen) {
    case 'menu': handleMenuTap(x, y); break;
    case 'levelSelect': handleLevelTap(x, y); break;
    case 'game': handleGameTap(x, y); break;
    case 'settings': handleSettingsTap(x, y); break;
  }
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function handleMenuTap(x, y) {
  const bw = renderer.winW * 0.72, bh = 52, bx = (renderer.winW - bw) / 2;
  const y1 = renderer.winH * 0.42, y2 = y1 + bh + 14, y3 = y2 + bh + 14;
  if (inRect(x, y, { x: bx, y: y1, w: bw, h: bh })) {
    gameCore.startGame(SharedState.unlockedLevels[0] || 1);
  } else if (inRect(x, y, { x: bx, y: y2, w: bw, h: bh })) {
    SharedState.currentScreen = 'levelSelect';
  } else if (inRect(x, y, { x: bx, y: y3, w: bw, h: bh })) {
    SharedState.currentScreen = 'settings';
  }
}

function handleLevelTap(x, y) {
  if (x < 90 && y < SAFE_AREA.top + 55) { SharedState.currentScreen = 'menu'; return; }
  const cpr = 2, cw = renderer.winW * 0.44, ch = renderer.winW * 0.24;
  const sx = (renderer.winW - (cw * 2 + 10)) / 2;
  for (let i = 0; i < LEVELS.length; i++) {
    if (!SharedState.unlockedLevels.includes(LEVELS[i].id)) continue;
    const cx = sx + (i % cpr) * (cw + 10);
    const cy = SAFE_AREA.top + 62 + Math.floor(i / cpr) * (ch + 10);
    if (inRect(x, y, { x: cx, y: cy, w: cw, h: ch })) { gameCore.startGame(LEVELS[i].id); return; }
  }
}

function handleGameTap(x, y) {
  const gs = SharedState.gameState;
  if (!gs) return;
  if (gs.gameOver || gs.victory) { handleModalTap(x, y); return; }

  const ps = 32, pcx = renderer.winW - 26, pcy = SAFE_AREA.top + UI.TOP_BAR_H / 2 + 4;
  if (inRect(x, y, { x: pcx - ps / 2, y: pcy - ps / 2, w: ps, h: ps })) {
    SharedState.isPaused = !SharedState.isPaused; return;
  }

  const toolBarY = bottomBarY();
  if (y >= toolBarY) {
    const types = ['arrow', 'cannon', 'magic', 'ice', 'poison'];
    const slotPad = 6;
    const iw = (renderer.winW - slotPad * (types.length + 1)) / types.length;
    for (let i = 0; i < types.length; i++) {
      const sx = slotPad + i * (iw + slotPad);
      if (inRect(x, y, { x: sx, y: toolBarY + 6, w: iw, h: UI.BOTTOM_BAR_H - 12 })) {
        SharedState.selectedTowerType = SharedState.selectedTowerType === types[i] ? null : types[i];
        return;
      }
    }
    return;
  }

  if (gs.selectedTower !== null && handleTowerPanelTap(x, y, gs)) return;

  const cs = renderer.getCellSize();
  for (let i = 0; i < gs.towers.length; i++) {
    const t = gs.towers[i];
    if (Math.sqrt((x - t.x) ** 2 + (y - t.y) ** 2) < cs * 0.4) {
      gs.selectedTower = gs.selectedTower === i ? null : i;
      return;
    }
  }

  const go = renderer.getGridOffset();
  if (inRect(x, y, { x: go.x, y: go.y, w: cs * 9, h: cs * 9 })) {
    const col = Math.floor((x - go.x) / cs);
    const row = Math.floor((y - go.y) / cs);
    if (row >= 0 && row < 9 && col >= 0 && col < 9) {
      if (SharedState.selectedTowerType) {
        if (gameCore.placeTower(row, col, SharedState.selectedTowerType)) {
          SharedState.selectedTowerType = null;
        }
      } else {
        gs.selectedTower = null;
      }
    }
  }
}

function handleTowerPanelTap(x, y, gs) {
  const pw = Math.min(renderer.winW * 0.88, 300), ph = 120;
  const px = (renderer.winW - pw) / 2, py = renderer.winH - ph - UI.BOTTOM_BAR_H - 8;
  if (!inRect(x, y, { x: px, y: py, w: pw, h: ph })) {
    gs.selectedTower = null; return true;
  }
  const by = py + ph - 28, bh = 22;
  if (inRect(x, y, { x: px + 10, y: by, w: pw * 0.38, h: bh })) {
    gameCore.upgradeTower(gs.selectedTower); return true;
  }
  if (inRect(x, y, { x: px + pw - 10 - pw * 0.38, y: by, w: pw * 0.38, h: bh })) {
    gameCore.sellTower(gs.selectedTower);
    gs.selectedTower = null; return true;
  }
  return true;
}

function handleModalTap(x, y) {
  const gs = SharedState.gameState;
  const mw = renderer.winW * 0.82, mh = renderer.winH * 0.44;
  const my = (renderer.winH - mh) / 2;
  const bw2 = mw * 0.62, bh2 = 44;
  const btnX = (renderer.winW - bw2) / 2, btnY = my + mh * 0.78;
  if (inRect(x, y, { x: btnX, y: btnY, w: bw2, h: bh2 })) {
    if (gs.victory && gs.levelId < LEVELS.length && SharedState.unlockedLevels.includes(gs.levelId + 1)) {
      gameCore.startGame(gs.levelId + 1);
    } else {
      gameCore.startGame(gs.levelId);
    }
  }
}

function handleSettingsTap(x, y) {
  const top = SAFE_AREA.top;
  if (x < 90 && y < top + 55) { SharedState.currentScreen = 'menu'; return; }
  const iy = top + 88, rw = renderer.winW * 0.88, rh = 52, rx = (renderer.winW - rw) / 2;
  if (inRect(x, y, { x: rx, y: iy, w: rw, h: rh })) {
    SharedState.settings.music = !SharedState.settings.music;
    gameCore.saveGame(); return;
  }
  if (inRect(x, y, { x: rx, y: iy + rh + 14, w: rw, h: rh })) {
    SharedState.settings.sfx = !SharedState.settings.sfx;
    gameCore.saveGame(); return;
  }
  const bw = rw * 0.85, bh = 50;
  if (inRect(x, y, { x: rx + (rw - bw) / 2, y: renderer.winH - 130, w: bw, h: bh })) {
    SharedState.unlockedLevels = [1];
    SharedState.levelStars = {};
    SharedState.totalGold = 0;
    gameCore.saveGame();
  }
}

module.exports = { initInput, onTouchStart, onTouchMove, onTouchEnd };
