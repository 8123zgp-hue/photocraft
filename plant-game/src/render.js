'use strict';

const { countItems } = require('./core/warehouse');
const { plotStatus } = require('./core/garden');
const { getPlantType, seedIdOf, PLANT_ORDER } = require('./data/plants');

const COLORS = {
  bg: '#FBF6EF',
  surface: '#FFFFFF',
  surfaceSoft: '#F4EEE5',
  text: '#3B3630',
  muted: '#948B80',
  border: 'rgba(59, 54, 48, 0.14)',
  green: '#7FA07A',
  greenSoft: '#EAF1E6',
  gold: '#E9B85C',
  soil: '#E7D8C3',
  stem: '#8FAE7F',
  leaf: '#9DBF8B',
  petalCore: '#F7E7B0'
};

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fillEllipse(ctx, cx, cy, rx, ry) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function text(ctx, value, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = (weight || 'normal') + ' ' + size + 'px sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function drawPill(ctx, x, y, w, h, label) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = COLORS.surface;
  ctx.fill();
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 0.5, 12, COLORS.text, 'center', 'normal');
}

function drawPlant(ctx, cx, baseY, size, type, kind, progress) {
  ctx.fillStyle = COLORS.soil;
  fillEllipse(ctx, cx, baseY, size * 0.46, size * 0.15);

  if (kind === 'empty') return;

  const stemH = size * (0.42 + 0.4 * progress);
  const topY = baseY - stemH;

  ctx.strokeStyle = COLORS.stem;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, baseY - size * 0.04);
  ctx.quadraticCurveTo(cx - size * 0.08, baseY - stemH * 0.5, cx, topY);
  ctx.stroke();

  ctx.fillStyle = COLORS.leaf;
  fillEllipse(ctx, cx - size * 0.12, baseY - stemH * 0.55, size * 0.1, size * 0.05);

  if (kind === 'growing') {
    ctx.fillStyle = type.color;
    ctx.beginPath();
    ctx.arc(cx, topY, size * 0.16, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const pr = size * 0.22;
  ctx.fillStyle = type.color;
  for (let i = 0; i < 5; i += 1) {
    const angle = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(angle) * pr * 0.7, topY + Math.sin(angle) * pr * 0.7, pr * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.petalCore;
  ctx.beginPath();
  ctx.arc(cx, topY, pr * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawHeader(ctx, W, state) {
  text(ctx, '我的小花园', 16, 28, 20, COLORS.text, 'left', 'bold');

  const y = 48;
  const h = 32;
  drawPill(ctx, 16, y, 88, h, '金币 ' + state.coins);
  drawPill(ctx, 112, y, 64, h, 'Lv.' + state.level);
  drawPill(ctx, 184, y, Math.max(96, W - 200), h,
    '仓库 ' + countItems(state.warehouse) + '/' + state.warehouse.capacity);
}

function drawPlotCard(ctx, rect, status, plot, selectedType) {
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fillStyle = COLORS.surface;
  ctx.fill();

  if (status.kind === 'locked') {
    if (ctx.setLineDash) ctx.setLineDash([6, 4]);
    ctx.strokeStyle = COLORS.muted;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (ctx.setLineDash) ctx.setLineDash([]);
    text(ctx, '未解锁', rect.x + rect.w / 2, rect.y + rect.h / 2 - 9, 13, COLORS.muted, 'center', 'normal');
    text(ctx, '50 金币解锁', rect.x + rect.w / 2, rect.y + rect.h / 2 + 13, 12, COLORS.gold, 'center', 'normal');
    return;
  }

  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  ctx.stroke();

  const type = status.type || null;
  if (type) {
    text(ctx, type.name, rect.x + 12, rect.y + 18, 13, COLORS.text, 'left', 'bold');
  }

  const iconSize = Math.min(rect.w, rect.h) * 0.62;
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + rect.h * 0.64;
  const progress = status.kind === 'growing' ? status.progress : 1;

  ctx.save();
  if (status.kind === 'cooldown') ctx.globalAlpha = 0.5;
  drawPlant(ctx, cx, baseY, iconSize, type || { color: COLORS.muted },
    status.kind === 'cooldown' ? 'mature' : status.kind, progress);
  ctx.restore();

  if (status.kind === 'growing') {
    const barX = rect.x + 12;
    const barW = rect.w - 24;
    const barY = rect.y + rect.h - 30;
    roundRect(ctx, barX, barY, barW, 5, 2.5);
    ctx.fillStyle = COLORS.surfaceSoft;
    ctx.fill();
    roundRect(ctx, barX, barY, Math.max(2, barW * status.progress), 5, 2.5);
    ctx.fillStyle = COLORS.green;
    ctx.fill();
  }

  let hint = '点击种下';
  if (status.kind === 'growing') {
    hint = '浇水 ' + plot.plant.waters + '/' + type.maxWaters;
  } else if (status.kind === 'mature') {
    hint = '点击收获';
  } else if (status.kind === 'cooldown') {
    hint = '恢复 ' + Math.ceil(status.remainMs / 1000) + 's';
  } else if (status.kind === 'empty') {
    const picked = getPlantType(selectedType);
    hint = picked ? '点击种下 ' + picked.name : '点击种下';
  }

  text(ctx, hint, rect.x + rect.w / 2, rect.y + rect.h - 14, 12,
    status.kind === 'mature' ? COLORS.green : COLORS.muted, 'center', 'normal');
}

function drawBottom(ctx, W, H, layout, state, selectedType) {
  const top = H - layout.bottomH;
  ctx.fillStyle = COLORS.surface;
  ctx.fillRect(0, top, W, layout.bottomH);
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, top);
  ctx.lineTo(W, top);
  ctx.stroke();

  for (let i = 0; i < PLANT_ORDER.length; i += 1) {
    const typeId = PLANT_ORDER[i];
    const type = getPlantType(typeId);
    const rect = layout.chips[i];
    const count = state.warehouse.items[seedIdOf(typeId)] || 0;
    const selected = typeId === selectedType;

    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fillStyle = selected ? COLORS.greenSoft : COLORS.surface;
    ctx.fill();
    ctx.strokeStyle = selected ? COLORS.green : COLORS.border;
    ctx.lineWidth = selected ? 2 : 1;
    ctx.stroke();

    ctx.fillStyle = type.color;
    ctx.beginPath();
    ctx.arc(rect.x + 18, rect.y + rect.h / 2, 7, 0, Math.PI * 2);
    ctx.fill();

    text(ctx, type.name, rect.x + 32, rect.y + rect.h / 2 - 8, 12, COLORS.text, 'left', 'normal');
    text(ctx, '种子 x' + count, rect.x + 32, rect.y + rect.h / 2 + 10, 11, COLORS.muted, 'left', 'normal');
  }

  const btn = layout.expandRect;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fillStyle = COLORS.surface;
  ctx.fill();
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, '扩容仓库 +8 · 50 金币', btn.x + btn.w / 2, btn.y + btn.h / 2, 13, COLORS.text, 'center', 'normal');
}

function drawToast(ctx, W, message, top) {
  ctx.font = '13px sans-serif';
  const boxW = Math.min(W - 48, ctx.measureText(message).width + 32);
  const boxH = 34;
  const x = (W - boxW) / 2;
  const y = top + 6;

  roundRect(ctx, x, y, boxW, boxH, boxH / 2);
  ctx.fillStyle = 'rgba(59, 54, 48, 0.9)';
  ctx.fill();
  text(ctx, message, W / 2, y + boxH / 2, 13, '#FFFFFF', 'center', 'normal');
}

function draw(ctx, view) {
  const { W, H, layout, state, now, selectedType, toast } = view;

  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, W, H);

  drawHeader(ctx, W, state);

  for (let i = 0; i < layout.plots.length; i += 1) {
    const plot = state.plots[i];
    if (!plot) continue;
    drawPlotCard(ctx, layout.plots[i], plotStatus(plot, now), plot, selectedType);
  }

  drawBottom(ctx, W, H, layout, state, selectedType);

  if (toast) drawToast(ctx, W, toast, layout.headerH);
}

module.exports = { draw };
