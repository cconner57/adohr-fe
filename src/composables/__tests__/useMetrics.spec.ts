import { afterEach, describe, expect, it, vi } from 'vitest'

import { useMetrics } from '../useMetrics'

describe('useMetrics (ADOHR-FE)', () => {
  afterEach(() => {
    delete (globalThis as Record<string, unknown>)['__ENABLE_PUBLIC_METRICS_TEST__']
    vi.unstubAllGlobals()
  })

  it('strips PII and sends allowlisted events via keepalive fetch fallback', async () => {
    ;(globalThis as Record<string, unknown>)['__ENABLE_PUBLIC_METRICS_TEST__'] = true
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('navigator', {})
    vi.stubGlobal('fetch', fetchMock)

    const { submitMetric } = useMetrics()
    await submitMetric('pet_view', {
      petId: 'pet-cat-1',
      species: 'cat',
      email: 'adopter@example.com',
      firstName: 'Taylor',
      address: '100 Main St',
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toContain('/public/metrics')
    const parsed = JSON.parse((init as RequestInit).body as string)
    expect(parsed.eventType).toBe('pet_view')
    expect(parsed.entityId).toBe('pet-cat-1')
    expect(parsed.meta).toEqual({ petId: 'pet-cat-1', species: 'cat' })
  })

  it('uses navigator.sendBeacon when available', async () => {
    ;(globalThis as Record<string, unknown>)['__ENABLE_PUBLIC_METRICS_TEST__'] = true
    const sendBeaconMock = vi.fn().mockReturnValue(true)
    vi.stubGlobal('navigator', { sendBeacon: sendBeaconMock })

    const { submitMetric } = useMetrics()
    await submitMetric('favorite_add', { petId: 'pet-cat-2' })

    expect(sendBeaconMock).toHaveBeenCalledTimes(1)
    const [url, blob] = sendBeaconMock.mock.calls[0]!
    expect(url).toContain('/public/metrics')
    expect(blob).toBeInstanceOf(Blob)
  })

  it('ignores non-allowlisted event types', async () => {
    ;(globalThis as Record<string, unknown>)['__ENABLE_PUBLIC_METRICS_TEST__'] = true
    const sendBeaconMock = vi.fn().mockReturnValue(true)
    vi.stubGlobal('navigator', { sendBeacon: sendBeaconMock })

    const { submitMetric } = useMetrics()
    await submitMetric('arbitrary_event', { petId: 'pet-1' })
    expect(sendBeaconMock).not.toHaveBeenCalled()
  })

  it('forwards page_view navigation to platform telemetry with external_website surface', async () => {
    ;(globalThis as Record<string, unknown>)['__ENABLE_PUBLIC_METRICS_TEST__'] = true
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('navigator', {})
    vi.stubGlobal('fetch', fetchMock)

    const { submitMetric } = useMetrics()
    await submitMetric('page_view', { path: '/adopt' })

    expect(fetchMock).toHaveBeenCalledTimes(2)
    const [pvUrl, pvInit] = fetchMock.mock.calls[1]!
    expect(pvUrl).toContain('/v1/telemetry/page-view')
    const pvPayload = JSON.parse((pvInit as RequestInit).body as string)
    expect(pvPayload.surface).toBe('external_website')
    expect(pvPayload.path).toBe('/adopt')
  })
})
