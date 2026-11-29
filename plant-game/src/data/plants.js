'use strict';

const PLANT_TYPES = {
  light_bud: {
    id: 'light_bud',
    name: '光芽草',
    element: '光',
    color: '#F0BE62',
    growSeconds: 30,
    harvestSeeds: 1,
    harvestXp: 8,
    harvestCoins: 4,
    harvestCooldownSeconds: 20,
    waterBoostSeconds: 6,
    maxWaters: 3
  },
  water_bud: {
    id: 'water_bud',
    name: '水露芽',
    element: '水',
    color: '#6FB6D0',
    growSeconds: 40,
    harvestSeeds: 1,
    harvestXp: 10,
    harvestCoins: 6,
    harvestCooldownSeconds: 25,
    waterBoostSeconds: 8,
    maxWaters: 3
  },
  flower_bud: {
    id: 'flower_bud',
    name: '花铃草',
    element: '花',
    color: '#E58FA8',
    growSeconds: 50,
    harvestSeeds: 2,
    harvestXp: 12,
    harvestCoins: 8,
    harvestCooldownSeconds: 30,
    waterBoostSeconds: 8,
    maxWaters: 4
  }
};

const PLANT_ORDER = ['light_bud', 'water_bud', 'flower_bud'];

function seedIdOf(typeId) {
  return 'seed_' + typeId;
}

function getPlantType(typeId) {
  return PLANT_TYPES[typeId] || null;
}

module.exports = { PLANT_TYPES, PLANT_ORDER, seedIdOf, getPlantType };
