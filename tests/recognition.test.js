import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { maps } from '../src/config/maps';
import { createLockedRegion, RIGHT_SCAN_REGION } from '../src/recognition/config';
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
        region = full.roi(new cv.Rect(
          RIGHT_SCAN_REGION.x,
          RIGHT_SCAN_REGION.y,
          RIGHT_SCAN_REGION.width,
          RIGHT_SCAN_REGION.height,
        ));
        const scanResult = recognizeTaskMat(cv, region, originals, maps, { localizeRows: true }).result;
        expect(scanResult).toMatchObject({ mapId: 'zhuzi', x: 82, y: 99 });
        expect(scanResult.bounds).toBeTruthy();

        const lockedRegion = createLockedRegion(scanResult.bounds);
        expect(lockedRegion).toMatchObject({ x: 620, height: 72 });
        region.delete();
        region = full.roi(new cv.Rect(
          lockedRegion.x,
          lockedRegion.y,
          lockedRegion.width,
          lockedRegion.height,
        ));
        expect(recognizeTaskMat(cv, region, originals, maps).result)
          .toMatchObject({ mapId: 'zhuzi', x: 82, y: 99 });
      } finally {
        region?.delete();
        full.delete();
      }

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
