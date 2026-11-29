'use strict';

const platform = require('./platform');
const { computeLayout, hit } = require('./layout');
const { draw } = require('./render');
const { createInitialState, normalizeState } = require('./core/state');
const { plantSeed, waterPlot, harvestPlot, plotStatus } = require('./core/garden');
const { getPlantType, PLANT_ORDER } = require('./data/plants');
const { expandWarehouse } = require('./core/warehouse');

const SAVE_KEY = 'plant_game_state_v1';
const UNLOCK_COST = 50;
const EXPAND_COST = 50;
const EXPAND_AMOUNT = 8;
const TOAST_MS = 1800;

function start() {
  const canvas = platform.createCanvas();
  const ctx = canvas.getContext('2d');
  const info = platform.getSystemInfo();
  const dpr = info.pixelRatio || 1;
  const W = info.windowWidth || info.screenWidth || 375;
  const H = info.windowHeight || info.screenHeight || 667;

  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  if (typeof ctx.setTransform === 'function') {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  } else {
    ctx.scale(dpr, dpr);
  }

  const layout = computeLayout(W, H);
  const state = loadState();
  let selectedType = PLANT_ORDER[0];
  let toast = '';
  let toastUntil = 0;

  function loadState() {
    const saved = platform.readSave(SAVE_KEY);
    if (!saved) return createInitialState();
    try {
      const raw = typeof saved === 'string' ? JSON.parse(saved) : saved;
      return normalizeState(raw);
    } catch (e) {
      return createInitialState();
    }
  }

  function saveState() {
    platform.writeSave(SAVE_KEY, JSON.stringify(state));
  }

  function showToast(message) {
    toast = message;
    toastUntil = Date.now() + TOAST_MS;
  }

  function tapPlot(index, now) {
    const plot = state.plots[index];
    const status = plotStatus(plot, now);

    if (status.kind === 'locked') {
      if (state.coins >= UNLOCK_COST) {
        state.coins -= UNLOCK_COST;
        plot.unlocked = true;
        showToast('解锁了一块新田地');
        saveState();
      } else {
        showToast('金币不够，需要 ' + UNLOCK_COST);
      }
      return;
    }

    if (status.kind === 'empty') {
      const result = plantSeed(state, index, selectedType, now);
      if (result.ok) {
        showToast('种下了 ' + result.type.name);
        saveState();
      } else {
        showToast(result.error);
      }
      return;
    }

    if (status.kind === 'growing') {
      const result = waterPlot(state, index, now);
      if (result.ok) {
        showToast('浇了水，长得更快了');
        saveState();
      } else {
        showToast(result.error);
      }
      return;
    }

    if (status.kind === 'mature') {
      const result = harvestPlot(state, index, now);
      if (result.ok) {
        let message = '收获 +' + result.xp + '经验 +' + result.coins + '金币';
        if (result.seedsAdded > 0) message += ' +' + result.seedsAdded + '种子';
        if (result.overflow > 0) message += '（仓库已满）';
        if (result.levelUp) message += ' · 升到 Lv.' + result.level;
        showToast(message);
        saveState();
      } else {
        showToast(result.error);
      }
      return;
    }

    if (status.kind === 'cooldown') {
      showToast('母株恢复中，还剩 ' + Math.ceil(status.remainMs / 1000) + ' 秒');
    }
  }

  function handleTap(x, y) {
    const now = Date.now();

    if (hit(layout.expandRect, x, y)) {
      if (state.coins >= EXPAND_COST) {
        state.coins -= EXPAND_COST;
        expandWarehouse(state.warehouse, EXPAND_AMOUNT);
        showToast('仓库扩容到 ' + state.warehouse.capacity);
        saveState();
      } else {
        showToast('金币不够，需要 ' + EXPAND_COST);
      }
      return;
    }

    for (let i = 0; i < layout.chips.length; i += 1) {
      if (hit(layout.chips[i], x, y)) {
        selectedType = PLANT_ORDER[i];
        showToast('已选择 ' + getPlantType(selectedType).name);
        return;
      }
    }

    for (let i = 0; i < layout.plots.length; i += 1) {
      if (hit(layout.plots[i], x, y)) {
        tapPlot(i, now);
        return;
      }
    }
  }

  platform.onTouchStart(function onTap(event) {
    const touch = event && event.touches && event.touches[0];
    if (!touch) return;
    const x = typeof touch.clientX === 'number' ? touch.clientX : touch.pageX;
    const y = typeof touch.clientY === 'number' ? touch.clientY : touch.pageY;
    handleTap(x, y);
  });

  function frame() {
    const now = Date.now();
    if (toast && now > toastUntil) toast = '';
    draw(ctx, { W, H, layout, state, now, selectedType, toast });
    platform.requestFrame(frame);
  }

  platform.requestFrame(frame);
}

module.exports = { start };
