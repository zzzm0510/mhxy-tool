import { describe, expect, it } from 'vitest';
import {
  buildRange,
  parseCoordinate,
  parseCoordinatePair,
  pointFromClick,
  pointStyle,
  rangeStyle,
} from '../src/utils/geometry';
import { maps } from '../src/config/maps';

const jianye = maps.find((map) => map.id === 'jianye');

describe('坐标范围计算', () => {
  it('普通坐标使用 X/Y 各 ±50 的方形范围', () => {
    expect(buildRange(100, 70, jianye)).toEqual({
      minX: 50,
      maxX: 150,
      minY: 20,
      maxY: 120,
    });
  });

  it('地图边界裁切不会扩展到有效区域之外', () => {
    expect(buildRange(20, 10, jianye)).toEqual({
      minX: 0,
      maxX: 70,
      minY: 0,
      maxY: 60,
    });
    expect(buildRange(280, 140, jianye)).toEqual({
      minX: 230,
      maxX: 288,
      minY: 90,
      maxY: 144,
    });
  });

  it('单轴输入只接受边界内的非负整数', () => {
    expect(parseCoordinate('0', jianye.maxX)).toBe(0);
    expect(parseCoordinate('288', jianye.maxX)).toBe(288);
    expect(parseCoordinate('289', jianye.maxX)).toBeNull();
    expect(parseCoordinate('-1', jianye.maxX)).toBeNull();
    expect(parseCoordinate('1.5', jianye.maxX)).toBeNull();
    expect(parseCoordinate('', jianye.maxX)).toBeNull();
  });

  it('单输入框按 X.Y 解析坐标', () => {
    expect(parseCoordinatePair('127.121', jianye)).toEqual({ x: 127, y: 121 });
    expect(parseCoordinatePair(' 20 . 30 ', jianye)).toEqual({ x: 20, y: 30 });
    expect(parseCoordinatePair('127', jianye)).toBeNull();
    expect(parseCoordinatePair('127.121.3', jianye)).toBeNull();
    expect(parseCoordinatePair('289.10', jianye)).toBeNull();
    expect(parseCoordinatePair('20.145', jianye)).toBeNull();
    expect(parseCoordinatePair('-1.20', jianye)).toBeNull();
  });

  it('点击坐标换算包含 Y 轴反向', () => {
    const rect = { left: 10, top: 20, width: 288, height: 144 };
    expect(pointFromClick(154, 92, rect, jianye)).toEqual({ x: 144, y: 72 });
    expect(pointFromClick(154, 20, rect, jianye)).toEqual({ x: 144, y: 144 });
    expect(pointFromClick(154, 164, rect, jianye)).toEqual({ x: 144, y: 0 });
  });

  it('百分比样式与游戏坐标保持一致', () => {
    expect(pointStyle({ x: 144, y: 72 }, jianye)).toEqual({ left: '50%', top: '50%' });
    expect(rangeStyle(buildRange(20, 30, jianye), jianye)).toEqual({
      left: '0%',
      top: `${(64 / 144) * 100}%`,
      width: `${(70 / 288) * 100}%`,
      height: `${(80 / 144) * 100}%`,
    });
  });

  it('缺失地图配置时安全返回', () => {
    expect(buildRange(1, 1, null)).toBeNull();
    expect(pointFromClick(0, 0, { width: 100, height: 100 }, null)).toBeNull();
    expect(parseCoordinatePair('1.1', null)).toBeNull();
  });
});
