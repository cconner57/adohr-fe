const configuredPublicOrgId = import.meta.env.VITE_PUBLIC_ORG_ID?.trim() ?? ''

export const PUBLIC_ORG_ID = configuredPublicOrgId || '8a036aaf-1e74-4e4d-949e-c017ca566e46'

const INTERNAL_URL_BASE = 'https://adohr.local'

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null
}

const isAbsoluteUrl = (value: string) => {
  return /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(value)
}

const DEFAULT_RETRYABLE_STATUS_CODES = new Set([408, 429, 500, 502, 503, 504])

interface IFetchRetryContext {
  response?: Response
  error?: unknown
  attempt: number
}

interface IFetchRetryOptions {
  retries?: number
  retryDelayMs?: number
  // eslint-disable-next-line no-unused-vars
  shouldRetry?: (context: IFetchRetryContext) => boolean
}

const sleep = async (ms: number) => {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

const isRetryableFetchError = (error: unknown) => {
  if (!(error instanceof Error)) {
    return false
  }

  if (error.name === 'TimeoutError') {
    return true
  }

  // Browsers throw TypeError for network failures in fetch.
  return error instanceof TypeError
}

const defaultShouldRetry = (context: IFetchRetryContext) => {
  if (context.error) {
    return isRetryableFetchError(context.error)
  }

  if (!context.response) {
    return false
  }

  return DEFAULT_RETRYABLE_STATUS_CODES.has(context.response.status)
}

export const withPublicOrgId = (endpoint: string, orgId = PUBLIC_ORG_ID) => {
  const url = new URL(endpoint, INTERNAL_URL_BASE)

  if (!url.searchParams.get('orgId')) {
    url.searchParams.set('orgId', orgId)
  }

  if (isAbsoluteUrl(endpoint)) {
    return url.toString()
  }

  return `${url.pathname}${url.search}${url.hash}`
}

export const fetchWithRetry = async (
  input: RequestInfo | URL,
  init?: RequestInit,
  options: IFetchRetryOptions = {},
) => {
  const { retries = 0, retryDelayMs = 500, shouldRetry = defaultShouldRetry } = options

  let lastError: unknown = null

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(input, init)

      if (!shouldRetry({ response, attempt }) || attempt === retries) {
        return response
      }
    } catch (error: unknown) {
      lastError = error

      if (!shouldRetry({ error, attempt }) || attempt === retries) {
        throw error
      }
    }

    await sleep(retryDelayMs)
  }

  throw lastError
}

const VALIDATION_FIELD_LABELS: Record<string, string> = {
  firstName: 'First Name',
  lastName: 'Last Name',
  age: 'Age',
  email: 'Email',
  address: 'Address',
  addressLine2: 'Address Line 2',
  city: 'City',
  state: 'State',
  zip: 'ZIP Code',
  phoneNumber: 'Phone Number',
  cellPhoneNumber: 'Cell Phone Number',
  adultMembersAgreed: 'Household Agreement',
  homeType: 'Home Type',
  homeOwnership: 'Own or Rent',
  landlordName: 'Landlord Name',
  landlordPhoneNumber: 'Landlord Phone',
  previousAddress: 'Previous Address',
  petName: 'Pet Name',
  whyInterested: 'Why Interested',
  adoptionReason: 'Reason for Adopting',
  ownPetsBefore: 'Past Pets Question',
  surrenderPlan: 'Surrender Plan',
  catPreferenceBreed: 'Breed / Coat Preferences',
  catPreferencePhysical: 'Physical Preferences',
  catPreferencePersonality: 'Personality Preferences',
  catPreferenceNotWant: 'Traits Not Wanted',
  agreementSignature1: 'Commitment Signature',
  agreementSignature2: 'Homecheck Consent',
  agreementSignature3: 'Agreement Signature',
  signatureData: 'Final Signature',
}

const formatValidationFieldName = (key: string): string => {
  const mapped = VALIDATION_FIELD_LABELS[key]
  if (mapped) return mapped
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim()
}

const formatValidationReason = (reason: string): string => {
  const trimmed = reason.trim()
  if (trimmed === 'must be provided') return 'is required'
  if (trimmed === 'must be provided for renters') return 'is required for renters'
  return trimmed
}

const formatValidationDetails = (detail: unknown): string | null => {
  if (!isRecord(detail)) return null
  const entries = Object.entries(detail).filter(
    ([, val]) => typeof val === 'string' && val.trim().length > 0,
  )
  if (entries.length === 0) return null

  const formatted = entries
    .slice(0, 4)
    .map(([field, reason]) => `${formatValidationFieldName(field)} (${formatValidationReason(String(reason))})`)
  const extraCount = entries.length - formatted.length
  const suffix = extraCount > 0 ? `, and ${extraCount} more` : ''
  return `Please check: ${formatted.join(', ')}${suffix}.`
}

export const parseApiErrorMessage = (payload: unknown, fallback: string) => {
  if (!isRecord(payload)) {
    return fallback
  }

  if (isRecord(payload.error)) {
    const detailMessage = formatValidationDetails(payload.error.detail)
    if (detailMessage) {
      return detailMessage
    }
  }

  if (typeof payload.userMessage === 'string' && payload.userMessage.trim()) {
    return payload.userMessage
  }

  if (isRecord(payload.error)) {
    const nestedMessage = payload.error.message

    if (typeof nestedMessage === 'string' && nestedMessage.trim()) {
      return nestedMessage
    }
  }

  if (typeof payload.message === 'string' && payload.message.trim()) {
    return payload.message
  }

  if (typeof payload.error === 'string' && payload.error.trim()) {
    return payload.error
  }

  return fallback
}

export const getApiErrorMessage = async (response: Response, fallback: string) => {
  const payload = await response.json().catch(() => null)

  return parseApiErrorMessage(payload, fallback)
}
