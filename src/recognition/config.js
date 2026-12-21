export const GAME_CLIENT_WIDTH = 800;
export const GAME_CLIENT_HEIGHT = 600;
export const CAPTURE_INTERVAL = 900;

// 800×600 客户区中，右上任务追踪的第一条任务正文。
export const TASK_REGION = Object.freeze({
  x: 634,
  y: 136,
  width: 166,
  height: 72,
});

export function calculateCaptureRect(frameWidth, frameHeight) {
  const scale = frameWidth / GAME_CLIENT_WIDTH;
  const topFrameHeight = Math.max(0, frameHeight - GAME_CLIENT_HEIGHT * scale);

  return {
    x: TASK_REGION.x * scale,
    y: TASK_REGION.y * scale + topFrameHeight,
    width: TASK_REGION.width * scale,
    height: TASK_REGION.height * scale,
  };
}
