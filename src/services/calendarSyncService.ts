import { DDayEvent, loadEvents } from './storageService';

const EVENTS_STORAGE_KEY = 'even_dday_assistant_events_v1';
const CALENDAR_ID_PREFIX = 'cal_';

interface RemoteCalendarEvent {
  calendarEventId: string;
  title: string;
  date: string;
  time?: string;
  location?: string;
  memo?: string;
}

interface RemoteCalendarResponse {
  ok: boolean;
  events?: RemoteCalendarEvent[];
  syncedAt?: string;
  error?: string;
}

export interface CalendarSyncResult {
  ok: boolean;
  events: DDayEvent[];
  syncedAt: string;
  message: string;
}

export async function syncFromGoogleCalendar(
  webAppUrl: string,
  secret: string
): Promise<CalendarSyncResult> {
  const currentEvents = loadEvents();
  const trimmedUrl = webAppUrl.trim();
  const trimmedSecret = secret.trim();

  if (!trimmedUrl) {
    return {
      ok: false,
      events: currentEvents,
      syncedAt: '',
      message: 'Apps Script 웹 앱 URL을 먼저 입력해 주세요.'
    };
  }

  let requestUrl = '';
  try {
    const parsedUrl = new URL(trimmedUrl);
    parsedUrl.searchParams.set('secret', trimmedSecret);
    requestUrl = parsedUrl.toString();
  } catch {
    return {
      ok: false,
      events: currentEvents,
      syncedAt: '',
      message: '올바른 URL 형식이 아닙니다. (https://script.google.com/...)'
    };
  }

  try {
    const response = await fetch(requestUrl, { method: 'GET' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = (await response.json()) as RemoteCalendarResponse;
    if (!data.ok || !Array.isArray(data.events)) {
      return {
        ok: false,
        events: currentEvents,
        syncedAt: '',
        message: data.error ? `동기화 오류: ${data.error}` : '캘린더 응답 형식이 올바르지 않습니다.'
      };
    }

    const manualEvents = currentEvents.filter((ev) => !ev.id.startsWith(CALENDAR_ID_PREFIX));

    const existingCalMap = new Map<string, DDayEvent>();
    currentEvents
      .filter((ev) => ev.id.startsWith(CALENDAR_ID_PREFIX))
      .forEach((ev) => existingCalMap.set(ev.id, ev));

    let addedCount = 0;
    let updatedCount = 0;
    const nowIso = new Date().toISOString();

    const syncedCalEvents: DDayEvent[] = data.events.map((remote) => {
      const id = `${CALENDAR_ID_PREFIX}${remote.calendarEventId}`;
      const existing = existingCalMap.get(id);
      const nextTime = (remote.time ?? '').trim();
      const nextLocation = (remote.location ?? '').trim();
      const nextMemo = (remote.memo ?? '').trim();

      if (existing) {
        if (
          existing.title !== remote.title ||
          existing.date !== remote.date ||
          (existing.time ?? '') !== nextTime ||
          (existing.location ?? '') !== nextLocation ||
          existing.memo !== nextMemo
        ) {
          updatedCount += 1;
        }
        return {
          ...existing,
          title: remote.title,
          date: remote.date,
          time: nextTime,
          location: nextLocation,
          memo: nextMemo,
          updatedAt: nowIso
        };
      }

      addedCount += 1;
      return {
        id,
        title: remote.title,
        date: remote.date,
        time: nextTime,
        location: nextLocation,
        category: '개인',
        memo: nextMemo,
        isRecurring: false,
        recurringType: 'none',
        notifications: [],
        priority: '보통',
        createdAt: nowIso,
        updatedAt: nowIso
      };
    });

    const mergedEvents = [...manualEvents, ...syncedCalEvents];
    localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(mergedEvents));

    const syncedAt = data.syncedAt ?? new Date().toLocaleString('ko-KR');
    return {
      ok: true,
      events: mergedEvents,
      syncedAt,
      message: `동기화 완료 (캘린더 ${syncedCalEvents.length}건 · 신규 ${addedCount} · 수정 ${updatedCount})`
    };
  } catch (error) {
    return {
      ok: false,
      events: currentEvents,
      syncedAt: '',
      message: `네트워크 오류: ${error instanceof Error ? error.message : String(error)}`
    };
  }
}