// ============ 常量定义 ============

// 网格配置
const GRID_COLS = 9;
const GRID_ROWS = 9;
const TOWER_TYPES = {
  ARROW: 'arrow',
  CANNON: 'cannon',
  MAGIC: 'magic',
  ICE: 'ice',
  POISON: 'poison',
};
const ENEMY_TYPES = {
  NORMAL: 'normal',
  FAST: 'fast',
  HEAVY: 'heavy',
  BOSS: 'boss',
  FLYING: 'flying',
  HEALER: 'healer',
};

const COLORS = {
  BG: '#1a1a2e',
  BG2: '#16213e',
  GRID: '#0f3460',
  PATH: '#533483',
  GRASS: '#1a3a2e',
  GOLD: '#ffd700',
  HP_BAR: '#FFA726',
  HP_BG: '#444',
  UI_BG: 'rgba(0,0,0,0.7)',
  BTN: '#e94560',
  BTN_HOVER: '#ff6b81',
  TEXT: '#ffffff',
  TEXT_DIM: '#aaaaaa',
  TEXT_ACCENT: '#ffd700',
};

const TOWER_COLORS = {
  arrow: '#2980b9',
  cannon: '#c0392b',
  magic: '#8e44ad',
  ice: '#00b894',
  poison: '#1abc9c',
};

const TOWER_NAMES = {
  arrow: '弓箭塔',
  cannon: '石弹塔',
  magic: '魔法塔',
  ice: '冰霜塔',
  poison: '藤蔓塔',
};

// 安全区域（刘海屏），由 init 时设置
let SAFE_AREA = { top: 0, bottom: 0 };

function initSafeArea() {
  try {
    const sys = wx.getSystemInfoSync();
    if (sys.safeArea) {
      SAFE_AREA.top = sys.safeArea.top;
      SAFE_AREA.bottom = sys.windowHeight - sys.safeArea.bottom;
    }
    // 如果没有 safeArea（非刘海屏），top 至少保留 8px 间距
    if (SAFE_AREA.top < 4) SAFE_AREA.top = 8;
    if (SAFE_AREA.bottom < 4) SAFE_AREA.bottom = 8;
  } catch (e) {
    SAFE_AREA = { top: 8, bottom: 8 };
  }
}

module.exports = {
  GRID_COLS, GRID_ROWS, TOWER_TYPES, ENEMY_TYPES,
  COLORS, TOWER_COLORS, TOWER_NAMES,
  SAFE_AREA, initSafeArea,
};
