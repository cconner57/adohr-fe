import { API_BASE_URL } from '@/constants/api'
import { PUBLIC_ORG_ID } from '@/utils/api'

const PUBLIC_METRICS_URL = `${API_BASE_URL}/public/metrics`
const TELEMETRY_PAGE_VIEW_URL = `${API_BASE_URL}/v1/telemetry/page-view`
const SESSION_KEY = 'adohr_public_telemetry_sid'

const ALLOWED_EVENTS = new Set([
  'page_view',
  'pet_view',
  'spotlight_click',
  'favorite_add',
  'form_start',
  'form_step',
  'form_submit',
])

const BLOCKED_META_KEYS = new Set([
  'email',
  'phone',
  'telephone',
  'mobile',
  'name',
  'firstname',
  'lastname',
  'fullname',
  'adoptername',
  'address',
  'street',
  'city',
  'state',
  'zip',
  'zipcode',
  'postalcode',
  'dob',
  'dateofbirth',
  'birthday',
  'ssn',
  'ip',
  'ipaddress',
  'token',
  'password',
  'secret',
  'useragent',
  'authorization',
])

let memorySessionId = ''

const getAnonymousSessionId = (): string => {
  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      const existing = window.sessionStorage.getItem(SESSION_KEY)
      if (existing) return existing
      const generated =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
      window.sessionStorage.setItem(SESSION_KEY, generated)
      return generated
    } catch {
      // ignore storage errors
    }
  }
  if (!memorySessionId) {
    memorySessionId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  }
  return memorySessionId
}

const sanitizeMeta = (raw: unknown): Record<string, unknown> => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const clean: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(raw)) {
    const normalized = k.trim().toLowerCase()
    if (!normalized || BLOCKED_META_KEYS.has(normalized)) continue
    if (
      normalized.includes('email') ||
      normalized.includes('phone') ||
      normalized.includes('address') ||
      normalized.includes('password') ||
      normalized.includes('token') ||
      normalized.includes('secret')
    ) {
      continue
    }
    if (typeof v === 'string') {
      clean[k] = v.trim().slice(0, 160)
    } else if (typeof v === 'number' || typeof v === 'boolean') {
      clean[k] = v
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      const nested = sanitizeMeta(v)
      if (Object.keys(nested).length > 0) clean[k] = nested
    }
  }
  return clean
}

export const useMetrics = () => {
  const submitMetric = async (eventType: string, eventData?: unknown): Promise<void> => {
    const normalizedEvent = eventType.trim().toLowerCase()
    if (!ALLOWED_EVENTS.has(normalizedEvent)) return

    const testOverride = Boolean(
      (globalThis as Record<string, unknown>)['__ENABLE_PUBLIC_METRICS_TEST__'],
    )
    if (import.meta.env.MODE === 'test' && !testOverride) return
    if (typeof window === 'undefined') return

    const meta = sanitizeMeta(eventData)
    const rawOrgId = typeof meta['orgId'] === 'string' && meta['orgId'] ? meta['orgId'] : PUBLIC_ORG_ID
    const rawPetId = typeof meta['petId'] === 'string' ? meta['petId'] : ''
    const rawEntityId = typeof meta['entityId'] === 'string' ? meta['entityId'] : rawPetId
    const rawPath =
      typeof meta['path'] === 'string'
        ? meta['path']
        : window.location?.pathname || ''
    const rawStep =
      meta['step'] !== undefined && meta['step'] !== null ? String(meta['step']) : ''

    const cleanPath = rawPath.split('?')[0]?.split('#')[0] ?? ''
    const payload = {
      orgId: rawOrgId,
      eventType: normalizedEvent,
      entityId: rawEntityId,
      sessionId: getAnonymousSessionId(),
      path: cleanPath,
      step: rawStep,
      meta,
    }

    const body = JSON.stringify(payload)
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' })
      navigator.sendBeacon(PUBLIC_METRICS_URL, blob)
    } else if (typeof fetch === 'function') {
      await fetch(PUBLIC_METRICS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {})
    }

    if (normalizedEvent === 'page_view' && cleanPath.startsWith('/')) {
      const pvBody = JSON.stringify({
        path: cleanPath,
        name: typeof meta['name'] === 'string' ? meta['name'] : '',
        surface: 'external_website',
        orgId: rawOrgId,
        durationMs: 0,
        durationOnly: false,
      })
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const pvBlob = new Blob([pvBody], { type: 'application/json' })
        navigator.sendBeacon(TELEMETRY_PAGE_VIEW_URL, pvBlob)
      } else if (typeof fetch === 'function') {
        await fetch(TELEMETRY_PAGE_VIEW_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: pvBody,
          keepalive: true,
        }).catch(() => {})
      }
    }
  }

  return {
    submitMetric,
  }
}
