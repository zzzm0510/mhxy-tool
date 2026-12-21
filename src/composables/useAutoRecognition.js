import { computed, onBeforeUnmount, ref } from 'vue';
import {
  calculateCaptureRect,
  CAPTURE_INTERVAL,
  TASK_REGION,
} from '../recognition/config';
import { createStableResultTracker, recognitionKey } from '../recognition/stability';

function captureErrorMessage(error) {
  if (error?.name === 'NotAllowedError') {
    return '已取消窗口选择';
  }
  if (error?.name === 'NotFoundError') {
    return '没有找到可捕获的窗口';
  }
  return error?.message || '窗口识别启动失败';
}

export function useAutoRecognition(onResult, options = {}) {
  const status = ref('idle');
  const isActive = ref(false);
  const errorMessage = ref('');
  const debugFrame = ref('');
  const debugInfo = ref('');
  const statusText = computed(() => ({
    idle: '未连接',
    starting: '正在加载',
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
  let tracker = createStableResultTracker();
  let submittedKey = '';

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
      const captureRect = calculateCaptureRect(video.videoWidth, video.videoHeight);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(
        video,
        captureRect.x,
        captureRect.y,
        captureRect.width,
        captureRect.height,
        0,
        0,
        TASK_REGION.width,
        TASK_REGION.height,
      );
      if (options.debug) {
        debugFrame.value = canvas.toDataURL('image/png');
        debugInfo.value = `帧 ${video.videoWidth}×${video.videoHeight}；裁剪 `
          + `X ${Math.round(captureRect.x)}，Y ${Math.round(captureRect.y)}，`
          + `${Math.round(captureRect.width)}×${Math.round(captureRect.height)}`;
      }

      const recognition = engine.recognize(canvas);
      if (recognition.status === 'unchanged' && !recognition.result) {
        return;
      }
      errorCount = 0;

      if (recognition.status !== 'matched') {
        tracker.push(null);
        status.value = 'waiting';
        return;
      }

      const stableResult = tracker.push(recognition.result);
      if (stableResult) {
        submittedKey = recognitionKey(stableResult);
        onResult(stableResult);
        status.value = 'matched';
      } else {
        status.value = recognitionKey(recognition.result) === submittedKey ? 'matched' : 'watching';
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
      canvas.width = TASK_REGION.width;
      canvas.height = TASK_REGION.height;
      context = canvas.getContext('2d', { willReadFrequently: true });

      const { getRecognitionEngine } = await import('../recognition/engine');
      engine = await getRecognitionEngine();
      if (currentGeneration !== generation) {
        return;
      }
      tracker = createStableResultTracker();
    submittedKey = '';
      status.value = 'watching';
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
    debugFrame,
    debugInfo,
    startCapture,
    stopCapture,
  };
}
