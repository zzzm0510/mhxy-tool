export const GAME_CLIENT_WIDTH = 800;
export const GAME_CLIENT_HEIGHT = 600;
export const CAPTURE_INTERVAL = 900;
export const RECOGNITION_LOSS_LIMIT = 5;

// 初次只扫描右侧区域；找到任务后缩小到地图文字所在的局部行。
export const RIGHT_SCAN_REGION = Object.freeze({
  x: 620,
  y: 0,
  width: 180,
  height: GAME_CLIENT_HEIGHT,
});

export function createLockedRegion(bounds) {
  if (!bounds || !Number.isFinite(bounds.y)) {
    return null;
  }

  return {
    x: RIGHT_SCAN_REGION.x,
    y: Math.max(100, Math.min(
      GAME_CLIENT_HEIGHT - 72,
      Math.round(RIGHT_SCAN_REGION.y + bounds.y - 34),
    )),
    width: RIGHT_SCAN_REGION.width,
    height: 72,
  };
}
