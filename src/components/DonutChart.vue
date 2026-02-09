<script setup>
import { computed, watch } from 'vue';
import { Doughnut } from 'vue-chartjs';
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  CategoryScale,
} from 'chart.js';

ChartJS.register(Title, Tooltip, Legend, ArcElement, CategoryScale);

const props = defineProps({
  data: {
    type: Array,
    required: true,
    default: () => [],
  },
});

const chartData = computed(() => {
  return {
    labels: props.data.map(item => item.name),
    datasets: [
      {
        data: props.data.map(item => item.value),
        backgroundColor: [
          'rgba(255, 255, 255, 0.95)',
          'rgba(255, 255, 255, 0.7)',
          'rgba(255, 255, 255, 0.5)',
        ],
        borderColor: 'transparent',
        borderWidth: 0,
        hoverOffset: 4,
      },
    ],
  };
});

const chartOptions = computed(() => {
  return {
    responsive: true,
    maintainAspectRatio: true,
    cutout: '70%',
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        titleFont: {
          size: 14,
          weight: '600',
        },
        bodyFont: {
          size: 13,
        },
        padding: 12,
        cornerRadius: 8,
        displayColors: false,
        callbacks: {
          label: function(context) {
            const value = context.raw;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = ((value / total) * 100).toFixed(1);
            return ` ¥${value.toLocaleString('zh-CN', { minimumFractionDigits: 2 })} (${percentage}%)`;
          },
        },
      },
    },
    animation: {
      animateScale: true,
      animateRotate: true,
      duration: 600,
      easing: 'easeOutCubic',
    },
  };
});
</script>

<template>
  <div class="relative w-full h-56">
    <Doughnut
      v-if="data.length > 0"
      :data="chartData"
      :options="chartOptions"
    />
    <div
      v-else
      class="absolute inset-0 flex items-center justify-center text-muted-foreground"
    >
      <span class="text-sm font-medium">暂无数据</span>
    </div>
  </div>
</template>
