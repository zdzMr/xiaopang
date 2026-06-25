// ============ 渲染器 ============
const { LEVELS, TOWER_STATS, ENEMY_STATS } = require('./data');
const { SharedState } = require('./state');
const { TOWER_COLORS, SAFE_AREA } = require('./consts');

let canvas, ctx, winW = 375, winH = 667;
let _getCellSize, _getGridOffset;

function initRenderer(c, cbCellSize, cbGridOffset) {
  canvas = c; ctx = c.getContext('2d');
  const sys = wx.getSystemInfoSync();
  winW = sys.windowWidth; winH = sys.windowHeight;
  canvas.width = winW; canvas.height = winH;
  _getCellSize = cbCellSize; _getGridOffset = cbGridOffset;
}

function clear() { ctx.clearRect(0, 0, winW, winH); }

// 暗色化16进制颜色（用于阴影/深度）
function darkenHex(hex, amt) {
  let c = hex.replace('#','');
  if (c.length === 3) c = c[0]+c[0]+c[1]+c[1]+c[2]+c[2];
  const r = Math.max(0, parseInt(c.substr(0,2),16)-amt);
  const g = Math.max(0, parseInt(c.substr(2,2),16)-amt);
  const b = Math.max(0, parseInt(c.substr(4,2),16)-amt);
  return `rgb(${r},${g},${b})`;
}

function rRect(x, y, w, h, r) {
  r = Math.min(r, w/2, h/2);
  ctx.beginPath();
  ctx.moveTo(x+r, y); ctx.lineTo(x+w-r, y);
  ctx.arcTo(x+w, y, x+w, y+r, r);
  ctx.lineTo(x+w, y+h-r); ctx.arcTo(x+w, y+h, x+w-r, y+h, r);
  ctx.lineTo(x+r, y+h); ctx.arcTo(x, y+h, x, y+h-r, r);
  ctx.arcTo(x, y, x+r, y, r); ctx.closePath();
}

function btn(x, y, w, h, color, radius) {
  ctx.fillStyle = color || '#e94560';
  rRect(x, y, w, h, radius || h/2); ctx.fill();
}

function txt(text, x, y, color, size, align) {
  ctx.fillStyle = color || '#fff';
  ctx.font = `bold ${Math.round(size||16)}px sans-serif`;
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function bgGrad() {
  const g = ctx.createLinearGradient(0, 0, 0, winH);
  g.addColorStop(0, '#87CEEB');   // 天蓝
  g.addColorStop(0.3, '#98D8C8');
  g.addColorStop(0.6, '#7CB342'); // 草地绿
  g.addColorStop(1, '#558B2F');
  ctx.fillStyle = g; ctx.fillRect(0, 0, winW, winH);
}

// ======== Menu ========
function drawMenu() {
  clear(); bgGrad();
  // 飘动的花草粒子
  for (let i = 0; i < 20; i++) {
    const t = Date.now() * 0.0003 + i * 3.1;
    const px = (Math.sin(t + i)*0.4 + 0.5) * winW;
    const py = (Math.cos(t*0.7 + i*0.5)*0.15 + 0.5 + Math.sin(t*0.3 + i)*0.1) * winH;
    ctx.fillStyle = `rgba(${100+i*6%80},${180+i*4%60},${60+i*3%40},0.25)`;
    ctx.beginPath(); ctx.arc(px, py, 2 + (i%3), 0, Math.PI*2); ctx.fill();
    // 叶子形状
    ctx.fillStyle = 'rgba(120,180,80,0.15)';
    ctx.save(); ctx.translate(px, py); ctx.rotate(t*0.5);
    ctx.fillRect(-3, -1, 6, 2); ctx.restore();
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.round(winW*0.11)}px sans-serif`;
  ctx.fillStyle = '#2E7D32'; ctx.shadowColor = 'rgba(46,125,50,0.5)'; ctx.shadowBlur = 30;
  ctx.fillText('🏰 小胖快跑', winW/2, winH*0.2 + SAFE_AREA.top);
  ctx.shadowBlur = 0;
  txt('塔防游戏 · 建造防御塔 · 消灭小胖守卫阵地', winW/2, winH*0.3 + SAFE_AREA.top, 'rgba(80,80,80,0.7)', winW*0.035);
  
  const bw = winW*0.65, bh = 50, bx = (winW-bw)/2;
  btn(bx, winH*0.44, bw, bh, '#388E3C', 12);
  txt('🎮 开始游戏', bx+bw/2, winH*0.44+bh/2, '#fff', winW*0.045);
  btn(bx, winH*0.44+bh+14, bw, bh, '#43A047', 12);
  txt('📊 关卡选择', bx+bw/2, winH*0.44+bh+14+bh/2, '#fff', winW*0.04);
  btn(bx, winH*0.44+(bh+14)*2, bw, bh, '#66BB6A', 12);
  txt('⚙️ 设置', bx+bw/2, winH*0.44+(bh+14)*2+bh/2, '#fff', winW*0.04);
  txt(`v1.1.0 · ${LEVELS.length}关`, winW/2, winH-20, '#555', winW*0.03);
}

// ======== Level Select ========
function drawLevelSelect() {
  clear(); bgGrad();
  txt('选 择 关 卡', winW/2, SAFE_AREA.top + 30, '#2E7D32', winW*0.055);
  txt('← 返回', 40, SAFE_AREA.top + 30, '#555', winW*0.04, 'left');
  const cpr = 2, cw = winW*0.42, ch = winW*0.33, sx = (winW-(cw*2+12))/2;
  for (let i = 0; i < LEVELS.length; i++) {
    const lv = LEVELS[i];
    const cx = sx + (i%cpr)*(cw+12), cy = SAFE_AREA.top + 68 + Math.floor(i/cpr)*(ch+12);
    const unlocked = SharedState.unlockedLevels.includes(lv.id);
    ctx.fillStyle = unlocked ? 'rgba(46,125,50,0.1)' : 'rgba(0,0,0,0.08)';
    rRect(cx, cy, cw, ch, 12); ctx.fill();
    if (unlocked) {
      ctx.strokeStyle = `rgba(46,125,50,${0.4+Math.sin(Date.now()*0.002+i)*0.15})`;
      ctx.lineWidth = 2; rRect(cx, cy, cw, ch, 12); ctx.stroke();
    }
    ctx.font = `bold ${Math.round(winW*0.075)}px sans-serif`;
    ctx.fillStyle = unlocked ? '#2E7D32' : '#888';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(unlocked ? lv.name : '🔒', cx+cw/2, cy+ch*0.22);
    ctx.font = `${Math.round(winW*0.032)}px sans-serif`;
    ctx.fillStyle = unlocked ? '#555' : '#666';
    ctx.fillText(unlocked ? `第${lv.id}关` : '未解锁', cx+cw/2, cy+ch*0.45);
    ctx.font = `${Math.round(winW*0.025)}px sans-serif`;
    ctx.fillStyle = unlocked ? '#777' : '#555';
    ctx.fillText(unlocked ? lv.desc : '', cx+cw/2, cy+ch*0.68);
    if (unlocked) {
      const stars = Math.ceil(lv.levelMul * 3);
      ctx.font = `${Math.round(winW*0.03)}px sans-serif`;
      ctx.fillText('⭐'.repeat(Math.min(stars, 3)), cx+cw/2, cy+ch*0.88);
    }
  }
}

// ======== Game ========
function drawGame() {
  const gs = SharedState.gameState;
  if (!gs) return;
  clear(); bgGrad();
  drawGrid(gs);
  drawTowers(gs);
  drawEnemies(gs);
  drawProjectiles(gs);
  drawParticles(gs);
  drawHUD(gs);
  if (SharedState.selectedTowerType) drawTowerPreview(gs);
  if (gs.gameOver) drawModal(gs, false);
  if (gs.victory) drawModal(gs, true);
}

function drawGrid(gs) {
  const cs = _getCellSize(), go = _getGridOffset();
  // 背景草地底纹
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  rRect(go.x-4, go.y-4, cs*9+8, cs*9+8, 10); ctx.fill();

  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
    const x = go.x + c*cs, y = go.y + r*cs;
    if (gs.grid[r][c] === 1) {
      // === 路径 — 泥土路 ===
      // 路基
      ctx.fillStyle = '#5a3d2b';
      rRect(x+1, y+1, cs-2, cs-2, cs*0.15); ctx.fill();
      // 路面
      ctx.fillStyle = '#7a5a3a';
      rRect(x+2, y+2, cs-4, cs-4, cs*0.12); ctx.fill();
      // 路面纹理（脚印/碎石）
      ctx.fillStyle = 'rgba(60,30,10,0.25)';
      for (let d = 0; d < 3; d++) {
        const dx = x + 3 + ((r*7+c*13+d*29)*47 % (cs-6));
        const dy = y + 3 + ((r*11+c*5+d*13)*37 % (cs-6));
        ctx.beginPath(); ctx.arc(dx, dy, 1.5, 0, Math.PI*2); ctx.fill();
      }
    } else if (gs.grid[r][c] === 2) {
      // === 不可建造区 — 暗草丛 ===
      ctx.fillStyle = 'rgba(30,60,20,0.6)';
      rRect(x+1, y+1, cs-2, cs-2, cs*0.12); ctx.fill();
    } else {
      // === 可建造区 — 草地 ===
      // 草色基底
      const grassBase = ((r*31+c*17) % 3) * 6;
      ctx.fillStyle = `rgb(${60+grassBase},${140+grassBase},${50+grassBase})`;
      rRect(x+1, y+1, cs-2, cs-2, cs*0.1); ctx.fill();
      // 内层亮色过渡
      ctx.fillStyle = `rgb(${75+grassBase},${160+grassBase},${65+grassBase})`;
      rRect(x+3, y+3, cs-6, cs-6, cs*0.08); ctx.fill();
      // 草丛纹理 — 点缀小草
      ctx.fillStyle = 'rgba(50,120,40,0.3)';
      for (let d = 0; d < 4; d++) {
        const gx = x + 2 + ((r*13+c*7+d*19)*53 % (cs-4));
        const gy = y + 2 + ((r*5+c*11+d*23)*41 % (cs-4));
        const gw = 1.5 + ((r*3+c*7+d*11) % 3);
        ctx.fillRect(gx, gy, gw, 2);
      }
      // 小亮点（阳光斑驳）
      ctx.fillStyle = 'rgba(255,255,200,0.08)';
      ctx.beginPath(); ctx.arc(x+cs*0.3, y+cs*0.3, cs*0.1, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(x+cs*0.7, y+cs*0.7, cs*0.06, 0, Math.PI*2); ctx.fill();
    }
  }

  // 选中武器时在触摸悬停的格子上画范围圈
  if (SharedState.selectedTowerType && SharedState._hoverCell) {
    const stats = TOWER_STATS[SharedState.selectedTowerType];
    if (stats) {
      const { row, col } = SharedState._hoverCell;
      if (row >= 0 && row < 9 && col >= 0 && col < 9 && gs.grid[row][col] === 0) {
        const cx = go.x + col*cs + cs/2, cy = go.y + row*cs + cs/2;
        ctx.strokeStyle = 'rgba(46,204,113,0.4)';
        ctx.lineWidth = 1.5; ctx.setLineDash([5,5]);
        ctx.beginPath(); ctx.arc(cx, cy, stats.range, 0, Math.PI*2); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
}

function drawTowers(gs) {
  const cs = _getCellSize();
  for (let i = 0; i < gs.towers.length; i++) {
    const t = gs.towers[i], s = t.stats;
    const bc = TOWER_COLORS[t.type]||'#fff';
    const bs = cs*0.38;
    const dark = darkenHex(bc, 60);

    // 底座阴影
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(t.x, t.y+bs*0.5, bs*0.7, bs*0.2, 0, 0, Math.PI*2); ctx.fill();

    // ======= 按类型绘制独特塔身 =======
    switch (t.type) {
      case 'arrow': {
        // 方形底座 + 三角箭塔
        const hs = bs*0.65;
        // 底座
        ctx.fillStyle = bc;
        rRect(t.x-hs, t.y-hs*0.3, hs*2, hs*0.6, 2); ctx.fill();
        // 塔身 - 向上的三角形（箭塔形状）
        ctx.fillStyle = dark;
        ctx.beginPath();
        ctx.moveTo(t.x, t.y-hs*0.9);
        ctx.lineTo(t.x-hs*0.6, t.y+hs*0.1);
        ctx.lineTo(t.x+hs*0.6, t.y+hs*0.1);
        ctx.closePath(); ctx.fill();
        // 塔顶装饰 - 小箭头尖
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.moveTo(t.x, t.y-hs*1.1);
        ctx.lineTo(t.x-3, t.y-hs*0.7);
        ctx.lineTo(t.x+3, t.y-hs*0.7);
        ctx.closePath(); ctx.fill();
        // 箭口（射击口）
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(t.x-3, t.y-hs*0.1, 6, 4);
        break;
      }
      case 'cannon': {
        // 圆形炮塔 + 炮管
        const hs = bs*0.6;
        // 炮身
        const grad = ctx.createRadialGradient(t.x-bs*0.2, t.y-bs*0.2, 0, t.x, t.y, bs*0.6);
        grad.addColorStop(0, '#fff'); grad.addColorStop(0.3, bc); grad.addColorStop(1, dark);
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(t.x, t.y, hs, 0, Math.PI*2); ctx.fill();
        // 炮管
        ctx.fillStyle = '#444';
        ctx.save(); ctx.translate(t.x, t.y);
        ctx.fillRect(-5, -hs*0.8, 10, hs*0.8);
        ctx.restore();
        // 炮口
        ctx.fillStyle = '#222';
        ctx.beginPath(); ctx.arc(t.x, t.y-hs*0.8, 5, 0, Math.PI*2); ctx.fill();
        // 炮身装饰线
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(t.x, t.y, hs*0.7, 0, Math.PI*2); ctx.stroke();
        break;
      }
      case 'magic': {
        // 菱形魔法水晶
        const hs = bs*0.65;
        const glow = ctx.createRadialGradient(t.x, t.y, 0, t.x, t.y, hs);
        glow.addColorStop(0, '#fff'); glow.addColorStop(0.2, bc); glow.addColorStop(1, dark);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.moveTo(t.x, t.y-hs);
        ctx.lineTo(t.x+hs*0.7, t.y-hs*0.2);
        ctx.lineTo(t.x+hs*0.4, t.y+hs*0.5);
        ctx.lineTo(t.x-hs*0.4, t.y+hs*0.5);
        ctx.lineTo(t.x-hs*0.7, t.y-hs*0.2);
        ctx.closePath(); ctx.fill();
        // 水晶光芒
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(t.x-2, t.y-hs*0.6);
        ctx.lineTo(t.x+2, t.y-hs*0.3);
        ctx.stroke();
        ctx.shadowColor = bc; ctx.shadowBlur = 15;
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.beginPath(); ctx.arc(t.x, t.y, hs*0.3, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;
        break;
      }
      case 'ice': {
        // 六边形冰晶
        const hs = bs*0.6;
        ctx.fillStyle = bc;
        ctx.beginPath();
        for (let j = 0; j < 6; j++) {
          const a = j*Math.PI/3 - Math.PI/6;
          const px = t.x + hs*Math.cos(a), py = t.y + hs*Math.sin(a);
          j===0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
        // 冰晶核心
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(t.x, t.y, hs*0.25, 0, Math.PI*2); ctx.fill();
        // 冰晶花纹
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 1;
        for (let j = 0; j < 3; j++) {
          const a = j*Math.PI/3;
          ctx.beginPath();
          ctx.moveTo(t.x + hs*0.25*Math.cos(a), t.y + hs*0.25*Math.sin(a));
          ctx.lineTo(t.x + hs*0.8*Math.cos(a), t.y + hs*0.8*Math.sin(a));
          ctx.stroke();
        }
        // 冰霜气息（慢速脉动）
        ctx.strokeStyle = 'rgba(0,206,201,0.15)';
        ctx.lineWidth = 1; ctx.setLineDash([3,4]);
        ctx.beginPath(); ctx.arc(t.x, t.y, bs, 0, Math.PI*2); ctx.stroke();
        ctx.setLineDash([]);
        break;
      }
      case 'poison': {
        // 化学瓶 / 药水瓶形状
        const hs = bs*0.6;
        // 瓶身
        ctx.fillStyle = bc;
        rRect(t.x-hs*0.45, t.y-hs*0.3, hs*0.9, hs*0.85, 3); ctx.fill();
        // 瓶颈
        ctx.fillStyle = dark;
        ctx.fillRect(t.x-4, t.y-hs*0.5, 8, hs*0.25);
        // 瓶口
        ctx.fillStyle = '#666';
        ctx.fillRect(t.x-5, t.y-hs*0.55, 10, 4);
        // 毒液反光
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.fillRect(t.x-hs*0.2, t.y-hs*0.1, hs*0.15, hs*0.3);
        // 毒气泡泡
        ctx.fillStyle = 'rgba(160,255,200,0.3)';
        ctx.beginPath(); ctx.arc(t.x-hs*0.1, t.y+hs*0.15, 2, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(t.x+hs*0.15, t.y+hs*0.25, 2.5, 0, Math.PI*2); ctx.fill();
        break;
      }
      default: {
        // 兜底 — 圆点
        const grad = ctx.createRadialGradient(t.x-bs*0.3, t.y-bs*0.3, 0, t.x, t.y, bs);
        grad.addColorStop(0, '#fff'); grad.addColorStop(0.3, bc); grad.addColorStop(1, bc);
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(t.x, t.y, bs, 0, Math.PI*2); ctx.fill();
      }
    }

    // 外发光（攻击时闪亮）
    if (t.cooldown && t.cooldown > s.attackSpeed-8) {
      ctx.shadowColor = bc; ctx.shadowBlur = 20;
      ctx.fillStyle = 'rgba(255,255,255,0)';
      ctx.beginPath(); ctx.arc(t.x, t.y, bs*0.5, 0, Math.PI*2); ctx.fill();
      ctx.shadowBlur = 0;
    }

    // 等级星星
    for (let l = 0; l < t.level; l++)
      txt('⭐', t.x+(l-0.5)*cs*0.2, t.y-bs-6, null, cs*0.16);

    // 选中显示范围 + 面板
    if (gs.selectedTower === i) {
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1.5; ctx.setLineDash([5,5]);
      ctx.beginPath(); ctx.arc(t.x, t.y, t.range, 0, Math.PI*2); ctx.stroke();
      ctx.setLineDash([]);
      drawTowerPanel(i, gs);
    }
  }
}

function drawTowerPanel(idx, gs) {
  const t = gs.towers[idx], s = t.stats;
  const pw = Math.min(winW*0.88, 300), ph = 120, px = (winW-pw)/2, py = winH - ph - 55;
  ctx.fillStyle = 'rgba(30,50,20,0.92)';
  rRect(px, py, pw, ph, 14); ctx.fill();
  ctx.strokeStyle = TOWER_COLORS[t.type]||'#fff';
  ctx.lineWidth = 1.5; rRect(px, py, pw, ph, 14); ctx.stroke();

  const names = { arrow:'弓箭塔', cannon:'炮塔', magic:'魔法塔', ice:'冰霜塔', poison:'毒塔' };
  txt(`${names[t.type]||t.type} Lv.${t.level+1}`, px+pw/2, py+18, '#2E7D32', 15);
  txt(`⚔️${s.damage||0}  📡${Math.round(t.range)}  ⚡${(1000/(s.attackSpeed||40)).toFixed(1)}/s  ${s.splash?`💥${s.splash}`:''}`,
    px+pw/2, py+38, '#777', 11);
  txt(`💰 ${gs.gold}`, px+pw/2, py+54, '#2E7D32', 12);
  
  const by = py+ph-28, bh = 22;
  const canUp = t.level < 3 && gs.gold >= (s.upgrades[t.level]?s.upgrades[t.level].cost:99999);
  const uc = (s.upgrades[t.level]?s.upgrades[t.level].cost:0);
  ctx.fillStyle = canUp ? '#43A047' : '#666';
  rRect(px+10, by, pw*0.38, bh, bh/2); ctx.fill();
  txt(t.level>=3?'⭐ 已满级':`⬆️ 升级 ${uc}💰`, px+10+pw*0.38/2, by+bh/2, canUp?'#fff':'#888', 11);
  const sv = Math.round((s.cost + s.upgrades.slice(0,t.level).reduce((a,u)=>a+(u.cost||0),0))*0.6);
  ctx.fillStyle = '#c0392b';
  rRect(px+pw-10-pw*0.38, by, pw*0.38, bh, bh/2); ctx.fill();
  txt(`💰 出售 ${sv}`, px+pw-10-pw*0.38/2, by+bh/2, '#fff', 11);
}

function drawTowerPreview(gs) {
  // 在底部工具栏上方显示当前选中武器的说明
  const stats = TOWER_STATS[SharedState.selectedTowerType];
  if (!stats) return;
  const names = { arrow:'弓箭塔', cannon:'炮塔', magic:'魔法塔', ice:'冰霜塔', poison:'毒塔' };
  const tipY = winH - 54;
  ctx.fillStyle = 'rgba(46,125,50,0.12)';
  ctx.fillRect(0, tipY-28, winW, 28);
  ctx.fillStyle = '#2E7D32';
  ctx.font = `${Math.round(winW*0.03)}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`🛠️ ${names[SharedState.selectedTowerType]} · ${stats.desc} · 💰${stats.cost} · 📡${stats.range} · ⚔️${stats.damage} · 点击空地放置`, winW/2, tipY-14);
}

function drawEnemies(gs) {
  const cs = _getCellSize();
  for (const e of gs.enemies) {
    if (e.dead) continue;
    const sz = cs*0.25*e.size;

    // 受伤闪白
    const flash = e.hitFlash > 0;
    const mainColor = flash ? '#fff' : e.color;
    const darkColor = flash ? '#ddd' : darkenHex(e.color, 80);
    const bodyY = e.y;

    // ======= 按类型绘制 =======
    switch (e.type) {
      case 'normal': {
        // 小人形状 — 圆头 + 身体
        const rs = sz*0.6;
        // 身体（矩形）
        ctx.fillStyle = mainColor;
        rRect(e.x-rs*0.5, bodyY-rs*0.2, rs, rs*0.8, 2); ctx.fill();
        // 头
        ctx.fillStyle = mainColor;
        ctx.beginPath(); ctx.arc(e.x, bodyY-rs*0.5, rs*0.45, 0, Math.PI*2); ctx.fill();
        // 眼睛
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(e.x-3, bodyY-rs*0.55, 2, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x+3, bodyY-rs*0.55, 2, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#111';
        ctx.beginPath(); ctx.arc(e.x-3, bodyY-rs*0.55, 1, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x+3, bodyY-rs*0.55, 1, 0, Math.PI*2); ctx.fill();
        break;
      }
      case 'fast': {
        // 流线型快速敌人 — 三角形
        const rs = sz*0.7;
        ctx.fillStyle = mainColor;
        ctx.beginPath();
        ctx.moveTo(e.x+rs*0.7, bodyY);
        ctx.lineTo(e.x-rs*0.5, bodyY-rs*0.5);
        ctx.lineTo(e.x-rs*0.5, bodyY+rs*0.5);
        ctx.closePath(); ctx.fill();
        // 眼睛（单眼，凶狠）
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(e.x, bodyY, 3, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#c0392b';
        ctx.beginPath(); ctx.arc(e.x, bodyY, 1.5, 0, Math.PI*2); ctx.fill();
        // 尾迹
        ctx.fillStyle = 'rgba(243,156,18,0.3)';
        for (let d = 1; d <= 2; d++) {
          ctx.beginPath(); ctx.arc(e.x-rs*0.6-d*4, bodyY+(d%2===0?4:-4), 2, 0, Math.PI*2); ctx.fill();
        }
        break;
      }
      case 'heavy': {
        // 重装兵 — 方形大块头
        const rs = sz*0.8;
        // 身体
        ctx.fillStyle = darkColor;
        rRect(e.x-rs*0.5, bodyY-rs*0.5, rs, rs, 3); ctx.fill();
        // 盔甲纹理
        ctx.fillStyle = mainColor;
        rRect(e.x-rs*0.4, bodyY-rs*0.4, rs*0.8, rs*0.8, 2); ctx.fill();
        // 护肩
        ctx.fillStyle = darkColor;
        ctx.fillRect(e.x-rs*0.6, bodyY-rs*0.4, rs*0.2, rs*0.15);
        ctx.fillRect(e.x+rs*0.4, bodyY-rs*0.4, rs*0.2, rs*0.15);
        // 护目镜（两横条）
        ctx.fillStyle = '#2c3e50';
        ctx.fillRect(e.x-rs*0.3, bodyY-rs*0.2, rs*0.6, 4);
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(e.x-rs*0.2, bodyY-rs*0.2, rs*0.15, 4);
        ctx.fillRect(e.x+rs*0.05, bodyY-rs*0.2, rs*0.15, 4);
        break;
      }
      case 'boss': {
        // BOSS — 带王冠的大圆 + 披风
        const rs = sz*0.75;
        // 披风
        ctx.fillStyle = darkColor;
        ctx.beginPath();
        ctx.moveTo(e.x-rs*0.9, bodyY-rs*0.1);
        ctx.lineTo(e.x-rs*0.5, bodyY+rs*0.5);
        ctx.lineTo(e.x+rs*0.5, bodyY+rs*0.5);
        ctx.lineTo(e.x+rs*0.9, bodyY-rs*0.1);
        ctx.closePath(); ctx.fill();
        // 身体
        ctx.shadowColor = mainColor; ctx.shadowBlur = 12;
        ctx.fillStyle = mainColor;
        ctx.beginPath(); ctx.arc(e.x, bodyY, rs*0.5, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;
        // 王冠
        ctx.fillStyle = '#f1c40f';
        ctx.beginPath();
        ctx.moveTo(e.x-rs*0.35, bodyY-rs*0.5);
        ctx.lineTo(e.x-rs*0.45, bodyY-rs*0.8);
        ctx.lineTo(e.x-rs*0.2, bodyY-rs*0.6);
        ctx.lineTo(e.x, bodyY-rs*0.85);
        ctx.lineTo(e.x+rs*0.2, bodyY-rs*0.6);
        ctx.lineTo(e.x+rs*0.45, bodyY-rs*0.8);
        ctx.lineTo(e.x+rs*0.35, bodyY-rs*0.5);
        ctx.closePath(); ctx.fill();
        // 眼睛（红光）
        ctx.fillStyle = '#ff4444';
        ctx.shadowColor = '#ff4444'; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(e.x-4, bodyY-2, 2.5, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x+4, bodyY-2, 2.5, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;
        break;
      }
      case 'flying': {
        // 飞行者 — 翅膀 + 身体
        const rs = sz*0.65;
        // 翅膀（拍动效果）
        const wingAngle = Math.sin(Date.now()*0.008 + e.x) * 0.3;
        ctx.fillStyle = mainColor;
        ctx.save(); ctx.translate(e.x, bodyY);
        ctx.rotate(wingAngle);
        ctx.beginPath();
        ctx.moveTo(0, -rs*0.2);
        ctx.lineTo(-rs*0.7, -rs*0.6);
        ctx.lineTo(-rs*0.4, -rs*0.1);
        ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.save(); ctx.translate(e.x, bodyY);
        ctx.rotate(-wingAngle);
        ctx.beginPath();
        ctx.moveTo(0, -rs*0.2);
        ctx.lineTo(rs*0.7, -rs*0.6);
        ctx.lineTo(rs*0.4, -rs*0.1);
        ctx.closePath(); ctx.fill();
        ctx.restore();
        // 身体
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(e.x, bodyY, rs*0.3, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = mainColor;
        ctx.beginPath(); ctx.arc(e.x, bodyY, rs*0.25, 0, Math.PI*2); ctx.fill();
        // 眼睛
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(e.x-2, bodyY-1, 2, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x+2, bodyY-1, 2, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#111';
        ctx.beginPath(); ctx.arc(e.x-2, bodyY-1, 1, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x+2, bodyY-1, 1, 0, Math.PI*2); ctx.fill();
        break;
      }
      case 'healer': {
        // 治疗师 — 十字 + 光环
        const rs = sz*0.6;
        // 光环
        ctx.strokeStyle = 'rgba(46,204,113,0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(e.x, bodyY, rs*0.8, 0, Math.PI*2); ctx.stroke();
        // 身体
        ctx.fillStyle = mainColor;
        ctx.beginPath(); ctx.arc(e.x, bodyY, rs*0.45, 0, Math.PI*2); ctx.fill();
        // 十字标志
        ctx.fillStyle = '#fff';
        ctx.fillRect(e.x-3, bodyY-rs*0.3, 6, rs*0.2);
        ctx.fillRect(e.x-rs*0.15, bodyY-2, rs*0.3, 4);
        // 眼睛
        ctx.fillStyle = '#111';
        ctx.beginPath(); ctx.arc(e.x-3, bodyY-4, 1.5, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x+3, bodyY-4, 1.5, 0, Math.PI*2); ctx.fill();
        // 微笑
        ctx.strokeStyle = '#111'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(e.x, bodyY, 3, 0.2, Math.PI-0.2); ctx.stroke();
        break;
      }
      default: {
        // 兜底
        ctx.shadowColor = mainColor; ctx.shadowBlur = 5;
        ctx.fillStyle = mainColor;
        ctx.beginPath(); ctx.arc(e.x, e.y, sz, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    // ======= 状态效果 =======
    // 减速（蓝色光圈）
    if (e.slowTimer > 0) {
      ctx.strokeStyle = 'rgba(0,206,201,0.4)';
      ctx.lineWidth = 1.5; ctx.setLineDash([3,4]);
      ctx.beginPath(); ctx.arc(e.x, bodyY, sz+5, 0, Math.PI*2); ctx.stroke();
      ctx.setLineDash([]);
    }
    // 中毒（绿色粒子）
    if (e.poisonTimer > 0) {
      ctx.fillStyle = 'rgba(0,184,148,0.2)';
      ctx.beginPath(); ctx.arc(e.x, bodyY, sz+3, 0, Math.PI*2); ctx.fill();
      // 飘动的毒粒子
      const t = Date.now()*0.003;
      ctx.fillStyle = 'rgba(0,184,148,0.4)';
      ctx.beginPath(); ctx.arc(e.x-4+Math.sin(t)*3, bodyY-sz-3, 2, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(e.x+4+Math.cos(t+1)*3, bodyY-sz-6, 1.5, 0, Math.PI*2); ctx.fill();
    }

    // ======= 血条 =======
    const bw=cs*0.55, bh=3.5, bx=e.x-bw/2, by=bodyY-sz*0.8-sz-6;
    // 血条背景
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rRect(bx-0.5, by-0.5, bw+1, bh+1, 2); ctx.fill();
    // 血条填充
    const hr = e.hp/e.maxHp;
    ctx.fillStyle = hr>0.5?'#2ecc71':hr>0.25?'#f39c12':'#e74c3c';
    rRect(bx, by, bw*hr, bh, 1.5); ctx.fill();
  }
}

function drawProjectiles(gs) {
  for (const p of gs.projectiles) {
    if (!p.alive) continue;
    const sz = p.type==='cannon'?5:p.type==='magic'?4:3;
    ctx.shadowColor = p.color; ctx.shadowBlur = 12;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, sz, 0, Math.PI*2); ctx.fill();
    ctx.shadowBlur = 0;
    // 尾迹
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, sz*0.5, 0, Math.PI*2); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawParticles(gs) {
  for (const p of gs.particles) {
    const a = p.life/p.maxLife;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(p.size*a, 0.5), 0, Math.PI*2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHUD(gs) {
  const cs = _getCellSize();
  const saTop = SAFE_AREA.top;
  // 顶部状态栏
  ctx.fillStyle = 'rgba(30,60,20,0.85)';
  rRect(4, saTop, winW-8, 44, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 1; rRect(4, saTop, winW-8, 44, 12); ctx.stroke();
  
  txt(`❤️ ${gs.lives}`, winW*0.12, saTop+22, gs.lives<=5?'#ff4757':'#ff6b81', 15);
  txt(`💰 ${gs.gold}`, winW*0.37, saTop+22, '#2E7D32', 15);
  txt(`🌊 ${gs.wave}/${gs.totalWaves}`, winW*0.63, saTop+22, '#3498db', 15);
  
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  rRect(winW-38, saTop+7, 30, 30, 8); ctx.fill();
  txt(SharedState.isPaused?'▶️':'⏸️', winW-23, saTop+22, null, 18);

  // 底部工具栏 - 塔选择
  const by = winH-52;
  ctx.fillStyle = 'rgba(30,60,20,0.9)';
  ctx.fillRect(0, by, winW, 52);
  // 顶部高光线
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, by, winW, 1);

  const types = ['arrow','cannon','magic','ice','poison'];
  const iw = winW/types.length;
  for (let i = 0; i < types.length; i++) {
    const s = TOWER_STATS[types[i]];
    const aff = gs.gold >= s.cost;
    const selected = SharedState.selectedTowerType === types[i];
    ctx.fillStyle = selected ? 'rgba(46,125,50,0.3)' : (aff ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)');
    rRect(i*iw+3, by+3, iw-6, 46, 8); ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#2E7D32'; ctx.lineWidth = 2;
      rRect(i*iw+3, by+3, iw-6, 46, 8); ctx.stroke();
    }
    ctx.font = `${Math.round(22)}px sans-serif`;
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(s.icon||'🔵', i*iw+iw/2, by+16);
    ctx.fillStyle = aff ? '#2E7D32' : '#555';
    ctx.font = `${Math.round(11)}px sans-serif`;
    ctx.fillText(`${s.cost}💰`, i*iw+iw/2, by+36);
  }

  // 波次提示
  const bb = _getGridOffset().y + cs*9;
  if (!gs.waveInProgress && gs.nextWaveReady && !gs.gameOver && !gs.victory) {
    const al = Math.sin(Date.now()*0.004)*0.25+0.75;
    ctx.fillStyle = `rgba(56,142,60,${al})`;
    rRect(winW*0.18, bb+8, winW*0.64, 34, 17); ctx.fill();
    txt(`🌊 第${gs.wave+1}波 · ${gs.gold}💰 · 点击空地部署防御`, winW/2, bb+25, '#fff', 13);
  }
}

function drawModal(gs, victory) {
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(0, 0, winW, winH);
  const mw = winW*0.78, mh = winH*0.40, mx = (winW-mw)/2, my = (winH-mh)/2;
  ctx.fillStyle = 'rgba(30,50,20,0.9)';
  rRect(mx, my, mw, mh, 18); ctx.fill();
    ctx.strokeStyle = victory ? '#2E7D32' : '#c0392b';
  ctx.lineWidth = 2; rRect(mx, my, mw, mh, 18); ctx.stroke();
  txt(victory?'🏆':'💀', winW/2, my+mh*0.14, null, winW*0.11);
  txt(victory?'胜 利！':'游 戏 结 束', winW/2, my+mh*0.32, victory?'#2E7D32':'#c0392b', 24);
  txt(`❤️剩余生命: ${gs.lives}  👾击杀: ${gs.enemiesKilled}  🌊到达波次: ${gs.wave}/${gs.totalWaves}`,
    winW/2, my+mh*0.48, '#aaa', 12);
  if (victory) {
    const lv = LEVELS.find(l => l.id === gs.levelId);
    if (lv) {
      let stars = 1;
      if (gs.lives >= lv.stars.one) stars = 1;
      if (gs.lives >= lv.stars.two) stars = 2;
      if (gs.lives >= lv.stars.three) stars = 3;
      txt('⭐'.repeat(stars), winW/2, my+mh*0.60, '#2E7D32', winW*0.06);
    }
  }
  const bw2 = mw*0.6, bh2 = 40;
  const isNextUnlocked = victory && gs.levelId < LEVELS.length && SharedState.unlockedLevels.includes(gs.levelId+1);
  const btnColor = isNextUnlocked ? '#43A047' : (victory ? '#388E3C' : '#c0392b');
  btn((winW-bw2)/2, my+mh*0.73, bw2, bh2, btnColor, 10);
  txt(isNextUnlocked?'➡️ 下一关':'🔄 再来一次', winW/2, my+mh*0.73+bh2/2, '#fff', winW*0.045);
}

function drawSettings() {
  clear(); bgGrad();
  txt('设 置', winW/2, SAFE_AREA.top + 30, '#2E7D32', winW*0.055);
  txt('← 返回', 40, SAFE_AREA.top + 30, '#555', winW*0.04, 'left');
  const iy = SAFE_AREA.top + 90;
  ctx.fillStyle = 'rgba(46,125,50,0.08)';
  rRect(winW*0.05, iy, winW*0.9, 44, 10); ctx.fill();
  txt(`🎵 背景音乐: ${SharedState.settings.music?'✅ 开':'❌ 关'}`, winW*0.3, iy+22, '#555', 15, 'left');
  rRect(winW*0.05, iy+54, winW*0.9, 44, 10); ctx.fill();
  txt(`🔊 游戏音效: ${SharedState.settings.sfx?'✅ 开':'❌ 关'}`, winW*0.3, iy+76, '#555', 15, 'left');
  btn(winW*0.2, winH-130, winW*0.6, 48, '#c0392b', 10);
  txt('🗑️ 清除所有存档', winW/2, winH-106, '#fff', 16);
}

// ======== Exports ========
module.exports = {
  initRenderer, drawMenu, drawLevelSelect, drawGame, drawSettings,
  get winW(){return winW}, get winH(){return winH},
  getCellSize: () => _getCellSize ? _getCellSize() : 40,
  getGridOffset: () => _getGridOffset ? _getGridOffset() : { x: 0, y: SAFE_AREA.top + 48 },
};
