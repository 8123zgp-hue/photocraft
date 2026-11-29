'use strict';

function getTT() {
  return typeof tt !== 'undefined' ? tt : null;
}

function getSystemInfo() {
  const api = getTT();
  if (api && typeof api.getSystemInfoSync === 'function') {
    try {
      return api.getSystemInfoSync();
    } catch (e) {
      return { windowWidth: 375, windowHeight: 667, pixelRatio: 1 };
    }
  }
  return { windowWidth: 375, windowHeight: 667, pixelRatio: 1 };
}

function createCanvas() {
  const api = getTT();
  if (!api || typeof api.createCanvas !== 'function') {
    throw new Error('抖音小游戏环境不可用：缺少 tt.createCanvas');
  }
  return api.createCanvas();
}

function onTouchStart(handler) {
  const api = getTT();
  if (api && typeof api.onTouchStart === 'function') {
    api.onTouchStart(handler);
  }
}

function readSave(key) {
  const api = getTT();
  if (!api || typeof api.getStorageSync !== 'function') return null;
  try {
    return api.getStorageSync(key);
  } catch (e) {
    return null;
  }
}

function writeSave(key, value) {
  const api = getTT();
  if (!api) return;
  try {
    if (typeof api.setStorageSync === 'function') {
      api.setStorageSync(key, value);
    } else if (typeof api.setStorage === 'function') {
      api.setStorage({ key, data: value });
    }
  } catch (e) {
    // 存档失败不影响游戏继续运行
  }
}

function requestFrame(callback) {
  if (typeof requestAnimationFrame === 'function') {
    return requestAnimationFrame(callback);
  }
  return setTimeout(callback, 16);
}

module.exports = { getSystemInfo, createCanvas, onTouchStart, readSave, writeSave, requestFrame };
