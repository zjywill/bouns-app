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
    default: 'from-orange-500 to-amber-500',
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
      const duration = 1000;
      const startTime = performance.now();
      const startProgress = progress.value;

      const animate = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progressRatio = Math.min(elapsed / duration, 1);
        const easeOutQuart = 1 - Math.pow(1 - progressRatio, 4);

        progress.value = startProgress + (newValue - startProgress) * easeOutQuart;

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
  <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden" :class="height">
    <div
      class="h-full bg-gradient-to-r transition-all duration-1000 ease-out rounded-full"
      :class="color"
      :style="{ width: `${percentage}%` }"
    >
      <div
        v-if="animated"
        class="h-full w-full animate-shimmer"
      ></div>
    </div>
  </div>
</template>
