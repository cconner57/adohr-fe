import { describe, expect, it } from 'vitest'

import { parseApiErrorMessage, withPublicOrgId } from './api'

describe('parseApiErrorMessage', () => {
  it('prefers userMessage when present', () => {
    expect(
      parseApiErrorMessage(
        {
          userMessage: 'Friendly message',
          error: { message: 'Nested message' },
        },
        'Fallback message',
      ),
    ).toBe('Friendly message')
  })

  it('falls back to nested error.message when userMessage is missing', () => {
    expect(
      parseApiErrorMessage(
        {
          error: { message: 'Nested message' },
        },
        'Fallback message',
      ),
    ).toBe('Nested message')
  })

  it('formats 422 field-level error details instead of generic userMessage', () => {
    expect(
      parseApiErrorMessage(
        {
          userMessage: 'Validation failed. Please correct the errors and try again.',
          error: {
            code: 'VALIDATION_FAILED',
            message: 'Validation failed. Please correct the errors and try again.',
            detail: {
              firstName: 'must be provided',
              catPreferenceBreed: 'must be 200 characters or fewer',
            },
          },
        },
        'Fallback message',
      ),
    ).toBe(
      'Please check: First Name (is required), Breed / Coat Preferences (must be 200 characters or fewer).',
    )
  })

  it('returns the fallback when the payload does not contain a message', () => {
    expect(parseApiErrorMessage({ error: { code: 'VALIDATION_ERROR' } }, 'Fallback message')).toBe(
      'Fallback message',
    )
  })
})

describe('withPublicOrgId', () => {
  it('appends the default orgId when missing', () => {
    expect(withPublicOrgId('/applications/inquiry')).toBe(
      '/applications/inquiry?orgId=8a036aaf-1e74-4e4d-949e-c017ca566e46',
    )
  })

  it('preserves an existing orgId query parameter', () => {
    expect(withPublicOrgId('/applications/inquiry?orgId=custom-org')).toBe(
      '/applications/inquiry?orgId=custom-org',
    )
  })

  it('preserves absolute urls while appending orgId', () => {
    expect(withPublicOrgId('https://api.example.com/applications/inquiry?source=request')).toBe(
      'https://api.example.com/applications/inquiry?source=request&orgId=8a036aaf-1e74-4e4d-949e-c017ca566e46',
    )
  })
})
