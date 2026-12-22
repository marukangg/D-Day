import {
  CreateStartUpPageContainer,
  OsEventTypeList,
  TextContainerProperty,
  TextContainerUpgrade,
  waitForEvenAppBridge
} from '@evenrealities/even_hub_sdk';
import { AppSettings, loadSettings } from '../services/settingsService';
import { DDayEvent } from '../services/storageService';
import { buildG2HudLayout, G2HudLayout } from './display';

type EvenBridge = Awaited<ReturnType<typeof waitForEvenAppBridge>>;

const DATE_ID = 1;
const TITLE_DIM_ID = 2;
const TITLE_SEL_ID = 3;
const DDAY_DIM_ID = 4;
const DDAY_SEL_ID = 5;
const RIGHT_ID = 6;
const CAPTURE_ID = 7;

const BRIGHTNESS_SELECTED = 4;
const BRIGHTNESS_DIM = 1;
const BRIGHTNESS_DATE = 3;

let bridge: EvenBridge | null = null;
let isPageInitialized = false;
let currentEvents: DDayEvent[] = [];
let currentSettings: AppSettings = loadSettings();
let selectedIndex = 0;

let lastRendered: G2HudLayout | null = null;
let isFlushing = false;
let hasPendingFlush = false;

function getLayout(): G2HudLayout {
  return buildG2HudLayout(
    currentEvents,
    selectedIndex,
    currentSettings.maxG2Items
  );
}

async function flushGlassesScreen(): Promise<void> {
  if (!bridge || !isPageInitialized) return;

  if (isFlushing) {
    hasPendingFlush = true;
    return;
  }

  isFlushing = true;

  try {
    do {
      hasPendingFlush = false;
      const next = getLayout();
      const prev = lastRendered;
      const tasks: Array<Promise<unknown>> = [];

      if (!prev || prev.dateText !== next.dateText) {
        tasks.push(
          bridge.textContainerUpgrade(
            new TextContainerUpgrade({
              containerID: DATE_ID,
              containerName: 'dday-date',
              content: next.dateText,
              textColor: BRIGHTNESS_DATE
            })
          )
        );
      }

      if (!prev || prev.titleDim !== next.titleDim) {
        tasks.push(
          bridge.textContainerUpgrade(
            new TextContainerUpgrade({
              containerID: TITLE_DIM_ID,
              containerName: 'dday-title-dim',
              content: next.titleDim,
              textColor: BRIGHTNESS_DIM
            })
          )
        );
      }

      if (!prev || prev.ddayDim !== next.ddayDim) {
        tasks.push(
          bridge.textContainerUpgrade(
            new TextContainerUpgrade({
              containerID: DDAY_DIM_ID,
              containerName: 'dday-val-dim',
              content: next.ddayDim,
              textColor: BRIGHTNESS_DIM
            })
          )
        );
      }

      if (!prev || prev.titleSel !== next.titleSel) {
        tasks.push(
          bridge.textContainerUpgrade(
            new TextContainerUpgrade({
              containerID: TITLE_SEL_ID,
              containerName: 'dday-title-sel',
              content: next.titleSel,
              textColor: BRIGHTNESS_SELECTED
            })
          )
        );
      }

      if (!prev || prev.ddaySel !== next.ddaySel) {
        tasks.push(
          bridge.textContainerUpgrade(
            new TextContainerUpgrade({
              containerID: DDAY_SEL_ID,
              containerName: 'dday-val-sel',
              content: next.ddaySel,
              textColor: BRIGHTNESS_SELECTED
            })
          )
        );
      }

      if (!prev || prev.rightCard !== next.rightCard) {
        tasks.push(
          bridge.textContainerUpgrade(
            new TextContainerUpgrade({
              containerID: RIGHT_ID,
              containerName: 'dday-right',
              content: next.rightCard,
              textColor: BRIGHTNESS_SELECTED
            })
          )
        );
      }

      if (tasks.length > 0) {
        await Promise.all(tasks);
        lastRendered = next;
      }
    } while (hasPendingFlush);
  } catch (error) {
    console.warn('G2 화면 갱신 중 오류:', error);
  } finally {
    isFlushing = false;
  }
}

export async function initGlassesBridge(
  initialEvents: DDayEvent[],
  initialSettings: AppSettings
): Promise<void> {
  currentEvents = initialEvents;
  currentSettings = initialSettings;

  try {
    bridge = await waitForEvenAppBridge();
    const layout = getLayout();

    // 날짜(y:10, h:28) + 여백(12px) + 8줄 목록(y:50, h:234) | 우측 카드(y:10, h:270)
    await bridge.createStartUpPageContainer(
      new CreateStartUpPageContainer({
        containerTotalNum: 7,
        textObject: [
          new TextContainerProperty({
            xPosition: 6,
            yPosition: 10,
            width: 260,
            height: 28,
            borderWidth: 0,
            paddingLength: 0,
            containerID: DATE_ID,
            containerName: 'dday-date',
            content: layout.dateText,
            textColor: BRIGHTNESS_DATE,
            isEventCapture: 0
          }),
          new TextContainerProperty({
            xPosition: 6,
            yPosition: 50,
            width: 188,
            height: 234,
            borderWidth: 0,
            paddingLength: 0,
            containerID: TITLE_DIM_ID,
            containerName: 'dday-title-dim',
            content: layout.titleDim,
            textColor: BRIGHTNESS_DIM,
            isEventCapture: 0
          }),
          new TextContainerProperty({
            xPosition: 6,
            yPosition: 50,
            width: 188,
            height: 234,
            borderWidth: 0,
            paddingLength: 0,
            containerID: TITLE_SEL_ID,
            containerName: 'dday-title-sel',
            content: layout.titleSel,
            textColor: BRIGHTNESS_SELECTED,
            isEventCapture: 0
          }),
          new TextContainerProperty({
            xPosition: 198,
            yPosition: 50,
            width: 72,
            height: 234,
            borderWidth: 0,
            paddingLength: 0,
            containerID: DDAY_DIM_ID,
            containerName: 'dday-val-dim',
            content: layout.ddayDim,
            textColor: BRIGHTNESS_DIM,
            isEventCapture: 0
          }),
          new TextContainerProperty({
            xPosition: 198,
            yPosition: 50,
            width: 72,
            height: 234,
            borderWidth: 0,
            paddingLength: 0,
            containerID: DDAY_SEL_ID,
            containerName: 'dday-val-sel',
            content: layout.ddaySel,
            textColor: BRIGHTNESS_SELECTED,
            isEventCapture: 0
          }),
          new TextContainerProperty({
            xPosition: 274,
            yPosition: 10,
            width: 296,
            height: 270,
            borderWidth: 1,
            borderColor: 12,
            borderRadius: 8,
            paddingLength: 14,
            containerID: RIGHT_ID,
            containerName: 'dday-right',
            content: layout.rightCard,
            textColor: BRIGHTNESS_SELECTED,
            isEventCapture: 0
          }),
          new TextContainerProperty({
            xPosition: 0,
            yPosition: 0,
            width: 1,
            height: 1,
            borderWidth: 0,
            paddingLength: 0,
            containerID: CAPTURE_ID,
            containerName: 'dday-capture',
            content: '',
            isEventCapture: 1
          })
        ]
      })
    );

    lastRendered = layout;
    isPageInitialized = true;

    bridge.onEvenHubEvent((event) => {
      const eventType =
        event.textEvent?.eventType ??
        event.listEvent?.eventType ??
        event.sysEvent?.eventType;

      if (eventType === undefined) return;

      if (eventType === OsEventTypeList.DOUBLE_CLICK_EVENT) {
        void bridge?.shutDownPageContainer(1);
        return;
      }

      const visibleCount = Math.min(currentEvents.length, currentSettings.maxG2Items);
      const maxIndex = Math.max(0, visibleCount - 1);

      if (eventType === OsEventTypeList.SCROLL_TOP_EVENT) {
        selectedIndex = selectedIndex > 0 ? selectedIndex - 1 : maxIndex;
        void flushGlassesScreen();
        return;
      }

      if (eventType === OsEventTypeList.SCROLL_BOTTOM_EVENT) {
        selectedIndex = selectedIndex < maxIndex ? selectedIndex + 1 : 0;
        void flushGlassesScreen();
      }
    });
  } catch (error) {
    console.warn('Even G2 브리지 연결 대기 중이거나 일반 브라우저 환경입니다:', error);
  }
}

export function syncEventsToGlasses(events: DDayEvent[], settings: AppSettings): void {
  currentEvents = events;
  currentSettings = settings;
  const maxAllowed = Math.max(0, Math.min(currentEvents.length, currentSettings.maxG2Items) - 1);
  if (selectedIndex > maxAllowed) {
    selectedIndex = 0;
  }
  void flushGlassesScreen();
}