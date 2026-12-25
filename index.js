/**
 * Host half of the DeepSeek account-balance bundle.
 *
 * The browser never receives an API key. The Client card calls an authenticated
 * Connection Fetch route, and this Host half resolves DSH's existing
 * DEEPSEEK_API_KEY through deepseekAuth before requesting the official balance
 * endpoint.
 */

/** Authenticated exact Fetch route used by the Client card. */
export const BALANCE_ROUTE = '/api/account-balance.query'

const API_BASE_URL = 'https://api.deepseek.com'
const BALANCE_PATH = '/user/balance'
const CREDENTIAL_REFERENCE = 'DEEPSEEK_API_KEY'
const REQUEST_TIMEOUT_MS = 15_000

export const inject = ['connection', 'deepseekAuth']

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })
}

function failure(code, details = {}) {
  return { ok: false, error: { code, ...details } }
}

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Translate a cancelled request or expired timeout into its public error. */
function abortFailure(request, signal) {
  if (request.signal.aborted) return failure('ABORTED')
  if (signal.aborted) return failure('TIMEOUT')
  return null
}

/**
 * Keep only the response fields documented by DeepSeek and reject malformed
 * rows before they reach the Client. `balance_infos` is optional in the API
 * schema, so an absent value is treated as an empty list.
 */
function normalizeBalancePayload(payload) {
  if (!isObject(payload) || typeof payload.is_available !== 'boolean') return null
  const rawInfos = payload.balance_infos ?? []
  if (!Array.isArray(rawInfos)) return null

  const balanceInfos = []
  for (const info of rawInfos) {
    if (!isObject(info)) return null
    const { currency, total_balance: totalBalance, granted_balance: grantedBalance, topped_up_balance: toppedUpBalance } = info
    if (typeof currency !== 'string' || currency.trim() === '') return null
    if (typeof totalBalance !== 'string' || typeof grantedBalance !== 'string' || typeof toppedUpBalance !== 'string') return null
    balanceInfos.push({
      currency,
      total_balance: totalBalance,
      granted_balance: grantedBalance,
      topped_up_balance: toppedUpBalance,
    })
  }
  return { is_available: payload.is_available, balance_infos: balanceInfos }
}

async function queryBalance(ctx, request) {
  // The request can be cancelled by the browser; the timeout bounds a stuck
  // API connection without keeping the route handler alive indefinitely.
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)])

  let authorization
  try {
    authorization = await ctx.deepseekAuth.authorize({
      consumer: 'account-balance',
      accepts: ['api-key'],
      billing: 'api-key',
      destination: { path: BALANCE_PATH },
      connections: {
        'api-key': {
          baseURL: API_BASE_URL,
          reference: CREDENTIAL_REFERENCE,
          owner: 'account-balance',
        },
      },
      apiKeyHeaders: ['authorization'],
    }, signal)
  } catch (error) {
    const aborted = abortFailure(request, signal)
    if (aborted !== null) return aborted
    if (isObject(error) && error.code === 'INVALID_CREDENTIAL') return failure('INVALID_CREDENTIAL')
    return failure('UNKNOWN')
  }

  if (authorization === undefined) return failure('NO_CREDENTIAL')

  let response
  try {
    response = await fetch(authorization.endpoint, {
      method: 'GET',
      headers: { ...authorization.headers, accept: 'application/json' },
      redirect: 'error',
      signal,
    })
  } catch (error) {
    const aborted = abortFailure(request, signal)
    if (aborted !== null) return aborted
    if (isObject(error) && error.name === 'TimeoutError') return failure('TIMEOUT')
    return failure('NETWORK')
  }

  if (!response.ok) {
    const { status } = response
    if (status === 401) {
      try { await authorization.reject?.() } catch { /* Report the upstream rejection, not invalidation storage. */ }
    }
    try { await response.body?.cancel() } catch { /* The response is already terminal. */ }
    if (status === 401) return failure('UNAUTHORIZED', { status })
    if (status === 403) return failure('FORBIDDEN', { status })
    if (status === 429) return failure('RATE_LIMITED', { status })
    if (status >= 500) return failure('UPSTREAM', { status })
    return failure('HTTP_ERROR', { status })
  }

  let payload
  try {
    payload = JSON.parse(await response.text())
  } catch (error) {
    const aborted = abortFailure(request, signal)
    if (aborted !== null) return aborted
    if (isObject(error) && error.name === 'TimeoutError') return failure('TIMEOUT')
    return failure('INVALID_RESPONSE')
  }

  const aborted = abortFailure(request, signal)
  if (aborted !== null) return aborted

  const balance = normalizeBalancePayload(payload)
  if (balance === null) return failure('INVALID_RESPONSE')

  return {
    ok: true,
    balance,
    fetchedAt: new Date().toISOString(),
  }
}

/**
 * Register the authenticated balance endpoint. The route is owned by this
 * plugin's fiber and disappears when the bundle is disabled or removed.
 */
export function apply(ctx) {
  ctx.effect(() => ctx.connection.fetch.register({
    path: BALANCE_ROUTE,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      try {
        return json(200, await queryBalance(ctx, request))
      } catch {
        return json(200, failure('UNKNOWN'))
      }
    },
  }), 'account-balance: authenticated balance route')
}
