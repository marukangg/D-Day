import { DDayEvent } from './storageService';
import { calculateDDay, getTodayKst } from '../utils/dateCalculator';

export interface ActiveNotification {
  eventId: string;
  title: string;
  date: string;
  matchedLabel: string;
  message: string;
}

const NOTIFIED_LOG_KEY = 'even_dday_notified_log_v1';

/**
 * 오늘 날짜 기준으로 알림 시점(D-30, D-7, D-1, D-Day 등)에 해당하는 일정을 찾습니다.
 */
export function getTodayNotifications(
  events: DDayEvent[],
  baseDateStr: string = getTodayKst()
): ActiveNotification[] {
  const results: ActiveNotification[] = [];

  for (const event of events) {
    if (!event.notifications || event.notifications.length === 0) {
      continue;
    }

    const calc = calculateDDay(event.date, {
      isRecurring: event.isRecurring,
      baseDateStr
    });

    if (event.notifications.includes(calc.label)) {
      const message =
        calc.label === 'D-Day'
          ? `오늘이 "${event.title}" D-Day입니다!`
          : `"${event.title}" 일정까지 ${calc.diffDays}일 남았습니다 (${calc.label}).`;

      results.push({
        eventId: event.id,
        title: event.title,
        date: calc.effectiveDate,
        matchedLabel: calc.label,
        message
      });
    }
  }

  return results;
}

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.requestPermission();
}

function getSentLog(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(NOTIFIED_LOG_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function markAsSent(key: string): void {
  const log = getSentLog();
  log[key] = true;
  localStorage.setItem(NOTIFIED_LOG_KEY, JSON.stringify(log));
}

/**
 * 브라우저 알림 권한이 허용되어 있으면 오늘의 알림을 중복 없이 1회 발송합니다.
 */
export function dispatchBrowserNotifications(notifications: ActiveNotification[]): void {
  if (getBrowserNotificationPermission() !== 'granted') {
    return;
  }

  const todayStr = getTodayKst();
  const sentLog = getSentLog();

  for (const item of notifications) {
    const uniqueKey = `${todayStr}_${item.eventId}_${item.matchedLabel}`;
    if (sentLog[uniqueKey]) {
      continue;
    }

    new Notification(`[MY D-DAY] ${item.matchedLabel}`, {
      body: item.message
    });
    markAsSent(uniqueKey);
  }
}

export function sendTestNotification(): boolean {
  if (getBrowserNotificationPermission() !== 'granted') {
    return false;
  }

  new Notification('[MY D-DAY] 알림 테스트', {
    body: 'D-Day 사전 알림이 정상적으로 작동하고 있습니다.'
  });
  return true;
}