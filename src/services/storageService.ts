export const EVENT_CATEGORIES = [
  '시험',
  '여행',
  '기념일',
  '전역일',
  '목표',
  '업무',
  '개인',
  '기타'
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];
export type EventPriority = '높음' | '보통' | '낮음';
export type RecurringType = 'none' | 'yearly';

export const NOTIFICATION_OPTIONS = [
  'D-100',
  'D-30',
  'D-14',
  'D-7',
  'D-3',
  'D-1',
  'D-Day'
] as const;

export interface DDayEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string;
  location?: string;
  category: EventCategory;
  memo: string;
  isRecurring: boolean;
  recurringType: RecurringType;
  notifications: string[];
  priority: EventPriority;
  createdAt: string;
  updatedAt: string;
}

export interface EventInput {
  title: string;
  date: string;
  category: EventCategory;
  memo: string;
  isRecurring: boolean;
  recurringType: RecurringType;
  notifications: string[];
  priority: EventPriority;
}

const STORAGE_KEY = 'even_dday_assistant_events_v1';

const DEFAULT_SAMPLE_EVENTS: DDayEvent[] = [
  {
    id: 'sample-1',
    title: 'TOPIK 시험',
    date: '2027-01-10',
    category: '시험',
    memo: '수험표 출력 및 준비물 확인',
    isRecurring: false,
    recurringType: 'none',
    notifications: ['D-30', 'D-7', 'D-1'],
    priority: '높음',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sample-2',
    title: '매년 기념일',
    date: '2024-05-12',
    category: '기념일',
    memo: '매년 자동 반복',
    isRecurring: true,
    recurringType: 'yearly',
    notifications: ['D-7', 'D-Day'],
    priority: '보통',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

function saveEvents(events: DDayEvent[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
}

export function loadEvents(): DDayEvent[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveEvents(DEFAULT_SAMPLE_EVENTS);
      return [...DEFAULT_SAMPLE_EVENTS];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed as DDayEvent[];
  } catch {
    return [];
  }
}

export function addEvent(input: EventInput): DDayEvent[] {
  const events = loadEvents();
  const now = new Date().toISOString();
  const newEvent: DDayEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ...input,
    createdAt: now,
    updatedAt: now
  };
  const updated = [...events, newEvent];
  saveEvents(updated);
  return updated;
}

export function updateEvent(id: string, input: EventInput): DDayEvent[] {
  const events = loadEvents();
  const now = new Date().toISOString();
  const updated = events.map((event) =>
    event.id === id
      ? {
          ...event,
          ...input,
          updatedAt: now
        }
      : event
  );
  saveEvents(updated);
  return updated;
}

export function deleteEvent(id: string): DDayEvent[] {
  const events = loadEvents();
  const updated = events.filter((event) => event.id !== id);
  saveEvents(updated);
  return updated;
}