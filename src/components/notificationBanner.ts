import {
  ActiveNotification,
  getBrowserNotificationPermission
} from '../services/notificationService';

export function renderNotificationBanner(
  notifications: ActiveNotification[],
  statusMessage: string
): string {
  const permission = getBrowserNotificationPermission();

  let permissionControls = '';
  if (permission === 'unsupported') {
    permissionControls = `<span class="noti-status">이 브라우저는 시스템 알림을 지원하지 않습니다.</span>`;
  } else if (permission === 'granted') {
    permissionControls = `
      <span class="noti-status is-ok">브라우저 알림 허용됨</span>
      <button type="button" id="noti-test-btn" class="btn-small">알림 테스트</button>
    `;
  } else if (permission === 'denied') {
    permissionControls = `<span class="noti-status is-warn">알림 차단됨 (브라우저 주소창 왼쪽에서 허용 가능)</span>`;
  } else {
    permissionControls = `
      <button type="button" id="noti-permission-btn" class="btn-small">브라우저 알림 켜기</button>
    `;
  }

  const listHtml =
    notifications.length === 0
      ? `<p class="noti-empty">오늘 도착한 사전 알림이 없습니다.</p>`
      : `
        <ul class="noti-list">
          ${notifications
            .map(
              (item) => `
                <li class="noti-item">
                  <span class="badge">${item.matchedLabel}</span>
                  <span>${item.message}</span>
                </li>
              `
            )
            .join('')}
        </ul>
      `;

  const feedbackHtml = statusMessage ? `<p class="noti-feedback">${statusMessage}</p>` : '';

  return `
    <section class="panel-card">
      <div class="noti-header">
        <h2 class="panel-title">오늘의 D-Day 알림 (${notifications.length}건)</h2>
        <div class="noti-actions">${permissionControls}</div>
      </div>
      ${listHtml}
      ${feedbackHtml}
      <p class="noti-note">
        * 앱 실행 중 자동 확인됩니다. G2 백그라운드 푸시 알림은 공식 SDK 지원 여부 확인 후 스마트폰 연동으로 확장할 수 있습니다.
      </p>
    </section>
  `;
}