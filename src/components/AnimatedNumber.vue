<script setup>
import { ref, watch, onMounted } from 'vue';

const props = defineProps({
  value: {
    type: Number,
    required: true,
  },
  duration: {
    type: Number,
    default: 1000,
  },
  decimals: {
    type: Number,
    default: 2,
  },
});

const displayValue = ref(0);
const animationFrame = ref(null);

const animateValue = (start, end, duration) => {
  const startTime = performance.now();

  const update = (currentTime) => {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);

    // Easing function for smooth animation
    const easeOutQuart = 1 - Math.pow(1 - progress, 4);
    const current = start + (end - start) * easeOutQuart;

    displayValue.value = current;

    if (progress < 1) {
      animationFrame.value = requestAnimationFrame(update);
    } else {
      displayValue.value = end;
    }
  };

  animationFrame.value = requestAnimationFrame(update);
};

watch(
  () => props.value,
  (newValue, oldValue) => {
    if (animationFrame.value) {
      cancelAnimationFrame(animationFrame.value);
    }
    animateValue(oldValue || 0, newValue, props.duration);
  },
  { immediate: true }
);

onMounted(() => {
  displayValue.value = props.value;
});

const formatNumber = (num) => {
  return num.toLocaleString('zh-CN', {
    minimumFractionDigits: props.decimals,
    maximumFractionDigits: props.decimals,
  });
};
</script>

<template>
  <span>{{ formatNumber(displayValue) }}</span>
</template>
