<script setup>
defineProps({
  maps: {
    type: Array,
    required: true,
  },
  selectedMapId: {
    type: String,
    required: true,
  },
});

const emit = defineEmits(['select']);
</script>

<template>
  <div class="map-picker" role="group" aria-label="选择地图">
    <button
      v-for="map in maps"
      :key="map.id"
      class="map-button"
      :class="{ 'is-active': selectedMapId === map.id }"
      type="button"
      :aria-pressed="selectedMapId === map.id ? 'true' : 'false'"
      :title="`${map.name}：X 0–${map.maxX}，Y 0–${map.maxY}。${map.note}`"
      :data-map-id="map.id"
      @click="emit('select', map.id)"
    >
      {{ map.name }}
    </button>
  </div>
</template>
