import { DDayEvent } from '../services/storageService';
import { getTodayKst } from '../utils/dateCalculator';

function addDaysToYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function renderEventForm(editingEvent: DDayEvent | null = null): string {
  const isEdit = Boolean(editingEvent);
  const title = editingEvent?.title ?? '';
  const date = editingEvent?.date ?? '';
  const time = editingEvent?.time ?? '';
  const location = editingEvent?.location ?? '';
  const memo = editingEvent?.memo ?? '';
  const isRecurring = editingEvent?.isRecurring ?? false;
  const maxDateStr = addDaysToYmd(getTodayKst(), 999);

  return `
    <div class="panel-card">
      <form id="dday-form" class="dday-form">
        <div class="form-row">
          <label for="event-title">일정 제목</label>
          <input
            id="event-title"
            name="title"
            type="text"
            placeholder="예) TOPIK 시험, 제주도 여행"
            value="${title.replace(/"/g, '&quot;')}"
            required
          />
        </div>

        <div class="form-row">
          <label for="event-date">목표 날짜 (최대 D-999 · ${maxDateStr}까지)</label>
          <input
            id="event-date"
            name="date"
            type="date"
            max="${maxDateStr}"
            value="${date}"
            required
          />
        </div>

        <div class="form-row">
          <label for="event-location">위치 (선택)</label>
          <input
            id="event-location"
            name="location"
            type="text"
            placeholder="예) 본사 26층 대회의실, 대구국제공항"
            value="${location.replace(/"/g, '&quot;')}"
          />
        </div>

        <div class="form-row">
          <label for="event-time">시간 (선택)</label>
          <input
            id="event-time"
            name="time"
            type="text"
            placeholder="예) 08:15 - 09:25 또는 14:00"
            value="${time.replace(/"/g, '&quot;')}"
          />
        </div>

        <label class="inline-checkbox">
          <input type="checkbox" name="isRecurring" ${isRecurring ? 'checked' : ''} />
          <span>매년 반복되는 일정 (생일·기념일 등)</span>
        </label>

        <div class="form-row">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <label for="event-memo">메모 / 할 일 (여러 줄 작성 가능)</label>
            <button
              type="button"
              id="insert-bullet-btn"
              style="padding: 4px 10px; font-size: 12px; border-radius: 8px; border: 1px solid #d1d5db; background: #f9fafb; cursor: pointer;"
            >
              + 글머리표 (•)
            </button>
          </div>
          <textarea
            id="event-memo"
            name="memo"
            rows="5"
            placeholder="• 렌터카 및 숙소 바우처 확인&#10;• 보조배터리 기내 수하물&#10;(구글 캘린더 '설명 추가'와 자동 연동됩니다)"
            style="width: 100%; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 10px; font-family: inherit; font-size: 14px; line-height: 1.5; resize: vertical; box-sizing: border-box;"
          >${memo}</textarea>
        </div>

        <div style="display: flex; gap: 8px; margin-top: 8px;">
          <button type="submit" class="btn-primary" style="flex: 1;">
            ${isEdit ? '수정 저장' : 'D-Day 등록'}
          </button>
          ${
            isEdit
              ? '<button type="button" id="cancel-edit-btn" class="btn-secondary">취소</button>'
              : ''
          }
        </div>
      </form>
    </div>
  `;
}