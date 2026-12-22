import { parseDateString } from './dateCalculator';

const KOREAN_WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

/**
 * '2026-12-15' -> '2026.12.15 (화)' 형태로 변환합니다. (G2 상단 헤더용)
 */
export function formatCompactDate(dateStr: string): string {
  const { year, month, day } = parseDateString(dateStr);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const weekday = KOREAN_WEEKDAYS[utcDate.getUTCDay()];
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}.${mm}.${dd} (${weekday})`;
}

/**
 * '2026-12-15' -> '2026년 12월 15일 화요일' 형태로 변환합니다.
 */
export function formatKoreanDate(dateStr: string): string {
  const { year, month, day } = parseDateString(dateStr);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const weekday = KOREAN_WEEKDAYS[utcDate.getUTCDay()];
  return `${year}년 ${month}월 ${day}일 ${weekday}요일`;
}