import { computed, onBeforeUnmount, ref } from 'vue';
import {
  CAPTURE_INTERVAL,
  createLockedRegion,
  GAME_CLIENT_HEIGHT,
  GAME_CLIENT_WIDTH,
  RECOGNITION_LOSS_LIMIT,
  RIGHT_SCAN_REGION,
} from '../recognition/config';
import { createStableResultTracker } from '../recognition/stability';

function captureErrorMessage(error) {
  if (error?.name === 'NotAllowedError') {
    return '已取消窗口选择';
  }
  if (error?.name === 'NotFoundError') {
    return '没有找到可捕获的窗口';
  }
  return error?.message || '窗口识别启动失败';
}

export function useAutoRecognition(onResult) {
  const status = ref('idle');
  const isActive = ref(false);
  const errorMessage = ref('');
  const statusText = computed(() => ({
    idle: '未连接',
    starting: '正在加载',
    searching: '查找任务栏',
    watching: '监视中',
    waiting: '未找到任务',
    matched: '已自动定位',
    error: '识别异常',
  }[status.value] || '未连接'));

  let stream;
  let video;
  let canvas;
  let context;
  let engine;
  let timer;
  let busy = false;
  let errorCount = 0;
  let generation = 0;
  let lockedRegion = null;
  let lostFrames = 0;
  let tracker = createStableResultTracker();

  function stopCapture() {
    generation += 1;
    clearInterval(timer);
    timer = undefined;
    stream?.getTracks().forEach((track) => track.stop());
    stream = undefined;
    if (video) {
      video.pause();
      video.srcObject = null;
      video = undefined;
    }
    engine?.reset();
    tracker.reset();
    lockedRegion = null;
    lostFrames = 0;
    busy = false;
    isActive.value = false;
    status.value = 'idle';
    errorMessage.value = '';
  }

  async function captureFrame() {
    if (busy || !stream || !video || video.readyState < 2) {
      return;
    }
    if (!video.videoWidth || !video.videoHeight) {
      return;
    }

    busy = true;
    try {
      const isScanning = !lockedRegion;
      const region = lockedRegion || RIGHT_SCAN_REGION;
      const scaleX = video.videoWidth / GAME_CLIENT_WIDTH;
      const scaleY = video.videoHeight / GAME_CLIENT_HEIGHT;
      if (canvas.width !== region.width || canvas.height !== region.height) {
        canvas.width = region.width;
        canvas.height = region.height;
      }
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(
        video,
        region.x * scaleX,
        region.y * scaleY,
        region.width * scaleX,
        region.height * scaleY,
        0,
        0,
        region.width,
        region.height,
      );

      const recognition = engine.recognize(canvas, { localizeRows: isScanning });
      if (recognition.status === 'unchanged') {
        return;
      }
      errorCount = 0;

      if (recognition.status !== 'matched') {
        tracker.push(null);
        if (!lockedRegion) {
          status.value = 'searching';
          return;
        }

        lostFrames += 1;
        status.value = 'waiting';
        if (lostFrames >= RECOGNITION_LOSS_LIMIT) {
          lockedRegion = null;
          lostFrames = 0;
          tracker.reset();
          engine.reset();
          status.value = 'searching';
        }
        return;
      }

      lostFrames = 0;
      status.value = 'watching';
      if (!lockedRegion) {
        lockedRegion = createLockedRegion(recognition.result.bounds);
        engine.reset();
      }
      const stableResult = tracker.push(recognition.result);
      if (stableResult) {
        onResult(stableResult);
        status.value = 'matched';
      }
    } catch (error) {
      errorCount += 1;
      if (errorCount >= 3) {
        stopCapture();
        status.value = 'error';
        errorMessage.value = `连续识别失败：${error.message}`;
      } else {
        status.value = 'error';
        errorMessage.value = '本帧识别失败，正在重试';
      }
    } finally {
      busy = false;
    }
  }

  async function startCapture() {
    stopCapture();
    const currentGeneration = generation;

    if (!window.isSecureContext || !navigator.mediaDevices?.getDisplayMedia) {
      status.value = 'error';
      errorMessage.value = '请使用 Chrome 或 Edge，并通过本地 HTTP 地址打开';
      return;
    }

    isActive.value = true;
    status.value = 'starting';

    try {
      const capturedStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          displaySurface: 'window',
          frameRate: { ideal: 2, max: 5 },
        },
        audio: false,
        selfBrowserSurface: 'exclude',
        surfaceSwitching: 'exclude',
      });
      if (currentGeneration !== generation) {
        capturedStream.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = capturedStream;

      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (currentGeneration === generation) {
          stopCapture();
        }
      }, { once: true });

      video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onemptied = resolve;
        video.onerror = reject;
      });
      if (currentGeneration !== generation) {
        return;
      }
      await video.play();
      if (currentGeneration !== generation) {
        return;
      }

      canvas = document.createElement('canvas');
      canvas.width = RIGHT_SCAN_REGION.width;
      canvas.height = RIGHT_SCAN_REGION.height;
      context = canvas.getContext('2d', { willReadFrequently: true });

      const { getRecognitionEngine } = await import('../recognition/engine');
      engine = await getRecognitionEngine();
      if (currentGeneration !== generation) {
        return;
      }
      tracker = createStableResultTracker();
      status.value = 'searching';
      timer = setInterval(captureFrame, CAPTURE_INTERVAL);
      captureFrame();
    } catch (error) {
      if (currentGeneration !== generation) {
        return;
      }
      stopCapture();
      status.value = 'error';
      errorMessage.value = captureErrorMessage(error);
    }
  }

  onBeforeUnmount(stopCapture);

  return {
    status,
    statusText,
    isActive,
    errorMessage,
    startCapture,
    stopCapture,
  };
}
