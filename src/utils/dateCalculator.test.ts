import { describe, expect, it } from 'vitest';
import {
  calculateDDay,
  getNextRecurringDate,
  isLeapYear,
  parseDateString
} from './dateCalculator';

describe('D-Day 날짜 계산 자동 테스트', () => {
  it('1. 오늘보다 30일 뒤 날짜는 D-30으로 계산된다', () => {
    const result = calculateDDay('2027-01-13', { baseDateStr: '2026-12-14' });
    expect(result.label).toBe('D-30');
    expect(result.diffDays).toBe(30);
    expect(result.status).toBe('future');
  });

  it('2. 오늘 날짜와 목표 날짜가 같으면 반드시 D-Day로 계산된다', () => {
    const result = calculateDDay('2026-12-14', { baseDateStr: '2026-12-14' });
    expect(result.label).toBe('D-Day');
    expect(result.diffDays).toBe(0);
    expect(result.status).toBe('today');
  });

  it('3. 어제 날짜는 D+1, 30일 전 날짜는 D+30으로 계산된다', () => {
    const yesterday = calculateDDay('2026-12-13', { baseDateStr: '2026-12-14' });
    expect(yesterday.label).toBe('D+1');
    expect(yesterday.status).toBe('past');

    const past30 = calculateDDay('2026-11-14', { baseDateStr: '2026-12-14' });
    expect(past30.label).toBe('D+30');
    expect(past30.diffDays).toBe(-30);
  });

  it('4. 한 달 뒤 및 연말에서 연초를 넘기는 날짜를 정확히 계산한다', () => {
    const nextMonth = calculateDDay('2027-01-14', { baseDateStr: '2026-12-14' });
    expect(nextMonth.label).toBe('D-31');

    const yearBoundary = calculateDDay('2027-01-01', { baseDateStr: '2026-12-31' });
    expect(yearBoundary.label).toBe('D-1');
    expect(yearBoundary.diffDays).toBe(1);
  });

  it('5. 윤년 판별과 윤년 2월 29일 날짜 차이를 정확히 처리한다', () => {
    expect(isLeapYear(2028)).toBe(true);
    expect(isLeapYear(2026)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);

    // 2028년은 윤년이므로 2월 28일 -> 3월 1일은 2일 차이
    const leapSpan = calculateDDay('2028-03-01', { baseDateStr: '2028-02-28' });
    expect(leapSpan.label).toBe('D-2');
    expect(leapSpan.diffDays).toBe(2);
  });

  it('6. 존재하지 않는 날짜(평년 2월 29일 등)는 오류로 차단한다', () => {
    expect(() => parseDateString('2027-02-29')).toThrow();
  });

  it('7. 매년 반복되는 기념일은 다음 발생일 기준으로 자동 계산된다', () => {
    // 올해 기념일이 아직 지나지 않은 경우 (2026-03-01 기준 -> 2026-05-12)
    const upcoming = calculateDDay('2024-05-12', {
      isRecurring: true,
      baseDateStr: '2026-03-01'
    });
    expect(upcoming.effectiveDate).toBe('2026-05-12');
    expect(upcoming.label).toBe('D-72');

    // 올해 기념일이 이미 지난 경우 (2026-12-14 기준 -> 2027-05-12)
    const nextYear = calculateDDay('2024-05-12', {
      isRecurring: true,
      baseDateStr: '2026-12-14'
    });
    expect(nextYear.effectiveDate).toBe('2027-05-12');
    expect(nextYear.label).toBe('D-149');
  });

  it('8. 윤일(2월 29일) 반복 일정은 평년에 2월 28일로, 윤년에 2월 29일로 처리된다', () => {
    expect(getNextRecurringDate('2024-02-29', '2026-12-14')).toBe('2027-02-28');
    expect(getNextRecurringDate('2024-02-29', '2028-01-01')).toBe('2028-02-29');
  });
});