import { sortEventsByDDay } from '../components/dashboard';
import { DDayEvent } from '../services/storageService';
import { getTodayKst } from '../utils/dateCalculator';
import { formatCompactDate } from '../utils/dateFormatter';

export interface G2HudLayout {
  dateText: string;
  titleDim: string;
  titleSel: string;
  ddayDim: string;
  ddaySel: string;
  rightCard: string;
}

export const MAX_VISIBLE_ROWS = 8;

const ICON_CALENDAR = '▦';
const ICON_LOCATION = '◎';
const ICON_TIME = '◐';

const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
const TITLE_COL_WIDTH = 18;

let cachedEventsRef: DDayEvent[] | null = null;
let cachedTodayStr = '';
let cachedMaxItems = 0;
let cachedLimited: ReturnType<typeof sortEventsByDDay> = [];

function getCachedLimitedEvents(
  events: DDayEvent[],
  todayStr: string,
  maxG2Items: number
): ReturnType<typeof sortEventsByDDay> {
  const limit = Math.max(1, maxG2Items);
  if (
    cachedEventsRef === events &&
    cachedTodayStr === todayStr &&
    cachedMaxItems === limit
  ) {
    return cachedLimited;
  }
  cachedEventsRef = events;
  cachedTodayStr = todayStr;
  cachedMaxItems = limit;
  cachedLimited = sortEventsByDDay(events, todayStr).slice(0, limit);
  return cachedLimited;
}

function getVisualWidth(str: string): number {
  let width = 0;
  for (const ch of str) {
    width += ch.charCodeAt(0) > 127 ? 2 : 1;
  }
  return width;
}

function truncateByVisualWidth(str: string, maxWidth: number): string {
  if (getVisualWidth(str) <= maxWidth) return str;
  let result = '';
  let currentWidth = 0;
  for (const ch of str) {
    const chWidth = ch.charCodeAt(0) > 127 ? 2 : 1;
    if (currentWidth + chWidth > maxWidth - 2) {
      return `${result}…`;
    }
    result += ch;
    currentWidth += chWidth;
  }
  return result;
}

function clampDDayLabel(rawLabel: string): string {
  const match = /^D([+-])(\d+)$/.exec(rawLabel);
  if (match && Number(match[2]) > 999) {
    return `D${match[1]}999`;
  }
  return rawLabel;
}

function formatShortMonthDay(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [year, month, day] = parts;
  const dt = new Date(year, month - 1, day);
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  const dayLabel = DAY_NAMES[dt.getDay()] ?? '';
  return `${mm}/${dd}(${dayLabel})`;
}

function formatMemoLines(memo: string, maxCharsPerLine: number = 14, maxLines: number = 3): string[] {
  const cleaned = memo.trim();
  if (!cleaned) return [];

  const rawLines = cleaned.split(/\r?\n/);
  const result: string[] = [];

  for (const raw of rawLines) {
    const line = raw.trimEnd();
    if (!line) continue;

    let remaining = line;
    while (remaining.length > maxCharsPerLine) {
      result.push(remaining.slice(0, maxCharsPerLine));
      remaining = remaining.slice(maxCharsPerLine);
      if (result.length >= maxLines) break;
    }

    if (result.length < maxLines && remaining) {
      result.push(remaining);
    }

    if (result.length >= maxLines) break;
  }

  const totalRawLength = rawLines.join('').length;
  const shownLength = result.join('').length;
  if (result.length > 0 && totalRawLength > shownLength) {
    const lastIdx = result.length - 1;
    result[lastIdx] = `${result[lastIdx].slice(0, maxCharsPerLine - 1)}…`;
  }

  return result;
}

export function buildG2HudLayout(
  events: DDayEvent[],
  selectedIndex: number = 0,
  maxG2Items: number = 8
): G2HudLayout {
  const todayStr = getTodayKst();
  const dateText = formatShortMonthDay(todayStr);
  const limited = getCachedLimitedEvents(events, todayStr, maxG2Items);
  const safeIndex = Math.max(0, Math.min(selectedIndex, Math.max(0, limited.length - 1)));

  const titleDimLines: string[] = [];
  const titleSelLines: string[] = [];
  const ddayDimLines: string[] = [];
  const ddaySelLines: string[] = [];

  if (limited.length === 0) {
    titleDimLines.push('등록된 일정 없음');
    titleSelLines.push('등록된 일정 없음');
    ddayDimLines.push(' ');
    ddaySelLines.push(' ');
  } else {
    const pageStart = Math.floor(safeIndex / MAX_VISIBLE_ROWS) * MAX_VISIBLE_ROWS;
    for (let offset = 0; offset < MAX_VISIBLE_ROWS; offset++) {
      const actualIdx = pageStart + offset;
      const item = limited[actualIdx];

      if (!item) {
        titleDimLines.push(' ');
        titleSelLines.push(' ');
        ddayDimLines.push(' ');
        ddaySelLines.push(' ');
        continue;
      }

      const safeTitle = truncateByVisualWidth(item.event.title, TITLE_COL_WIDTH);
      const safeDDay = clampDDayLabel(item.result.label);
      const isSelected = actualIdx === safeIndex;

      titleDimLines.push(safeTitle);
      ddayDimLines.push(safeDDay);

      titleSelLines.push(isSelected ? safeTitle : ' ');
      ddaySelLines.push(isSelected ? safeDDay : ' ');
    }
  }

  const target = limited[safeIndex];
  if (!target) {
    return {
      dateText,
      titleDim: titleDimLines.join('\n'),
      titleSel: titleSelLines.join('\n'),
      ddayDim: ddayDimLines.join('\n'),
      ddaySel: ddaySelLines.join('\n'),
      rightCard: '표시할 일정이 없습니다.'
    };
  }

  const lines: string[] = [];
  lines.push(truncateByVisualWidth(target.event.title, 26));
  lines.push('');
  lines.push(`${ICON_CALENDAR} ${formatCompactDate(target.result.effectiveDate)}`);

  const locationText = (target.event.location ?? '').trim();
  if (locationText) {
    lines.push(`${ICON_LOCATION} ${truncateByVisualWidth(locationText, 24)}`);
  }

  const timeText = (target.event.time ?? '').trim();
  if (timeText) {
    lines.push(`${ICON_TIME} ${truncateByVisualWidth(timeText, 24)}`);
  }

  const remainingLines = Math.max(1, 7 - lines.length);
  const memoLines = formatMemoLines(target.event.memo, 14, remainingLines);
  if (memoLines.length > 0) {
    lines.push('');
    memoLines.forEach((m) => lines.push(m));
  }

  return {
    dateText,
    titleDim: titleDimLines.join('\n'),
    titleSel: titleSelLines.join('\n'),
    ddayDim: ddayDimLines.join('\n'),
    ddaySel: ddaySelLines.join('\n'),
    rightCard: lines.join('\n')
  };
}