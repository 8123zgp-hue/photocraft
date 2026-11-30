'use strict';

function computeLayout(W, H) {
  const M = 16;
  const gap = 12;
  const headerH = 92;
  const bottomH = 124;
  const cols = 2;
  const rows = 3;

  const gridTop = headerH;
  const gridBottom = H - bottomH;
  const cellW = (W - M * 2 - gap) / cols;
  const cellH = Math.max(84, (gridBottom - gridTop - gap * (rows - 1)) / rows);

  const plots = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      plots.push({
        x: M + c * (cellW + gap),
        y: gridTop + r * (cellH + gap),
        w: cellW,
        h: cellH
      });
    }
  }

  const chipY = H - bottomH + 8;
  const chipH = 56;
  const chipW = (W - M * 2 - gap * 2) / 3;
  const chips = [];
  for (let i = 0; i < 3; i += 1) {
    chips.push({ x: M + i * (chipW + gap), y: chipY, w: chipW, h: chipH });
  }

  const expandRect = { x: M, y: H - 46, w: W - M * 2, h: 34 };

  return { W, H, M, gap, headerH, bottomH, plots, chips, expandRect };
}

function hit(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

module.exports = { computeLayout, hit };
