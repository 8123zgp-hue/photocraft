'use strict';

const test = require('node:test');
const assert = require('node:assert');

const {
  countItems,
  freeSlots,
  addItem,
  removeItem,
  expandWarehouse
} = require('../src/core/warehouse');

function makeWarehouse(capacity, items) {
  return { capacity, items: items || {} };
}

test('countItems 统计全部数量，freeSlots 返回剩余空间', function () {
  const warehouse = makeWarehouse(10, { a: 2, b: 3 });
  assert.equal(countItems(warehouse), 5);
  assert.equal(freeSlots(warehouse), 5);
});

test('addItem 遵守容量上限并报告溢出', function () {
  const warehouse = makeWarehouse(4, { a: 3 });
  const result = addItem(warehouse, 'b', 3);
  assert.equal(result.added, 1);
  assert.equal(result.overflow, 2);
  assert.equal(countItems(warehouse), 4);
});

test('addItem 在仓库已满时不添加任何物品', function () {
  const warehouse = makeWarehouse(2, { a: 2 });
  const result = addItem(warehouse, 'b', 1);
  assert.equal(result.added, 0);
  assert.equal(result.overflow, 1);
  assert.equal(warehouse.items.b, undefined);
});

test('removeItem 只移除实际拥有的数量', function () {
  const warehouse = makeWarehouse(10, { a: 2 });
  assert.equal(removeItem(warehouse, 'a', 5), 2);
  assert.equal(warehouse.items.a, undefined);
  assert.equal(removeItem(warehouse, 'a', 1), 0);
});

test('expandWarehouse 增加容量', function () {
  const warehouse = makeWarehouse(10);
  assert.equal(expandWarehouse(warehouse, 8), 18);
});
