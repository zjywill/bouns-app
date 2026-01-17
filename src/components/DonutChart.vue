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
          'rgba(249, 115, 22, 0.8)',  // Orange
          'rgba(59, 130, 246, 0.8)',  // Blue
          'rgba(168, 85, 247, 0.8)',  // Purple
          'rgba(34, 197, 94, 0.8)',   // Green
          'rgba(236, 72, 153, 0.8)',  // Pink
        ],
        borderColor: [
          'rgba(249, 115, 22, 1)',
          'rgba(59, 130, 246, 1)',
          'rgba(168, 85, 247, 1)',
          'rgba(34, 197, 94, 1)',
          'rgba(236, 72, 153, 1)',
        ],
        borderWidth: 2,
        hoverOffset: 10,
      },
    ],
  };
});

const chartOptions = computed(() => {
  return {
    responsive: true,
    maintainAspectRatio: true,
    cutout: '65%',
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleFont: {
          size: 14,
          family: 'Inter',
        },
        bodyFont: {
          size: 13,
          family: 'Inter',
        },
        padding: 12,
        cornerRadius: 8,
        callbacks: {
          label: function(context) {
            const value = context.raw;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = ((value / total) * 100).toFixed(1);
            return ` ${value.toLocaleString('zh-CN', { minimumFractionDigits: 2 })} 元 (${percentage}%)`;
          },
        },
      },
    },
    animation: {
      animateScale: true,
      animateRotate: true,
      duration: 1000,
      easing: 'easeOutQuart',
    },
  };
});
</script>

<template>
  <div class="relative w-full h-64">
    <Doughnut
      v-if="data.length > 0"
      :data="chartData"
      :options="chartOptions"
    />
    <div
      v-else
      class="absolute inset-0 flex items-center justify-center text-gray-400 dark:text-gray-600"
    >
      <span class="text-sm">暂无数据</span>
    </div>
  </div>
</template>
