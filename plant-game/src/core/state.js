'use strict';

const SAVE_VERSION = 1;
const XP_PER_LEVEL = 100;

function createPlot(id, unlocked) {
  return { id, unlocked, plant: null };
}

function createInitialState() {
  const plots = [];
  for (let i = 0; i < 6; i += 1) {
    plots.push(createPlot(i, i < 4));
  }
  return {
    version: SAVE_VERSION,
    coins: 60,
    xp: 0,
    level: 1,
    warehouse: {
      capacity: 24,
      items: {
        seed_light_bud: 3,
        seed_water_bud: 2,
        seed_flower_bud: 2
      }
    },
    plots
  };
}

function levelForXp(xp) {
  const value = xp > 0 ? xp : 0;
  return 1 + Math.floor(value / XP_PER_LEVEL);
}

function addXp(state, amount) {
  const gain = amount > 0 ? amount : 0;
  const before = levelForXp(state.xp);
  state.xp += gain;
  state.level = levelForXp(state.xp);
  let reward = 0;
  if (state.level > before) {
    reward = (state.level - before) * 20;
    state.coins += reward;
  }
  return { level: state.level, levelUp: state.level > before, reward };
}

function normalizeState(raw) {
  if (!raw || raw.version !== SAVE_VERSION || !Array.isArray(raw.plots) || !raw.warehouse) {
    return createInitialState();
  }
  if (raw.plots.length < 6) {
    return createInitialState();
  }
  const items = raw.warehouse.items && typeof raw.warehouse.items === 'object'
    ? raw.warehouse.items
    : {};
  return {
    version: SAVE_VERSION,
    coins: raw.coins > 0 ? raw.coins : 0,
    xp: raw.xp > 0 ? raw.xp : 0,
    level: levelForXp(raw.xp),
    warehouse: {
      capacity: raw.warehouse.capacity > 0 ? raw.warehouse.capacity : 24,
      items
    },
    plots: raw.plots
  };
}

module.exports = { createInitialState, levelForXp, addXp, normalizeState, SAVE_VERSION, XP_PER_LEVEL };
