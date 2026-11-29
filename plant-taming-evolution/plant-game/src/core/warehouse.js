'use strict';

function countItems(warehouse) {
  let total = 0;
  const items = warehouse.items || {};
  const keys = Object.keys(items);
  for (let i = 0; i < keys.length; i += 1) {
    total += items[keys[i]] || 0;
  }
  return total;
}

function freeSlots(warehouse) {
  return Math.max(0, warehouse.capacity - countItems(warehouse));
}

function addItem(warehouse, itemId, qty) {
  const amount = qty > 0 ? qty : 0;
  if (!itemId || amount === 0) {
    return { added: 0, overflow: 0 };
  }
  const added = Math.min(freeSlots(warehouse), amount);
  if (added > 0) {
    if (!warehouse.items) warehouse.items = {};
    warehouse.items[itemId] = (warehouse.items[itemId] || 0) + added;
  }
  return { added, overflow: amount - added };
}

function removeItem(warehouse, itemId, qty) {
  const amount = qty > 0 ? qty : 0;
  if (!itemId || amount === 0 || !warehouse.items) {
    return 0;
  }
  const have = warehouse.items[itemId] || 0;
  const removed = Math.min(have, amount);
  if (removed > 0) {
    const left = have - removed;
    if (left > 0) warehouse.items[itemId] = left;
    else delete warehouse.items[itemId];
  }
  return removed;
}

function expandWarehouse(warehouse, amount) {
  const add = amount > 0 ? amount : 0;
  warehouse.capacity += add;
  return warehouse.capacity;
}

module.exports = { countItems, freeSlots, addItem, removeItem, expandWarehouse };
