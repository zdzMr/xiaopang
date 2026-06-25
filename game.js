/**
 * 🏰 塔防战争 - 微信小游戏
 * Tower Defense - WeChat Mini Game
 *
 * 特性：
 * - 5种防御塔（弓箭、炮塔、魔法、冰霜、毒塔）
 * - 6种敌人类型，含BOSS
 * - 5个精心设计的关卡，逐步递增难度
 * - 塔升级系统（3级）
 * - 塔出售系统
 * - 波次自动推进
 * - 粒子特效系统
 * - 游戏存档系统
 */

const gameCore = require('./js/game-core');
const renderer = require('./js/renderer');
const input = require('./js/input');
const { SharedState } = require('./js/state');
const { LEVELS } = require('./js/data');
const { TOWER_COLORS, initSafeArea } = require('./js/consts');

// ===== 初始化 =====
function init() {
  initSafeArea();
  gameCore.loadGame();
  gameCore.setTowerColors(TOWER_COLORS);

  const sys = wx.getSystemInfoSync();
  const w = sys.windowWidth;
  const h = sys.windowHeight;
  const canvas = wx.createCanvas();
  canvas.width = w;
  canvas.height = h;

  renderer.initRenderer(canvas, () => gameCore.getCellSize(), () => gameCore.getGridOffset());

  input.initInput(renderer, gameCore);

  // 触摸事件
  wx.onTouchStart((e) => input.onTouchStart(e));
  wx.onTouchMove((e) => input.onTouchMove(e));
  wx.onTouchEnd((e) => input.onTouchEnd(e));

  // 启动渲染循环和游戏循环
  mainRenderLoop();

  // 游戏逻辑循环（仅在 game 时）
  setInterval(() => {
    if (SharedState.currentScreen === 'game') {
      gameCore.gameLoop();
    }
  }, 16); // ~60fps
}

function mainRenderLoop() {
  switch (SharedState.currentScreen) {
    case 'menu': renderer.drawMenu(); break;
    case 'levelSelect': renderer.drawLevelSelect(); break;
    case 'game': renderer.drawGame(); break;
    case 'settings': renderer.drawSettings(); break;
  }
  requestAnimationFrame(mainRenderLoop);
}

wx.onShow(() => {});
init();
console.log('🏰 塔防战争已启动');
