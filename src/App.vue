<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useDark, useToggle } from '@vueuse/core';
import AnimatedNumber from './components/AnimatedNumber.vue';
import ProgressBar from './components/ProgressBar.vue';
import DonutChart from './components/DonutChart.vue';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import confetti from 'canvas-confetti';
import {
  CurrencyDollarIcon,
  CalendarIcon,
  ClockIcon,
  BriefcaseIcon,
  ChartBarIcon,
  SunIcon,
  MoonIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  DocumentDuplicateIcon,
  TrashIcon,
  SparklesIcon,
  ChevronRightIcon,
  InformationCircleIcon,
  DocumentArrowDownIcon,
  ShareIcon,
  ShieldCheckIcon
} from '@heroicons/vue/24/outline';

const isDark = useDark();
const toggleDark = useToggle(isDark);

const annualSalary = ref(0);
const yearsOfService = ref(0);
const benefitVacationHours = ref(0);
const remainingOvertimeHours = ref(0);
const remainingWeekendOvertimeHours = ref(0);
const legalVacationHours = ref(0);
const lastMonthSalary = ref(0);
const localAverageSalary = ref(12307);

const monthlyBaseSalary = computed(() => lastMonthSalary.value);

const severancePayment = computed(() => {
  const maxMonthlySalary = localAverageSalary.value * 3;
  const cappedMonthlySalary = Math.min(
    Math.max(0, annualSalary.value / 12),
    maxMonthlySalary
  );

  let roundedYears;
  const years = yearsOfService.value;
  if (years < 0.5) {
    roundedYears = 0.5;
  } else if (years < 1) {
    roundedYears = 1;
  } else {
    roundedYears = Math.ceil(years * 2) / 2;
  }

  return (
    cappedMonthlySalary * Math.max(0, roundedYears) +
    Math.max(0, lastMonthSalary.value)
  );
});

const vacationCompensation = computed(() => {
  const dailySalary = Math.max(0, monthlyBaseSalary.value) / 21.75;
  const hoursSalary = dailySalary / 8;

  const benefitCompensation = Math.max(
    0,
    benefitVacationHours.value * hoursSalary
  );

  const legalCompensation = Math.max(0, legalVacationHours.value * hoursSalary);

  const totalCompensation = benefitCompensation + legalCompensation;
  return Math.max(totalCompensation, 0);
});

const overtimeCompensation = computed(() => {
  const dailySalary = Math.max(0, monthlyBaseSalary.value) / 21.75;
  const overtimeDays = Math.max(0, remainingOvertimeHours.value) / 8;
  const weekendOvertimeDays =
    Math.max(0, remainingWeekendOvertimeHours.value) / 8;
  return Math.max(
    0,
    dailySalary * overtimeDays + dailySalary * weekendOvertimeDays
  );
});

const totalCompensation = computed(() => {
  return (
    severancePayment.value +
    vacationCompensation.value +
    overtimeCompensation.value
  );
});

const compensationBreakdown = computed(() => {
  const total = totalCompensation.value;
  if (total === 0) return [];

  return [
    {
      name: 'N+1赔偿',
      value: severancePayment.value,
      percentage: (severancePayment.value / total) * 100,
      color: 'from-orange-500 to-amber-500',
      icon: BriefcaseIcon
    },
    {
      name: '年假补偿',
      value: vacationCompensation.value,
      percentage: (vacationCompensation.value / total) * 100,
      color: 'from-blue-500 to-cyan-500',
      icon: CalendarIcon
    },
    {
      name: '调休补偿',
      value: overtimeCompensation.value,
      percentage: (overtimeCompensation.value / total) * 100,
      color: 'from-purple-500 to-pink-500',
      icon: ClockIcon
    }
  ].filter(item => item.value > 0);
});

const setCookie = (name, value, days = 365) => {
  const d = new Date();
  d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${value};expires=${d.toUTCString()};path=/`;
};

const getCookie = (name) => {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(';').shift();
  return null;
};

const clearCookies = () => {
  const cookies = [
    'annualSalary',
    'yearsOfService',
    'benefitVacationHours',
    'remainingOvertimeHours',
    'remainingWeekendOvertimeHours',
    'legalVacationHours',
    'lastMonthSalary',
    'localAverageSalary',
  ];

  cookies.forEach((name) => {
    document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
  });

  annualSalary.value = 0;
  yearsOfService.value = 0;
  benefitVacationHours.value = 0;
  remainingOvertimeHours.value = 0;
  remainingWeekendOvertimeHours.value = 0;
  legalVacationHours.value = 0;
  lastMonthSalary.value = 0;
  localAverageSalary.value = 12307;
};

const copyResults = async () => {
  const text = `赔偿计算结果\n\n` +
    `N+1赔偿金额: ¥${severancePayment.value.toFixed(2)}\n` +
    `年假补偿: ¥${vacationCompensation.value.toFixed(2)}\n` +
    `调休补偿: ¥${overtimeCompensation.value.toFixed(2)}\n\n` +
    `总赔偿金额: ¥${totalCompensation.value.toFixed(2)}`;

  try {
    await navigator.clipboard.writeText(text);
    showToast('结果已复制到剪贴板！');
  } catch (err) {
    console.error('复制失败:', err);
    showToast('复制失败，请手动复制', 'error');
  }
};

const showToast = (message, type = 'success') => {
  const toast = document.createElement('div');
  toast.className = `fixed bottom-4 right-4 px-6 py-3 rounded-xl shadow-2xl text-white font-medium z-50 transform transition-all duration-300 ${
    type === 'success' ? 'bg-green-500' : 'bg-red-500'
  }`;
  toast.textContent = message;
  toast.style.opacity = '0';
  toast.style.transform = 'translateY(20px)';
  document.body.appendChild(toast);

  requestAnimationFrame(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';
  });

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(20px)';
    setTimeout(() => toast.remove(), 300);
  }, 2000);
};

const exportToPDF = async () => {
  const element = document.getElementById('results-section');
  if (!element) return;

  try {
    showToast('正在生成PDF...', 'success');

    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: isDark.value ? '#1f2937' : '#ffffff',
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`赔偿计算结果_${new Date().toLocaleDateString('zh-CN')}.pdf`);

    showToast('PDF已下载！');
  } catch (error) {
    console.error('PDF生成失败:', error);
    showToast('PDF生成失败', 'error');
  }
};

const shareResults = async () => {
  const shareData = {
    title: '赔偿计算结果',
    text: `总赔偿金额: ¥${totalCompensation.value.toFixed(2)}`,
    url: window.location.href,
  };

  try {
    if (navigator.share) {
      await navigator.share(shareData);
      showToast('分享成功！');
    } else {
      // Fallback: copy to clipboard
      await copyResults();
    }
  } catch (error) {
    if (error.name !== 'AbortError') {
      console.error('分享失败:', error);
      showToast('分享失败', 'error');
    }
  }
};

// Celebration effect when total compensation changes significantly
const previousTotal = ref(0);
watch(totalCompensation, (newTotal, oldTotal) => {
  previousTotal.value = oldTotal || 0;

  // Trigger celebration when total increases by more than 10,000
  if (newTotal > previousTotal.value + 10000) {
    triggerCelebration();
  }
});

const triggerCelebration = () => {
  const duration = 3000;
  const animationEnd = Date.now() + duration;
  const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

  const randomInRange = (min, max) => Math.random() * (max - min) + min;

  const interval = setInterval(function() {
    const timeLeft = animationEnd - Date.now();

    if (timeLeft <= 0) {
      return clearInterval(interval);
    }

    const particleCount = 50 * (timeLeft / duration);

    confetti(Object.assign({}, defaults, {
      particleCount,
      origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
    }));
    confetti(Object.assign({}, defaults, {
      particleCount,
      origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
    }));
  }, 250);
};

const formatCurrency = (value) => {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
};

watch(
  [
    annualSalary,
    yearsOfService,
    benefitVacationHours,
    remainingOvertimeHours,
    remainingWeekendOvertimeHours,
    legalVacationHours,
    lastMonthSalary,
    localAverageSalary,
  ],
  ([
    newAnnualSalary,
    newYearsOfService,
    newBenefitVacationHours,
    newRemainingOvertimeHours,
    newRemainingWeekendOvertimeHours,
    newLegalVacationHours,
    newLastMonthSalary,
    newLocalAverageSalary,
  ]) => {
    setCookie('annualSalary', newAnnualSalary);
    setCookie('yearsOfService', newYearsOfService);
    setCookie('benefitVacationHours', newBenefitVacationHours);
    setCookie('remainingOvertimeHours', newRemainingOvertimeHours);
    setCookie(
      'remainingWeekendOvertimeHours',
      newRemainingWeekendOvertimeHours
    );
    setCookie('legalVacationHours', newLegalVacationHours);
    setCookie('lastMonthSalary', newLastMonthSalary);
    setCookie('localAverageSalary', newLocalAverageSalary);
  },
  { deep: true }
);

onMounted(() => {
  const savedAnnualSalary = getCookie('annualSalary');
  const savedYearsOfService = getCookie('yearsOfService');
  const savedBenefitVacationHours = getCookie('benefitVacationHours');
  const savedRemainingOvertimeHours = getCookie('remainingOvertimeHours');
  const savedRemainingWeekendOvertimeHours = getCookie(
    'remainingWeekendOvertimeHours'
  );
  const savedLegalVacationHours = getCookie('legalVacationHours');
  const savedLastMonthSalary = getCookie('lastMonthSalary');
  const savedLocalAverageSalary = getCookie('localAverageSalary');

  if (savedAnnualSalary) annualSalary.value = Number(savedAnnualSalary);
  if (savedYearsOfService) yearsOfService.value = Number(savedYearsOfService);
  if (savedBenefitVacationHours)
    benefitVacationHours.value = Number(savedBenefitVacationHours);
  if (savedRemainingOvertimeHours)
    remainingOvertimeHours.value = Number(savedRemainingOvertimeHours);
  if (savedRemainingWeekendOvertimeHours)
    remainingWeekendOvertimeHours.value = Number(
      savedRemainingWeekendOvertimeHours
    );
  if (savedLegalVacationHours)
    legalVacationHours.value = Number(savedLegalVacationHours);
  if (savedLastMonthSalary)
    lastMonthSalary.value = Number(savedLastMonthSalary);
  if (savedLocalAverageSalary)
    localAverageSalary.value = Number(savedLocalAverageSalary);
});
</script>

<template>
  <div
    class="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 transition-colors duration-500"
    role="main"
    aria-label="赔偿计算器"
  >
    <!-- Animated Background Pattern -->
    <div class="fixed inset-0 overflow-hidden pointer-events-none">
      <div
        class="absolute -top-40 -right-40 w-80 h-80 bg-orange-400/20 rounded-full blur-3xl animate-pulse"
      ></div>
      <div
        class="absolute -bottom-40 -left-40 w-80 h-80 bg-amber-400/20 rounded-full blur-3xl animate-pulse"
        style="animation-delay: 1s"
      ></div>
    </div>

    <div class="relative z-10 container mx-auto px-4 py-8 lg:py-12">
      <!-- Header -->
      <div class="text-center mb-12 animate-fade-in-down">
        <div class="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-orange-500 to-amber-500 rounded-2xl shadow-lg mb-6">
          <CurrencyDollarIcon class="w-8 h-8 text-white" />
        </div>
        <h1
          class="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent mb-4"
        >
          赔偿计算器
        </h1>
        <p class="text-gray-600 dark:text-gray-400 text-lg max-w-2xl mx-auto">
          快速、准确地计算您的离职赔偿金额，让每一分都清清楚楚
        </p>

        <!-- Theme Toggle -->
        <button
          @click="toggleDark()"
          class="mt-6 inline-flex items-center px-4 py-2 bg-white dark:bg-gray-800 rounded-full shadow-md hover:shadow-lg transition-all duration-300 border border-gray-200 dark:border-gray-700"
        >
          <SunIcon v-if="isDark" class="w-5 h-5 text-amber-500 mr-2" />
          <MoonIcon v-else class="w-5 h-5 text-gray-700 mr-2" />
          <span class="text-sm font-medium text-gray-700 dark:text-gray-300">
            {{ isDark ? '浅色模式' : '深色模式' }}
          </span>
        </button>
      </div>

      <!-- Main Content -->
      <div class="grid lg:grid-cols-2 gap-8">
        <!-- Input Section -->
        <div class="space-y-6 order-2 lg:order-1">
          <div
            class="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-3xl shadow-xl p-6 lg:p-8 border border-gray-100 dark:border-gray-700 animate-fade-in-up"
          >
            <div class="flex items-center justify-between mb-6">
              <h2 class="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
                <SparklesIcon class="w-6 h-6 mr-2 text-orange-500" />
                输入信息
              </h2>
              <button
                @click="clearCookies"
                class="inline-flex items-center px-3 py-1.5 text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors duration-200"
              >
                <TrashIcon class="w-4 h-4 mr-1" />
                清除
              </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              <!-- Local Average Salary -->
              <div class="group">
                <label
                  for="localAverageSalary"
                  class="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2"
                >
                  当地平均月薪
                </label>
                <div class="relative flex items-center">
                  <div
                    class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"
                    aria-hidden="true"
                  >
                    <span class="text-gray-500 font-medium">¥</span>
                  </div>
                  <button
                    @click="localAverageSalary = Math.max(0, localAverageSalary - 100)"
                    class="absolute left-12 right-auto px-2 py-1 text-gray-500 hover:text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/20 rounded-lg transition-colors"
                    aria-label="减少100元"
                  >
                    <ArrowDownIcon class="w-4 h-4" />
                  </button>
                  <input
                    id="localAverageSalary"
                    type="number"
                    v-model.number="localAverageSalary"
                    min="0"
                    step="100"
                    class="w-full pl-16 pr-12 py-3 bg-gray-50 dark:bg-gray-900/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-500/20 transition-all duration-300 text-gray-900 dark:text-white font-medium text-center"
                    placeholder="12307"
                    aria-describedby="localAverageSalaryHelp"
                  />
                  <button
                    @click="localAverageSalary += 100"
                    class="absolute right-0 px-2 py-1 text-gray-500 hover:text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/20 rounded-lg transition-colors"
                    aria-label="增加100元"
                  >
                    <ArrowUpIcon class="w-4 h-4" />
                  </button>
                </div>
                <p id="localAverageSalaryHelp" class="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  用于计算N+1赔偿的月工资上限（3倍）
                </p>
              </div>

              <!-- Years of Service -->
              <div class="group">
                <label
                  for="yearsOfService"
                  class="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2"
                >
                  服务年限
                </label>
                <div class="relative">
                  <input
                    id="yearsOfService"
                    type="number"
                    v-model.number="yearsOfService"
                    min="0"
                    step="0.5"
                    class="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-500/20 transition-all duration-300 text-gray-900 dark:text-white font-medium"
                    placeholder="0"
                    aria-describedby="yearsOfServiceHelp"
                  />
                  <div
                    class="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none"
                    aria-hidden="true"
                  >
                    <span class="text-gray-500 text-sm">年</span>
                  </div>
                </div>
                <p id="yearsOfServiceHelp" class="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  工作年限，不满0.5年按0.5年计算
                </p>
                <!-- Quick presets -->
                <div class="flex gap-2 mt-2" role="group" aria-label="快速选择服务年限">
                  <button
                    v-for="preset in [0.5, 1, 2, 3, 5]"
                    :key="preset"
                    @click="yearsOfService = preset"
                    class="px-3 py-1 text-xs font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2"
                    :class="yearsOfService === preset
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'"
                    :aria-pressed="yearsOfService === preset"
                  >
                    {{ preset }}年
                  </button>
                </div>
              </div>

              <!-- Annual Salary -->
              <div class="group">
                <label
                  class="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2"
                >
                  年薪
                </label>
                <div class="relative">
                  <div
                    class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"
                  >
                    <span class="text-gray-500 font-medium">¥</span>
                  </div>
                  <input
                    type="number"
                    v-model.number="annualSalary"
                    min="0"
                    step="1000"
                    class="w-full pl-8 pr-4 py-3 bg-gray-50 dark:bg-gray-900/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-500/20 transition-all duration-300 text-gray-900 dark:text-white font-medium"
                    placeholder="0"
                  />
                </div>
              </div>

              <!-- Last Month Salary -->
              <div class="group">
                <label
                  class="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2"
                >
                  最后一个月工资
                </label>
                <div class="relative">
                  <div
                    class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"
                  >
                    <span class="text-gray-500 font-medium">¥</span>
                  </div>
                  <input
                    type="number"
                    v-model.number="lastMonthSalary"
                    min="0"
                    step="100"
                    class="w-full pl-8 pr-4 py-3 bg-gray-50 dark:bg-gray-900/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-500/20 transition-all duration-300 text-gray-900 dark:text-white font-medium"
                    placeholder="0"
                  />
                </div>
              </div>

              <!-- Legal Vacation Hours -->
              <div class="group">
                <label
                  class="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2"
                >
                  法定年假
                </label>
                <div class="relative">
                  <input
                    type="number"
                    v-model.number="legalVacationHours"
                    min="0"
                    step="8"
                    class="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-500/20 transition-all duration-300 text-gray-900 dark:text-white font-medium"
                    placeholder="0"
                  />
                  <div
                    class="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none"
                  >
                    <span class="text-gray-500 text-sm">小时</span>
                  </div>
                </div>
              </div>

              <!-- Benefit Vacation Hours -->
              <div class="group">
                <label
                  class="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2"
                >
                  福利年假
                </label>
                <div class="relative">
                  <input
                    type="number"
                    v-model.number="benefitVacationHours"
                    min="0"
                    class="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-500/20 transition-all duration-300 text-gray-900 dark:text-white font-medium"
                    placeholder="0"
                  />
                  <div
                    class="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none"
                  >
                    <span class="text-gray-500 text-sm">小时</span>
                  </div>
                </div>
              </div>

              <!-- Overtime Hours -->
              <div class="group">
                <label
                  class="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2"
                >
                  剩余延时工作
                </label>
                <div class="relative">
                  <input
                    type="number"
                    v-model.number="remainingOvertimeHours"
                    min="0"
                    class="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-500/20 transition-all duration-300 text-gray-900 dark:text-white font-medium"
                    placeholder="0"
                  />
                  <div
                    class="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none"
                  >
                    <span class="text-gray-500 text-sm">小时</span>
                  </div>
                </div>
              </div>

              <!-- Weekend Overtime Hours -->
              <div class="group">
                <label
                  class="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2"
                >
                  剩余休息日加班
                </label>
                <div class="relative">
                  <input
                    type="number"
                    v-model.number="remainingWeekendOvertimeHours"
                    min="0"
                    class="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-500/20 transition-all duration-300 text-gray-900 dark:text-white font-medium"
                    placeholder="0"
                  />
                  <div
                    class="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none"
                  >
                    <span class="text-gray-500 text-sm">小时</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Results Section -->
        <div class="space-y-6 order-1 lg:order-2">
          <div
            id="results-section"
            class="bg-gradient-to-br from-orange-500 to-amber-500 rounded-3xl shadow-2xl p-6 lg:p-8 text-white animate-fade-in-up sticky top-4"
            style="animation-delay: 0.2s"
          >
            <h2 class="text-2xl font-bold mb-6 flex items-center">
              <ChartBarIcon class="w-6 h-6 mr-2" />
              赔偿明细
            </h2>

            <!-- Chart -->
            <div v-if="compensationBreakdown.length > 0" class="mb-8 bg-white/10 backdrop-blur-sm rounded-2xl p-6">
              <DonutChart :data="compensationBreakdown" />
            </div>

            <!-- Compensation Breakdown -->
            <div class="space-y-4 mb-8">
              <div
                v-for="item in compensationBreakdown"
                :key="item.name"
                class="bg-white/10 backdrop-blur-sm rounded-2xl p-4 hover:bg-white/20 transition-all duration-300 transform hover:scale-[1.02]"
              >
                <div class="flex items-center justify-between mb-2">
                  <div class="flex items-center">
                    <component
                      :is="item.icon"
                      class="w-5 h-5 mr-2 opacity-80"
                    />
                    <span class="font-medium">{{ item.name }}</span>
                  </div>
                  <span class="text-lg font-bold">
                    <AnimatedNumber :value="item.value" :decimals="2" />
                    <span class="text-sm ml-1 opacity-80">元</span>
                  </span>
                </div>
                <ProgressBar
                  :value="item.value"
                  :max="totalCompensation"
                  :color="item.color"
                  height="h-2"
                />
                <div class="text-right mt-1 text-sm opacity-80">
                  {{ item.percentage.toFixed(1) }}%
                </div>
              </div>
            </div>

            <!-- Total -->
            <div class="bg-white/20 backdrop-blur-sm rounded-2xl p-6 border-2 border-white/30">
              <div class="flex items-center justify-between mb-4">
                <div>
                  <div class="text-sm opacity-80 mb-1">总赔偿金额</div>
                  <div class="text-4xl lg:text-5xl font-bold">
                    <AnimatedNumber :value="totalCompensation" :decimals="2" />
                    <span class="text-2xl lg:text-3xl ml-2">元</span>
                  </div>
                </div>
              </div>

              <!-- Action Buttons -->
              <div class="grid grid-cols-3 gap-3">
                <button
                  @click="copyResults"
                  class="inline-flex items-center justify-center px-4 py-2.5 bg-white text-orange-600 rounded-xl font-semibold hover:bg-orange-50 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95"
                >
                  <DocumentDuplicateIcon class="w-4 h-4 mr-1.5" />
                  <span class="text-sm">复制</span>
                </button>
                <button
                  @click="exportToPDF"
                  class="inline-flex items-center justify-center px-4 py-2.5 bg-white text-orange-600 rounded-xl font-semibold hover:bg-orange-50 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95"
                >
                  <DocumentArrowDownIcon class="w-4 h-4 mr-1.5" />
                  <span class="text-sm">PDF</span>
                </button>
                <button
                  @click="shareResults"
                  class="inline-flex items-center justify-center px-4 py-2.5 bg-white text-orange-600 rounded-xl font-semibold hover:bg-orange-50 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95"
                >
                  <ShareIcon class="w-4 h-4 mr-1.5" />
                  <span class="text-sm">分享</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Info Card -->
          <div
            class="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-3xl shadow-xl p-6 border border-gray-100 dark:border-gray-700 animate-fade-in-up"
            style="animation-delay: 0.4s"
          >
            <h3 class="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
              <InformationCircleIcon class="w-5 h-5 mr-2 text-orange-500" />
              计算说明
            </h3>
            <div class="space-y-4">
              <div class="text-sm text-gray-600 dark:text-gray-400">
                <div class="flex items-start mb-2">
                  <span class="inline-block w-2 h-2 bg-orange-500 rounded-full mt-1.5 mr-3 flex-shrink-0"></span>
                  <div>
                    <strong class="text-gray-900 dark:text-white">N+1赔偿：</strong>
                    <p class="mt-1">工作年限 × 月工资（封顶3倍当地平均工资）+ 最后一个月工资</p>
                  </div>
                </div>
              </div>
              <div class="text-sm text-gray-600 dark:text-gray-400">
                <div class="flex items-start mb-2">
                  <span class="inline-block w-2 h-2 bg-blue-500 rounded-full mt-1.5 mr-3 flex-shrink-0"></span>
                  <div>
                    <strong class="text-gray-900 dark:text-white">年假补偿：</strong>
                    <p class="mt-1">剩余年假小时数 × 时薪（月薪 ÷ 21.75 ÷ 8）</p>
                  </div>
                </div>
              </div>
              <div class="text-sm text-gray-600 dark:text-gray-400">
                <div class="flex items-start mb-2">
                  <span class="inline-block w-2 h-2 bg-purple-500 rounded-full mt-1.5 mr-3 flex-shrink-0"></span>
                  <div>
                    <strong class="text-gray-900 dark:text-white">调休补偿：</strong>
                    <p class="mt-1">剩余加班小时数 ÷ 8 × 日薪</p>
                  </div>
                </div>
              </div>
            </div>

            <!-- FAQ Accordion -->
            <div class="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
              <h4 class="text-sm font-semibold text-gray-900 dark:text-white mb-3">常见问题</h4>
              <div class="space-y-2">
                <details class="group">
                  <summary class="flex items-center justify-between cursor-pointer text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
                    <span>服务年限如何计算？</span>
                    <ChevronRightIcon class="w-4 h-4 transform group-open:rotate-90 transition-transform" />
                  </summary>
                  <p class="mt-2 text-sm text-gray-500 dark:text-gray-500 pl-4">
                    不满0.5年按0.5年计算，0.5-1年按1年计算，超过1年按0.5年为单位向上取整。
                  </p>
                </details>
                <details class="group">
                  <summary class="flex items-center justify-between cursor-pointer text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
                    <span>月工资封顶是什么意思？</span>
                    <ChevronRightIcon class="w-4 h-4 transform group-open:rotate-90 transition-transform" />
                  </summary>
                  <p class="mt-2 text-sm text-gray-500 dark:text-gray-500 pl-4">
                    N+1赔偿中的月工资部分不能超过当地平均工资的3倍，超过部分按3倍计算。
                  </p>
                </details>
                <details class="group">
                  <summary class="flex items-center justify-between cursor-pointer text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
                    <span>数据会保存吗？</span>
                    <ChevronRightIcon class="w-4 h-4 transform group-open:rotate-90 transition-transform" />
                  </summary>
                  <p class="mt-2 text-sm text-gray-500 dark:text-gray-500 pl-4">
                    是的，您的输入会自动保存到浏览器本地，下次访问时会自动加载。
                  </p>
                </details>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="mt-12 text-center">
        <div class="inline-flex items-center justify-center space-x-6 text-sm text-gray-500 dark:text-gray-400">
          <span class="flex items-center">
            <SparklesIcon class="w-4 h-4 mr-1.5 text-orange-500" />
            数据自动保存
          </span>
          <span class="hidden sm:inline">•</span>
          <span class="flex items-center">
            <ShieldCheckIcon class="w-4 h-4 mr-1.5 text-green-500" />
            本地计算，隐私安全
          </span>
        </div>
        <p class="mt-4 text-xs text-gray-400 dark:text-gray-500">
          © 2024 赔偿计算器 | 仅供参考，具体以实际为准
        </p>
      </div>
    </div>
  </div>
</template>

<style>
@import 'animate.css';

.animate-fade-in-down {
  animation: fadeInDown 0.8s ease-out;
}

.animate-fade-in-up {
  animation: fadeInUp 0.8s ease-out;
}

@keyframes fadeInDown {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Custom scrollbar */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #94a3b8;
}

.dark ::-webkit-scrollbar-thumb {
  background: #475569;
}

.dark ::-webkit-scrollbar-thumb:hover {
  background: #64748b;
}

/* Smooth number transitions */
.number-transition {
  transition: all 0.3s ease-out;
}

/* Input focus glow */
input:focus {
  box-shadow: 0 0 0 4px rgba(249, 115, 22, 0.1);
}

/* Button press effect */
button:active {
  transform: scale(0.98);
}

/* Card hover effect */
.card-hover {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.card-hover:hover {
  transform: translateY(-4px);
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
}

/* Gradient text animation */
@keyframes gradient-shift {
  0%, 100% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
}

.gradient-animated {
  background-size: 200% 200%;
  animation: gradient-shift 3s ease infinite;
}

/* Pulse ring effect */
@keyframes pulse-ring {
  0% {
    transform: scale(0.95);
    box-shadow: 0 0 0 0 rgba(249, 115, 22, 0.7);
  }
  70% {
    transform: scale(1);
    box-shadow: 0 0 0 10px rgba(249, 115, 22, 0);
  }
  100% {
    transform: scale(0.95);
    box-shadow: 0 0 0 0 rgba(249, 115, 22, 0);
  }
}

.pulse-ring {
  animation: pulse-ring 2s cubic-bezier(0.455, 0.03, 0.515, 0.955) infinite;
}

/* Loading shimmer */
@keyframes shimmer {
  0% {
    background-position: -1000px 0;
  }
  100% {
    background-position: 1000px 0;
  }
}

.loading-shimmer {
  animation: shimmer 2s infinite;
  background: linear-gradient(
    to right,
    transparent 0%,
    rgba(255, 255, 255, 0.2) 50%,
    transparent 100%
  );
  background-size: 1000px 100%;
}

/* Stagger animation for list items */
.stagger-item {
  opacity: 0;
  animation: staggerIn 0.5s ease-out forwards;
}

@keyframes staggerIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Print styles */
@media print {
  .no-print {
    display: none !important;
  }

  body {
    background: white !important;
  }

  .glass,
  .glass-dark {
    background: white !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }

  #results-section {
    break-inside: avoid;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

/* High contrast mode */
@media (prefers-contrast: high) {
  * {
    border-width: 2px !important;
  }

  input,
  button {
    border-width: 2px !important;
  }
}
</style>
