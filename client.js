window.__ModuleLoader__.load({
  id: '@local/dsh-account-balance',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { Fragment, useCallback, useEffect, useId, useRef, useState } = React
    // A layout effect runs after the dialog is measured but before the browser
    // paints it, so the very first frame already carries the correct lens map.
    const useBeforePaint = typeof document !== 'undefined' && React.useLayoutEffect
      ? React.useLayoutEffect
      : useEffect

    const NS = 'accountBalance'
    const BALANCE_ROUTE = '/api/account-balance.query'
    const FRESH_FOR_MS = 30_000
    const ERROR_CODES = new Set([
      'NO_CREDENTIAL', 'INVALID_CREDENTIAL', 'UNAUTHORIZED', 'FORBIDDEN', 'RATE_LIMITED',
      'TIMEOUT', 'NETWORK', 'UPSTREAM', 'HTTP_ERROR', 'INVALID_RESPONSE', 'UNKNOWN', 'ABORTED',
    ])
    const LENS_CACHE = new Map()
    const LENS_CACHE_LIMIT = 8
    const LENS_SCALE = -24
    const LENS_SHIFT_RATIO = 0.46
    const LENS_RIM_MIN = 18
    const LENS_RIM_MAX = 26
    const LENS_SPLAY = 0.94
    const LENS_BASE_BLUR = 3.3
    const LENS_EDGE_CRISP_WIDTH = 3.0
    const LENS_EDGE_GLOW_WIDTH = 11.5
    const LENS_TINT_INNER = 1.5
    const LENS_TINT_OUTER = 9.5

    const zh = {
      'card.label': '余额',
      'card.loading': '查询中…',
      'card.error': '余额查询失败',
      'card.noData': '—',
      'card.unavailableBadge': '不可用',
      'card.staleBadge': '刷新失败',
      'card.unavailableStaleBadge': '不可用 · 未更新',
      'card.aria.loading': '账户余额，正在查询',
      'card.aria.ready': '账户余额 {amount}，点击查看明细',
      'card.aria.unavailable': '账户余额 {amount}，当前不可用于 API 调用，点击查看明细',
      'card.aria.stale': '账户余额 {amount}，刷新失败，显示的是上次成功获取的数据，点击查看详情',
      'card.aria.staleUnavailable': '账户余额 {amount}，当前不可用于 API 调用，且刷新失败，点击查看详情',
      'card.aria.empty': '账户没有余额信息，点击查看明细',
      'card.aria.error': '账户余额查询失败，点击查看详情',
      'dialog.title': '账户余额',
      'dialog.refresh': '刷新',
      'dialog.refreshing': '刷新中…',
      'dialog.loading': '正在查询余额…',
      'dialog.loadingHint': '从 api.deepseek.com 获取最新余额',
      'dialog.retry': '重试',
      'dialog.total': '总余额',
      'dialog.toppedUp': '充值余额',
      'dialog.granted': '赠金余额',
      'dialog.status.available': '当前可用于 API 调用',
      'dialog.status.unavailable': '当前不可用于 API 调用',
      'dialog.formula': '总余额 = 充值余额 + 赠金余额；赠金只计未过期部分。',
      'dialog.otherCurrencies': '其他币种',
      'dialog.otherBreakdown': '赠金 {granted} · 充值 {toppedUp}',
      'dialog.emptyBalances': '余额服务没有返回任何币种的余额信息。',
      'dialog.fetchedAt': '更新于 {time}',
      'dialog.source': '数据源：GET https://api.deepseek.com/user/balance',
      'dialog.stale': '刷新失败，以下为上次成功获取的数据（{time}）。',
      'announce.refreshing': '正在刷新余额',
      'announce.updated': '余额已更新，更新于 {time}',
      'announce.failed': '余额刷新失败',
      'error.NO_CREDENTIAL.title': '未找到 API Key',
      'error.NO_CREDENTIAL.body': '请先在「设置 → 模型」中为 DeepSeek 配置 API Key。',
      'error.INVALID_CREDENTIAL.title': 'API Key 格式无效',
      'error.INVALID_CREDENTIAL.body': '请检查「设置 → 模型」中的 DeepSeek API Key。',
      'error.UNAUTHORIZED.title': 'API Key 无效或已过期',
      'error.UNAUTHORIZED.body': '请检查「设置 → 模型」中的 DeepSeek API Key。',
      'error.FORBIDDEN.title': '无法访问余额查询服务',
      'error.FORBIDDEN.body': '当前凭据没有查询余额的权限（HTTP 403）。',
      'error.RATE_LIMITED.title': '请求过于频繁',
      'error.RATE_LIMITED.body': '请稍等片刻再刷新。',
      'error.TIMEOUT.title': '请求超时',
      'error.TIMEOUT.body': '无法在 15 秒内完成余额查询，请检查网络后重试。',
      'error.NETWORK.title': '网络连接失败',
      'error.NETWORK.body': '无法连接 DeepSeek API，请检查网络后重试。',
      'error.UPSTREAM.title': 'DeepSeek 服务暂时不可用',
      'error.UPSTREAM.body': '服务返回 HTTP {status}，请稍后重试。',
      'error.HTTP_ERROR.title': '余额服务返回异常',
      'error.HTTP_ERROR.body': '余额服务返回了 HTTP {status}，请稍后重试。',
      'error.INVALID_RESPONSE.title': '响应格式无法识别',
      'error.INVALID_RESPONSE.body': '余额服务返回了非预期的数据，请稍后重试。',
      'error.UNKNOWN.title': '查询失败',
      'error.UNKNOWN.body': '发生未知错误，请稍后重试。',
      'error.ABORTED.title': '查询已取消',
      'error.ABORTED.body': '请求已取消，请重试。',
    }

    const en = {
      'card.label': 'Balance',
      'card.loading': 'Checking…',
      'card.error': 'Balance check failed',
      'card.noData': '—',
      'card.unavailableBadge': 'Unavailable',
      'card.staleBadge': 'Update failed',
      'card.unavailableStaleBadge': 'Unavailable · stale',
      'card.aria.loading': 'Account balance is loading',
      'card.aria.ready': 'Account balance {amount}. Show details',
      'card.aria.unavailable': 'Account balance {amount}. Not available for API calls right now. Show details',
      'card.aria.stale': 'Account balance {amount}. Refresh failed; showing the last successful result. Show details',
      'card.aria.staleUnavailable': 'Account balance {amount}. Not available for API calls right now, and the refresh failed. Show details',
      'card.aria.empty': 'No balance information was returned. Show details',
      'card.aria.error': 'Account balance check failed. Show details',
      'dialog.title': 'Account balance',
      'dialog.refresh': 'Refresh',
      'dialog.refreshing': 'Refreshing…',
      'dialog.loading': 'Checking your balance…',
      'dialog.loadingHint': 'Getting the latest balance from api.deepseek.com',
      'dialog.retry': 'Try again',
      'dialog.total': 'Total balance',
      'dialog.toppedUp': 'Topped-up balance',
      'dialog.granted': 'Granted balance',
      'dialog.status.available': 'Available for API calls',
      'dialog.status.unavailable': 'Currently unavailable for API calls',
      'dialog.formula': 'Total balance = topped-up balance + granted balance. Only unexpired grants are included.',
      'dialog.otherCurrencies': 'Other currencies',
      'dialog.otherBreakdown': 'Granted {granted} · Topped up {toppedUp}',
      'dialog.emptyBalances': 'The balance service returned no currency balances.',
      'dialog.fetchedAt': 'Updated at {time}',
      'dialog.source': 'Data source: GET https://api.deepseek.com/user/balance',
      'dialog.stale': 'Refresh failed. Showing the last successful result from {time}.',
      'announce.refreshing': 'Refreshing balance',
      'announce.updated': 'Balance updated at {time}',
      'announce.failed': 'Balance refresh failed',
      'error.NO_CREDENTIAL.title': 'No API key found',
      'error.NO_CREDENTIAL.body': 'Open Settings → Models and configure a DeepSeek API key.',
      'error.INVALID_CREDENTIAL.title': 'Invalid API key format',
      'error.INVALID_CREDENTIAL.body': 'Check the DeepSeek API key in Settings → Models.',
      'error.UNAUTHORIZED.title': 'API key rejected',
      'error.UNAUTHORIZED.body': 'Check the DeepSeek API key in Settings → Models.',
      'error.FORBIDDEN.title': 'Can\'t access the balance service',
      'error.FORBIDDEN.body': 'This credential doesn\'t have permission to check the balance (HTTP 403).',
      'error.RATE_LIMITED.title': 'Too many requests',
      'error.RATE_LIMITED.body': 'Give it a moment, then refresh again.',
      'error.TIMEOUT.title': 'Request timed out',
      'error.TIMEOUT.body': 'The balance check didn\'t finish within 15 seconds. Check your connection and try again.',
      'error.NETWORK.title': 'Network connection failed',
      'error.NETWORK.body': 'Couldn\'t reach the DeepSeek API. Check your connection and try again.',
      'error.UPSTREAM.title': 'DeepSeek service is temporarily unavailable',
      'error.UPSTREAM.body': 'The service returned HTTP {status}. Please try again later.',
      'error.HTTP_ERROR.title': 'Unexpected response from the balance service',
      'error.HTTP_ERROR.body': 'The balance service returned HTTP {status}. Please try again later.',
      'error.INVALID_RESPONSE.title': 'Can\'t read the response',
      'error.INVALID_RESPONSE.body': 'The balance service sent back data we didn\'t expect. Please try again later.',
      'error.UNKNOWN.title': 'Balance check failed',
      'error.UNKNOWN.body': 'Something went wrong. Please try again later.',
      'error.ABORTED.title': 'Balance check cancelled',
      'error.ABORTED.body': 'The request was cancelled. Please try again.',
    }

    const zhTW = {
      'card.label': '餘額',
      'card.loading': '查詢中…',
      'card.error': '餘額查詢失敗',
      'card.noData': '—',
      'card.unavailableBadge': '無法使用',
      'card.staleBadge': '重新整理失敗',
      'card.unavailableStaleBadge': '無法使用 · 未更新',
      'card.aria.loading': '帳戶餘額查詢中',
      'card.aria.ready': '帳戶餘額 {amount}，按一下即可查看明細',
      'card.aria.unavailable': '帳戶餘額 {amount}，目前無法用於 API 呼叫，按一下即可查看明細',
      'card.aria.stale': '帳戶餘額 {amount}，重新整理失敗，目前顯示上次成功取得的資料，按一下即可查看詳情',
      'card.aria.staleUnavailable': '帳戶餘額 {amount}，目前無法用於 API 呼叫，且重新整理失敗，按一下即可查看詳情',
      'card.aria.empty': '此帳戶沒有餘額資訊，按一下即可查看詳情',
      'card.aria.error': '帳戶餘額查詢失敗，按一下即可查看詳情',
      'dialog.title': '帳戶餘額',
      'dialog.refresh': '重新整理',
      'dialog.refreshing': '重新整理中…',
      'dialog.loading': '正在查詢餘額…',
      'dialog.loadingHint': '正在從 api.deepseek.com 取得最新餘額',
      'dialog.retry': '再試一次',
      'dialog.total': '總餘額',
      'dialog.toppedUp': '儲值餘額',
      'dialog.granted': '贈金餘額',
      'dialog.status.available': '目前可用於 API 呼叫',
      'dialog.status.unavailable': '目前無法用於 API 呼叫',
      'dialog.formula': '總餘額 = 儲值餘額 + 贈金餘額；贈金只計入尚未到期的部分。',
      'dialog.otherCurrencies': '其他幣別',
      'dialog.otherBreakdown': '贈金 {granted} · 儲值 {toppedUp}',
      'dialog.emptyBalances': '餘額服務未傳回任何幣別的餘額資料。',
      'dialog.fetchedAt': '更新時間：{time}',
      'dialog.source': '資料來源：GET https://api.deepseek.com/user/balance',
      'dialog.stale': '重新整理失敗，以下為上次成功取得的資料（{time}）。',
      'announce.refreshing': '正在重新整理餘額',
      'announce.updated': '餘額已更新，更新時間為 {time}',
      'announce.failed': '餘額重新整理失敗',
      'error.NO_CREDENTIAL.title': '找不到 API 金鑰',
      'error.NO_CREDENTIAL.body': '請先前往「設定 → 模型」設定 DeepSeek API 金鑰。',
      'error.INVALID_CREDENTIAL.title': 'API 金鑰格式無效',
      'error.INVALID_CREDENTIAL.body': '請確認「設定 → 模型」中的 DeepSeek API 金鑰。',
      'error.UNAUTHORIZED.title': 'API 金鑰無效或已過期',
      'error.UNAUTHORIZED.body': '請確認「設定 → 模型」中的 DeepSeek API 金鑰。',
      'error.FORBIDDEN.title': '無法存取餘額查詢服務',
      'error.FORBIDDEN.body': '目前的憑證無權查詢餘額（HTTP 403）。',
      'error.RATE_LIMITED.title': '要求次數過多',
      'error.RATE_LIMITED.body': '請稍候片刻再重新整理。',
      'error.TIMEOUT.title': '要求逾時',
      'error.TIMEOUT.body': '餘額查詢未能在 15 秒內完成，請檢查網路後再試一次。',
      'error.NETWORK.title': '網路連線失敗',
      'error.NETWORK.body': '無法連線至 DeepSeek API，請檢查網路後再試一次。',
      'error.UPSTREAM.title': 'DeepSeek 服務暫時無法使用',
      'error.UPSTREAM.body': '服務回傳 HTTP {status}，請稍後再試。',
      'error.HTTP_ERROR.title': '餘額服務回傳異常',
      'error.HTTP_ERROR.body': '餘額服務回傳 HTTP {status}，請稍後再試。',
      'error.INVALID_RESPONSE.title': '無法辨識回應格式',
      'error.INVALID_RESPONSE.body': '餘額服務傳回非預期的資料，請稍後再試。',
      'error.UNKNOWN.title': '查詢失敗',
      'error.UNKNOWN.body': '發生未預期的錯誤，請稍後再試。',
      'error.ABORTED.title': '已取消查詢',
      'error.ABORTED.body': '要求已取消，請再試一次。',
    }

    const CSS = `
.dsh-ab-root {
  display: inline-flex;
  flex: 0 1 auto;
  min-width: 0;
  order: 2;
  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);
  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));
  font-family: inherit;
}
.dsh-ab-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  padding: 0 8px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
}
@media (hover: hover) {
  .dsh-ab-trigger:hover {
    border-color: var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}
.dsh-ab-trigger[aria-expanded='true'] {
  border-color: var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.dsh-ab-trigger[data-issue='warn'] {
  border-color: var(--dsw-alias-state-warn-primary);
}
.dsh-ab-trigger[data-issue='error'] {
  border-color: var(--dsw-alias-state-error-primary);
}
.dsh-ab-trigger:focus-visible,
.dsh-ab-refresh:focus-visible,
.dsh-ab-retry:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
.dsh-ab-walleticon {
  width: 14px;
  height: 14px;
  flex: none;
  color: var(--dsw-alias-brand-primary);
}
.dsh-ab-trigger[data-available='false'] .dsh-ab-walleticon {
  color: var(--dsw-alias-state-warn-primary);
}
.dsh-ab-trigger[data-state='error'] .dsh-ab-walleticon {
  color: var(--dsw-alias-state-error-primary);
}
.dsh-ab-word {
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  text-overflow: ellipsis;
}
.dsh-ab-trigger[data-state='error'] .dsh-ab-word {
  color: var(--dsw-alias-state-error-primary);
}
.dsh-ab-amount {
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
  text-overflow: ellipsis;
}
.dsh-ab-warning {
  display: inline-flex;
  align-items: center;
  flex: none;
  padding: 0 5px;
  border: 0.5px solid var(--dsw-alias-state-warn-primary);
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
  font-size: 10.5px;
  font-weight: 500;
  line-height: 16px;
  white-space: nowrap;
}
.dsh-ab-warning[data-tone='error'] {
  border-color: var(--dsw-alias-state-error-primary);
}
.dsh-ab-chevron {
  width: 12px;
  height: 12px;
  flex: none;
  color: var(--dsw-alias-label-tertiary);
  transition: transform 140ms ease;
}
.dsh-ab-trigger[aria-expanded='true'] .dsh-ab-chevron {
  transform: rotate(180deg);
}
.dsh-ab-spinner {
  box-sizing: border-box;
  width: 12px;
  height: 12px;
  flex: none;
  border: 1.5px solid var(--dsw-alias-border-l2);
  border-top-color: var(--dsw-alias-brand-primary);
  border-radius: 50%;
  animation: dsh-account-balance-spin 800ms linear infinite;
}
.dsh-ab-panel {
  position: fixed;
  z-index: 1100;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: min(348px, calc(100vw - 24px));
  max-height: calc(100dvh - 12px - max(12px, var(--dsh-frame-overlay-top, 12px)));
  margin: 0;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: var(--dsw-radius-lg, 16px);
  background: transparent;
  /* 饱和度与亮度已移入 SVG filter 内部，不再串联 saturate() 避免倍增过曝 */
  -webkit-backdrop-filter: blur(11px) saturate(185%) contrast(1.06);
  backdrop-filter: var(--dsh-ab-lens-light, blur(11px) saturate(185%) contrast(1.06));
  box-shadow:
    0 14px 36px rgba(15, 23, 42, 0.11),
    0 3px 8px rgba(15, 23, 42, 0.05);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  text-align: left;
  cursor: default;
  position-area: none;
  top: max(12px, var(--dsh-frame-overlay-top, 12px));
  bottom: calc(anchor(top) + 8px);
  left: anchor(left);
  right: 12px;
  position-try-fallbacks: --dsh-account-balance-window, --dsh-account-balance-opposite, --dsh-account-balance-tall, --dsh-account-balance-viewport;
  align-self: end;
  justify-self: start;
  height: fit-content;
  min-height: 0;
}
.dsh-ab-panel:focus {
  outline: none;
}
/* 边缘镂空的渐变底色层：最外 1.5px 全透明，让动态折射光带完整透出 */
.dsh-ab-tint {
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: inherit;
  background:
    linear-gradient(180deg,
      color-mix(in srgb, var(--dsw-specific-menu, var(--dsw-alias-bg-overlay)) 40%, transparent) 0%,
      color-mix(in srgb, var(--dsw-specific-menu, var(--dsw-alias-bg-overlay)) 52%, transparent) 100%);
  pointer-events: none;
}
.dsh-ab-scroll {
  position: relative;
  z-index: 1;
  flex: 1 1 auto;
  min-height: 0;
  padding: 16px;
  overflow-x: hidden;
  overflow-y: auto;
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
}
body[data-ds-dark-theme] .dsh-ab-panel {
  backdrop-filter: var(--dsh-ab-lens-dark, blur(11px) saturate(185%) contrast(1.06));
  box-shadow:
    0 14px 36px rgba(0, 0, 0, 0.34),
    0 3px 10px rgba(0, 0, 0, 0.18);
}
body[data-ds-dark-theme] .dsh-ab-tint {
  background:
    linear-gradient(180deg,
      color-mix(in srgb, var(--dsw-specific-menu, var(--dsw-alias-bg-overlay)) 46%, transparent) 0%,
      color-mix(in srgb, var(--dsw-specific-menu, var(--dsw-alias-bg-overlay)) 54%, transparent) 100%);
}
@media (prefers-reduced-transparency: reduce) {
  body .dsh-ab-panel,
  body[data-ds-dark-theme] .dsh-ab-panel {
    background: var(--dsw-specific-menu, var(--dsw-alias-bg-overlay));
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
  }
  .dsh-ab-tint {
    display: none;
  }
}
.dsh-ab-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.dsh-ab-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}
.dsh-ab-title {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
}
.dsh-ab-title .dsh-ab-walleticon {
  width: 16px;
  height: 16px;
}
.dsh-ab-refresh {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  margin: -2px -6px -2px 0;
  padding: 2px 6px;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  line-height: 18px;
  cursor: pointer;
}
@media (hover: hover) {
  .dsh-ab-refresh:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}
.dsh-ab-refresh:disabled {
  cursor: default;
  opacity: 0.7;
}
.dsh-ab-refreshicon {
  width: 12px;
  height: 12px;
  flex: none;
}
.dsh-ab-refresh[aria-busy='true'] .dsh-ab-refreshicon {
  animation: dsh-account-balance-spin 800ms linear infinite;
}
.dsh-ab-rule {
  margin-bottom: 12px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
}
.dsh-ab-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 8px;
  row-gap: 1px;
  margin: 0 0 9px;
}
.dsh-ab-summary-label {
  flex-basis: 100%;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.dsh-ab-summary-value {
  color: var(--dsw-alias-label-primary);
  font-size: 28px;
  font-weight: 600;
  line-height: 34px;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}
.dsh-ab-currency {
  align-self: center;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 500;
  line-height: 17px;
}
.dsh-ab-status {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 11px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-ab-status-dot {
  width: 6px;
  height: 6px;
  flex: none;
  border-radius: 50%;
  background: var(--dsw-alias-state-success-primary);
}
.dsh-ab-status[data-available='false'] .dsh-ab-status-dot {
  background: var(--dsw-alias-state-warn-primary);
}
.dsh-ab-breakdown {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 7px 16px;
  box-sizing: border-box;
  margin: 0;
  padding: 10px 12px;
  border: 0.5px solid rgba(15, 23, 42, 0.06);
  border-radius: var(--dsw-radius-md, 10px);
  background: color-mix(in srgb, var(--dsw-alias-interactive-bg-hover) 32%, transparent);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45);
  color: var(--dsw-alias-label-secondary);
}
body[data-ds-dark-theme] .dsh-ab-breakdown {
  border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
}
.dsh-ab-breakdown dt,
.dsh-ab-breakdown dd {
  min-width: 0;
  margin: 0;
}
.dsh-ab-breakdown dd {
  color: var(--dsw-alias-label-primary);
  font-variant-numeric: tabular-nums;
  text-align: right;
}
.dsh-ab-note {
  margin: 8px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.dsh-ab-others {
  margin-top: 13px;
  padding-top: 10px;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
}
.dsh-ab-subhead {
  margin: 0 0 5px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
}
.dsh-ab-other {
  padding: 6px 0;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
}
.dsh-ab-other:first-of-type {
  border-top: 0;
}
.dsh-ab-other-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-ab-other-head strong {
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.dsh-ab-other-meta {
  margin-top: 1px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
}
.dsh-ab-foot {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-top: 13px;
  padding-top: 10px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.dsh-ab-foot span {
  overflow-wrap: anywhere;
}
.dsh-ab-error {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin: 4px 0 2px;
}
.dsh-ab-error-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  margin-bottom: 3px;
  border-radius: 50%;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-state-error-primary);
}
.dsh-ab-error-icon svg {
  width: 15px;
  height: 15px;
}
.dsh-ab-error-title {
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
}
.dsh-ab-error-body {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
}
.dsh-ab-inline-error {
  margin: 0 0 10px;
  padding: 8px 10px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
}
.dsh-ab-inline-error strong {
  display: block;
  margin-bottom: 1px;
  color: var(--dsw-alias-state-error-primary);
  font-weight: 600;
}
.dsh-ab-retry {
  align-self: flex-start;
  margin-top: 3px;
  padding: 4px 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}
@media (hover: hover) {
  .dsh-ab-retry:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.dsh-ab-retry:disabled {
  cursor: default;
  opacity: 0.7;
}
.dsh-ab-loading {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 0 3px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-ab-loading .dsh-ab-spinner {
  width: 16px;
  height: 16px;
}
.dsh-ab-loading-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.dsh-ab-loading-hint {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.dsh-ab-empty {
  margin: 0 0 10px;
  color: var(--dsw-alias-label-secondary);
}
@keyframes dsh-account-balance-spin {
  to { transform: rotate(360deg); }
}
@position-try --dsh-account-balance-window {
  position-area: none;
  top: max(12px, var(--dsh-frame-overlay-top, 12px));
  bottom: calc(anchor(top) + 8px);
  left: 12px;
  right: 12px;
  margin: 0;
  align-self: safe end;
  justify-self: safe end;
}
@position-try --dsh-account-balance-opposite {
  top: calc(anchor(bottom) + 8px);
  bottom: 12px;
  align-self: start;
}
@position-try --dsh-account-balance-tall {
  position-area: none;
  top: max(12px, var(--dsh-frame-overlay-top, 12px));
  bottom: 12px;
  left: anchor(left);
  right: 12px;
  margin: 0;
  align-self: safe start;
  justify-self: start;
}
@position-try --dsh-account-balance-viewport {
  position-area: none;
  inset: max(12px, var(--dsh-frame-overlay-top, 12px)) 12px 12px;
  margin: 0;
  align-self: safe start;
  justify-self: safe end;
}
@media (max-width: 520px) {
  .dsh-ab-trigger {
    gap: 4px;
    padding: 0 6px;
  }
  .dsh-ab-trigger[data-state='ready'] .dsh-ab-word,
  .dsh-ab-chevron {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-ab-trigger,
  .dsh-ab-chevron {
    transition: none;
  }
  .dsh-ab-spinner,
  .dsh-ab-refresh[aria-busy='true'] .dsh-ab-refreshicon {
    animation: none;
  }
}
`

    function isObject(value) {
      return typeof value === 'object' && value !== null
    }

    function makeError(code, status) {
      const error = new Error(code)
      error.code = code
      if (typeof status === 'number') error.status = status
      return error
    }

    function numericStatus(value) {
      return isObject(value) && typeof value.status === 'number' ? value.status : undefined
    }

    async function requestBalance(signal) {
      const response = await fetch(BALANCE_ROUTE, {
        method: 'POST',
        headers: { accept: 'application/json' },
        cache: 'no-store',
        credentials: 'same-origin',
        signal,
      })
      if (!response.ok) throw makeError('HTTP_ERROR', response.status)

      let payload
      try {
        payload = await response.json()
      } catch {
        throw makeError('INVALID_RESPONSE', response.status)
      }
      if (!isObject(payload) || typeof payload.ok !== 'boolean') {
        throw makeError('INVALID_RESPONSE', response.status)
      }
      if (!payload.ok) {
        const hostError = isObject(payload.error) ? payload.error : {}
        throw makeError(
          typeof hostError.code === 'string' ? hostError.code : 'UNKNOWN',
          typeof hostError.status === 'number' ? hostError.status : response.status,
        )
      }

      const balance = payload.balance
      if (!isObject(balance) || typeof balance.is_available !== 'boolean' || !Array.isArray(balance.balance_infos)) {
        throw makeError('INVALID_RESPONSE', response.status)
      }
      return {
        balance,
        fetchedAt: typeof payload.fetchedAt === 'string' ? payload.fetchedAt : new Date().toISOString(),
      }
    }

    function formatAmount(currency, amount) {
      const numeric = Number(amount)
      if (!Number.isFinite(numeric) || String(amount).trim() === '') return `${amount} ${currency}`
      try {
        return new Intl.NumberFormat(undefined, {
          style: 'currency',
          currency,
          currencyDisplay: 'narrowSymbol',
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(numeric)
      } catch {
        return `${amount} ${currency}`
      }
    }

    function formatTime(iso) {
      const date = new Date(iso)
      if (!Number.isFinite(date.getTime())) return iso
      try {
        return new Intl.DateTimeFormat(undefined, {
          hour: '2-digit', minute: '2-digit', second: '2-digit',
        }).format(date)
      } catch {
        return date.toLocaleTimeString()
      }
    }

    function fullTime(iso) {
      const date = new Date(iso)
      return Number.isFinite(date.getTime()) ? date.toLocaleString() : iso
    }

    function errorCopy(error, t) {
      const detail = isObject(error) ? error : {}
      const code = ERROR_CODES.has(detail.code) ? detail.code : 'UNKNOWN'
      const status = detail.status !== undefined ? String(detail.status) : '—'
      return {
        title: t(`error.${code}.title`),
        body: t(`error.${code}.body`, { status }),
      }
    }

    function WalletGlyph({ className }) {
      return h('svg', {
        className, viewBox: '0 0 20 20', width: 14, height: 14, fill: 'none',
        'aria-hidden': true, focusable: false,
      },
      h('path', {
        d: 'M3.5 5.75A1.75 1.75 0 0 1 5.25 4h9.5a1.75 1.75 0 0 1 1.75 1.75v1.1H3.5v-1.1Z',
        fill: 'currentColor', opacity: 0.28,
      }),
      h('rect', {
        x: 3.5, y: 6.25, width: 13, height: 9, rx: 2.2,
        stroke: 'currentColor', strokeWidth: 1.5,
      }),
      h('path', {
        d: 'M12.5 9.25h4v3h-4a1.5 1.5 0 0 1 0-3Z',
        fill: 'currentColor', opacity: 0.24,
      }),
      h('circle', { cx: 13.25, cy: 10.75, r: 0.85, fill: 'currentColor' }))
    }

    function RefreshGlyph({ className }) {
      return h('svg', {
        className, viewBox: '0 0 16 16', width: 12, height: 12, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, focusable: false,
      },
      h('path', { d: 'M13.2 6.2A5.5 5.5 0 1 0 13.5 9.4' }),
      h('path', { d: 'M13.4 2.8v3.6H9.8' }))
    }

    function ChevronGlyph() {
      return h('svg', {
        className: 'dsh-ab-chevron', viewBox: '0 0 16 16', width: 12, height: 12, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, focusable: false,
      }, h('path', { d: 'm4.5 6 3.5 3.5L11.5 6' }))
    }

    function WarningGlyph() {
      return h('svg', {
        viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, focusable: false,
      },
      h('path', { d: 'M8 2.2 14 13H2L8 2.2Z' }),
      h('path', { d: 'M8 6.1v3.4' }),
      h('circle', { cx: 8, cy: 11.25, r: 0.65, fill: 'currentColor', stroke: 'none' }))
    }

    /** Highest turn number whose durable `turn/end` is present in the loaded Chat timeline. */
    function latestEndedTurn(snapshot) {
      const turns = snapshot?.timeline?.turns
      if (turns === undefined) return 0
      let latest = 0
      for (const [number, turn] of turns) {
        if (turn?.end === undefined) continue
        if (number > latest) latest = number
      }
      return latest
    }

    /**
     * A new completed turn refreshes once, but history arriving after mount is
     * not mistaken for a turn that ran while this card was watching.
     */
    function shouldRefreshAfterTurn(previousEndedTurn, nextEndedTurn, sawRunning) {
      return sawRunning === true && nextEndedTurn > previousEndedTurn
    }

    /** Signed distance to a rounded rectangle; negative values are inside. */
    function roundedRectSignedDistance(pixelX, pixelY, width, height, radius) {
      const halfWidth = width / 2
      const halfHeight = height / 2
      const cornerX = Math.abs(pixelX - halfWidth) - halfWidth + radius
      const cornerY = Math.abs(pixelY - halfHeight) - halfHeight + radius
      return Math.hypot(Math.max(cornerX, 0), Math.max(cornerY, 0))
        + Math.min(Math.max(cornerX, cornerY), 0) - radius
    }

    /**
     * Geometric displacement for a convex glass rim. R and G encode a small
     * shift around neutral 128; the flat interior stays neutral. The values
     * bend real backdrop pixels only, so no colour is baked into the lens.
     */
    function lensDisplacementAt(pixelX, pixelY, width, height, radius) {
      const signedDistance = roundedRectSignedDistance(pixelX, pixelY, width, height, radius)
      if (signedDistance > 0) return null
      const edgeDistance = -signedDistance
      const rimWidth = Math.min(LENS_RIM_MAX, Math.max(LENS_RIM_MIN, Math.min(width, height) * 0.078))
      if (edgeDistance >= rimWidth) return null

      const step = 0.5
      const gradientX = roundedRectSignedDistance(pixelX + step, pixelY, width, height, radius)
        - roundedRectSignedDistance(pixelX - step, pixelY, width, height, radius)
      const gradientY = roundedRectSignedDistance(pixelX, pixelY + step, width, height, radius)
        - roundedRectSignedDistance(pixelX, pixelY - step, width, height, radius)
      const gradientLength = Math.hypot(gradientX, gradientY) || 1
      const normalX = gradientX / gradientLength
      const normalY = gradientY / gradientLength

      const u = 1 - edgeDistance / rimWidth
      // f(u)=u² 最大导数为 2，满足 maxShift < rimWidth / 2 即严格单调递增
      const maxShift = rimWidth * LENS_SHIFT_RATIO
      const maxNormalized = Math.min(1, maxShift / (Math.abs(LENS_SCALE) * 0.5))
      const bendStrength = maxNormalized * u * u

      // 双波峰光照权值：左上主光 1.0，侧边适度衰减到 ~0.64，右下背光焦散反弹回 ~0.85
      // 确保右下角蓝按钮、左侧图标等任意边缘都能动态取色发光
      const lightFacing = -(normalX * 0.6 + normalY * 0.8)
      const keyLight = Math.max(0, lightFacing)
      const bounceLight = Math.max(0, -lightFacing)
      const dirWeight = 0.52 + 0.48 * keyLight + 0.34 * bounceLight * bounceLight
      const crisp = Math.max(0, 1 - edgeDistance / LENS_EDGE_CRISP_WIDTH)
      const glow = Math.max(0, 1 - edgeDistance / LENS_EDGE_GLOW_WIDTH)
      const light = Math.min(1, dirWeight * (glow * glow * 0.76 + crisp * 0.62))
      return {
        dx: normalX * bendStrength * LENS_SPLAY,
        dy: normalY * bendStrength,
        light,
      }
    }

    /**
     * Rasterize the displacement field at the dialog's current CSS pixel
     * size. `feImage` receives the PNG data URL; negative LENS_SCALE makes the
     * rim sample inward, so the live backdrop looks magnified through a bevel.
     */
    function buildLensMap(width, height, radius) {
      if (typeof document === 'undefined') return null
      const mapWidth = Math.max(64, Math.round(width))
      const mapHeight = Math.max(64, Math.round(height))
      const key = `${mapWidth}:${mapHeight}:${radius.toFixed(2)}`
      const cached = LENS_CACHE.get(key)
      if (cached !== undefined) return cached

      let canvas
      let context
      try {
        canvas = document.createElement('canvas')
        canvas.width = mapWidth
        canvas.height = mapHeight
        context = canvas.getContext('2d')
      } catch {
        return null
      }
      if (context === null) return null

      const image = context.createImageData(mapWidth, mapHeight)
      const pixels = image.data
      for (let index = 0; index < pixels.length; index += 4) {
        pixels[index] = 128
        pixels[index + 1] = 128
        pixels[index + 2] = 0
        pixels[index + 3] = 255
      }
      for (let y = 0; y < mapHeight; y += 1) {
        for (let x = 0; x < mapWidth; x += 1) {
          const displacement = lensDisplacementAt(x + 0.5, y + 0.5, mapWidth, mapHeight, radius)
          if (displacement === null) continue
          const index = (y * mapWidth + x) * 4
          pixels[index] = Math.max(0, Math.min(255, Math.round(127.5 + displacement.dx * 127.5)))
          pixels[index + 1] = Math.max(0, Math.min(255, Math.round(127.5 + displacement.dy * 127.5)))
          pixels[index + 2] = Math.max(0, Math.min(255, Math.round(displacement.light * 255)))
        }
      }
      context.putImageData(image, 0, 0)
      let url
      try {
        url = canvas.toDataURL('image/png')
      } catch {
        return null
      }

      const tintImage = context.createImageData(mapWidth, mapHeight)
      const tintPixels = tintImage.data
      for (let y = 0; y < mapHeight; y += 1) {
        for (let x = 0; x < mapWidth; x += 1) {
          const edgeDistance = -roundedRectSignedDistance(x + 0.5, y + 0.5, mapWidth, mapHeight, radius)
          let alpha = 1
          if (edgeDistance < LENS_TINT_OUTER) {
            const t = Math.max(0, Math.min(1,
              (edgeDistance - LENS_TINT_INNER) / (LENS_TINT_OUTER - LENS_TINT_INNER)))
            alpha = t * t * (3 - 2 * t)
          }
          const index = (y * mapWidth + x) * 4
          tintPixels[index] = 255
          tintPixels[index + 1] = 255
          tintPixels[index + 2] = 255
          tintPixels[index + 3] = Math.round(alpha * 255)
        }
      }
      context.putImageData(tintImage, 0, 0)
      let tintUrl
      try {
        tintUrl = canvas.toDataURL('image/png')
      } catch {
        return null
      }

      const map = { url, tintUrl, width: mapWidth, height: mapHeight, radius }
      if (LENS_CACHE.size >= LENS_CACHE_LIMIT) {
        LENS_CACHE.delete(LENS_CACHE.keys().next().value)
      }
      LENS_CACHE.set(key, map)
      return map
    }

    function renderErrorBlock({ compact, error, t, loading, data, onRetry }) {
      const copy = errorCopy(error, t)
      if (compact) {
        return h('div', { className: 'dsh-ab-inline-error', role: 'alert' },
          h('strong', null, copy.title),
          h('span', null, t('dialog.stale', { time: fullTime(data.fetchedAt) }), ' ', copy.body))
      }
      return h('div', { className: 'dsh-ab-error', role: 'alert' },
        h('span', { className: 'dsh-ab-error-icon' }, h(WarningGlyph)),
        h('span', { className: 'dsh-ab-error-title' }, copy.title),
        h('p', { className: 'dsh-ab-error-body' }, copy.body),
        h('button', {
          type: 'button', className: 'dsh-ab-retry', disabled: loading, onClick: onRetry,
        }, loading ? t('dialog.refreshing') : t('dialog.retry')))
    }

    function buildLensFilter(id, mapUrl, bodySat, rimSat, rimSlope, rimIntercept) {
      return h('filter', {
        key: id,
        id,
        x: 0,
        y: 0,
        width: 1,
        height: 1,
        filterUnits: 'objectBoundingBox',
        colorInterpolationFilters: 'sRGB',
      },
      h('feGaussianBlur', {
        in: 'SourceGraphic',
        stdDeviation: LENS_BASE_BLUR,
        edgeMode: 'duplicate',
        result: 'dshBaseBlur',
      }),
      h('feImage', {
        href: mapUrl,
        preserveAspectRatio: 'none',
        result: 'dshAccountBalanceMap',
      }),
      h('feDisplacementMap', {
        in: 'dshBaseBlur',
        in2: 'dshAccountBalanceMap',
        scale: LENS_SCALE,
        xChannelSelector: 'R',
        yChannelSelector: 'G',
        result: 'dshDisplaced',
      }),
      h('feColorMatrix', {
        in: 'dshDisplaced',
        type: 'saturate',
        values: String(bodySat),
        result: 'dshBody',
      }),
      h('feColorMatrix', {
        in: 'dshDisplaced',
        type: 'saturate',
        values: String(rimSat),
        result: 'dshRimChroma',
      }),
      h('feComponentTransfer', { in: 'dshRimChroma', result: 'dshRimLifted' },
        h('feFuncR', { type: 'linear', slope: rimSlope, intercept: rimIntercept }),
        h('feFuncG', { type: 'linear', slope: rimSlope, intercept: rimIntercept }),
        h('feFuncB', { type: 'linear', slope: rimSlope, intercept: rimIntercept })),
      h('feColorMatrix', {
        in: 'dshAccountBalanceMap',
        type: 'matrix',
        values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0',
        result: 'dshRimMask',
      }),
      h('feComposite', {
        in: 'dshRimLifted',
        in2: 'dshRimMask',
        operator: 'in',
        result: 'dshRimLight',
      }),
      h('feComposite', {
        in: 'dshRimLight',
        in2: 'dshBody',
        operator: 'over',
        result: 'dshGlass',
      }),
      h('feComposite', {
        in: 'dshGlass',
        in2: 'SourceAlpha',
        operator: 'in',
      }))
    }

    function AccountBalanceCard(props) {
      const { t, useDocumentPortal, useChat, useSessionStatus, sessionId } = props
      const Portal = useDocumentPortal()
      const running = useSessionStatus(statuses => statuses.get(sessionId)?.running)
      const lastEndedTurn = useChat(latestEndedTurn)
      const [data, setData] = useState(null)
      const [error, setError] = useState(null)
      const [loading, setLoading] = useState(true)
      const [open, setOpen] = useState(false)
      const [lensMap, setLensMap] = useState(null)
      const rootRef = useRef(null)
      const buttonRef = useRef(null)
      const panelRef = useRef(null)
      const abortRef = useRef(null)
      const seqRef = useRef(0)
      const lastEndedTurnRef = useRef(lastEndedTurn)
      // Only a session seen running under this mounted card can contribute a
      // completion refresh; loading old history while idle stays a baseline.
      const sawRunningRef = useRef(running === true)
      const rawId = useId().replace(/[^A-Za-z0-9_-]/g, '')
      const anchorName = `--dsh-account-balance-${rawId}`
      const panelId = `dsh-account-balance-panel-${rawId}`
      const titleId = `dsh-account-balance-title-${rawId}`
      const lensFilterLightId = `dsh-account-balance-lens-light-${rawId}`
      const lensFilterDarkId = `dsh-account-balance-lens-dark-${rawId}`

      const load = useCallback(() => {
        const seq = ++seqRef.current
        if (abortRef.current !== null) abortRef.current.abort()
        const controller = new AbortController()
        abortRef.current = controller
        setLoading(true)
        setError(null)

        requestBalance(controller.signal).then((result) => {
          if (seq !== seqRef.current) return
          setData(result)
          setError(null)
          setLoading(false)
        }).catch((cause) => {
          if (seq !== seqRef.current || controller.signal.aborted) return
          const rawCode = isObject(cause) && typeof cause.code === 'string' ? cause.code : 'NETWORK'
          const status = numericStatus(cause)
          setError({ code: ERROR_CODES.has(rawCode) ? rawCode : 'UNKNOWN', status })
          setLoading(false)
        })
      }, [])

      useEffect(() => {
        load()
        return () => {
          seqRef.current += 1
          if (abortRef.current !== null) abortRef.current.abort()
        }
      }, [load])

      // A dock entry can stay mounted when the session behind it changes.
      // Re-baseline the turn watcher for the new session so the previous
      // session's turn numbers neither suppress nor fake a refresh.
      useEffect(() => {
        lastEndedTurnRef.current = lastEndedTurn
        sawRunningRef.current = running === true
        setOpen(false)
      }, [sessionId])

      useEffect(() => {
        if (running === true) sawRunningRef.current = true
      }, [running])

      useEffect(() => {
        const previous = lastEndedTurnRef.current
        lastEndedTurnRef.current = lastEndedTurn
        if (shouldRefreshAfterTurn(previous, lastEndedTurn, sawRunningRef.current)) load()
      }, [lastEndedTurn, load])

      useEffect(() => {
        if (!open) return undefined
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          setOpen(false)
          if (buttonRef.current !== null) buttonRef.current.focus()
        }
        const isOutside = (event) => {
          const target = event.target
          const insideTrigger = target instanceof Node && rootRef.current !== null && rootRef.current.contains(target)
          const insidePanel = target instanceof Node && panelRef.current !== null && panelRef.current.contains(target)
          return !insideTrigger && !insidePanel
        }
        const onPointerDown = (event) => {
          if (isOutside(event)) setOpen(false)
        }
        const onClick = (event) => {
          if (isOutside(event)) setOpen(false)
        }
        document.addEventListener('keydown', onKeyDown)
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('click', onClick, true)
        const frame = window.requestAnimationFrame(() => {
          if (panelRef.current !== null) panelRef.current.focus({ preventScroll: true })
        })
        return () => {
          window.cancelAnimationFrame(frame)
          document.removeEventListener('keydown', onKeyDown)
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('click', onClick, true)
        }
      }, [open])

      useBeforePaint(() => {
        if (!open) return undefined
        const panel = panelRef.current
        if (panel === null) return undefined
        const measure = () => {
          const bounds = panel.getBoundingClientRect()
          const width = Math.round(bounds.width)
          const height = Math.round(bounds.height)
          if (width < 48 || height < 48) return
          const radius = Math.min(
            width / 2,
            height / 2,
            Number.parseFloat(window.getComputedStyle(panel).borderTopLeftRadius) || 16,
          )
          const next = buildLensMap(width, height, radius)
          if (next === null) return
          setLensMap(previous => (
            previous !== null && previous.url === next.url && previous.tintUrl === next.tintUrl
              ? previous
              : next
          ))
        }
        measure()
        let observer
        if (typeof ResizeObserver !== 'undefined') {
          observer = new ResizeObserver(measure)
          observer.observe(panel)
        }
        return () => { if (observer !== undefined) observer.disconnect() }
      }, [open])

      const toggle = () => {
        const next = !open
        setOpen(next)
        if (!next) return
        const fetchedAt = data === null ? Number.NaN : Date.parse(data.fetchedAt)
        const stale = !Number.isFinite(fetchedAt) || Date.now() - fetchedAt > FRESH_FOR_MS
        if (stale && !loading) load()
      }

      const infos = data === null ? [] : data.balance.balance_infos
      const primary = infos.length > 0 ? infos[0] : null
      const others = infos.slice(1)
      const amount = primary === null ? null : formatAmount(primary.currency, primary.total_balance)
      const cardState = data !== null ? 'ready' : error !== null ? 'error' : 'loading'
      const available = data === null ? undefined : data.balance.is_available
      const isStale = data !== null && error !== null
      const shownAmount = amount === null ? t('card.noData') : amount

      let warningText = null
      if (isStale && available === false) warningText = t('card.unavailableStaleBadge')
      else if (isStale) warningText = t('card.staleBadge')
      else if (available === false) warningText = t('card.unavailableBadge')

      let cardLabel
      if (cardState === 'loading') cardLabel = t('card.aria.loading')
      else if (cardState === 'error') cardLabel = t('card.aria.error')
      else if (isStale) {
        cardLabel = t(available === false ? 'card.aria.staleUnavailable' : 'card.aria.stale', { amount: shownAmount })
      } else if (available === false) cardLabel = t('card.aria.unavailable', { amount: shownAmount })
      else if (amount === null) cardLabel = t('card.aria.empty')
      else cardLabel = t('card.aria.ready', { amount: shownAmount })

      const triggerChildren = []
      if (cardState === 'loading') {
        triggerChildren.push(h('span', { key: 'spinner', className: 'dsh-ab-spinner', 'aria-hidden': true }))
        triggerChildren.push(h('span', { key: 'word', className: 'dsh-ab-word' }, t('card.loading')))
      } else {
        triggerChildren.push(h(WalletGlyph, { key: 'wallet', className: 'dsh-ab-walleticon' }))
        triggerChildren.push(h('span', {
          key: 'word', className: 'dsh-ab-word',
        }, t(cardState === 'error' ? 'card.error' : 'card.label')))
        if (cardState === 'ready') {
          triggerChildren.push(h('span', { key: 'amount', className: 'dsh-ab-amount' }, shownAmount))
          if (warningText !== null) {
            triggerChildren.push(h('span', {
              key: 'warning',
              className: 'dsh-ab-warning',
              'data-tone': isStale ? 'error' : 'warn',
            }, warningText))
          }
        }
      }
      triggerChildren.push(h(ChevronGlyph, { key: 'chevron' }))

      const trigger = h('button', {
        ref: buttonRef,
        type: 'button',
        className: 'dsh-ab-trigger',
        'data-state': cardState,
        'data-available': available === undefined ? undefined : String(available),
        'data-stale': isStale ? 'true' : undefined,
        'data-issue': warningText === null ? undefined : isStale ? 'error' : 'warn',
        'aria-haspopup': 'dialog',
        'aria-expanded': open,
        'aria-controls': open ? panelId : undefined,
        'aria-label': cardLabel,
        'aria-busy': cardState === 'loading',
        onClick: toggle,
      }, triggerChildren)

      let body
      if (data === null && loading) {
        body = h('div', { className: 'dsh-ab-loading', role: 'status' },
          h('span', { className: 'dsh-ab-spinner', 'aria-hidden': true }),
          h('span', { className: 'dsh-ab-loading-text' },
            h('span', null, t('dialog.loading')),
            h('span', { className: 'dsh-ab-loading-hint' }, t('dialog.loadingHint'))))
      } else if (data === null && error !== null) {
        body = renderErrorBlock({ error, t, loading, data, onRetry: load })
      } else if (data !== null) {
        const summary = primary === null ? null : h('div', { className: 'dsh-ab-summary' },
          h('span', { className: 'dsh-ab-summary-label' }, t('dialog.total')),
          h('span', { className: 'dsh-ab-summary-value' }, amount),
          h('span', { className: 'dsh-ab-currency' }, primary.currency))

        const status = h('div', {
          className: 'dsh-ab-status', 'data-available': String(available),
        },
        h('span', { className: 'dsh-ab-status-dot', 'aria-hidden': true }),
        h('span', null, available ? t('dialog.status.available') : t('dialog.status.unavailable')))

        const breakdown = primary === null ? null : h('dl', { className: 'dsh-ab-breakdown' },
          h('dt', null, t('dialog.toppedUp')),
          h('dd', null, formatAmount(primary.currency, primary.topped_up_balance)),
          h('dt', null, t('dialog.granted')),
          h('dd', null, formatAmount(primary.currency, primary.granted_balance)))

        const otherList = others.length === 0 ? null : h('div', { className: 'dsh-ab-others' },
          h('div', { className: 'dsh-ab-subhead' }, t('dialog.otherCurrencies')),
          others.map((info, index) => h('div', {
            key: `${info.currency}-${index}`, className: 'dsh-ab-other',
          },
          h('div', { className: 'dsh-ab-other-head' },
            h('span', null, info.currency),
            h('strong', null, formatAmount(info.currency, info.total_balance))),
          h('div', { className: 'dsh-ab-other-meta' }, t('dialog.otherBreakdown', {
            granted: formatAmount(info.currency, info.granted_balance),
            toppedUp: formatAmount(info.currency, info.topped_up_balance),
          })))))

        const notes = primary === null
          ? h('p', { className: 'dsh-ab-empty' }, t('dialog.emptyBalances'))
          : h('p', { className: 'dsh-ab-note' }, t('dialog.formula'))

        body = h(Fragment, null,
          summary,
          status,
          error !== null ? renderErrorBlock({ compact: true, error, t, loading, data, onRetry: load }) : null,
          breakdown,
          notes,
          otherList,
          h('div', { className: 'dsh-ab-foot' },
            h('span', { title: fullTime(data.fetchedAt) }, t('dialog.fetchedAt', { time: formatTime(data.fetchedAt) })),
            h('span', null, t('dialog.source'))))
      } else {
        body = null
      }

      const refreshLabel = loading ? t('dialog.refreshing') : t('dialog.refresh')
      const header = h('div', { className: 'dsh-ab-head' },
        h('div', { className: 'dsh-ab-title', id: titleId },
          h(WalletGlyph, { className: 'dsh-ab-walleticon' }),
          h('span', null, t('dialog.title'))),
        h('button', {
          type: 'button', className: 'dsh-ab-refresh', disabled: loading || data === null,
          'aria-label': refreshLabel,
          'aria-busy': loading, onClick: load,
        },
        h(RefreshGlyph, { className: 'dsh-ab-refreshicon' }),
        h('span', null, refreshLabel)))

      const announcement = loading && data !== null
        ? t('announce.refreshing')
        : error !== null
          ? t('announce.failed')
          : data !== null
            ? t('announce.updated', { time: formatTime(data.fetchedAt) })
            : ''

      const lensFilter = lensMap === null ? null : h('svg', {
        key: 'lens-filter',
        width: 0,
        height: 0,
        'aria-hidden': true,
        focusable: false,
        style: { position: 'absolute', width: 0, height: 0, overflow: 'hidden', pointerEvents: 'none' },
      },
      h('defs', null,
        buildLensFilter(lensFilterLightId, lensMap.url, 1.80, 2.8, 1.12, -0.015),
        buildLensFilter(lensFilterDarkId, lensMap.url, 1.78, 2.8, 1.68, 0.05)))

      const panelStyle = lensMap === null
        ? { positionAnchor: anchorName }
        : {
            positionAnchor: anchorName,
            '--dsh-ab-lens-light': `url(#${lensFilterLightId})`,
            '--dsh-ab-lens-dark': `url(#${lensFilterDarkId})`,
          }
      const tintStyle = lensMap === null
        ? undefined
        : {
            WebkitMaskImage: `url(${lensMap.tintUrl})`,
            maskImage: `url(${lensMap.tintUrl})`,
            WebkitMaskSize: '100% 100%',
            maskSize: '100% 100%',
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
          }

      const panel = open ? h(Portal, { key: 'portal' },
        lensFilter,
        h('div', {
          ref: panelRef,
          id: panelId,
          role: 'dialog',
          tabIndex: -1,
          'aria-labelledby': titleId,
          'aria-busy': loading,
          className: 'dsh-ab-panel',
          style: panelStyle,
        },
        h('div', { className: 'dsh-ab-tint', 'aria-hidden': true, style: tintStyle }),
        h('div', { className: 'dsh-ab-scroll' },
          header,
          h('div', { className: 'dsh-ab-rule', 'aria-hidden': true }),
          body,
          h('span', {
            className: 'dsh-ab-sr-only', role: 'status', 'aria-live': 'polite', 'aria-atomic': true,
          }, announcement)))) : null

      return h(Fragment, null,
        h('style', { key: 'style' }, CSS),
        h('span', {
          key: 'root', ref: rootRef, className: 'dsh-ab-root', style: { anchorName },
        }, trigger),
        panel)
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.addLanguage({
          id: 'zh-TW',
          label: '繁體中文',
          fallback: 'zh',
        }), 'account-balance: Traditional Chinese language')
        ctx.effect(() => ctx.locale.register(NS, {
          zh,
          en,
          'zh-TW': zhTW,
        }), 'account-balance: dictionaries')
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'account-balance',
          order: 2,
          locale: NS,
        }, AccountBalanceCard))
      },
      __test: {
        latestEndedTurn,
        shouldRefreshAfterTurn,
        roundedRectSignedDistance,
        lensDisplacementAt,
        LENS_SCALE,
        LENS_SHIFT_RATIO,
        LENS_RIM_MIN,
        LENS_RIM_MAX,
        LENS_SPLAY,
        LENS_BASE_BLUR,
        LENS_EDGE_CRISP_WIDTH,
        LENS_EDGE_GLOW_WIDTH,
        LENS_TINT_INNER,
        LENS_TINT_OUTER,
      },
    }
  },
})
