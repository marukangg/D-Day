import { sortEventsByDDay } from './dashboard';
import { DDayEvent } from '../services/storageService';
import { getTodayKst } from '../utils/dateCalculator';
import { formatCompactDate } from '../utils/dateFormatter';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderEventList(events: DDayEvent[]): string {
  const todayStr = getTodayKst();
  const sorted = sortEventsByDDay(events, todayStr);

  if (sorted.length === 0) {
    return `
      <div class="panel-card" style="text-align: center; padding: 32px 16px; color: #6b7280;">
        등록된 일정이 없습니다.
      </div>
    `;
  }

  const itemsHtml = sorted
    .map(({ event, result }) => {
      const dateText = formatCompactDate(result.effectiveDate);
      const recurringTag = event.isRecurring ? ' · 매년 반복' : '';
      const timeHtml = event.time
        ? `<div style="font-size: 12px; color: #4b5563; margin-top: 3px;">🕒 ${escapeHtml(event.time)}</div>`
        : '';
      const locationHtml = event.location
        ? `<div style="font-size: 12px; color: #4b5563; margin-top: 2px;">📍 ${escapeHtml(event.location)}</div>`
        : '';
      const memoHtml = event.memo
        ? `<div style="margin-top: 8px; padding: 8px 10px; background: #f8fafc; border-radius: 8px; font-size: 13px; color: #374151; white-space: pre-wrap; line-height: 1.45;">${escapeHtml(event.memo)}</div>`
        : '';

      return `
        <div class="panel-card" style="margin-bottom: 10px;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px;">
            <div>
              <div style="font-size: 16px; font-weight: 600; color: #111827;">${escapeHtml(event.title)}</div>
              <div style="font-size: 13px; color: #6b7280; margin-top: 2px;">${dateText}${recurringTag}</div>
              ${locationHtml}
              ${timeHtml}
            </div>
            <span class="summary-dday" style="font-size: 15px; white-space: nowrap;">${result.label}</span>
          </div>
          ${memoHtml}
          <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 10px;">
            <button type="button" class="btn-secondary" data-edit-id="${event.id}" style="padding: 6px 12px; font-size: 13px;">수정</button>
            <button type="button" class="btn-secondary" data-delete-id="${event.id}" style="padding: 6px 12px; font-size: 13px; color: #dc2626;">삭제</button>
          </div>
        </div>
      `;
    })
    .join('');

  return `<div>${itemsHtml}</div>`;
}