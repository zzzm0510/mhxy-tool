const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

global.window = global;
require('../maps.js');

const maps = global.GHOST_MAPS;

test('首版配置包含 11 张不同的小鬼地图', () => {
  assert.equal(maps.length, 11);
  assert.equal(new Set(maps.map((map) => map.id)).size, 11);
  assert.equal(new Set(maps.map((map) => map.name)).size, 11);
});

test('每张地图都有有效边界、本地图片和校准状态', () => {
  for (const map of maps) {
    assert.ok(Number.isInteger(map.maxX) && map.maxX > 0, `${map.name} maxX 无效`);
    assert.ok(Number.isInteger(map.maxY) && map.maxY > 0, `${map.name} maxY 无效`);
    assert.equal(typeof map.calibrated, 'boolean', `${map.name} 缺少校准状态`);
    const imagePath = path.resolve(__dirname, '..', map.image);
    assert.ok(fs.existsSync(imagePath), `${map.name} 图片不存在：${imagePath}`);
    assert.ok(fs.statSync(imagePath).size > 1000, `${map.name} 图片内容异常`);
  }
});
