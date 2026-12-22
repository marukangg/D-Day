export type DDayStatus = 'future' | 'today' | 'past';

export interface DDayResult {
  diffDays: number;
  label: string;
  status: DDayStatus;
  effectiveDate: string;
}

export interface CalculateDDayOptions {
  isRecurring?: boolean;
  baseDateStr?: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * 한국 시간(Asia/Seoul) 기준 오늘 날짜를 'YYYY-MM-DD' 형식으로 반환합니다.
 */
export function getTodayKst(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(new Date());
}

/**
 * 윤년인지 판별합니다. (4로 나누어떨어지고, 100으로 안 나누어지거나 400으로 나누어지면 윤년)
 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * 'YYYY-MM-DD' 문자열을 연, 월, 일 숫자로 안전하게 분리합니다.
 */
export function parseDateString(dateStr: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) {
    throw new Error(`올바른 날짜 형식(YYYY-MM-DD)이 아닙니다: ${dateStr}`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const checkDate = new Date(Date.UTC(year, month - 1, day));
  if (
    checkDate.getUTCFullYear() !== year ||
    checkDate.getUTCMonth() + 1 !== month ||
    checkDate.getUTCDate() !== day
  ) {
    throw new Error(`존재하지 않는 날짜입니다: ${dateStr}`);
  }

  return { year, month, day };
}

function toUtcMidnightMs(year: number, month: number, day: number): number {
  return Date.UTC(year, month - 1, day);
}

function formatYmd(year: number, month: number, day: number): string {
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

/**
 * 매년 반복되는 일정의 다음 발생일을 계산합니다.
 * 윤일(2월 29일) 일정이 평년(윤년이 아닌 해)을 만나면 2월 28일로 처리합니다.
 */
export function getNextRecurringDate(dateStr: string, baseDateStr: string): string {
  const target = parseDateString(dateStr);
  const base = parseDateString(baseDateStr);

  const resolveDay = (year: number, month: number, day: number): number => {
    if (month === 2 && day === 29 && !isLeapYear(year)) {
      return 28;
    }
    return day;
  };

  let candidateYear = base.year;
  let candidateDay = resolveDay(candidateYear, target.month, target.day);

  const baseMs = toUtcMidnightMs(base.year, base.month, base.day);
  let candidateMs = toUtcMidnightMs(candidateYear, target.month, candidateDay);

  if (candidateMs < baseMs) {
    candidateYear += 1;
    candidateDay = resolveDay(candidateYear, target.month, target.day);
  }

  return formatYmd(candidateYear, target.month, candidateDay);
}

/**
 * 목표 날짜와 기준 날짜(기본값: 한국 시간 오늘)의 차이를 계산해 D-Day 정보를 반환합니다.
 */
export function calculateDDay(
  targetDateStr: string,
  options: CalculateDDayOptions = {}
): DDayResult {
  const baseDateStr = options.baseDateStr ?? getTodayKst();
  const effectiveDate = options.isRecurring
    ? getNextRecurringDate(targetDateStr, baseDateStr)
    : targetDateStr;

  const base = parseDateString(baseDateStr);
  const target = parseDateString(effectiveDate);

  const baseMs = toUtcMidnightMs(base.year, base.month, base.day);
  const targetMs = toUtcMidnightMs(target.year, target.month, target.day);

  const diffDays = Math.round((targetMs - baseMs) / MS_PER_DAY);

  if (diffDays > 0) {
    return {
      diffDays,
      label: `D-${diffDays}`,
      status: 'future',
      effectiveDate
    };
  }

  if (diffDays === 0) {
    return {
      diffDays: 0,
      label: 'D-Day',
      status: 'today',
      effectiveDate
    };
  }

  return {
    diffDays,
    label: `D+${Math.abs(diffDays)}`,
    status: 'past',
    effectiveDate
  };
}