<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  clamp,
  pointFromClick,
  pointStyle as calculatePointStyle,
  rangeStyle as calculateRangeStyle,
} from '../utils/geometry';

const props = defineProps({
  map: {
    type: Object,
    required: true,
  },
  point: {
    type: Object,
    default: null,
  },
  range: {
    type: Object,
    default: null,
  },
  imageStatus: {
    type: String,
    default: 'loading',
  },
});

const emit = defineEmits(['pick', 'load', 'error']);
const viewport = ref(null);
const fitWidth = ref(640);
const hoverPoint = ref(null);
const hoverPosition = ref({ left: 0, top: 0 });
let resizeObserver;
let resizeFrame = null;

const hasResult = computed(() => Boolean(props.point && props.range));
const markerStyle = computed(() => calculatePointStyle(props.point, props.map));
const searchRangeStyle = computed(() => calculateRangeStyle(props.range, props.map));
const mapStageStyle = computed(() => ({ width: `${Math.round(fitWidth.value)}px` }));
const hoverTooltipStyle = computed(() => ({
  left: `${hoverPosition.value.left}px`,
  top: `${hoverPosition.value.top}px`,
}));

function updateFitWidth() {
  if (!viewport.value || !props.map) {
    return;
  }

  const availableWidth = Math.max(120, viewport.value.clientWidth - 24);
  const availableHeight = Math.max(1, viewport.value.clientHeight - 24);
  const mapRatio = props.map.maxX / props.map.maxY;
  const heightLimitedWidth = availableHeight * mapRatio;
  fitWidth.value = Math.max(120, Math.floor(Math.min(availableWidth, heightLimitedWidth)));
}

function handleImageLoad() {
  emit('load');
  nextTick(updateFitWidth);
}

function handleImageError() {
  hoverPoint.value = null;
  emit('error', props.map.image);
}

function handleMapClick(event) {
  if (props.imageStatus !== 'loaded') {
    return;
  }

  const rect = event.currentTarget.getBoundingClientRect();
  const point = pointFromClick(event.clientX, event.clientY, rect, props.map);
  if (point) {
    emit('pick', point);
  }
}

function handleMapMove(event) {
  if (props.imageStatus !== 'loaded') {
    return;
  }

  const rect = event.currentTarget.getBoundingClientRect();
  const point = pointFromClick(event.clientX, event.clientY, rect, props.map);
  if (!point) {
    return;
  }

  const localX = event.clientX - rect.left;
  const localY = event.clientY - rect.top;
  const tooltipWidth = 112;
  const tooltipHeight = 32;
  const preferredLeft = localX + 16;
  const preferredTop = localY + 18;

  hoverPoint.value = point;
  hoverPosition.value = {
    left: clamp(
      preferredLeft + tooltipWidth > rect.width ? localX - tooltipWidth - 12 : preferredLeft,
      4,
      Math.max(4, rect.width - tooltipWidth - 4),
    ),
    top: clamp(
      preferredTop + tooltipHeight > rect.height ? localY - tooltipHeight - 12 : preferredTop,
      4,
      Math.max(4, rect.height - tooltipHeight - 4),
    ),
  };
}

function handleMapLeave() {
  hoverPoint.value = null;
}

watch(() => props.map.id, () => {
  hoverPoint.value = null;
  fitWidth.value = 640;
  nextTick(updateFitWidth);
});

onMounted(() => {
  nextTick(updateFitWidth);
  if (window.ResizeObserver) {
    resizeObserver = new ResizeObserver(() => {
      if (resizeFrame) {
        cancelAnimationFrame(resizeFrame);
      }
      resizeFrame = requestAnimationFrame(updateFitWidth);
    });
    resizeObserver.observe(viewport.value);
  }
  window.addEventListener('resize', updateFitWidth);
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  window.removeEventListener('resize', updateFitWidth);
  if (resizeFrame) {
    cancelAnimationFrame(resizeFrame);
  }
});
</script>

<template>
  <section class="map-workspace" aria-label="地图工作区">
    <div ref="viewport" class="map-viewport">
      <div
        class="map-stage"
        :class="{ 'is-loading': imageStatus === 'loading', 'is-error': imageStatus === 'error' }"
        :style="mapStageStyle"
        data-testid="map-stage"
        @click="handleMapClick"
        @mousemove="handleMapMove"
        @mouseleave="handleMapLeave"
      >
        <img
          class="map-image"
          :src="map.image"
          :alt="`${map.name}地图，点击可设置任务坐标`"
          draggable="false"
          @load="handleImageLoad"
          @error="handleImageError"
        >

        <div v-if="imageStatus === 'loading'" class="map-state">
          <span class="loading-seal" aria-hidden="true"></span>
          <p>地图加载中</p>
        </div>
        <div v-else-if="imageStatus === 'error'" class="map-state is-error">
          <p>地图加载失败</p>
        </div>

        <div
          v-if="hasResult"
          class="search-range"
          :style="searchRangeStyle"
          aria-hidden="true"
          data-testid="search-range"
        ></div>

        <div
          v-if="hasResult"
          class="task-marker"
          :style="markerStyle"
          data-testid="task-marker"
        >
          <span class="marker-label">X {{ point.x }} · Y {{ point.y }}</span>
          <span class="marker-ring" aria-hidden="true"></span>
        </div>

        <div
          v-if="hoverPoint && imageStatus === 'loaded'"
          class="hover-coordinate"
          :style="hoverTooltipStyle"
          aria-hidden="true"
          data-testid="hover-coordinate"
        >
          <b>X</b> {{ hoverPoint.x }} <i>·</i> <b>Y</b> {{ hoverPoint.y }}
        </div>
      </div>
    </div>
  </section>
</template>
