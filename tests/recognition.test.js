import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { maps } from '../src/config/maps';
import { calculateCaptureRect } from '../src/recognition/config';
import { TEMPLATE_DEFINITIONS } from '../src/recognition/templates';
import {
  recognizeTaskMat,
  symbolsToCoordinate,
} from '../src/recognition/templateMatcher';

const require = createRequire(import.meta.url);

async function loadNodeOpenCv() {
  const cvModule = require('@techstark/opencv-js');
  const cv = await cvModule;
  if (cv.Mat) {
    return cv;
  }
  return new Promise((resolve) => {
    cv.onRuntimeInitialized = () => resolve(cv);
  });
}

function readPng(path) {
  return PNG.sync.read(readFileSync(path));
}

function toRgbaMat(cv, png) {
  return cv.matFromArray(png.height, png.width, cv.CV_8UC4, Array.from(png.data));
}

describe('任务文字识别', () => {
  it('按捕获帧高度补偿多开顶部标签', () => {
    expect(calculateCaptureRect(800, 600)).toEqual({
      x: 634,
      y: 136,
      width: 166,
      height: 72,
    });
    expect(calculateCaptureRect(800, 630)).toMatchObject({ y: 166 });
    expect(calculateCaptureRect(1600, 1260)).toMatchObject({
      x: 1268,
      y: 332,
      width: 332,
      height: 144,
    });
  });

  it('按横向顺序和逗号拆分坐标', () => {
    const symbols = [
      { x: 30, value: '3' },
      { x: 5, value: '8' },
      { x: 20, value: 'dh' },
      { x: 35, value: '5' },
      { x: 12, value: '1' },
    ];
    expect(symbolsToCoordinate(symbols)).toEqual({ x: 81, y: 35 });
    expect(symbolsToCoordinate(symbols.filter((symbol) => symbol.value !== 'dh'))).toBeNull();
  });

  it('识别黄色任务样例并排除非黄色画面', async () => {
    const cv = await loadNodeOpenCv();
    const originals = [];
    let sample;

    try {
      for (const definition of TEMPLATE_DEFINITIONS) {
        const png = readPng(new URL(`../assets/templates/${definition.key}.png`, import.meta.url));
        const rgba = toRgbaMat(cv, png);
        const gray = new cv.Mat();
        cv.cvtColor(rgba, gray, cv.COLOR_RGBA2GRAY);
        rgba.delete();
        originals.push({ ...definition, mat: gray });
      }
      sample = toRgbaMat(cv, readPng(new URL('./fixtures/task-yellow-aolai.png', import.meta.url)));

      const { result, signature } = recognizeTaskMat(cv, sample, originals, maps);
      expect(signature).toBeTruthy();
      expect(result).toMatchObject({ mapId: 'aolai', x: 17, y: 86 });

      sample.delete();
      sample = toRgbaMat(cv, readPng(new URL('./fixtures/task-yellow-zzg.png', import.meta.url)));
      expect(recognizeTaskMat(cv, sample, originals, maps).result)
        .toMatchObject({ mapId: 'zhuzi', x: 82, y: 99 });

      const full = toRgbaMat(cv, readPng(new URL('./fixtures/mhxy-test-800x600.png', import.meta.url)));
      let region;
      try {
        const captureRect = calculateCaptureRect(800, 600);
        region = full.roi(new cv.Rect(
          captureRect.x,
          captureRect.y,
          captureRect.width,
          captureRect.height,
        ));
        expect(recognizeTaskMat(cv, region, originals, maps).result)
          .toMatchObject({ mapId: 'zhuzi', x: 82, y: 99 });
      } finally {
        region?.delete();
        full.delete();
      }

      sample.delete();
      sample = toRgbaMat(cv, readPng(new URL('./fixtures/captured-task-browser.png', import.meta.url)));
      expect(recognizeTaskMat(cv, sample, originals, maps).result)
        .toMatchObject({ mapId: 'zhuzi', x: 82, y: 99 });

      sample.delete();
      sample = toRgbaMat(cv, readPng(new URL('./fixtures/task-yellow-zzg-mock.png', import.meta.url)));
      expect(recognizeTaskMat(cv, sample, originals, maps).result)
        .toMatchObject({ mapId: 'zhuzi', x: 82, y: 99 });

      sample.delete();
      sample = toRgbaMat(cv, readPng(new URL('./fixtures/task-red-putuo.png', import.meta.url)));
      expect(recognizeTaskMat(cv, sample, originals, maps).result).toBeNull();
    } finally {
      sample?.delete();
      originals.forEach((template) => template.mat.delete());
    }
  }, 30000);
});
