<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useDark, useToggle } from '@vueuse/core';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AnimatedNumber from './components/AnimatedNumber.vue';
import ProgressBar from './components/ProgressBar.vue';
import DonutChart from './components/DonutChart.vue';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import confetti from 'canvas-confetti';
import {
  CalendarIcon,
  ClockIcon,
  BriefcaseIcon,
  SunIcon,
  MoonIcon,
  CopyIcon,
  FileDownIcon,
  ShareIcon,
  CalculatorIcon,
  Trash2Icon,
  ChevronDownIcon,
} from 'lucide-vue-next';

const isDark = useDark();
const toggleDark = useToggle(isDark);

// Form data
const annualSalary = ref(0);
const yearsOfService = ref(0);
const benefitVacationHours = ref(0);
const remainingOvertimeHours = ref(0);
const remainingWeekendOvertimeHours = ref(0);
const legalVacationHours = ref(0);
const lastMonthSalary = ref(0);
const localAverageSalary = ref(12307);

// Computed values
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
  const benefitCompensation = Math.max(0, benefitVacationHours.value * hoursSalary);
  const legalCompensation = Math.max(0, legalVacationHours.value * hoursSalary);
  return Math.max(benefitCompensation + legalCompensation, 0);
});

const overtimeCompensation = computed(() => {
  const dailySalary = Math.max(0, monthlyBaseSalary.value) / 21.75;
  const overtimeDays = Math.max(0, remainingOvertimeHours.value) / 8;
  const weekendOvertimeDays = Math.max(0, remainingWeekendOvertimeHours.value) / 8;
  return Math.max(dailySalary * overtimeDays + dailySalary * weekendOvertimeDays, 0);
});

const totalCompensation = computed(() => {
  return severancePayment.value + vacationCompensation.value + overtimeCompensation.value;
});

const compensationBreakdown = computed(() => {
  const total = totalCompensation.value;
  if (total === 0) return [];

  return [
    {
      name: 'N+1赔偿',
      value: severancePayment.value,
      percentage: (severancePayment.value / total) * 100,
      color: 'bg-blue-500',
      icon: BriefcaseIcon
    },
    {
      name: '年假补偿',
      value: vacationCompensation.value,
      percentage: (vacationCompensation.value / total) * 100,
      color: 'bg-sky-400',
      icon: CalendarIcon
    },
    {
      name: '调休补偿',
      value: overtimeCompensation.value,
      percentage: (overtimeCompensation.value / total) * 100,
      color: 'bg-indigo-400',
      icon: ClockIcon
    }
  ].filter(item => item.value > 0);
});

// Cookie functions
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

const clearAll = () => {
  const cookies = [
    'annualSalary', 'yearsOfService', 'benefitVacationHours',
    'remainingOvertimeHours', 'remainingWeekendOvertimeHours',
    'legalVacationHours', 'lastMonthSalary', 'localAverageSalary',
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

// Actions
const copyResults = async () => {
  const text = `赔偿计算结果\n\n` +
    `N+1赔偿金额: ¥${severancePayment.value.toFixed(2)}\n` +
    `年假补偿: ¥${vacationCompensation.value.toFixed(2)}\n` +
    `调休补偿: ¥${overtimeCompensation.value.toFixed(2)}\n\n` +
    `总赔偿金额: ¥${totalCompensation.value.toFixed(2)}`;

  try {
    await navigator.clipboard.writeText(text);
    showToast('已复制');
  } catch {
    showToast('复制失败', 'error');
  }
};

const showToast = (message, type = 'success') => {
  const toast = document.createElement('div');
  toast.className = `fixed bottom-4 right-4 px-4 py-2 rounded-lg text-white text-sm z-50 ${
    type === 'success' ? 'bg-blue-600' : 'bg-red-500'
  }`;
  toast.textContent = message;
  toast.style.opacity = '0';
  toast.style.transition = 'opacity 0.2s';
  document.body.appendChild(toast);

  requestAnimationFrame(() => toast.style.opacity = '1');
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 200);
  }, 2000);
};

const exportToPDF = async () => {
  const element = document.getElementById('result-card');
  if (!element) return;

  try {
    showToast('生成中...');
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: isDark.value ? '#0f172a' : '#ffffff',
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`赔偿计算_${new Date().toLocaleDateString('zh-CN')}.pdf`);
    showToast('已下载');
  } catch {
    showToast('生成失败', 'error');
  }
};

const shareResults = async () => {
  try {
    if (navigator.share) {
      await navigator.share({
        title: '赔偿计算结果',
        text: `总赔偿金额: ¥${totalCompensation.value.toFixed(2)}`,
        url: window.location.href,
      });
      showToast('分享成功');
    } else {
      await copyResults();
    }
  } catch (error) {
    if (error.name !== 'AbortError') showToast('分享失败', 'error');
  }
};

// Celebration
const previousTotal = ref(0);
watch(totalCompensation, (newTotal, oldTotal) => {
  previousTotal.value = oldTotal || 0;
  if (newTotal > previousTotal.value + 10000) {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
  }
});

// Auto save
watch(
  [annualSalary, yearsOfService, benefitVacationHours, remainingOvertimeHours,
   remainingWeekendOvertimeHours, legalVacationHours, lastMonthSalary, localAverageSalary],
  (values) => {
    const names = ['annualSalary', 'yearsOfService', 'benefitVacationHours',
      'remainingOvertimeHours', 'remainingWeekendOvertimeHours',
      'legalVacationHours', 'lastMonthSalary', 'localAverageSalary'];
    values.forEach((v, i) => setCookie(names[i], v));
  },
  { deep: true }
);

// Load saved data
onMounted(() => {
  annualSalary.value = Number(getCookie('annualSalary') || 0);
  yearsOfService.value = Number(getCookie('yearsOfService') || 0);
  benefitVacationHours.value = Number(getCookie('benefitVacationHours') || 0);
  remainingOvertimeHours.value = Number(getCookie('remainingOvertimeHours') || 0);
  remainingWeekendOvertimeHours.value = Number(getCookie('remainingWeekendOvertimeHours') || 0);
  legalVacationHours.value = Number(getCookie('legalVacationHours') || 0);
  lastMonthSalary.value = Number(getCookie('lastMonthSalary') || 0);
  localAverageSalary.value = Number(getCookie('localAverageSalary') || 12307);
});

// FAQ collapse state
const showFaq = ref(false);
</script>

<template>
  <div class="min-h-screen bg-background text-foreground">
    <div class="max-w-2xl mx-auto px-4 py-6">
      
      <!-- Header -->
      <header class="flex items-center justify-between mb-8">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
            <CalculatorIcon class="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 class="text-lg font-semibold">赔偿计算器</h1>
            <p class="text-sm text-muted-foreground">离职赔偿快速计算</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" @click="toggleDark()">
          <SunIcon v-if="isDark" class="w-5 h-5" />
          <MoonIcon v-else class="w-5 h-5" />
        </Button>
      </header>

      <!-- Input Section -->
      <section class="mb-8">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-sm font-medium text-muted-foreground uppercase tracking-wider">输入信息</h2>
          <Button variant="ghost" size="sm" @click="clearAll" class="text-muted-foreground hover:text-destructive">
            <Trash2Icon class="w-4 h-4 mr-1" />
            清除
          </Button>
        </div>

        <div class="space-y-4">
          <!-- Row 1: Local Average Salary & Years -->
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <Label class="text-xs">当地平均月薪</Label>
              <div class="relative">
                <span class="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">¥</span>
                <Input
                  type="number"
                  v-model.number="localAverageSalary"
                  min="0"
                  step="100"
                  class="pl-7"
                />
              </div>
            </div>
            <div class="space-y-1.5">
              <Label class="text-xs">服务年限</Label>
              <div class="relative">
                <Input
                  type="number"
                  v-model.number="yearsOfService"
                  min="0"
                  step="0.5"
                  placeholder="0"
                />
                <span class="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">年</span>
              </div>
              <div class="flex gap-1 mt-1">
                <button
                  v-for="y in [0.5, 1, 2, 3, 5]"
                  :key="y"
                  @click="yearsOfService = y"
                  class="text-[10px] px-1.5 py-0.5 rounded border transition-colors"
                  :class="yearsOfService === y ? 'bg-foreground text-background border-foreground' : 'border-border hover:border-foreground'"
                >
                  {{ y }}
                </button>
              </div>
            </div>
          </div>

          <!-- Row 2: Annual Salary & Last Month -->
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <Label class="text-xs">年薪</Label>
              <div class="relative">
                <span class="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">¥</span>
                <Input
                  type="number"
                  v-model.number="annualSalary"
                  min="0"
                  step="1000"
                  class="pl-7"
                  placeholder="0"
                />
              </div>
            </div>
            <div class="space-y-1.5">
              <Label class="text-xs">最后一个月工资</Label>
              <div class="relative">
                <span class="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">¥</span>
                <Input
                  type="number"
                  v-model.number="lastMonthSalary"
                  min="0"
                  step="100"
                  class="pl-7"
                  placeholder="0"
                />
              </div>
            </div>
          </div>

          <!-- Row 3: Vacation Hours -->
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <Label class="text-xs">法定年假剩余</Label>
              <div class="relative">
                <Input
                  type="number"
                  v-model.number="legalVacationHours"
                  min="0"
                  step="8"
                  placeholder="0"
                />
                <span class="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">小时</span>
              </div>
            </div>
            <div class="space-y-1.5">
              <Label class="text-xs">福利年假剩余</Label>
              <div class="relative">
                <Input
                  type="number"
                  v-model.number="benefitVacationHours"
                  min="0"
                  placeholder="0"
                />
                <span class="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">小时</span>
              </div>
            </div>
          </div>

          <!-- Row 4: Overtime Hours -->
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <Label class="text-xs">延时加班剩余</Label>
              <div class="relative">
                <Input
                  type="number"
                  v-model.number="remainingOvertimeHours"
                  min="0"
                  placeholder="0"
                />
                <span class="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">小时</span>
              </div>
            </div>
            <div class="space-y-1.5">
              <Label class="text-xs">休息日加班剩余</Label>
              <div class="relative">
                <Input
                  type="number"
                  v-model.number="remainingWeekendOvertimeHours"
                  min="0"
                  placeholder="0"
                />
                <span class="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">小时</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Result Section -->
      <section id="result-card" class="mb-8">
        <h2 class="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-4">计算结果</h2>
        
        <div class="bg-slate-900 text-white rounded-2xl p-6">
          <!-- Total Amount -->
          <div class="text-center mb-6">
            <p class="text-slate-400 text-sm mb-1">总赔偿金额</p>
            <div class="text-4xl font-bold tracking-tight">
              <AnimatedNumber :value="totalCompensation" :decimals="2" />
              <span class="text-xl ml-1">元</span>
            </div>
          </div>

          <!-- Chart -->
          <div v-if="compensationBreakdown.length > 0" class="mb-6 flex justify-center">
            <div class="w-40 h-40">
              <DonutChart :data="compensationBreakdown" />
            </div>
          </div>

          <!-- Breakdown List -->
          <div class="space-y-3 mb-6">
            <div
              v-for="item in compensationBreakdown"
              :key="item.name"
              class="flex items-center justify-between py-2 border-b border-white/10 last:border-0"
            >
              <div class="flex items-center gap-2">
                <component :is="item.icon" class="w-4 h-4 text-slate-400" />
                <span class="text-sm text-slate-300">{{ item.name }}</span>
              </div>
              <div class="text-right">
                <span class="font-medium">{{ item.value.toFixed(2) }}</span>
                <span class="text-xs text-slate-500 ml-1">元</span>
              </div>
            </div>
          </div>

          <!-- Actions -->
          <div class="flex gap-2">
            <Button @click="copyResults" variant="secondary" class="flex-1 bg-white/10 hover:bg-white/20 text-white border-0">
              <CopyIcon class="w-4 h-4 mr-1" />
              复制
            </Button>
            <Button @click="exportToPDF" variant="secondary" class="flex-1 bg-white/10 hover:bg-white/20 text-white border-0">
              <FileDownIcon class="w-4 h-4 mr-1" />
              PDF
            </Button>
            <Button @click="shareResults" variant="secondary" class="flex-1 bg-white/10 hover:bg-white/20 text-white border-0">
              <ShareIcon class="w-4 h-4 mr-1" />
              分享
            </Button>
          </div>
        </div>
      </section>

      <!-- FAQ Section -->
      <section class="mb-8">
        <button 
          @click="showFaq = !showFaq"
          class="w-full flex items-center justify-between py-3 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <span>计算说明 & 常见问题</span>
          <ChevronDownIcon class="w-4 h-4 transition-transform" :class="{ 'rotate-180': showFaq }" />
        </button>
        
        <div v-show="showFaq" class="space-y-4 pt-2 text-sm">
          <div class="p-4 bg-muted rounded-lg">
            <h3 class="font-medium mb-2">计算公式</h3>
            <ul class="space-y-2 text-muted-foreground">
              <li>• <strong class="text-foreground">N+1赔偿</strong> = 工作年限 × 月工资（上限3倍当地平均工资）+ 最后一个月工资</li>
              <li>• <strong class="text-foreground">年假补偿</strong> = 剩余小时 × 时薪（月薪 ÷ 21.75 ÷ 8）</li>
              <li>• <strong class="text-foreground">调休补偿</strong> = 剩余小时 ÷ 8 × 日薪</li>
            </ul>
          </div>
          
          <div class="space-y-3 text-muted-foreground">
            <div>
              <h4 class="font-medium text-foreground mb-1">服务年限如何计算？</h4>
              <p class="text-xs">不满0.5年按0.5年计算，0.5-1年按1年计算，超过1年按0.5年为单位向上取整。</p>
            </div>
            <div>
              <h4 class="font-medium text-foreground mb-1">月工资封顶是什么意思？</h4>
              <p class="text-xs">N+1赔偿中的月工资部分不能超过当地平均工资的3倍。</p>
            </div>
            <div>
              <h4 class="font-medium text-foreground mb-1">数据会保存吗？</h4>
              <p class="text-xs">是的，输入会自动保存到浏览器本地，下次访问时自动加载。</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Footer -->
      <footer class="text-center text-xs text-muted-foreground pt-4 border-t">
        <p>数据自动保存 • 本地计算，隐私安全</p>
        <p class="mt-1">© 2024 赔偿计算器 | 仅供参考</p>
      </footer>

    </div>
  </div>
</template>
