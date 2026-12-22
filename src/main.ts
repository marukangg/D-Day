import './style.css';
import { sortEventsByDDay } from './components/dashboard';
import { renderEventForm } from './components/eventForm';
import { renderEventList } from './components/eventList';
import { initGlassesBridge, syncEventsToGlasses } from './even/glasses';
import { syncFromGoogleCalendar } from './services/calendarSyncService';
import {
  AppSettings,
  clampMaxG2Items,
  loadSettings,
  saveSettings
} from './services/settingsService';
import {
  addEvent,
  DDayEvent,
  deleteEvent,
  loadEvents,
  updateEvent
} from './services/storageService';
import { getTodayKst } from './utils/dateCalculator';
import { formatCompactDate } from './utils/dateFormatter';

type AppPage = 'home' | 'add' | 'list' | 'settings';

const appContainer = document.querySelector<HTMLDivElement>('#app');

let events: DDayEvent[] = loadEvents();
let settings: AppSettings = loadSettings();
let currentPage: AppPage = 'home';
let editingEventId: string | null = null;
let lastRenderedDate = getTodayKst();
let isSyncingCalendar = false;
let calendarSyncFeedback = '';

async function handleCalendarSync(silent: boolean = false): Promise<void> {
  if (isSyncingCalendar) return;

  isSyncingCalendar = true;
  calendarSyncFeedback = '캘린더 일정을 불러오는 중...';
  renderApp();

  const result = await syncFromGoogleCalendar(
    settings.calendarSyncUrl,
    settings.calendarSyncSecret
  );

  isSyncingCalendar = false;
  calendarSyncFeedback = result.message;

  if (result.ok) {
    events = result.events;
    settings = saveSettings({
      ...settings,
      lastCalendarSyncAt: result.syncedAt
    });
  }

  renderApp();

  if (!silent && !result.ok) {
    window.alert(result.message);
  }
}

function renderHomePage(): string {
  const todayStr = getTodayKst();
  const todayDisplay = formatCompactDate(todayStr);
  const sorted = sortEventsByDDay(events, todayStr);
  const nearest = sorted[0];

  const summaryHtml = nearest
    ? `
      <div class="summary-card">
        <div>
          <p class="summary-date">${todayDisplay} · 가장 가까운 일정</p>
          <p class="summary-title">${nearest.event.title}</p>
        </div>
        <span class="summary-dday">${nearest.result.label}</span>
      </div>
    `
    : `
      <div class="summary-card">
        <div>
          <p class="summary-date">${todayDisplay}</p>
          <p class="summary-title">등록된 일정이 없습니다</p>
        </div>
        <span class="summary-dday">-</span>
      </div>
    `;

  const calendarStatusText = !settings.calendarSyncUrl
    ? '미설정'
    : isSyncingCalendar
      ? '동기화 중...'
      : settings.lastCalendarSyncAt
        ? '지금 동기화'
        : '연동됨';

  return `
    <header class="top-bar">
      <h1 class="top-bar-title">D-Day</h1>
    </header>

    ${summaryHtml}

    <section class="section-group">
      <p class="section-label">일정 관리</p>
      <div class="menu-card">
        <button type="button" class="menu-row" data-nav="add">
          <span class="menu-row-title">새 D-Day 등록</span>
          <span class="menu-row-right">추가 <span class="chevron">›</span></span>
        </button>
        <button type="button" class="menu-row" data-nav="list">
          <span class="menu-row-title">전체 일정 목록</span>
          <span class="menu-row-right">${events.length}개 <span class="chevron">›</span></span>
        </button>
        <button type="button" id="home-sync-cal-btn" class="menu-row" ${isSyncingCalendar ? 'disabled' : ''}>
          <span class="menu-row-title">캘린더 동기화 (D-Day)</span>
          <span class="menu-row-right">${calendarStatusText} <span class="chevron">›</span></span>
        </button>
      </div>
    </section>

    <section class="section-group">
      <p class="section-label">설정</p>
      <div class="menu-card">
        <button type="button" class="menu-row" data-nav="settings">
          <span class="menu-row-title">G2 화면 및 캘린더 설정</span>
          <span class="menu-row-right">최대 ${settings.maxG2Items}개 <span class="chevron">›</span></span>
        </button>
        <div class="menu-row is-static">
          <span class="menu-row-title">G2 안경 상태</span>
          <span class="menu-row-right">2분할 HUD 연동됨</span>
        </div>
      </div>
    </section>

    <section class="section-group">
      <p class="section-label">안경 조작 (터치패드 · 링)</p>
      <div class="menu-card">
        <div class="guide-row">
          <span class="guide-key">위 / 아래</span>
          <span class="guide-desc">일정 선택 (우측 카드 즉시 변경)</span>
        </div>
        <div class="guide-row">
          <span class="guide-key">두 번 탭</span>
          <span class="guide-desc">앱 종료 확인</span>
        </div>
      </div>
    </section>

    <p class="footer-note">
      ${calendarSyncFeedback || '좌측에는 D-Day 목록, 우측 카드에는 날짜·위치·시간·메모가 표시됩니다.'}
    </p>
  `;
}

function renderSubPageHeader(title: string): string {
  return `
    <header class="top-bar">
      <div class="top-bar-left">
        <button type="button" id="back-home-btn" class="icon-btn" aria-label="뒤로가기">‹</button>
        <h1 class="top-bar-title">${title}</h1>
      </div>
      <div style="width: 40px;"></div>
    </header>
  `;
}

function renderSettingsPage(): string {
  return `
    ${renderSubPageHeader('G2 화면 및 캘린더 설정')}

    <section class="section-group">
      <p class="section-label">글라스 디스플레이</p>
      <div class="panel-card">
        <div class="dday-form">
          <div class="form-row">
            <label for="setting-max-items">G2 메인 화면 표시 개수 (1~20개 자유 입력)</label>
            <input
              id="setting-max-items"
              type="number"
              min="1"
              max="20"
              value="${settings.maxG2Items}"
            />
          </div>
        </div>
      </div>
    </section>

    <section class="section-group">
      <p class="section-label">구글 · 삼성 캘린더 자동 연동</p>
      <div class="panel-card">
        <div class="dday-form">
          <div class="form-row">
            <label for="setting-cal-url">Apps Script 웹 앱 URL</label>
            <input
              id="setting-cal-url"
              type="url"
              placeholder="https://script.google.com/macros/s/.../exec"
              value="${settings.calendarSyncUrl}"
            />
          </div>
          <div class="form-row">
            <label for="setting-cal-secret">보안 키 (API_SECRET)</label>
            <input
              id="setting-cal-secret"
              type="text"
              placeholder="dday-cal-2026"
              value="${settings.calendarSyncSecret}"
            />
          </div>
          <label class="inline-checkbox">
            <input type="checkbox" id="setting-cal-auto" ${settings.autoCalendarSync ? 'checked' : ''} />
            <span>앱 실행 시 D-Day 캘린더 자동 동기화</span>
          </label>
          <button type="button" id="save-settings-btn" class="btn-primary">설정 저장</button>
          <button
            type="button"
            id="sync-calendar-now-btn"
            class="btn-secondary"
            ${isSyncingCalendar ? 'disabled' : ''}
          >
            ${isSyncingCalendar ? '동기화 중...' : '지금 캘린더 동기화 테스트'}
          </button>
          ${
            calendarSyncFeedback
              ? `<p class="footer-note" style="margin-top: 6px;">${calendarSyncFeedback}</p>`
              : settings.lastCalendarSyncAt
                ? `<p class="footer-note" style="margin-top: 6px;">마지막 동기화: ${settings.lastCalendarSyncAt}</p>`
                : ''
          }
        </div>
      </div>
    </section>

    <section class="section-group">
      <p class="section-label">데이터 관리</p>
      <div class="panel-card">
        <button type="button" id="reset-all-data-btn" class="btn-danger-full">
          모든 일정 데이터 초기화
        </button>
      </div>
    </section>
  `;
}

function renderApp(): void {
  if (!appContainer) return;

  lastRenderedDate = getTodayKst();
  syncEventsToGlasses(events, settings);

  let pageHtml = '';
  if (currentPage === 'home') {
    pageHtml = renderHomePage();
  } else if (currentPage === 'add') {
    const editingEvent = editingEventId
      ? events.find((e) => e.id === editingEventId) ?? null
      : null;
    pageHtml = `
      ${renderSubPageHeader(editingEvent ? '일정 수정' : '새 D-Day 등록')}
      ${renderEventForm(editingEvent)}
    `;
  } else if (currentPage === 'list') {
    pageHtml = `
      ${renderSubPageHeader('전체 일정 목록')}
      ${renderEventList(events)}
    `;
  } else if (currentPage === 'settings') {
    pageHtml = renderSettingsPage();
  }

  appContainer.innerHTML = `<div class="mobile-shell">${pageHtml}</div>`;
  bindEvents();
}

function bindEvents(): void {
  const backBtn = document.querySelector<HTMLButtonElement>('#back-home-btn');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      editingEventId = null;
      currentPage = 'home';
      renderApp();
    });
  }

  document.querySelectorAll<HTMLButtonElement>('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.nav as AppPage | undefined;
      if (!target) return;
      if (target === 'add') editingEventId = null;
      currentPage = target;
      renderApp();
    });
  });

  const homeSyncBtn = document.querySelector<HTMLButtonElement>('#home-sync-cal-btn');
  if (homeSyncBtn) {
    homeSyncBtn.addEventListener('click', () => {
      if (!settings.calendarSyncUrl) {
        currentPage = 'settings';
        renderApp();
        return;
      }
      void handleCalendarSync(false);
    });
  }

  const insertBulletBtn = document.querySelector<HTMLButtonElement>('#insert-bullet-btn');
  const memoTextarea = document.querySelector<HTMLTextAreaElement>('#event-memo');
  if (insertBulletBtn && memoTextarea) {
    insertBulletBtn.addEventListener('click', () => {
      const start = memoTextarea.selectionStart ?? memoTextarea.value.length;
      const end = memoTextarea.selectionEnd ?? memoTextarea.value.length;
      const before = memoTextarea.value.slice(0, start);
      const after = memoTextarea.value.slice(end);
      const prefix = before.length > 0 && !before.endsWith('\n') ? '\n• ' : '• ';
      memoTextarea.value = `${before}${prefix}${after}`;
      const nextPos = start + prefix.length;
      memoTextarea.focus();
      memoTextarea.setSelectionRange(nextPos, nextPos);
    });
  }

  const form = document.querySelector<HTMLFormElement>('#dday-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(form);
      const title = String(formData.get('title') ?? '').trim();
      const date = String(formData.get('date') ?? '').trim();
      const time = String(formData.get('time') ?? '').trim();
      const location = String(formData.get('location') ?? '').trim();
      const memo = String(formData.get('memo') ?? '').trim();
      const isRecurring = formData.get('isRecurring') === 'on';

      if (!title || !date) return;

      // D-999 초과 등록 차단 (매년 반복 일정은 제외)
      if (!isRecurring) {
        const [ty, tm, td] = date.split('-').map(Number);
        const [cy, cm, cd] = getTodayKst().split('-').map(Number);
        const diffDays = Math.round(
          (Date.UTC(ty, tm - 1, td) - Date.UTC(cy, cm - 1, cd)) / (24 * 60 * 60 * 1000)
        );
        if (diffDays > 999) {
          window.alert('D-999까지만 등록할 수 있습니다. 날짜를 다시 확인해 주세요.');
          return;
        }
      }

      const payload = {
        title,
        date,
        time,
        location,
        category: '개인' as const,
        memo,
        isRecurring,
        recurringType: isRecurring ? ('yearly' as const) : ('none' as const),
        notifications: [],
        priority: '보통' as const
      };

      if (editingEventId) {
        events = updateEvent(editingEventId, payload);
        editingEventId = null;
      } else {
        events = addEvent(payload);
      }

      currentPage = 'list';
      renderApp();
    });
  }

  const cancelEditBtn = document.querySelector<HTMLButtonElement>('#cancel-edit-btn');
  if (cancelEditBtn) {
    cancelEditBtn.addEventListener('click', () => {
      editingEventId = null;
      currentPage = 'list';
      renderApp();
    });
  }

  document.querySelectorAll<HTMLButtonElement>('[data-edit-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      editingEventId = btn.dataset.editId ?? null;
      currentPage = 'add';
      renderApp();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-delete-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.deleteId;
      if (!id) return;
      const target = events.find((item) => item.id === id);
      const confirmed = window.confirm(`"${target?.title ?? '이 일정'}"을(를) 정말 삭제할까요?`);
      if (!confirmed) return;

      events = deleteEvent(id);
      renderApp();
    });
  });

  const saveSettingsBtn = document.querySelector<HTMLButtonElement>('#save-settings-btn');
  if (saveSettingsBtn) {
    saveSettingsBtn.addEventListener('click', () => {
      const maxInput = document.querySelector<HTMLInputElement>('#setting-max-items');
      const calUrlInput = document.querySelector<HTMLInputElement>('#setting-cal-url');
      const calSecretInput = document.querySelector<HTMLInputElement>('#setting-cal-secret');
      const calAutoCheck = document.querySelector<HTMLInputElement>('#setting-cal-auto');

      settings = saveSettings({
        ...settings,
        maxG2Items: clampMaxG2Items(Number(maxInput?.value ?? 5)),
        calendarSyncUrl: calUrlInput?.value ?? '',
        calendarSyncSecret: calSecretInput?.value ?? 'dday-cal-2026',
        autoCalendarSync: Boolean(calAutoCheck?.checked)
      });

      window.alert('설정이 저장되었습니다.');
      currentPage = 'home';
      renderApp();
    });
  }

  const syncNowBtn = document.querySelector<HTMLButtonElement>('#sync-calendar-now-btn');
  if (syncNowBtn) {
    syncNowBtn.addEventListener('click', () => {
      const calUrlInput = document.querySelector<HTMLInputElement>('#setting-cal-url');
      const calSecretInput = document.querySelector<HTMLInputElement>('#setting-cal-secret');
      const calAutoCheck = document.querySelector<HTMLInputElement>('#setting-cal-auto');

      settings = saveSettings({
        ...settings,
        calendarSyncUrl: calUrlInput?.value ?? settings.calendarSyncUrl,
        calendarSyncSecret: calSecretInput?.value ?? settings.calendarSyncSecret,
        autoCalendarSync: Boolean(calAutoCheck?.checked)
      });

      void handleCalendarSync(false);
    });
  }

  const resetBtn = document.querySelector<HTMLButtonElement>('#reset-all-data-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      const confirmed = window.confirm('등록된 모든 D-Day 일정을 삭제하고 초기화할까요?');
      if (!confirmed) return;
      localStorage.removeItem('even_dday_assistant_events_v1');
      events = loadEvents();
      currentPage = 'home';
      renderApp();
    });
  }
}

// 1) G2 안경 브리지 연결을 최우선으로 즉시 시작
void initGlassesBridge(events, settings);

// 2) 스마트폰 UI 렌더링
renderApp();

// 3) G2 초기 화면 표시를 방해하지 않도록 0.5초 후 백그라운드 캘린더 동기화
if (settings.autoCalendarSync && settings.calendarSyncUrl) {
  window.setTimeout(() => {
    void handleCalendarSync(true);
  }, 500);
}

window.setInterval(() => {
  const currentDate = getTodayKst();
  if (currentDate !== lastRenderedDate) {
    renderApp();
  }
}, 60 * 1000);