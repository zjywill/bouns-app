import { computed } from 'vue';

/**
 * 计算服务年限（向上取整到0.5年）
 * @param {number} years - 原始年限
 * @returns {number} 处理后的年限
 */
export function calculateRoundedYears(years) {
  if (years < 0.5) return 0.5;
  if (years < 1) return 1;
  return Math.ceil(years * 2) / 2;
}

/**
 * 计算日薪
 * @param {number} monthlySalary - 月薪
 * @returns {number} 日薪
 */
export function calculateDailySalary(monthlySalary) {
  return Math.max(0, monthlySalary) / 21.75;
}

/**
 * 计算时薪
 * @param {number} dailySalary - 日薪
 * @returns {number} 时薪
 */
export function calculateHourlySalary(dailySalary) {
  return dailySalary / 8;
}

/**
 * 计算N+1赔偿
 * @param {Object} params - 计算参数
 * @param {number} params.annualSalary - 年薪
 * @param {number} params.yearsOfService - 服务年限
 * @param {number} params.lastMonthSalary - 最后一个月工资
 * @param {number} params.localAverageSalary - 当地平均月薪
 * @returns {number} N+1赔偿金额
 */
export function calculateSeverancePayment({
  annualSalary,
  yearsOfService,
  lastMonthSalary,
  localAverageSalary
}) {
  const maxMonthlySalary = localAverageSalary * 3;
  const cappedMonthlySalary = Math.min(
    Math.max(0, annualSalary / 12),
    maxMonthlySalary
  );

  const roundedYears = calculateRoundedYears(yearsOfService);

  return (
    cappedMonthlySalary * Math.max(0, roundedYears) +
    Math.max(0, lastMonthSalary)
  );
}

/**
 * 计算年假补偿
 * @param {Object} params - 计算参数
 * @param {number} params.benefitVacationHours - 福利年假小时数
 * @param {number} params.legalVacationHours - 法定年假小时数
 * @param {number} params.monthlyBaseSalary - 月薪
 * @returns {number} 年假补偿金额
 */
export function calculateVacationCompensation({
  benefitVacationHours,
  legalVacationHours,
  monthlyBaseSalary
}) {
  const dailySalary = calculateDailySalary(monthlyBaseSalary);
  const hourlySalary = calculateHourlySalary(dailySalary);

  const benefitCompensation = Math.max(0, benefitVacationHours * hourlySalary);
  const legalCompensation = Math.max(0, legalVacationHours * hourlySalary);

  return Math.max(benefitCompensation + legalCompensation, 0);
}

/**
 * 计算调休补偿
 * @param {Object} params - 计算参数
 * @param {number} params.remainingOvertimeHours - 剩余延时工作小时数
 * @param {number} params.remainingWeekendOvertimeHours - 剩余休息日加班小时数
 * @param {number} params.monthlyBaseSalary - 月薪
 * @returns {number} 调休补偿金额
 */
export function calculateOvertimeCompensation({
  remainingOvertimeHours,
  remainingWeekendOvertimeHours,
  monthlyBaseSalary
}) {
  const dailySalary = calculateDailySalary(monthlyBaseSalary);
  const overtimeDays = Math.max(0, remainingOvertimeHours) / 8;
  const weekendOvertimeDays = Math.max(0, remainingWeekendOvertimeHours) / 8;

  return Math.max(
    0,
    dailySalary * overtimeDays + dailySalary * weekendOvertimeDays
  );
}

/**
 * 使用赔偿计算逻辑
 * @param {Object} params - 计算参数
 * @returns {Object} 计算结果
 */
export function useCompensationCalculation(params) {
  const severancePayment = computed(() =>
    calculateSeverancePayment(params)
  );

  const vacationCompensation = computed(() =>
    calculateVacationCompensation({
      benefitVacationHours: params.benefitVacationHours.value,
      legalVacationHours: params.legalVacationHours.value,
      monthlyBaseSalary: params.monthlyBaseSalary.value
    })
  );

  const overtimeCompensation = computed(() =>
    calculateOvertimeCompensation({
      remainingOvertimeHours: params.remainingOvertimeHours.value,
      remainingWeekendOvertimeHours: params.remainingWeekendOvertimeHours.value,
      monthlyBaseSalary: params.monthlyBaseSalary.value
    })
  );

  const totalCompensation = computed(() =>
    severancePayment.value + vacationCompensation.value + overtimeCompensation.value
  );

  return {
    severancePayment,
    vacationCompensation,
    overtimeCompensation,
    totalCompensation
  };
}
