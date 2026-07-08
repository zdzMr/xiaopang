// ============ UI 绘制工具（对齐 docs/screenshots 设计图） ============

const UI = {
  BOTTOM_BAR_H: 58,
  TOP_BAR_H: 46,
};

function rRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
}

function drawMeadowBackground(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#87CEEB');
  g.addColorStop(0.28, '#B8E6F5');
  g.addColorStop(0.55, '#A5D86A');
  g.addColorStop(1, '#558B2F');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 远山
  ctx.fillStyle = 'rgba(76,175,80,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.52);
  ctx.lineTo(w * 0.2, h * 0.38);
  ctx.lineTo(w * 0.45, h * 0.48);
  ctx.lineTo(w * 0.7, h * 0.36);
  ctx.lineTo(w, h * 0.5);
  ctx.lineTo(w, h * 0.65);
  ctx.lineTo(0, h * 0.65);
  ctx.closePath(); ctx.fill();

  // 远景小路
  ctx.strokeStyle = 'rgba(139,90,43,0.25)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(w * 0.1, h * 0.62);
  ctx.quadraticCurveTo(w * 0.5, h * 0.55, w * 0.9, h * 0.62);
  ctx.stroke();

  // 云朵
  [[0.18, 0.12, 1], [0.62, 0.08, 0.85], [0.82, 0.16, 0.7]].forEach(([px, py, sc]) => {
    drawCloud(ctx, w * px, h * py, sc);
  });

  // 草地小花
  for (let i = 0; i < 18; i++) {
    const fx = (i * 47 + 13) % w;
    const fy = h * 0.68 + (i * 29 % (h * 0.28));
    drawFlower(ctx, fx, fy, i % 2 === 0 ? '#fff' : '#FFEB3B');
  }

  // 飘动叶子
  const t = Date.now() * 0.00035;
  for (let i = 0; i < 12; i++) {
    const px = (Math.sin(t + i * 2.3) * 0.35 + 0.5) * w;
    const py = h * (0.15 + (i % 5) * 0.12) + Math.cos(t * 0.8 + i) * 12;
    ctx.save(); ctx.translate(px, py); ctx.rotate(t + i);
    ctx.fillStyle = 'rgba(76,175,80,0.45)';
    ctx.fillRect(-5, -1.5, 10, 3);
    ctx.restore();
  }
}

function drawCloud(ctx, x, y, sc) {
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  const s = 14 * sc;
  ctx.beginPath();
  ctx.arc(x, y, s, 0, Math.PI * 2);
  ctx.arc(x + s * 0.9, y - s * 0.2, s * 0.75, 0, Math.PI * 2);
  ctx.arc(x + s * 1.6, y, s * 0.65, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlower(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4CAF50';
  ctx.fillRect(x - 0.5, y, 1, 4);
}

function drawOutlinedText(ctx, text, x, y, size, fill, stroke, align, glow) {
  ctx.font = `bold ${Math.round(size)}px sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  if (glow) {
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = size * 0.8;
    ctx.fillStyle = glow;
    ctx.fillText(text, x, y);
    ctx.restore();
  }
  ctx.lineWidth = Math.max(3, size * 0.12);
  ctx.strokeStyle = stroke || '#fff';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill || '#2E7D32';
  ctx.fillText(text, x, y);
}

function drawCastleIcon(ctx, x, y, s) {
  // 主塔身
  ctx.fillStyle = '#D7CCC8';
  rRect(ctx, x - s * 0.42, y - s * 0.05, s * 0.84, s * 0.5, 3); ctx.fill();
  // 木门
  ctx.fillStyle = '#6D4C41';
  rRect(ctx, x - s * 0.1, y + s * 0.12, s * 0.2, s * 0.28, 2); ctx.fill();
  // 左塔
  ctx.fillStyle = '#BCAAA4';
  ctx.fillRect(x - s * 0.52, y - s * 0.32, s * 0.18, s * 0.28);
  ctx.fillStyle = '#43A047';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.52, y - s * 0.32);
  ctx.lineTo(x - s * 0.43, y - s * 0.52);
  ctx.lineTo(x - s * 0.34, y - s * 0.32);
  ctx.fill();
  // 右塔
  ctx.fillStyle = '#BCAAA4';
  ctx.fillRect(x + s * 0.34, y - s * 0.32, s * 0.18, s * 0.28);
  ctx.fillStyle = '#43A047';
  ctx.beginPath();
  ctx.moveTo(x + s * 0.34, y - s * 0.32);
  ctx.lineTo(x + s * 0.43, y - s * 0.52);
  ctx.lineTo(x + s * 0.52, y - s * 0.32);
  ctx.fill();
  // 中塔
  ctx.fillStyle = '#BCAAA4';
  ctx.fillRect(x - s * 0.12, y - s * 0.42, s * 0.24, s * 0.22);
  ctx.fillStyle = '#66BB6A';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.12, y - s * 0.42);
  ctx.lineTo(x, y - s * 0.62);
  ctx.lineTo(x + s * 0.12, y - s * 0.42);
  ctx.fill();
  // 旗帜
  ctx.fillStyle = '#43A047';
  ctx.fillRect(x - s * 0.48, y - s * 0.38, 2, s * 0.18);
  ctx.fillRect(x + s * 0.46, y - s * 0.38, 2, s * 0.18);
  ctx.fillStyle = '#A5D6A7';
  ctx.fillRect(x - s * 0.46, y - s * 0.38, s * 0.12, s * 0.08);
  ctx.fillRect(x + s * 0.48, y - s * 0.38, s * 0.12, s * 0.08);
}

function drawGradientButton(ctx, x, y, w, h, c1, c2, icon, label) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.25)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, c2); g.addColorStop(1, c1);
  ctx.fillStyle = g;
  rRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  rRect(ctx, x + 2, y + 2, w - 4, h * 0.35, 10); ctx.fill();
  ctx.font = `${Math.round(h * 0.42)}px sans-serif`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(icon, x + 18, y + h / 2);
  ctx.font = `bold ${Math.round(h * 0.38)}px sans-serif`;
  ctx.fillText(label, x + 18 + h * 0.5, y + h / 2);
  ctx.restore();
}

function drawMiniLevelMap(ctx, lv, x, y, w, h, locked) {
  ctx.save();
  rRect(ctx, x, y, w, h, 8); ctx.clip();
  ctx.fillStyle = locked ? '#BDBDBD' : '#7CB342';
  ctx.fillRect(x, y, w, h);
  const cell = Math.min(w, h) / 9;
  const ox = x + (w - cell * 9) / 2;
  const oy = y + (h - cell * 9) / 2;
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
    const gx = ox + c * cell, gy = oy + r * cell;
    if (lv.map[r][c] === 1) {
      ctx.fillStyle = locked ? '#9E9E9E' : '#8D6E63';
      ctx.fillRect(gx + 1, gy + 1, cell - 2, cell - 2);
    } else {
      ctx.fillStyle = locked ? '#E0E0E0' : '#689F38';
      ctx.fillRect(gx + 1, gy + 1, cell - 2, cell - 2);
    }
  }
  if (locked) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x, y, w, h);
    ctx.font = `${Math.round(w * 0.35)}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🔒', x + w / 2, y + h / 2);
  }
  ctx.restore();
}

function drawStarRow(ctx, x, y, earned, size, gap) {
  for (let i = 0; i < 3; i++) {
    const sx = x + i * (size + gap);
    if (i < earned) {
      ctx.font = `${Math.round(size)}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('⭐', sx + size / 2, y);
    } else {
      ctx.fillStyle = '#CFD8DC';
      ctx.beginPath(); ctx.arc(sx + size / 2, y, size * 0.38, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawLevelCard(ctx, lv, x, y, w, h, unlocked, earnedStars) {
  ctx.fillStyle = '#fff';
  rRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = unlocked ? '#A5D6A7' : '#E0E0E0';
  ctx.lineWidth = 2; rRect(ctx, x, y, w, h, 12); ctx.stroke();

  const thumbW = w * 0.38;
  drawMiniLevelMap(ctx, lv, x + 8, y + 8, thumbW - 8, h - 16, !unlocked);

  const tx = x + thumbW + 8;
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.font = `bold ${Math.round(w * 0.11)}px sans-serif`;
  ctx.fillStyle = unlocked ? '#2E7D32' : '#9E9E9E';
  ctx.fillText(unlocked ? lv.name : '未解锁', tx, y + 12);
  ctx.font = `${Math.round(w * 0.08)}px sans-serif`;
  ctx.fillStyle = unlocked ? '#43A047' : '#BDBDBD';
  ctx.fillText(unlocked ? `第 ${lv.id} 关` : '完成前置关卡', tx, y + 12 + w * 0.11);
  ctx.font = `${Math.round(w * 0.065)}px sans-serif`;
  ctx.fillStyle = unlocked ? '#666' : '#999';
  const desc = unlocked ? lv.desc : '完成前置关卡即可解锁';
  ctx.fillText(desc.length > 12 ? desc.slice(0, 12) + '…' : desc, tx, y + h - 38);
  if (unlocked) drawStarRow(ctx, tx, y + h - 22, earnedStars, w * 0.09, 4);
}

function drawPillBadge(ctx, x, y, w, h, icon, text, bg) {
  ctx.fillStyle = bg || 'rgba(0,0,0,0.55)';
  rRect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.font = `bold ${Math.round(h * 0.55)}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${icon} ${text}`, x + w / 2, y + h / 2);
}

function drawLockedSlotCard(ctx, x, y, w, h) {
  ctx.fillStyle = '#fff';
  rRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#E0E0E0';
  ctx.lineWidth = 2; rRect(ctx, x, y, w, h, 12); ctx.stroke();

  const thumbW = w * 0.38;
  ctx.save();
  rRect(ctx, x + 8, y + 8, thumbW - 8, h - 16, 8); ctx.clip();
  ctx.fillStyle = '#BDBDBD';
  ctx.fillRect(x + 8, y + 8, thumbW - 8, h - 16);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x + 8, y + 8, thumbW - 8, h - 16);
  ctx.font = `${Math.round(w * 0.35)}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('🔒', x + 8 + (thumbW - 8) / 2, y + h / 2);
  ctx.restore();

  const tx = x + thumbW + 8;
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.font = `bold ${Math.round(w * 0.11)}px sans-serif`;
  ctx.fillStyle = '#9E9E9E';
  ctx.fillText('未解锁', tx, y + 12);
  ctx.font = `${Math.round(w * 0.065)}px sans-serif`;
  ctx.fillStyle = '#999';
  ctx.fillText('完成前置关卡即可解锁', tx, y + h - 38);
}

function drawBottomTowerBar(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = -2;
  ctx.fillStyle = 'rgba(27,94,32,0.94)';
  rRect(ctx, x + 6, y, w - 12, h, 14); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(129,199,132,0.5)';
  ctx.lineWidth = 2;
  rRect(ctx, x + 6, y, w - 12, h, 14); ctx.stroke();
}

function drawRibbonBanner(ctx, x, y, w, h, text, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha != null ? alpha : 1;
  ctx.fillStyle = 'rgba(27,94,32,0.92)';
  ctx.beginPath();
  ctx.moveTo(x + 12, y);
  ctx.lineTo(x + w - 12, y);
  ctx.lineTo(x + w, y + h / 2);
  ctx.lineTo(x + w - 12, y + h);
  ctx.lineTo(x + 12, y + h);
  ctx.lineTo(x, y + h / 2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(129,199,132,0.9)';
  ctx.lineWidth = 2; ctx.stroke();
  ctx.font = `bold ${Math.round(h * 0.38)}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

function drawSettingsRow(ctx, x, y, w, h, icon, label, on) {
  ctx.fillStyle = '#FFF8E7';
  rRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#A5D6A7';
  ctx.lineWidth = 2; rRect(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.font = `${Math.round(h * 0.45)}px sans-serif`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2E7D32';
  ctx.fillText(icon, x + 16, y + h / 2);
  ctx.font = `bold ${Math.round(h * 0.38)}px sans-serif`;
  ctx.fillStyle = '#444';
  ctx.fillText(label, x + 16 + h * 0.45, y + h / 2);
  const bx = x + w - 56, by = y + h / 2 - 10;
  ctx.fillStyle = on ? '#43A047' : '#BDBDBD';
  rRect(ctx, bx, by, 20, 20, 4); ctx.fill();
  if (on) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx + 4, by + 10); ctx.lineTo(bx + 9, by + 15); ctx.lineTo(bx + 16, by + 6); ctx.stroke();
  }
  ctx.font = `${Math.round(h * 0.34)}px sans-serif`;
  ctx.fillStyle = '#666';
  ctx.fillText(on ? '开' : '关', bx + 28, y + h / 2);
}

function drawPathMarker(ctx, x, y, cs, type) {
  if (type === 'spawn') {
    // 入口木牌（避免骷髅等恐怖元素）
    ctx.fillStyle = '#8D6E63';
    rRect(ctx, x - cs * 0.12, y + cs * 0.05, cs * 0.24, cs * 0.42, 2); ctx.fill();
    ctx.fillStyle = '#FFECB3';
    rRect(ctx, x - cs * 0.32, y - cs * 0.38, cs * 0.64, cs * 0.38, 4); ctx.fill();
    ctx.strokeStyle = '#6D4C41'; ctx.lineWidth = 1.5;
    rRect(ctx, x - cs * 0.32, y - cs * 0.38, cs * 0.64, cs * 0.38, 4); ctx.stroke();
    ctx.fillStyle = '#2E7D32';
    ctx.font = `bold ${Math.round(cs * 0.22)}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('入口', x, y - cs * 0.19);
  } else {
    ctx.fillStyle = '#78909C';
    ctx.fillRect(x - cs * 0.25, y - cs * 0.15, cs * 0.5, cs * 0.35);
    ctx.fillStyle = '#1565C0';
    ctx.beginPath(); ctx.moveTo(x, y - cs * 0.45); ctx.lineTo(x - cs * 0.22, y - cs * 0.15); ctx.lineTo(x + cs * 0.22, y - cs * 0.15); ctx.closePath(); ctx.fill();
  }
}

module.exports = {
  UI, rRect, drawMeadowBackground, drawOutlinedText, drawCastleIcon,
  drawGradientButton, drawLevelCard, drawLockedSlotCard, drawPillBadge,
  drawBottomTowerBar, drawRibbonBanner, drawSettingsRow, drawStarRow, drawPathMarker,
};
