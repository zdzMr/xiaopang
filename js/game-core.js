// ============ 游戏核心 ============
const { LEVELS, TOWER_STATS, ENEMY_STATS, WAVE_BONUS } = require('./data');
const { SharedState } = require('./state');
const { SAFE_AREA } = require('./consts');
const { UI } = require('./ui-draw');

let TOWER_COLORS;
let frameCallback = null;

function initCore(cb) { frameCallback = cb; }

function createGameState(levelId) {
  const lv = LEVELS.find(l => l.id === levelId);
  if (!lv) return null;
  return {
    levelId, levelData: lv, gold: lv.startGold, lives: lv.startLives,
    wave: 0, waveTimer: 0, spawning: false, spawnQueue: [], spawnTimer: 0,
    towers: [], enemies: [], projectiles: [], particles: [], effects: [],
    grid: JSON.parse(JSON.stringify(lv.map)), placedTowers: {},
    gameOver: false, victory: false, livesLost: 0, enemiesKilled: 0,
    waveCount: lv.waves.length, totalWaves: lv.waves.length,
    waveInProgress: false, nextWaveReady: true, selectedTower: null, gameTime: 0,
  };
}

function startGame(levelId) {
  const gs = createGameState(levelId);
  if (!gs) return;
  SharedState.gameState = gs;
  SharedState.currentScreen = 'game';
  SharedState.isPaused = false;
  SharedState.lastFrameTime = Date.now();
  SharedState.selectedTowerType = null;
}

function gameLoop() {
  if (SharedState.currentScreen !== 'game') return;
  const now = Date.now();
  const dt = Math.min(now - SharedState.lastFrameTime, 50);
  SharedState.lastFrameTime = now;
  const gs = SharedState.gameState;
  if (gs && !SharedState.isPaused && !gs.gameOver && !gs.victory) update(dt);
  if (frameCallback) frameCallback();
}

function update(dt) {
  const gs = SharedState.gameState;
  gs.gameTime += dt;
  updateWaves(dt);
  updateEnemies(dt);
  updateTowers(dt);
  updateProjectiles(dt);
  updateParticles(dt);
  if (gs.lives <= 0 && !gs.gameOver) gs.gameOver = true;
}

function updateWaves(dt) {
  const gs = SharedState.gameState;
  if (gs.gameOver || gs.victory) return;
  if (!gs.waveInProgress) {
    gs.waveTimer += dt;
    if (gs.waveTimer >= 1500 && gs.nextWaveReady) startNextWave();
    return;
  }
  if (gs.spawning && gs.spawnQueue.length > 0) {
    gs.spawnTimer += dt;
    if (gs.spawnTimer >= gs.spawnQueue[0].interval) {
      gs.spawnTimer = 0;
      spawnEnemy(gs.spawnQueue.shift().type);
    }
  }
  if (gs.spawnQueue.length === 0) {
    gs.spawning = false;
    const alive = gs.enemies.some(e => !e.dead);
    if (!alive) {
      gs.waveInProgress = false;
      gs.waveTimer = 0;
      gs.nextWaveReady = true;
      gs.gold += WAVE_BONUS;
      if (gs.wave >= gs.totalWaves) { gs.victory = true; onLevelComplete(); }
    }
  }
}

function startNextWave() {
  const gs = SharedState.gameState;
  if (gs.wave >= gs.totalWaves || gs.waveInProgress) return;
  gs.nextWaveReady = false;
  const wave = gs.levelData.waves[gs.wave];
  gs.wave++;
  gs.waveInProgress = true;
  gs.spawning = true;
  gs.spawnQueue = [];
  for (const g of wave.enemies)
    for (let i = 0; i < g.count; i++)
      gs.spawnQueue.push({ type: g.type, interval: g.interval });
}

function spawnEnemy(type) {
  const gs = SharedState.gameState;
  const base = ENEMY_STATS[type];
  if (!base) return;
  const lvMul = gs.levelData.levelMul || 1.0;
  const wm = 1 + (gs.wave - 1) * 0.2;
  const finalHp = Math.round(base.hp * wm * lvMul); // 每波额外+5HP
  const path = gs.levelData.path;
  const pos = path[0];
  const cs = getCellSize();
  const go = getGridOffset();
  gs.enemies.push({
    type, hp: finalHp, maxHp: finalHp,
    speed: base.speed, baseSpeed: base.speed,
    reward: Math.round(base.reward * (1 + (gs.wave-1)*0.12)),
    color: base.color, size: base.size,
    x: go.x + pos[1]*cs + cs/2, y: go.y + pos[0]*cs + cs/2,
    pathIndex: 0, path, dead: false,
    slowTimer: 0, slowAmount: 0,
    poisonTimer: 0, poisonDamage: 0, poisonTick: 0,
    hitFlash: 0,
  });
}

function updateEnemies(dt) {
  const gs = SharedState.gameState;
  const cs = getCellSize();
  const go = getGridOffset();
  for (let i = gs.enemies.length - 1; i >= 0; i--) {
    const e = gs.enemies[i];
    if (e.dead) { gs.enemies.splice(i, 1); continue; }
    if (e.slowTimer > 0) { e.slowTimer -= dt; e.speed = e.baseSpeed * (1 - e.slowAmount); }
    else e.speed = e.baseSpeed;
    if (e.poisonTimer > 0) {
      e.poisonTimer -= dt;
      e.poisonTick += dt;
      if (e.poisonTick >= 1000) { e.poisonTick = 0; damageEnemy(e, e.poisonDamage); }
    }
    if (e.pathIndex + 1 >= e.path.length) {
      e.dead = true; gs.lives--; gs.livesLost++;
      spawnParticles(e.x, e.y, '#FFB74D', 10);
      continue;
    }
    // 前一个格子上的其他敌人
    const nextPos = e.path[e.pathIndex + 1];
    const tx = go.x + nextPos[1]*cs + cs/2;
    const ty = go.y + nextPos[0]*cs + cs/2;
    const dx = tx - e.x, dy = ty - e.y, dist = Math.sqrt(dx*dx + dy*dy);
    // 防碰撞：检查前方是否有其他敌人
    let blocked = false;
    const minGap = cs * 0.45 * (e.size || 1);
    for (const other of gs.enemies) {
      if (other === e || other.dead) continue;
      const odx = other.x - e.x, ody = other.y - e.y;
      const odist = Math.sqrt(odx*odx + ody*ody);
      // 只考虑在e前方的敌人（沿路径方向靠近e）
      const fdx = tx - e.x, fdy = ty - e.y;
      const isAhead = (odx*fdx + ody*fdy) > 0;
      if (isAhead && odist < minGap) {
        blocked = true;
        break;
      }
    }
    const ms = e.speed * 0.06 * dt;
    if (blocked) {
      // 被阻挡时缓慢靠近，保持间距
      e.x += (dx/dist)*ms*0.3;
      e.y += (dy/dist)*ms*0.3;
    } else if (dist < ms) { e.x = tx; e.y = ty; e.pathIndex++; }
    else { e.x += (dx/dist)*ms; e.y += (dy/dist)*ms; }
    if (e.hitFlash > 0) e.hitFlash -= dt;
  }
}

function damageEnemy(e, dmg) {
  e.hp -= dmg;
  e.hitFlash = 150;
  if (e.hp <= 0) {
    e.dead = true;
    SharedState.gameState.gold += e.reward;
    SharedState.gameState.enemiesKilled++;
    spawnParticles(e.x, e.y, e.color, 15);
  }
}

function updateTowers(dt) {
  const gs = SharedState.gameState;
  for (const t of gs.towers) {
    if (t.cooldown > 0) t.cooldown -= dt;
    let target = null, minD = Infinity;
    for (const e of gs.enemies) {
      if (e.dead) continue;
      const d = Math.sqrt((e.x-t.x)**2 + (e.y-t.y)**2);
      if (d <= t.range && d < minD) { minD = d; target = e; }
    }
    t.target = target;
    if (target && t.cooldown <= 0) {
      fire(t, target);
      t.cooldown = t.stats.attackSpeed;
    }
  }
}

function fire(tower, target) {
  const gs = SharedState.gameState;
  const s = tower.stats;
  const p = { x: tower.x, y: tower.y, target, speed: 6, damage: s.damage,
    splash: s.splash || 0, type: tower.type, color: TOWER_COLORS[tower.type] || '#fff', alive: true };
  gs.projectiles.push(p);
  if (tower.type === 'ice' && s.slowAmount) { target.slowTimer = s.slowDuration || 150; target.slowAmount = s.slowAmount; }
  if (tower.type === 'poison' && s.poisonDamage) { target.poisonTimer = s.poisonDuration || 240; target.poisonDamage = s.poisonDamage; target.poisonTick = 0; }
}

function setTowerColors(c) { TOWER_COLORS = c; }

function updateProjectiles(dt) {
  const gs = SharedState.gameState;
  for (let i = gs.projectiles.length - 1; i >= 0; i--) {
    const p = gs.projectiles[i];
    if (!p.alive || !p.target || p.target.dead) { p.alive = false; gs.projectiles.splice(i, 1); continue; }
    const dx = p.target.x - p.x, dy = p.target.y - p.y;
    const dist = Math.sqrt(dx*dx + dy*dy);
    if (dist < p.speed * 2) {
      p.alive = false;
      damageEnemy(p.target, p.damage);
      if (p.splash > 0) {
        for (const e of gs.enemies) {
          if (e === p.target || e.dead) continue;
          if (Math.sqrt((e.x-p.target.x)**2 + (e.y-p.target.y)**2) <= p.splash)
            damageEnemy(e, Math.round(p.damage*0.5));
        }
        spawnParticles(p.target.x, p.target.y, p.color, 20);
      }
    } else {
      p.x += (dx/dist) * p.speed * 0.1 * dt;
      p.y += (dy/dist) * p.speed * 0.1 * dt;
    }
  }
}

function updateParticles(dt) {
  const gs = SharedState.gameState;
  for (let i = gs.particles.length - 1; i >= 0; i--) {
    const p = gs.particles[i];
    p.life -= dt; p.x += p.vx*0.1*dt; p.y += p.vy*0.1*dt;
    p.vy += 0.05*dt; p.size *= 0.98;
    if (p.life <= 0 || p.size < 0.5) gs.particles.splice(i, 1);
  }
}

function spawnParticles(x, y, color, count) {
  const gs = SharedState.gameState;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1 + Math.random() * 3;
    gs.particles.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp,
      size: 2+Math.random()*4, color, life: 300+Math.random()*400, maxLife: 700 });
  }
}

function placeTower(row, col, type) {
  const gs = SharedState.gameState;
  const key = row+','+col;
  if (gs.placedTowers[key] !== undefined || gs.grid[row][col] !== 0) return false;
  const stats = TOWER_STATS[type];
  if (!stats || gs.gold < stats.cost) return false;
  gs.gold -= stats.cost;
  const cs = getCellSize();
  const go = getGridOffset();
  const tower = { type, level: 0, row, col,
    x: go.x + col*cs + cs/2, y: go.y + row*cs + cs/2,
    range: stats.range, stats: JSON.parse(JSON.stringify(stats)),
    cooldown: 0, target: null };
  gs.towers.push(tower);
  gs.placedTowers[key] = gs.towers.length - 1;
  gs.grid[row][col] = 2;
  return true;
}

function upgradeTower(idx) {
  const t = SharedState.gameState.towers[idx];
  if (!t || t.level >= 3) return false;
  const up = t.stats.upgrades[t.level];
  if (!up || SharedState.gameState.gold < up.cost) return false;
  SharedState.gameState.gold -= up.cost;
  t.level++;
  t.damage = up.damage || t.stats.damage;
  t.range = up.range || t.stats.range;
  Object.assign(t.stats, up);
  return true;
}

function sellTower(idx) {
  const gs = SharedState.gameState;
  const t = gs.towers[idx];
  if (!t) return;
  const total = t.stats.cost + t.stats.upgrades.slice(0, t.level).reduce((s, u) => s + (u.cost||0), 0);
  gs.gold += Math.round(total * 0.6);
  delete gs.placedTowers[t.row+','+t.col];
  gs.grid[t.row][t.col] = 0;
  gs.towers.splice(idx, 1);
}

function onLevelComplete() {
  const gs = SharedState.gameState;
  const lv = LEVELS.find(l => l.id === gs.levelId);
  let stars = 1;
  if (lv) {
    if (gs.lives >= lv.stars.one) stars = 1;
    if (gs.lives >= lv.stars.two) stars = 2;
    if (gs.lives >= lv.stars.three) stars = 3;
  }
  if (stars >= 1 && !SharedState.unlockedLevels.includes(gs.levelId + 1) && gs.levelId < LEVELS.length) {
    SharedState.unlockedLevels.push(gs.levelId + 1);
  }
  const prev = SharedState.levelStars[gs.levelId] || 0;
  if (stars > prev) SharedState.levelStars[gs.levelId] = stars;
  saveGame();
}

function saveGame() {
  try {
    wx.setStorageSync('td_save', {
      unlocked: SharedState.unlockedLevels,
      levelStars: SharedState.levelStars,
      gold: SharedState.totalGold,
      settings: SharedState.settings,
    });
  } catch(e) {}
}

function loadGame() {
  try {
    const d = wx.getStorageSync('td_save');
    if (d) {
      SharedState.unlockedLevels = d.unlocked || [1];
      SharedState.levelStars = d.levelStars || {};
      SharedState.totalGold = d.gold || 0;
      SharedState.settings = d.settings || { music: true, sfx: true };
    }
  } catch(e) {}
}

function getCellSize() {
  const w = getWinW();
  return Math.floor(Math.min(w * 0.92, getWinH() * 0.6) / 9);
}

function getGridOffset() {
  const cs = getCellSize();
  const topBarH = UI.TOP_BAR_H + SAFE_AREA.top;
  return { x: Math.floor((getWinW() - cs * 9) / 2), y: topBarH };
}

function getWinW() { try { return wx.getSystemInfoSync().windowWidth; } catch(e) { return 375; } }
function getWinH() { try { return wx.getSystemInfoSync().windowHeight; } catch(e) { return 667; } }

module.exports = {
  initCore, startGame, gameLoop, placeTower, upgradeTower, sellTower,
  getCellSize, getGridOffset, spawnParticles, saveGame, loadGame,
  setTowerColors,
};
