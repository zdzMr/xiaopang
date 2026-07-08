// ============ 渲染器 ============
const { LEVELS, TOWER_STATS, ENEMY_STATS } = require('./data');
const { SharedState } = require('./state');
const { TOWER_COLORS, SAFE_AREA } = require('./consts');
const UI_DRAW = require('./ui-draw');
const { UI, drawMeadowBackground, drawOutlinedText, drawCastleIcon, drawGradientButton,
  drawLevelCard, drawLockedSlotCard, drawPillBadge, drawBottomTowerBar, drawRibbonBanner,
  drawSettingsRow, drawStarRow, drawPathMarker } = UI_DRAW;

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

function bgGrad() { drawMeadowBackground(ctx, winW, winH); }

// ======== Menu ========
function drawMenu() {
  clear(); drawMeadowBackground(ctx, winW, winH);
  const top = SAFE_AREA.top;
  const titleY = winH * 0.18 + top;
  drawCastleIcon(ctx, winW / 2 - winW * 0.22, titleY, winW * 0.12);
  drawOutlinedText(ctx, '小胖子快跑', winW / 2 + winW * 0.06, titleY, winW * 0.092, '#43A047', '#fff', 'center', '#A5D6A7');
  txt('塔防游戏 · 建造防御塔 · 阻挡淘气小胖，守护可爱阵地', winW / 2, titleY + winH * 0.07, '#555', winW * 0.034);

  const bw = winW * 0.72, bh = 52, bx = (winW - bw) / 2;
  drawGradientButton(ctx, bx, winH * 0.42, bw, bh, '#2E7D32', '#43A047', '🎮', '开始游戏');
  drawGradientButton(ctx, bx, winH * 0.42 + bh + 14, bw, bh, '#388E3C', '#66BB6A', '📊', '关卡选择');
  drawGradientButton(ctx, bx, winH * 0.42 + (bh + 14) * 2, bw, bh, '#558B2F', '#81C784', '⚙️', '设置');
  txt(`v1.1.0 · ${LEVELS.length}关`, winW / 2, winH - 24, '#444', winW * 0.03);
}

// ======== Level Select ========
function drawLevelSelect() {
  clear(); drawMeadowBackground(ctx, winW, winH);
  const top = SAFE_AREA.top;
  txt('← 返回', 36, top + 28, '#555', winW * 0.04, 'left');
  drawOutlinedText(ctx, '选择关卡', winW / 2, top + 28, winW * 0.065, '#2E7D32', '#fff');
  ctx.font = `${Math.round(winW * 0.04)}px sans-serif`;
  ctx.fillText('🍃', winW / 2 - winW * 0.22, top + 28);
  ctx.fillText('🍃', winW / 2 + winW * 0.22, top + 28);

  const cpr = 2, cw = winW * 0.44, ch = winW * 0.24, sx = (winW - (cw * 2 + 10)) / 2;
  for (let i = 0; i < LEVELS.length; i++) {
    const lv = LEVELS[i];
    const cx = sx + (i % cpr) * (cw + 10);
    const cy = top + 62 + Math.floor(i / cpr) * (ch + 10);
    const unlocked = SharedState.unlockedLevels.includes(lv.id);
    const earned = SharedState.levelStars[lv.id] || 0;
    drawLevelCard(ctx, lv, cx, cy, cw, ch, unlocked, earned);
  }
  // 第 8 格占位（未解锁）
  const lockIdx = LEVELS.length;
  const lx = sx + (lockIdx % cpr) * (cw + 10);
  const ly = top + 62 + Math.floor(lockIdx / cpr) * (ch + 10);
  drawLockedSlotCard(ctx, lx, ly, cw, ch);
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

  // 路径起终点标记
  const path = gs.levelData.path;
  if (path && path.length > 1) {
    const p0 = path[0], p1 = path[path.length - 1];
    drawPathMarker(ctx, go.x + p0[1] * cs + cs / 2, go.y + p0[0] * cs + cs / 2, cs, 'spawn');
    drawPathMarker(ctx, go.x + p1[1] * cs + cs / 2, go.y + p1[0] * cs + cs / 2, cs, 'base');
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
        // 藤蔓塔 — 花盆 + 绿叶
        const hs = bs*0.6;
        ctx.fillStyle = '#8D6E63';
        rRect(t.x-hs*0.4, t.y+hs*0.05, hs*0.8, hs*0.35, 3); ctx.fill();
        ctx.fillStyle = bc;
        ctx.beginPath(); ctx.arc(t.x, t.y-hs*0.05, hs*0.42, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#66BB6A';
        for (let li = 0; li < 4; li++) {
          const a = li * Math.PI / 2 - Math.PI / 4;
          ctx.beginPath();
          ctx.ellipse(t.x + Math.cos(a)*hs*0.35, t.y - hs*0.15 + Math.sin(a)*hs*0.2, hs*0.18, hs*0.1, a, 0, Math.PI*2);
          ctx.fill();
        }
        ctx.fillStyle = '#A5D6A7';
        ctx.beginPath(); ctx.arc(t.x, t.y-hs*0.2, hs*0.12, 0, Math.PI*2); ctx.fill();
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
  const pw = Math.min(winW*0.88, 300), ph = 120, px = (winW-pw)/2, py = winH - ph - UI.BOTTOM_BAR_H - 8;
  ctx.fillStyle = '#FFF8E7';
  rRect(px, py, pw, ph, 14); ctx.fill();
  ctx.strokeStyle = TOWER_COLORS[t.type]||'#43A047';
  ctx.lineWidth = 2; rRect(px, py, pw, ph, 14); ctx.stroke();

  const names = { arrow:'弓箭塔', cannon:'石弹塔', magic:'魔法塔', ice:'冰霜塔', poison:'藤蔓塔' };
  txt(`${names[t.type]||t.type} Lv.${t.level+1}`, px+pw/2, py+18, '#2E7D32', 15);
  txt(`攻击${s.damage||0}  射程${Math.round(t.range)}  攻速${(1000/(s.attackSpeed||40)).toFixed(1)}/s  ${s.splash?`范围${s.splash}`:''}`,
    px+pw/2, py+38, '#777', 11);
  txt(`💰 ${gs.gold}`, px+pw/2, py+54, '#2E7D32', 12);
  
  const by = py+ph-28, bh = 22;
  const canUp = t.level < 3 && gs.gold >= (s.upgrades[t.level]?s.upgrades[t.level].cost:99999);
  const uc = (s.upgrades[t.level]?s.upgrades[t.level].cost:0);
  ctx.fillStyle = canUp ? '#43A047' : '#666';
  rRect(px+10, by, pw*0.38, bh, bh/2); ctx.fill();
  txt(t.level>=3?'⭐ 已满级':`⬆️ 升级 ${uc}💰`, px+10+pw*0.38/2, by+bh/2, canUp?'#fff':'#888', 11);
  const sv = Math.round((s.cost + s.upgrades.slice(0,t.level).reduce((a,u)=>a+(u.cost||0),0))*0.6);
  ctx.fillStyle = '#FF9800';
  rRect(px+pw-10-pw*0.38, by, pw*0.38, bh, bh/2); ctx.fill();
  txt(`💰 出售 ${sv}`, px+pw-10-pw*0.38/2, by+bh/2, '#fff', 11);
}

function drawTowerPreview(gs) {
  const stats = TOWER_STATS[SharedState.selectedTowerType];
  if (!stats) return;
  const names = { arrow: '弓箭塔', cannon: '石弹塔', magic: '魔法塔', ice: '冰霜塔', poison: '藤蔓塔' };
  const barH = 32;
  const barY = winH - UI.BOTTOM_BAR_H - barH - 4;
  ctx.fillStyle = '#FFF8E7';
  rRect(8, barY, winW - 16, barH, 10); ctx.fill();
  ctx.strokeStyle = '#A5D6A7';
  ctx.lineWidth = 2; rRect(8, barY, winW - 16, barH, 10); ctx.stroke();
  ctx.fillStyle = '#2E7D32';
  ctx.font = `bold ${Math.round(winW * 0.028)}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(
    `${names[SharedState.selectedTowerType]} · ${stats.desc} · 💰${stats.cost} · 射程${stats.range} · 攻击${stats.damage} · 点击空地放置`,
    winW / 2, barY + barH / 2
  );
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
        // 快跑小胖 — 圆滚滚 + 速度线
        const rs = sz*0.65;
        ctx.fillStyle = mainColor;
        ctx.beginPath(); ctx.arc(e.x, bodyY, rs*0.55, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(e.x-3, bodyY-2, 2.5, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x+3, bodyY-2, 2.5, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#333';
        ctx.beginPath(); ctx.arc(e.x-3, bodyY-2, 1.2, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x+3, bodyY-2, 1.2, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,183,77,0.5)'; ctx.lineWidth = 2;
        for (let d = 1; d <= 2; d++) {
          ctx.beginPath(); ctx.moveTo(e.x-rs*0.7-d*5, bodyY-3); ctx.lineTo(e.x-rs*0.5-d*5, bodyY-3); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(e.x-rs*0.7-d*5, bodyY+3); ctx.lineTo(e.x-rs*0.5-d*5, bodyY+3); ctx.stroke();
        }
        break;
      }
      case 'heavy': {
        // 大胖 — 圆润大块头
        const rs = sz*0.8;
        ctx.fillStyle = mainColor;
        ctx.beginPath(); ctx.arc(e.x, bodyY, rs*0.55, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = darkColor;
        ctx.beginPath(); ctx.arc(e.x, bodyY+rs*0.15, rs*0.45, 0, Math.PI, false); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(e.x-4, bodyY-3, 3, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x+4, bodyY-3, 3, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#333';
        ctx.beginPath(); ctx.arc(e.x-4, bodyY-3, 1.5, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x+4, bodyY-3, 1.5, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = '#333'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(e.x, bodyY+2, 4, 0.1, Math.PI-0.1); ctx.stroke();
        break;
      }
      case 'boss': {
        // 胖队长 — 带王冠的可爱大胖
        const rs = sz*0.75;
        ctx.fillStyle = mainColor;
        ctx.beginPath(); ctx.arc(e.x, bodyY, rs*0.55, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#FFD54F';
        ctx.beginPath();
        ctx.moveTo(e.x-rs*0.3, bodyY-rs*0.45);
        ctx.lineTo(e.x-rs*0.38, bodyY-rs*0.72);
        ctx.lineTo(e.x-rs*0.15, bodyY-rs*0.55);
        ctx.lineTo(e.x, bodyY-rs*0.78);
        ctx.lineTo(e.x+rs*0.15, bodyY-rs*0.55);
        ctx.lineTo(e.x+rs*0.38, bodyY-rs*0.72);
        ctx.lineTo(e.x+rs*0.3, bodyY-rs*0.45);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(e.x-5, bodyY-2, 3, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x+5, bodyY-2, 3, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#333';
        ctx.beginPath(); ctx.arc(e.x-5, bodyY-2, 1.5, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x+5, bodyY-2, 1.5, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(e.x, bodyY+4, 5, 0.15, Math.PI-0.15); ctx.stroke();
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
    // 缠绕效果（绿色粒子）
    if (e.poisonTimer > 0) {
      ctx.fillStyle = 'rgba(76,175,80,0.2)';
      ctx.beginPath(); ctx.arc(e.x, bodyY, sz+3, 0, Math.PI*2); ctx.fill();
      const t = Date.now()*0.003;
      ctx.fillStyle = 'rgba(129,199,132,0.5)';
      ctx.beginPath(); ctx.arc(e.x-4+Math.sin(t)*3, bodyY-sz-3, 2, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(e.x+4+Math.cos(t+1)*3, bodyY-sz-6, 1.5, 0, Math.PI*2); ctx.fill();
    }

    // ======= 进度条（避免红色血腥感） =======
    const bw=cs*0.55, bh=3.5, bx=e.x-bw/2, by=bodyY-sz*0.8-sz-6;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    rRect(bx-0.5, by-0.5, bw+1, bh+1, 2); ctx.fill();
    const hr = e.hp/e.maxHp;
    ctx.fillStyle = hr>0.5?'#66BB6A':hr>0.25?'#FFA726':'#FFB74D';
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
  const barH = UI.TOP_BAR_H;

  // 左上角品牌
  ctx.font = `bold ${Math.round(winW * 0.045)}px sans-serif`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F9A825';
  ctx.strokeStyle = '#5D4037'; ctx.lineWidth = 2;
  ctx.strokeText('小胖子快跑', 10, saTop + 14);
  ctx.fillText('小胖子快跑', 10, saTop + 14);

  // 胶囊状态条
  const pillH = 28, pillY = saTop + barH - pillH - 2;
  const pw = winW * 0.2;
  drawPillBadge(ctx, winW * 0.06, pillY, pw, pillH, '❤️', gs.lives, gs.lives <= 5 ? 'rgba(255,152,0,0.85)' : 'rgba(0,0,0,0.55)');
  drawPillBadge(ctx, winW * 0.06 + pw + 6, pillY, pw, pillH, '💰', gs.gold, 'rgba(0,0,0,0.55)');
  drawPillBadge(ctx, winW * 0.06 + (pw + 6) * 2, pillY, pw, pillH, '🌊', `${gs.wave}/${gs.totalWaves}`, 'rgba(0,0,0,0.55)');

  // 圆形暂停 → 设计图圆角方形
  const ps = 32, pcx = winW - 26, pcy = saTop + barH / 2 + 4;
  ctx.fillStyle = 'rgba(27,94,32,0.88)';
  rRect(pcx - ps / 2, pcy - ps / 2, ps, ps, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.5;
  rRect(pcx - ps / 2, pcy - ps / 2, ps, ps, 8); ctx.stroke();
  txt(SharedState.isPaused ? '▶' : '⏸', pcx, pcy, '#fff', 14);

  // 底部深绿选塔栏
  const by = winH - UI.BOTTOM_BAR_H;
  drawBottomTowerBar(ctx, 0, by, winW, UI.BOTTOM_BAR_H);
  const types = ['arrow', 'cannon', 'magic', 'ice', 'poison'];
  const slotPad = 6;
  const iw = (winW - slotPad * (types.length + 1)) / types.length;
  for (let i = 0; i < types.length; i++) {
    const s = TOWER_STATS[types[i]];
    const aff = gs.gold >= s.cost;
    const selected = SharedState.selectedTowerType === types[i];
    const sx = slotPad + i * (iw + slotPad);
    const sy = by + 6;
    ctx.fillStyle = selected ? 'rgba(129,199,132,0.35)' : 'rgba(0,0,0,0.25)';
    rRect(sx, sy, iw, UI.BOTTOM_BAR_H - 12, 8); ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#A5D6A7'; ctx.lineWidth = 2;
      ctx.shadowColor = '#81C784'; ctx.shadowBlur = 8;
      rRect(sx, sy, iw, UI.BOTTOM_BAR_H - 12, 8); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    ctx.font = `${Math.round(Math.min(iw * 0.45, 24))}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = aff ? '#fff' : '#888';
    ctx.fillText(s.icon || '🔵', sx + iw / 2, sy + (UI.BOTTOM_BAR_H - 12) * 0.38);
    ctx.font = `bold ${Math.round(10)}px sans-serif`;
    ctx.fillStyle = aff ? '#FFEB3B' : '#666';
    ctx.fillText(`💰${s.cost}`, sx + iw / 2, sy + (UI.BOTTOM_BAR_H - 12) * 0.78);
  }

  const bb = _getGridOffset().y + cs * 9;
  if (!gs.waveInProgress && gs.nextWaveReady && !gs.gameOver && !gs.victory) {
    const al = Math.sin(Date.now() * 0.004) * 0.15 + 0.9;
    const bw = winW * 0.82, bh = 34;
    drawRibbonBanner(ctx, (winW - bw) / 2, bb + 6, bw, bh,
      `🌊 第${gs.wave + 1}波 · 点击空地部署防御`, al);
  }
}

function drawModal(gs, victory) {
  ctx.fillStyle = 'rgba(0,0,0,0.68)';
  ctx.fillRect(0, 0, winW, winH);
  const mw = winW * 0.82, mh = winH * 0.44, mx = (winW - mw) / 2, my = (winH - mh) / 2;

  ctx.fillStyle = victory ? 'rgba(27,60,30,0.95)' : 'rgba(30,30,30,0.95)';
  rRect(mx, my, mw, mh, 18); ctx.fill();
  ctx.strokeStyle = victory ? '#66BB6A' : '#FFB74D';
  ctx.lineWidth = 3; rRect(mx, my, mw, mh, 18); ctx.stroke();

  txt(victory ? '🏆' : '😔', winW / 2, my + mh * 0.12, null, winW * 0.12);
  drawOutlinedText(ctx, victory ? '胜利！' : '挑战失败', winW / 2, my + mh * 0.28,
    winW * 0.07, victory ? '#A5D6A7' : '#FFB74D', victory ? '#1B5E20' : '#4E342E');

  // 统计内嵌框 — 横向排列
  const sx = mx + mw * 0.06, sy = my + mh * 0.38, sw = mw * 0.88, sh = mh * 0.24;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  rRect(sx, sy, sw, sh, 10); ctx.fill();
  const stats = [
    { icon: '❤️', text: `剩余生命: ${gs.lives}`, color: '#fff' },
    { icon: '⭐', text: `击退: ${gs.enemiesKilled}`, color: '#CE93D8' },
    { icon: '🌊', text: `到达波次: ${gs.wave}/${gs.totalWaves}`, color: '#90CAF9' },
  ];
  const colW = sw / 3;
  stats.forEach((st, i) => {
    const cx = sx + colW * i + colW / 2;
    ctx.font = `${Math.round(11)}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = st.color;
    ctx.fillText(`${st.icon} ${st.text}`, cx, sy + sh / 2);
    if (i > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(sx + colW * i, sy + 8); ctx.lineTo(sx + colW * i, sy + sh - 8); ctx.stroke();
      ctx.setLineDash([]);
    }
  });

  if (victory) {
    const lv = LEVELS.find(l => l.id === gs.levelId);
    if (lv) {
      let stars = 1;
      if (gs.lives >= lv.stars.two) stars = 2;
      if (gs.lives >= lv.stars.three) stars = 3;
      drawStarRow(ctx, winW / 2 - winW * 0.12, my + mh * 0.68, stars, winW * 0.07, 8);
    }
  }

  const bw2 = mw * 0.62, bh2 = 44;
  const isNext = victory && gs.levelId < LEVELS.length && SharedState.unlockedLevels.includes(gs.levelId + 1);
  const btnColor = isNext ? '#43A047' : (victory ? '#388E3C' : '#FF9800');
  btn((winW - bw2) / 2, my + mh * 0.78, bw2, bh2, btnColor, 12);
  txt(isNext ? '➡️ 下一关' : '🔄 再来一次', winW / 2, my + mh * 0.78 + bh2 / 2, '#fff', winW * 0.042);
}

function drawSettings() {
  clear(); drawMeadowBackground(ctx, winW, winH);
  const top = SAFE_AREA.top;
  txt('← 返回', 36, top + 28, '#555', winW * 0.04, 'left');
  drawOutlinedText(ctx, '设置', winW / 2, top + 28, winW * 0.065, '#2E7D32', '#fff');

  const iy = top + 88, rw = winW * 0.88, rh = 52, rx = (winW - rw) / 2;
  drawSettingsRow(ctx, rx, iy, rw, rh, '🎵', '背景音乐:', SharedState.settings.music);
  drawSettingsRow(ctx, rx, iy + rh + 14, rw, rh, '🔊', '游戏音效:', SharedState.settings.sfx);

  const bw = rw * 0.85, bh = 50;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.3)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  btn(rx + (rw - bw) / 2, winH - 130, bw, bh, '#FF7043', 12);
  ctx.restore();
  ctx.font = `bold ${Math.round(15)}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText('🗑️  清除所有存档', winW / 2, winH - 105);
}

// ======== Exports ========
module.exports = {
  initRenderer, drawMenu, drawLevelSelect, drawGame, drawSettings,
  get winW(){return winW}, get winH(){return winH},
  getCellSize: () => _getCellSize ? _getCellSize() : 40,
  getGridOffset: () => _getGridOffset ? _getGridOffset() : { x: 0, y: SAFE_AREA.top + UI.TOP_BAR_H },
  UI,
};
