<script setup>
defineProps({
  status: {
    type: String,
    default: 'idle',
  },
  statusText: {
    type: String,
    default: '未连接',
  },
  active: {
    type: Boolean,
    default: false,
  },
  errorMessage: {
    type: String,
    default: '',
  },
  debug: {
    type: Boolean,
    default: false,
  },
  debugFrame: {
    type: String,
    default: '',
  },
  debugInfo: {
    type: String,
    default: '',
  },
});

const emit = defineEmits(['start', 'stop']);
</script>

<template>
  <div class="capture-control">
    <div class="capture-row">
      <button
        class="capture-button"
        :class="{ 'is-active': active }"
        type="button"
        data-testid="capture-button"
        @click="emit(active ? 'stop' : 'start')"
      >
        {{ active ? '停止识别' : '选择游戏窗口' }}
      </button>
      <span class="capture-status" :class="`is-${status}`" aria-live="polite">
        <i aria-hidden="true"></i>{{ statusText }}
      </span>
    </div>
    <small v-if="errorMessage" class="capture-error" role="alert">{{ errorMessage }}</small>
    <div v-if="debug && debugFrame" class="capture-debug">
      <img :src="debugFrame" alt="实际捕获的任务识别区域">
      <small>{{ debugInfo }}</small>
    </div>
  </div>
</template>
