<script setup>
defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  inputError: {
    type: String,
    default: '',
  },
});

const emit = defineEmits(['update:modelValue', 'change', 'submit']);

function handleInput(event) {
  emit('update:modelValue', event.target.value);
  emit('change');
}
</script>

<template>
  <form class="coordinate-form" novalidate @submit.prevent="emit('submit')">
    <label class="coordinate-field" :class="{ 'has-error': inputError }">
      <span class="sr-only">任务坐标，X 和 Y 用英文句点分隔，回车生成范围</span>
      <span class="input-prefix" aria-hidden="true">X.Y</span>
      <input
        :value="modelValue"
        type="text"
        inputmode="decimal"
        autocomplete="off"
        spellcheck="false"
        placeholder="例如 127.121"
        :aria-invalid="inputError ? 'true' : 'false'"
        :aria-describedby="inputError ? 'coordinate-error' : undefined"
        data-testid="coord-input"
        @input="handleInput"
      >
      <small v-if="inputError" id="coordinate-error">{{ inputError }}</small>
    </label>
  </form>
</template>
