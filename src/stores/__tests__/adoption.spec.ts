import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAdoptionStore } from '../adoption'
import { usePetStore } from '../pets'

const fillValidCatForm = (store: ReturnType<typeof useAdoptionStore>) => {
  Object.assign(store.formState, {
    firstName: '  Jane ',
    lastName: ' Doe  ',
    age: 29,
    email: ' jane@example.com ',
    address: ' 123 Oak St ',
    city: ' Montebello ',
    state: ' CA ',
    zip: '90640',
    phoneNumber: '323-555-0100',
    adultMembersAgreed: 'Yes',
    homeType: 'House',
    homeOwnership: 'Own',
    allergies: 'None',
    primaryOwner: true,
    yearsAtAddress: '3',
    previousAddress: '456 Pine St',
    expectToMove: 'No',
    travelPlan: 'Family watches pet',
    catAccess: ['None'],
    catIndoorOutdoor: 'Indoor Only',
    catPreferenceBreed: 'Domestic Shorthair',
    catPreferencePhysical: 'Any color',
    catPreferencePersonality: 'Friendly',
    catPreferenceNotWant: 'Aggressive',
    whyInterested: 'Saw his photo',
    adoptionReason: ' Companion ',
    ownCatBefore: 'Yes',
    ownKittenBefore: 'No',
    alreadyHaveVeterinarian: 'Yes',
    catAllowedHomeArea: 'Everywhere inside',
    catHomeAloneHours: '4',
    catDisciplineType: 'Redirect',
    catEscapeSteps: 'Closed doors',
    currentlyHavePets: 'No',
    ownPetsBefore: 'No',
    bredAnimalDescription: 'Never',
    ownedDeclawedOrDebarked: 'No',
    movedWithPet: 'No',
    ownedSpecialNeedsPet: 'No',
    mobilityDevice: 'No',
    foodTypeBrand: 'Wellness wet and dry',
    surrenderConditions: ['None of the above'],
    surrenderPlan: ' Would keep with trusted family ',
    affordVetCare: 'Yes',
    affordEmergencyCost: 'Yes',
    agreementSignature1: 'Jane Doe',
    agreementSignature2: 'Jane Doe',
    signatureData: 'data:image/png;base64,abc123',
  })
}

describe('useAdoptionStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    sessionStorage.clear()
    vi.restoreAllMocks()

    const petStore = usePetStore()
    petStore.selectedPet = {
      id: 'pet-1',
      name: 'Mochi',
      species: 'cat',
    } as never
  })

  it('blocks submission and routes to an earlier invalid step instead of firing a failing POST', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const store = useAdoptionStore()
    fillValidCatForm(store)
    store.formState.surrenderPlan = '   '
    store.step = 7

    const ok = await store.submitApplication()

    expect(ok).toBe(false)
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(store.step).toBe(6)
    expect(store.submissionError).toContain('Other')
    expect(store.submissionError).toContain('Surrender Plan')
  })

  it('trims text fields and surfaces 422 field-level error details from the API', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          userMessage: 'Validation failed. Please correct the errors and try again.',
          error: {
            code: 'VALIDATION_FAILED',
            message: 'Validation failed. Please correct the errors and try again.',
            detail: {
              catPreferenceBreed: 'must be 200 characters or fewer',
            },
          },
        }),
        { status: 422, headers: { 'Content-Type': 'application/json' } },
      ),
    )
    const store = useAdoptionStore()
    fillValidCatForm(store)
    store.step = 7

    const ok = await store.submitApplication()

    expect(ok).toBe(false)
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const body = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body))
    expect(body.firstName).toBe('Jane')
    expect(body.lastName).toBe('Doe')
    expect(body.adoptionReason).toBe('Companion')
    expect(store.submissionError).toBe(
      'Please check: Breed / Coat Preferences (must be 200 characters or fewer).',
    )
  })
})
