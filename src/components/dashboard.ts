import { DDayEvent } from '../services/storageService';
import { calculateDDay, DDayResult, getTodayKst } from '../utils/dateCalculator';
import { formatCompactDate } from '../utils/dateFormatter';

export interface CalculatedEvent {
  event: DDayEvent;
  result: DDayResult;
}

/**
 * 정렬 규칙:
 * 1. 가까운 미래 일정 (D-1, D-7, D-20...)
 * 2. 오늘의 일정 (D-Day)
 * 3. 과거 일정 (D+1, D+10...)
 */
export function sortEventsByDDay(events: DDayEvent[], baseDateStr: string): CalculatedEvent[] {
  const calculated = events.map((event) => ({
    event,
    result: calculateDDay(event.date, {
      isRecurring: event.isRecurring,
      baseDateStr
    })
  }));

  const statusOrder: Record<DDayResult['status'], number> = {
    future: 0,
    today: 1,
    past: 2
  };

  return calculated.sort((a, b) => {
    const orderDiff = statusOrder[a.result.status] - statusOrder[b.result.status];
    if (orderDiff !== 0) return orderDiff;

    if (a.result.status === 'future') {
      return a.result.diffDays - b.result.diffDays;
    }
    if (a.result.status === 'past') {
      return b.result.diffDays - a.result.diffDays;
    }
    return 0;
  });
}

export function renderDashboard(events: DDayEvent[]): string {
  const todayStr = getTodayKst();
  const todayDisplay = formatCompactDate(todayStr);
  const sorted = sortEventsByDDay(events, todayStr);
  const topItems = sorted.slice(0, 3);

  const listHtml =
    topItems.length === 0
      ? `<li class="g2-empty">등록된 일정이 없습니다. 아래에서 새 일정을 추가해 주세요.</li>`
      : topItems
          .map((item, index) => {
            const highlightClass = index === 0 ? 'g2-item is-highlight' : 'g2-item';
            return `
              <li class="${highlightClass}">
                <span class="g2-item-title">${item.event.title}</span>
                <span class="g2-item-dday">${item.result.label}</span>
              </li>
            `;
          })
          .join('');

  return `
    <main class="g2-screen" aria-label="Even G2 D-Day 대시보드">
      <header class="g2-header">
        <span class="g2-title">[MY D-DAY]</span>
        <span class="g2-today">${todayDisplay}</span>
      </header>

      <section>
        <p class="g2-section-label">가장 가까운 일정 (상위 3개)</p>
        <ul class="g2-list">
          ${listHtml}
        </ul>
      </section>

      <footer class="g2-footer">
        <span>전체 ${events.length}개 중 ${topItems.length}개 표시</span>
        <span>한국 시간(KST) 기준</span>
      </footer>
    </main>
  `;
}