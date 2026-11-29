'use strict';

const test = require('node:test');
const assert = require('node:assert');

const { createInitialState } = require('../src/core/state');
const { plotStatus, plantSeed, waterPlot, growthProgress, harvestPlot } = require('../src/core/garden');
const { getPlantType } = require('../src/data/plants');
const { countItems } = require('../src/core/warehouse');

const T0 = 1000000;

test('plantSeed 消耗一颗种子并创建植物', function () {
  const state = createInitialState();
  const before = state.warehouse.items.seed_light_bud;
  const result = plantSeed(state, 0, 'light_bud', T0);
  assert.equal(result.ok, true);
  assert.equal(state.warehouse.items.seed_light_bud, before - 1);
  assert.equal(state.plots[0].plant.typeId, 'light_bud');
});

test('plantSeed 对已占用、未解锁和越界地块返回错误而不抛异常', function () {
  const state = createInitialState();
  assert.equal(plantSeed(state, 0, 'light_bud', T0).ok, true);
  assert.equal(plantSeed(state, 0, 'light_bud', T0).ok, false);
  assert.equal(plantSeed(state, 5, 'light_bud', T0).ok, false);
  assert.equal(plantSeed(state, 99, 'light_bud', T0).ok, false);
});

test('waterPlot 加速生长，且不超过最大浇水次数', function () {
  const state = createInitialState();
  plantSeed(state, 0, 'light_bud', T0);
  const type = getPlantType('light_bud');

  for (let i = 0; i < type.maxWaters; i += 1) {
    assert.equal(waterPlot(state, 0, T0).ok, true);
  }

  assert.equal(waterPlot(state, 0, T0).ok, false);
  assert.ok(growthProgress(state.plots[0].plant, T0) > 0);
});

test('植物在 growSeconds 后成熟', function () {
  const state = createInitialState();
  plantSeed(state, 0, 'light_bud', T0);
  const type = getPlantType('light_bud');
  const matureAt = T0 + type.growSeconds * 1000;
  assert.equal(plotStatus(state.plots[0], matureAt).kind, 'mature');
});

test('收获给种子、经验和金币，母株保留并进入冷却', function () {
  const state = createInitialState();
  plantSeed(state, 0, 'light_bud', T0);
  const type = getPlantType('light_bud');
  const matureAt = T0 + type.growSeconds * 1000;
  const xpBefore = state.xp;
  const coinsBefore = state.coins;

  const result = harvestPlot(state, 0, matureAt);

  assert.equal(result.ok, true);
  assert.equal(state.xp, xpBefore + type.harvestXp);
  assert.ok(state.coins > coinsBefore);
  assert.equal(state.plots[0].plant.typeId, 'light_bud');
  assert.equal(plotStatus(state.plots[0], matureAt).kind, 'cooldown');
  assert.equal(harvestPlot(state, 0, matureAt).ok, false);
});

test('仓库满时收获仍给经验和金币，但种子溢出', function () {
  const state = createInitialState();
  plantSeed(state, 0, 'light_bud', T0);
  state.warehouse.capacity = countItems(state.warehouse);
  const matureAt = T0 + getPlantType('light_bud').growSeconds * 1000;

  const result = harvestPlot(state, 0, matureAt);

  assert.equal(result.ok, true);
  assert.equal(result.seedsAdded, 0);
  assert.ok(result.overflow > 0);
});

test('空地块上的浇水与收获返回错误而不抛异常', function () {
  const state = createInitialState();
  assert.equal(waterPlot(state, 0, T0).ok, false);
  assert.equal(harvestPlot(state, 0, T0).ok, false);
});
