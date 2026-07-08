// ============ 共享状态 ============
// 所有模块通过这个对象共享可变状态
const SharedState = {
  gameState: null,
  isPaused: false,
  gameSpeed: 1,
  currentScreen: 'menu',
  unlockedLevels: [1],
  levelStars: {},
  totalGold: 0,
  settings: { music: true, sfx: true },
  selectedTowerType: null,
  animFrameId: null,
  lastFrameTime: 0,
};

module.exports = { SharedState };
