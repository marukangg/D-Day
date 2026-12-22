export interface AppSettings {
  maxG2Items: number;
  calendarSyncUrl: string;
  calendarSyncSecret: string;
  autoCalendarSync: boolean;
  lastCalendarSyncAt: string;
}

const SETTINGS_STORAGE_KEY = 'even_dday_assistant_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  maxG2Items: 5,
  calendarSyncUrl: '',
  calendarSyncSecret: 'dday-cal-2026',
  autoCalendarSync: true,
  lastCalendarSyncAt: ''
};

export function clampMaxG2Items(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SETTINGS.maxG2Items;
  return Math.max(1, Math.min(20, Math.floor(value)));
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      maxG2Items: clampMaxG2Items(Number(parsed.maxG2Items ?? DEFAULT_SETTINGS.maxG2Items)),
      calendarSyncUrl: typeof parsed.calendarSyncUrl === 'string' ? parsed.calendarSyncUrl.trim() : '',
      calendarSyncSecret:
        typeof parsed.calendarSyncSecret === 'string' && parsed.calendarSyncSecret.trim()
          ? parsed.calendarSyncSecret.trim()
          : DEFAULT_SETTINGS.calendarSyncSecret,
      autoCalendarSync:
        typeof parsed.autoCalendarSync === 'boolean' ? parsed.autoCalendarSync : true,
      lastCalendarSyncAt:
        typeof parsed.lastCalendarSyncAt === 'string' ? parsed.lastCalendarSyncAt : ''
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): AppSettings {
  const sanitized: AppSettings = {
    ...settings,
    maxG2Items: clampMaxG2Items(settings.maxG2Items),
    calendarSyncUrl: settings.calendarSyncUrl.trim(),
    calendarSyncSecret: settings.calendarSyncSecret.trim() || DEFAULT_SETTINGS.calendarSyncSecret
  };
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(sanitized));
  return sanitized;
}