<script setup>
import { ref, computed, watch } from 'vue';

const props = defineProps({
  value: {
    type: Number,
    required: true,
    default: 0,
  },
  max: {
    type: Number,
    default: 100,
  },
  color: {
    type: String,
    default: 'bg-white',
  },
  height: {
    type: String,
    default: 'h-2',
  },
  animated: {
    type: Boolean,
    default: true,
  },
});

const progress = ref(0);

watch(
  () => props.value,
  (newValue) => {
    if (props.animated) {
      const duration = 400;
      const startTime = performance.now();
      const startProgress = progress.value;

      const animate = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progressRatio = Math.min(elapsed / duration, 1);
        const easeOut = 1 - Math.pow(1 - progressRatio, 3);

        progress.value = startProgress + (newValue - startProgress) * easeOut;

        if (progressRatio < 1) {
          requestAnimationFrame(animate);
        }
      };

      requestAnimationFrame(animate);
    } else {
      progress.value = newValue;
    }
  },
  { immediate: true }
);

const percentage = computed(() => {
  return Math.min((progress.value / props.max) * 100, 100);
});
</script>

<template>
  <div
    class="w-full bg-white/20 rounded-full overflow-hidden"
    :class="height"
  >
    <div
      class="h-full rounded-full transition-all duration-300"
      :class="color"
      :style="{ width: `${percentage}%` }"
    />
  </div>
</template>
