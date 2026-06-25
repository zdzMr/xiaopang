// ============ 输入处理 ============
const { LEVELS } = require('./data');
const { SharedState } = require('./state');
const { SAFE_AREA } = require('./consts');

let renderer = null;
let gameCore = null;

function initInput(r, gc) {
  renderer = r; gameCore = gc;
}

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
  if (x >= go.x && x < go.x + cs*9 && y >= go.y && y < go.y + cs*9) {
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
  const isTap = Math.abs(x - (SharedState._tx||0)) < 15 && Math.abs(y - (SharedState._ty||0)) < 15 && dt < 400;
  if (!isTap) return;

  // 清除悬停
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
  const bw = renderer.winW*0.65, bh = 50, bx = (renderer.winW-bw)/2;
  const y1 = renderer.winH*0.44, y2 = y1+bh+14, y3 = y2+bh+14;
  if (inRect(x, y, {x:bx, y:y1, w:bw, h:bh}) || inRect(x, y, {x:bx, y:y2, w:bw, h:bh})) {
    SharedState.currentScreen = 'levelSelect';
  } else if (inRect(x, y, {x:bx, y:y3, w:bw, h:bh})) {
    SharedState.currentScreen = 'settings';
  }
}

function handleLevelTap(x, y) {
  if (x < 80 && y < SAFE_AREA.top + 55) { SharedState.currentScreen = 'menu'; return; }
  const cpr = 2, cw = renderer.winW*0.42, ch = renderer.winW*0.33, sx = (renderer.winW-(cw*2+12))/2;
  for (let i = 0; i < LEVELS.length; i++) {
    if (!SharedState.unlockedLevels.includes(LEVELS[i].id)) continue;
    const cx = sx + (i%cpr)*(cw+12), cy = SAFE_AREA.top + 68 + Math.floor(i/cpr)*(ch+12);
    if (inRect(x, y, {x:cx, y:cy, w:cw, h:ch})) { gameCore.startGame(LEVELS[i].id); return; }
  }
}

function handleGameTap(x, y) {
  const gs = SharedState.gameState;
  if (!gs) return;

  // 游戏结束/胜利 → 弹窗按钮
  if (gs.gameOver || gs.victory) { handleModalTap(x, y); return; }

  // 暂停按钮
  if (inRect(x, y, {x: renderer.winW-38, y: SAFE_AREA.top+7, w:30, h:30})) {
    SharedState.isPaused = !SharedState.isPaused; return;
  }

  // 底部工具栏点击
  const toolBarY = renderer.winH-52;
  if (y >= toolBarY) {
    const types = ['arrow','cannon','magic','ice','poison'];
    const iw = renderer.winW/types.length;
    const idx = Math.floor(x / iw);
    if (idx >= 0 && idx < types.length) {
      SharedState.selectedTowerType = SharedState.selectedTowerType === types[idx] ? null : types[idx];
    }
    return;
  }

  // 塔信息面板按钮
  if (gs.selectedTower !== null && handleTowerPanelTap(x, y, gs)) return;

  // 点击已有塔查看信息
  const cs = renderer.getCellSize();
  for (let i = 0; i < gs.towers.length; i++) {
    const t = gs.towers[i];
    if (Math.sqrt((x-t.x)**2 + (y-t.y)**2) < cs * 0.4) {
      gs.selectedTower = gs.selectedTower === i ? null : i;
      return;
    }
  }

  // 棋盘放置
  const go = renderer.getGridOffset();
  if (inRect(x, y, {x:go.x, y:go.y, w:cs*9, h:cs*9})) {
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
  const pw = Math.min(renderer.winW*0.88, 300), ph = 120;
  const px = (renderer.winW-pw)/2, py = renderer.winH - ph - 55;
  if (!inRect(x, y, {x:px, y:py, w:pw, h:ph})) {
    gs.selectedTower = null; return true;
  }
  const by = py+ph-28, bh = 22;
  // 升级
  if (inRect(x, y, {x:px+10, y:by, w:pw*0.38, h:bh})) {
    gameCore.upgradeTower(gs.selectedTower); return true;
  }
  // 出售
  if (inRect(x, y, {x:px+pw-10-pw*0.38, y:by, w:pw*0.38, h:bh})) {
    gameCore.sellTower(gs.selectedTower);
    gs.selectedTower = null; return true;
  }
  return true; // 点击面板范围内但不触发按钮，不取消选中
}

function handleModalTap(x, y) {
  const gs = SharedState.gameState;
  const mw = renderer.winW*0.78, mh = renderer.winH*0.40;
  const mx = (renderer.winW-mw)/2, my = (renderer.winH-mh)/2;
  const bw2 = mw*0.6, bh2 = 40;
  const btnX = (renderer.winW-bw2)/2, btnY = my+mh*0.73;
  if (inRect(x, y, {x:btnX, y:btnY, w:bw2, h:bh2})) {
    if (gs.victory && gs.levelId < LEVELS.length && SharedState.unlockedLevels.includes(gs.levelId+1)) {
      gameCore.startGame(gs.levelId + 1);
    } else {
      gameCore.startGame(gs.levelId);
    }
  }
}

function handleSettingsTap(x, y) {
  const iy = SAFE_AREA.top + 90;
  if (x < 80 && y < SAFE_AREA.top + 55) { SharedState.currentScreen = 'menu'; return; }
  if (inRect(x, y, {x:renderer.winW*0.05, y:iy, w:renderer.winW*0.9, h:44})) {
    SharedState.settings.music = !SharedState.settings.music;
    gameCore.saveGame(); return;
  }
  if (inRect(x, y, {x:renderer.winW*0.05, y:iy+54, w:renderer.winW*0.9, h:44})) {
    SharedState.settings.sfx = !SharedState.settings.sfx;
    gameCore.saveGame(); return;
  }
  if (inRect(x, y, {x:renderer.winW*0.2, y:renderer.winH-130, w:renderer.winW*0.6, h:48})) {
    SharedState.unlockedLevels = [1]; SharedState.totalGold = 0;
    gameCore.saveGame();
  }
}

module.exports = { initInput, onTouchStart, onTouchMove, onTouchEnd };
