// ============ 关卡数据 ============

// 难度曲线：
// levelMul = 敌方HP倍率，随关卡指数增长
// 第1关: 0.7  → 不升级也能过
// 第2关: 1.0  → 开始需要少量升级
// 第3关: 1.8  → 弓箭必须升到Lv2否则打不动重装
// 第4关: 2.5  → 必须多种塔组合 + 主力塔Lv2
// 第5关: 3.5  → 需要Lv3主力塔
// 第6关: 5.0  → 全塔Lv2+，主力Lv3
// 第7关: 7.0  → 满级塔阵才有机会

const LEVELS = [
  {
    id: 1, name: '初入战场', desc: '熟悉基本操作',
    startGold: 250, startLives: 20,
    map: [
      [1,1,1,1,1,0,0,0,0],
      [0,0,0,0,1,0,0,0,0],
      [0,0,0,0,1,0,0,0,0],
      [0,0,0,0,1,1,1,1,0],
      [0,0,0,0,0,0,0,1,0],
      [0,0,0,0,0,0,0,1,1],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
    ],
    path: [[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[2,4],[3,4],[3,5],[3,6],[3,7],[4,7],[5,7],[5,8]],
    waves: [
      { enemies: [{type:'normal',count:6,interval:50}] },
      { enemies: [{type:'normal',count:8,interval:45}] },
      { enemies: [{type:'normal',count:6,interval:38},{type:'fast',count:3,interval:30}] },
      { enemies: [{type:'fast',count:5,interval:28},{type:'normal',count:6,interval:35}] },
      { enemies: [{type:'heavy',count:2,interval:70},{type:'normal',count:8,interval:30}] },
    ],
    stars: { one: 15, two: 10, three: 5 },
    levelMul: 0.5,
  },
  {
    id: 2, name: '双线作战', desc: '路径更长，需要升级1-2次弓箭',
    startGold: 300, startLives: 18,
    map: [
      [1,1,1,1,0,0,0,0,0],
      [0,0,0,1,0,0,0,0,0],
      [0,0,0,1,1,1,0,0,0],
      [0,0,0,0,0,1,0,0,0],
      [0,0,0,0,0,1,1,1,1],
      [0,0,0,0,0,0,0,0,1],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
    ],
    path: [[0,0],[0,1],[0,2],[0,3],[1,3],[2,3],[2,4],[2,5],[3,5],[4,5],[4,6],[4,7],[4,8],[5,8]],
    waves: [
      { enemies: [{type:'normal',count:10,interval:40},{type:'fast',count:3,interval:28}] },
      { enemies: [{type:'normal',count:8,interval:35},{type:'fast',count:5,interval:25}] },
      { enemies: [{type:'fast',count:8,interval:22},{type:'normal',count:6,interval:32}] },
      { enemies: [{type:'heavy',count:3,interval:55},{type:'fast',count:5,interval:24},{type:'normal',count:6,interval:30}] },
      { enemies: [{type:'heavy',count:3,interval:50},{type:'fast',count:6,interval:22},{type:'normal',count:8,interval:28}] },
      { enemies: [{type:'boss',count:1,interval:160},{type:'heavy',count:2,interval:45},{type:'normal',count:10,interval:25}] },
    ],
    stars: { one: 14, two: 9, three: 4 },
    levelMul: 1.0,
  },
  {
    id: 3, name: '三叉路口', desc: 'S型弯道，需要多种塔配合',
    startGold: 280, startLives: 15,
    map: [
      [1,0,0,0,0,0,0,0,0],
      [1,0,0,0,0,0,0,0,0],
      [1,1,1,1,1,1,1,0,0],
      [0,0,0,0,0,0,1,0,0],
      [1,1,1,1,1,1,1,0,0],
      [1,0,0,0,0,0,0,0,0],
      [1,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
    ],
    path: [[0,0],[1,0],[2,0],[2,1],[2,2],[2,3],[2,4],[2,5],[2,6],[3,6],[4,6],[4,5],[4,4],[4,3],[4,2],[4,1],[4,0],[5,0],[6,0]],
    waves: [
      { enemies: [{type:'normal',count:12,interval:38},{type:'fast',count:4,interval:25}] },
      { enemies: [{type:'normal',count:10,interval:30},{type:'fast',count:6,interval:22},{type:'heavy',count:2,interval:50}] },
      { enemies: [{type:'fast',count:8,interval:20},{type:'heavy',count:3,interval:48}] },
      { enemies: [{type:'heavy',count:4,interval:42},{type:'fast',count:6,interval:20},{type:'normal',count:8,interval:28}] },
      { enemies: [{type:'boss',count:2,interval:120},{type:'heavy',count:3,interval:40},{type:'normal',count:8,interval:25}] },
      { enemies: [{type:'boss',count:1,interval:140},{type:'heavy',count:4,interval:38},{type:'fast',count:8,interval:18},{type:'normal',count:6,interval:24}] },
    ],
    stars: { one: 12, two: 7, three: 3 },
    levelMul: 1.8,
  },
  {
    id: 4, name: '冰封要塞', desc: '双入口洪流，主力塔需Lv2',
    startGold: 350, startLives: 12,
    map: [
      [1,1,1,0,0,0,1,1,1],
      [0,0,1,0,0,0,1,0,0],
      [0,0,1,0,0,0,1,0,0],
      [0,0,1,1,1,1,1,0,0],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
    ],
    path: [[0,0],[0,1],[0,2],[1,2],[2,2],[3,2],[3,3],[3,4],[3,5],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8]],
    waves: [
      { enemies: [{type:'normal',count:14,interval:32},{type:'fast',count:5,interval:22}] },
      { enemies: [{type:'fast',count:10,interval:18},{type:'normal',count:8,interval:28}] },
      { enemies: [{type:'heavy',count:4,interval:48},{type:'fast',count:6,interval:20},{type:'normal',count:6,interval:28}] },
      { enemies: [{type:'fast',count:8,interval:16},{type:'heavy',count:4,interval:42},{type:'normal',count:8,interval:24}] },
      { enemies: [{type:'boss',count:2,interval:110},{type:'heavy',count:3,interval:38},{type:'fast',count:8,interval:18}] },
      { enemies: [{type:'boss',count:2,interval:100},{type:'fast',count:10,interval:14},{type:'heavy',count:4,interval:35},{type:'normal',count:8,interval:20}] },
      { enemies: [{type:'boss',count:3,interval:80},{type:'fast',count:10,interval:14},{type:'heavy',count:4,interval:32}] },
    ],
    stars: { one: 10, two: 6, three: 2 },
    levelMul: 2.5,
  },
  {
    id: 5, name: '死亡迷宫', desc: '狭长通道，主力塔需要Lv3',
    startGold: 380, startLives: 10,
    map: [
      [1,1,1,1,0,0,0,0,0],
      [0,0,0,1,0,0,0,0,0],
      [0,0,0,1,1,1,1,0,0],
      [0,0,0,0,0,0,1,0,0],
      [0,0,0,0,0,0,1,1,1],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
    ],
    path: [[0,0],[0,1],[0,2],[0,3],[1,3],[2,3],[2,4],[2,5],[2,6],[3,6],[4,6],[4,7],[4,8]],
    waves: [
      { enemies: [{type:'normal',count:16,interval:28},{type:'fast',count:8,interval:18}] },
      { enemies: [{type:'fast',count:12,interval:16},{type:'heavy',count:4,interval:38},{type:'normal',count:8,interval:24}] },
      { enemies: [{type:'heavy',count:6,interval:35},{type:'fast',count:8,interval:16},{type:'normal',count:8,interval:22}] },
      { enemies: [{type:'boss',count:3,interval:95},{type:'heavy',count:4,interval:35},{type:'fast',count:8,interval:15}] },
      { enemies: [{type:'boss',count:2,interval:85},{type:'heavy',count:6,interval:30},{type:'fast',count:10,interval:14},{type:'normal',count:10,interval:20}] },
      { enemies: [{type:'boss',count:4,interval:70},{type:'heavy',count:6,interval:28},{type:'fast',count:10,interval:12},{type:'normal',count:8,interval:18}] },
    ],
    stars: { one: 8, two: 4, three: 1 },
    levelMul: 3.5,
  },
  {
    id: 6, name: '魔王降临', desc: 'BOSS潮！全塔Lv2+，主力Lv3',
    startGold: 420, startLives: 8,
    map: [
      [1,1,1,1,0,0,0,1,1],
      [0,0,0,1,0,0,0,1,0],
      [0,0,0,1,1,1,1,1,0],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
    ],
    path: [[0,0],[0,1],[0,2],[0,3],[1,3],[2,3],[2,4],[2,5],[2,6],[2,7],[2,8],[1,8],[0,8],[0,7]],
    waves: [
      { enemies: [{type:'fast',count:14,interval:14},{type:'normal',count:12,interval:20},{type:'heavy',count:3,interval:35}] },
      { enemies: [{type:'fast',count:14,interval:12},{type:'heavy',count:6,interval:30},{type:'normal',count:8,interval:20}] },
      { enemies: [{type:'heavy',count:8,interval:30},{type:'boss',count:2,interval:100},{type:'fast',count:8,interval:14}] },
      { enemies: [{type:'boss',count:3,interval:80},{type:'fast',count:12,interval:12},{type:'heavy',count:4,interval:30}] },
      { enemies: [{type:'boss',count:3,interval:70},{type:'heavy',count:8,interval:26},{type:'fast',count:12,interval:12},{type:'normal',count:8,interval:16}] },
      { enemies: [{type:'boss',count:5,interval:60},{type:'heavy',count:8,interval:24},{type:'fast',count:14,interval:10}] },
    ],
    stars: { one: 6, two: 3, three: 1 },
    levelMul: 5.0,
  },
  {
    id: 7, name: '无尽深渊', desc: '终极挑战！满级塔+完美布局才有机会',
    startGold: 450, startLives: 5,
    map: [
      [1,1,1,0,0,0,0,0,0],
      [0,0,1,0,0,0,0,0,0],
      [0,0,1,1,1,1,1,1,0],
      [0,0,0,0,0,0,0,1,0],
      [0,0,0,0,0,0,0,1,1],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
    ],
    path: [[0,0],[0,1],[0,2],[1,2],[2,2],[2,3],[2,4],[2,5],[2,6],[2,7],[3,7],[4,7],[4,8]],
    waves: [
      { enemies: [{type:'fast',count:16,interval:12},{type:'normal',count:14,interval:18},{type:'heavy',count:4,interval:30}] },
      { enemies: [{type:'heavy',count:10,interval:26},{type:'fast',count:16,interval:10},{type:'normal',count:10,interval:16}] },
      { enemies: [{type:'boss',count:3,interval:80},{type:'heavy',count:6,interval:26},{type:'fast',count:12,interval:10}] },
      { enemies: [{type:'boss',count:4,interval:65},{type:'fast',count:16,interval:8},{type:'heavy',count:6,interval:24},{type:'normal',count:10,interval:14}] },
      { enemies: [{type:'boss',count:3,interval:60},{type:'heavy',count:10,interval:22},{type:'fast',count:18,interval:8}] },
      { enemies: [{type:'boss',count:6,interval:50},{type:'fast',count:20,interval:6},{type:'heavy',count:10,interval:20},{type:'normal',count:12,interval:10}] },
    ],
    stars: { one: 4, two: 2, three: 0 },
    levelMul: 5.5,
  },
];

const TOWER_STATS = {
  arrow: {
    name: '弓箭塔', cost: 80, range: 140, damage: 16, attackSpeed: 200, splash: 0,
    color: '#3498db', upgradeCost: 60, icon: '🏹',
    desc: '远程速射，稳定输出',
    upgrades: [
      { cost: 60, damage: 28, range: 155, attackSpeed: 46 },
      { cost: 140, damage: 48, range: 170, attackSpeed: 38 },
      { cost: 260, damage: 80, range: 190, attackSpeed: 30 },
    ]
  },
  cannon: {
    name: '炮塔', cost: 120, range: 110, damage: 32, attackSpeed: 180, splash: 40,
    color: '#e74c3c', upgradeCost: 80, icon: '💣',
    desc: '范围溅射，克制密集群敌',
    upgrades: [
      { cost: 100, damage: 55, range: 125, attackSpeed: 168, splash: 50 },
      { cost: 200, damage: 90, range: 140, attackSpeed: 158, splash: 65 },
      { cost: 350, damage: 150, range: 160, attackSpeed: 148, splash: 85 },
    ]
  },
  magic: {
    name: '魔法塔', cost: 150, range: 150, damage: 22, attackSpeed: 165, splash: 0,
    color: '#9b59b6', upgradeCost: 100, icon: '🔮',
    desc: '高伤远程，对BOSS特攻',
    upgrades: [
      { cost: 120, damage: 40, range: 165, attackSpeed: 155 },
      { cost: 240, damage: 72, range: 185, attackSpeed: 146 },
      { cost: 420, damage: 130, range: 210, attackSpeed: 138 },
    ]
  },
  ice: {
    name: '冰霜塔', cost: 100, range: 130, damage: 10, attackSpeed: 165, slowAmount: 0.5, slowDuration: 120,
    color: '#00cec9', upgradeCost: 70, icon: '❄️',
    desc: '减速敌人，辅助输出塔',
    upgrades: [
      { cost: 80, damage: 16, range: 145, attackSpeed: 155, slowAmount: 0.55, slowDuration: 150 },
      { cost: 180, damage: 26, range: 160, attackSpeed: 146, slowAmount: 0.65, slowDuration: 190 },
      { cost: 300, damage: 42, range: 180, attackSpeed: 138, slowAmount: 0.75, slowDuration: 250 },
    ]
  },
  poison: {
    name: '毒塔', cost: 110, range: 120, damage: 6, attackSpeed: 155, poisonDamage: 4, poisonDuration: 200,
    color: '#00b894', upgradeCost: 75, icon: '☠️',
    desc: '持续中毒，克制高血量',
    upgrades: [
      { cost: 90, damage: 12, range: 135, attackSpeed: 146, poisonDamage: 8, poisonDuration: 250 },
      { cost: 190, damage: 22, range: 150, attackSpeed: 138, poisonDamage: 15, poisonDuration: 300 },
      { cost: 320, damage: 38, range: 170, attackSpeed: 130, poisonDamage: 26, poisonDuration: 380 },
    ]
  },
};

const ENEMY_STATS = {
  normal: { name: '小兵', hp: 250, speed: 0.75, reward: 12, color: '#e74c3c', size: 1.8 },
  fast: { name: '疾行者', hp: 160, speed: 1.8, reward: 18, color: '#f39c12', size: 1.5 },
  heavy: { name: '重装兵', hp: 900, speed: 0.45, reward: 35, color: '#8e44ad', size: 2.2 },
  boss: { name: 'BOSS', hp: 3000, speed: 0.38, reward: 100, color: '#c0392b', size: 2.8 },
  flying: { name: '飞行者', hp: 180, speed: 1.3, reward: 22, color: '#3498db', size: 1.5 },
  healer: { name: '治疗师', hp: 280, speed: 0.7, reward: 35, color: '#2ecc71', size: 1.7 },
};

const WAVE_BONUS = 100;

module.exports = { LEVELS, TOWER_STATS, ENEMY_STATS, WAVE_BONUS };
