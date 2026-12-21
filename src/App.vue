<script setup>
import { computed, ref } from 'vue';
import CaptureControls from './components/CaptureControls.vue';
import CoordinateInput from './components/CoordinateInput.vue';
import GhostMap from './components/GhostMap.vue';
import MapPicker from './components/MapPicker.vue';
import { getMapById, maps } from './config/maps';
import { useAutoRecognition } from './composables/useAutoRecognition';
import { buildRange, parseCoordinatePair } from './utils/geometry';

const selectedMapId = ref('jianye');
const coordInput = ref('');
const activePoint = ref(null);
const imageStatus = ref('loading');
const errorMessage = ref('');
const inputError = ref('');

const currentMap = computed(() => getMapById(selectedMapId.value));
const activeRange = computed(() => {
  if (!activePoint.value || !currentMap.value) {
    return null;
  }
  return buildRange(activePoint.value.x, activePoint.value.y, currentMap.value);
});
const resultAnnouncement = computed(() => {
  if (!activePoint.value || !currentMap.value) {
    return '';
  }
  return `已定位 ${currentMap.value.name} X ${activePoint.value.x} Y ${activePoint.value.y}`;
});

function clearResult() {
  coordInput.value = '';
  activePoint.value = null;
  errorMessage.value = '';
  inputError.value = '';
}

function selectMap(mapId) {
  if (mapId === selectedMapId.value) {
    return;
  }
  selectedMapId.value = mapId;
  imageStatus.value = 'loading';
  clearResult();
}

function handleCoordinateInput() {
  inputError.value = '';
  activePoint.value = null;
}

function locate(point) {
  if (!currentMap.value || !point) {
    return;
  }

  activePoint.value = { x: Number(point.x), y: Number(point.y) };
  coordInput.value = `${point.x}.${point.y}`;
  errorMessage.value = '';
  inputError.value = '';
}

function submitCoordinates() {
  inputError.value = '';
  errorMessage.value = '';

  if (!currentMap.value) {
    errorMessage.value = '请先选择地图';
    return;
  }
  if (imageStatus.value !== 'loaded') {
    errorMessage.value = imageStatus.value === 'loading'
      ? '请等待地图加载完成'
      : '地图底图未加载，请检查图片文件';
    return;
  }

  const point = parseCoordinatePair(coordInput.value, currentMap.value);
  if (!point) {
    activePoint.value = null;
    inputError.value = `请输入 X.Y，例如 127.121；当前地图 X 0–${currentMap.value.maxX}，Y 0–${currentMap.value.maxY}`;
    return;
  }

  locate(point);
}

function handleImageLoad() {
  imageStatus.value = 'loaded';
}

function handleImageError(imagePath) {
  imageStatus.value = 'error';
  activePoint.value = null;
  errorMessage.value = `地图底图加载失败：${imagePath}`;
}

function handleAutoResult(result) {
  if (result.mapId !== selectedMapId.value) {
    selectedMapId.value = result.mapId;
    imageStatus.value = 'loading';
  }
  locate(result);
}

const captureDebugEnabled = new URLSearchParams(window.location.search).has('debug');
const {
  status: captureStatus,
  statusText: captureStatusText,
  isActive: captureActive,
  errorMessage: captureError,
  debugFrame: captureDebugFrame,
  debugInfo: captureDebugInfo,
  startCapture,
  stopCapture,
} = useAutoRecognition(handleAutoResult, {
  debug: captureDebugEnabled,
});
</script>

<template>
  <div class="app-root">
    <header class="app-header">
      <div class="brand" aria-label="寻幽，小鬼地图范围工具">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 40 40" fill="none">
            <circle cx="20" cy="20" r="12"></circle>
            <path d="M20 2v8M20 30v8M2 20h8M30 20h8"></path>
            <circle class="brand-mark-core" cx="20" cy="20" r="3"></circle>
          </svg>
        </span>
        <span class="brand-type"><strong>寻幽</strong></span>
      </div>
      <div class="header-meta">
        <span class="header-rule">搜索范围&nbsp; X / Y ±50</span>
      </div>
    </header>

    <main class="app-shell">
      <aside class="control-panel" aria-label="任务坐标控制区">
        <MapPicker :maps="maps" :selected-map-id="selectedMapId" @select="selectMap" />
        <div class="interaction-row">
          <CaptureControls
            :status="captureStatus"
            :status-text="captureStatusText"
            :active="captureActive"
            :error-message="captureError"
            :debug="captureDebugEnabled"
            :debug-frame="captureDebugFrame"
            :debug-info="captureDebugInfo"
            @start="startCapture"
            @stop="stopCapture"
          />
          <CoordinateInput
            v-model="coordInput"
            :input-error="inputError"
            @change="handleCoordinateInput"
            @submit="submitCoordinates"
          />
        </div>
        <p v-if="errorMessage" class="form-error" role="alert">{{ errorMessage }}</p>
        <span class="sr-only" aria-live="polite">{{ resultAnnouncement }}</span>
      </aside>

      <GhostMap
        :map="currentMap"
        :point="activePoint"
        :range="activeRange"
        :image-status="imageStatus"
        @pick="locate"
        @load="handleImageLoad"
        @error="handleImageError"
      />
    </main>
  </div>
</template>
