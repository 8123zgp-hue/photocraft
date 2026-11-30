'use strict';

const { getPlantType, seedIdOf } = require('../data/plants');
const { addItem, removeItem } = require('./warehouse');
const { addXp } = require('./state');

function growDurationMs(plant) {
  const type = getPlantType(plant.typeId);
  return type ? type.growSeconds * 1000 : 0;
}

function growthProgress(plant, now) {
  const total = growDurationMs(plant);
  if (total <= 0) return 1;
  const elapsed = Math.max(0, now - plant.plantedAt + (plant.bonusMs || 0));
  return Math.min(1, elapsed / total);
}

function isMature(plant, now) {
  return growthProgress(plant, now) >= 1;
}

function isOnCooldown(plant, now) {
  return (plant.harvestCooldownUntil || 0) > now;
}

function plotStatus(plot, now) {
  if (!plot.unlocked) return { kind: 'locked' };
  if (!plot.plant) return { kind: 'empty' };
  const type = getPlantType(plot.plant.typeId);
  if (!type) return { kind: 'empty' };
  if (!isMature(plot.plant, now)) {
    return { kind: 'growing', type, progress: growthProgress(plot.plant, now) };
  }
  if (isOnCooldown(plot.plant, now)) {
    return { kind: 'cooldown', type, remainMs: plot.plant.harvestCooldownUntil - now };
  }
  return { kind: 'mature', type, progress: 1 };
}

function plantSeed(state, plotIndex, typeId, now) {
  const plot = state.plots[plotIndex];
  if (!plot) return { ok: false, error: '没有这个地块' };
  if (!plot.unlocked) return { ok: false, error: '地块还没有解锁' };
  if (plot.plant) return { ok: false, error: '这块地已经种了植物' };
  const type = getPlantType(typeId);
  if (!type) return { ok: false, error: '未知的种子' };
  if (removeItem(state.warehouse, seedIdOf(typeId), 1) < 1) {
    return { ok: false, error: '仓库里没有这种种子' };
  }
  plot.plant = {
    typeId,
    plantedAt: now,
    bonusMs: 0,
    waters: 0,
    harvestCooldownUntil: 0
  };
  return { ok: true, type };
}

function waterPlot(state, plotIndex, now) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.plant) return { ok: false, error: '这里还没有植物' };
  const type = getPlantType(plot.plant.typeId);
  if (!type) return { ok: false, error: '未知的植物' };
  if (isMature(plot.plant, now)) return { ok: false, error: '已经成熟了，去收获吧' };
  if (plot.plant.waters >= type.maxWaters) return { ok: false, error: '这株已经喝饱了' };
  plot.plant.waters += 1;
  const total = growDurationMs(plot.plant);
  const boost = type.waterBoostSeconds * 1000;
  plot.plant.bonusMs = Math.min(total, (plot.plant.bonusMs || 0) + boost);
  return { ok: true, waters: plot.plant.waters };
}

function harvestPlot(state, plotIndex, now) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.plant) return { ok: false, error: '这里没有可收获的植物' };
  const type = getPlantType(plot.plant.typeId);
  if (!type) return { ok: false, error: '未知的植物' };
  if (!isMature(plot.plant, now)) return { ok: false, error: '还没有成熟' };
  if (isOnCooldown(plot.plant, now)) return { ok: false, error: '母株还在恢复中' };

  const seedResult = addItem(state.warehouse, seedIdOf(type.id), type.harvestSeeds);
  state.coins += type.harvestCoins;
  const level = addXp(state, type.harvestXp);
  plot.plant.harvestCooldownUntil = now + type.harvestCooldownSeconds * 1000;

  return {
    ok: true,
    type,
    seedsAdded: seedResult.added,
    overflow: seedResult.overflow,
    xp: type.harvestXp,
    coins: type.harvestCoins,
    level: level.level,
    levelUp: level.levelUp,
    levelReward: level.reward
  };
}

module.exports = { growthProgress, isMature, plotStatus, plantSeed, waterPlot, harvestPlot };
