const test = require('node:test');
const assert = require('node:assert/strict');
const geometry = require('../geometry.js');

const jianye = { maxX: 288, maxY: 144 };

test('中央坐标生成 X/Y 各 ±50 的方形范围', () => {
  assert.deepEqual(geometry.buildRange(100, 72, jianye), {
    minX: 50,
    maxX: 150,
    minY: 22,
    maxY: 122,
  });
});

test('靠近左下角时裁掉负坐标', () => {
  assert.deepEqual(geometry.buildRange(20, 30, jianye), {
    minX: 0,
    maxX: 70,
    minY: 0,
    maxY: 80,
  });
});

test('靠近右上角时范围不越过地图边界', () => {
  assert.deepEqual(geometry.buildRange(280, 140, jianye), {
    minX: 230,
    maxX: 288,
    minY: 90,
    maxY: 144,
  });
});

test('输入只接受边界内的非负整数', () => {
  assert.equal(geometry.parseCoordinate(' 100 ', 288), 100);
  assert.equal(geometry.parseCoordinate('001', 288), 1);
  assert.equal(geometry.parseCoordinate('', 288), null);
  assert.equal(geometry.parseCoordinate('1.5', 288), null);
  assert.equal(geometry.parseCoordinate('-1', 288), null);
  assert.equal(geometry.parseCoordinate('1e2', 288), null);
  assert.equal(geometry.parseCoordinate('289', 288), null);
});

test('单输入框按 X.Y 解析坐标', () => {
  assert.deepEqual(geometry.parseCoordinatePair('127.121', jianye), { x: 127, y: 121 });
  assert.deepEqual(geometry.parseCoordinatePair(' 20 . 30 ', jianye), { x: 20, y: 30 });
  assert.equal(geometry.parseCoordinatePair('127', jianye), null);
  assert.equal(geometry.parseCoordinatePair('127.121.3', jianye), null);
  assert.equal(geometry.parseCoordinatePair('289.10', jianye), null);
  assert.equal(geometry.parseCoordinatePair('20.145', jianye), null);
  assert.equal(geometry.parseCoordinatePair('-1.20', jianye), null);
  assert.equal(geometry.parseCoordinatePair('1.5.20', jianye), null);
});

test('地图点击正确换算四个方向和中心点', () => {
  const rect = { left: 100, top: 50, width: 576, height: 288 };
  assert.deepEqual(geometry.pointFromClick(100, 50, rect, jianye), { x: 0, y: 144 });
  assert.deepEqual(geometry.pointFromClick(676, 338, rect, jianye), { x: 288, y: 0 });
  assert.deepEqual(geometry.pointFromClick(388, 194, rect, jianye), { x: 144, y: 72 });
});

test('覆盖层位置与坐标轴方向一致', () => {
  const point = { x: 100, y: 72 };
  const range = geometry.buildRange(point.x, point.y, jianye);
  assert.deepEqual(geometry.pointStyle(point, jianye), {
    left: `${(100 / 288) * 100}%`,
    top: '50%',
  });
  assert.deepEqual(geometry.rangeStyle(range, jianye), {
    left: `${(50 / 288) * 100}%`,
    top: `${((144 - 122) / 144) * 100}%`,
    width: `${(100 / 288) * 100}%`,
    height: `${(100 / 144) * 100}%`,
  });
});

test('无效地图和零尺寸点击区域不会产生结果', () => {
  assert.equal(geometry.buildRange(1, 1, { maxX: 0, maxY: 100 }), null);
  assert.equal(
    geometry.pointFromClick(0, 0, { left: 0, top: 0, width: 0, height: 100 }, jianye),
    null,
  );
});
