import type { FormState } from '../../models/adopt-form'

const normalizeTypedName = (value: string | null) => {
  return (value ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
}

const hasText = (value: unknown): boolean => {
  if (typeof value === 'string') {
    return value.trim().length > 0
  }
  return Boolean(value)
}

const ADOPTION_STEP_LABELS = [
  'General',
  'Home',
  'New Pet',
  'Current Pets',
  'Past Pets',
  'Other',
  'Summary',
] as const

export interface IInvalidAdoptionStep {
  validationStep: number
  uiStep: number
  label: string
  errors: string[]
}

export function getAdoptionValidationErrors(
  step: number,
  formState: FormState,
  species = 'cat',
  isGeneral = false,
): string[] {
  const errors: string[] = []

  if (isGeneral) {
    if (species === 'cat' && step === -1) {
      if (!hasText(formState.generalPetName)) {
        errors.push('Interested Pet Name')
      }
    } else if (species === 'dog' && step === 0) {
      if (!hasText(formState.generalPetName)) {
        errors.push('Interested Pet Name')
      }
    }
  }

  if (step === 0) {
    if (!hasText(formState.firstName)) errors.push('First Name')
    if (!hasText(formState.lastName)) errors.push('Last Name')
    if (!formState.age) errors.push('Age')
    if (!hasText(formState.email)) errors.push('Email')
    if (!hasText(formState.address)) errors.push('Address')
    if (!hasText(formState.city)) errors.push('City')
    if (!hasText(formState.state)) errors.push('State')
    if (!hasText(formState.zip)) errors.push('Zip Code')
    if (!hasText(formState.phoneNumber)) errors.push('Phone Number')
    if (!hasText(formState.adultMembersAgreed)) errors.push('Household Agreement')
  }

  if (step === 1) {
    if (!hasText(formState.homeType)) errors.push('Home Type')
    if (!hasText(formState.homeOwnership)) errors.push('Own or Rent')

    // Fields required for everyone
    if (!hasText(formState.allergies)) errors.push('Allergies')
    if (!hasText(formState.primaryOwner)) errors.push('Primary Owner')
    if (!hasText(formState.yearsAtAddress)) errors.push('Years at Address')
    if (!hasText(formState.previousAddress)) errors.push('Previous Address')
    if (!hasText(formState.expectToMove)) errors.push('Expect to Move')
    if (!hasText(formState.travelPlan)) errors.push('Travel Plan')
    if (formState.catAccess.length === 0) errors.push('Cat Access')
    if (!hasText(formState.catIndoorOutdoor)) errors.push('Indoor/Outdoor')

    // Additional fields for Renters/Leasers
    if (formState.homeOwnership === 'Rent' || formState.homeOwnership === 'Lease') {
      if (!hasText(formState.landlordName)) errors.push('Landlord Name')
      if (!hasText(formState.landlordPhoneNumber)) errors.push('Landlord Phone')
      if (!hasText(formState.allowPets)) errors.push('Pets Allowed')
      if (!hasText(formState.monthlyFee)) errors.push('Pet Deposit/Fee')
      if (!hasText(formState.breedRestrictionsWeightLimit)) errors.push('Breed Restrictions')
    }
  }

  if (step === 2) {
    if (!hasText(formState.catPreferenceBreed)) errors.push('Preferred Breed')
    if (!hasText(formState.catPreferencePhysical)) errors.push('Physical Preferences')
    if (!hasText(formState.catPreferencePersonality)) errors.push('Personality Preferences')
    if (!hasText(formState.catPreferenceNotWant)) errors.push('Traits Not Wanted')
    if (!hasText(formState.whyInterested)) errors.push('Why Interested')
    if (!hasText(formState.adoptionReason)) errors.push('Adoption Reason')
    if (!hasText(formState.ownCatBefore)) errors.push('Owned Cat Before')
    if (!hasText(formState.ownKittenBefore)) errors.push('Owned Kitten Before')
    if (!hasText(formState.alreadyHaveVeterinarian)) errors.push('Veterinarian')
    if (!hasText(formState.catAllowedHomeArea)) errors.push('Allowed Areas')
    if (!hasText(formState.catHomeAloneHours)) errors.push('Home Alone Hours')
    if (!hasText(formState.catDisciplineType)) errors.push('Discipline Type')
    if (!hasText(formState.catEscapeSteps)) errors.push('Escape Plan')
  }

  if (step === 3) {
    if (!hasText(formState.currentlyHavePets)) errors.push('Do you have pets?')
    if (formState.currentlyHavePets === 'Yes') {
      formState.currentPets.forEach((pet, index) => {
        if (!hasText(pet.name)) errors.push(`Pet ${index + 1} Name`)
        if (!hasText(pet.speciesBreedSize)) errors.push(`Pet ${index + 1} Breed/Size`)
        if (!hasText(pet.age)) errors.push(`Pet ${index + 1} Age`)
        if (!hasText(pet.likesDogs)) errors.push(`Pet ${index + 1} Likes Dogs`)
        if (!hasText(pet.source)) errors.push(`Pet ${index + 1} Source`)
        if (!hasText(pet.spayedNeutered)) errors.push(`Pet ${index + 1} Spayed/Neutered`)
      })
    }
  }

  if (step === 4) {
    if (!hasText(formState.ownPetsBefore)) errors.push('Have you owned pets?')
    if (formState.ownPetsBefore === 'Yes') {
      formState.pastPets.forEach((pet, index) => {
        if (!hasText(pet.name)) errors.push(`Past Pet ${index + 1} Name`)
        if (!hasText(pet.speciesBreedSize)) errors.push(`Past Pet ${index + 1} Breed/Size`)
        if (!hasText(pet.age)) errors.push(`Past Pet ${index + 1} Age`)
        if (!hasText(pet.source)) errors.push(`Past Pet ${index + 1} Source`)
        if (!hasText(pet.spayedNeutered)) errors.push(`Past Pet ${index + 1} Spayed/Neutered`)
        if (!hasText(pet.passedAwayReason)) errors.push(`Past Pet ${index + 1} Outcome`)
      })
    }
  }

  if (step === 5) {
    if (!hasText(formState.bredAnimalDescription)) errors.push('Bred Animals')
    if (!hasText(formState.ownedDeclawedOrDebarked)) errors.push('Declawed/Debarked')
    if (!hasText(formState.movedWithPet)) errors.push('Moved with Pet')
    if (!hasText(formState.ownedSpecialNeedsPet)) errors.push('Special Needs Pet')
    if (!hasText(formState.mobilityDevice)) errors.push('Mobility Device')
    if (!hasText(formState.foodTypeBrand)) errors.push('Food Type')
    if (formState.surrenderConditions.length === 0) errors.push('Surrender Conditions')
    if (!hasText(formState.surrenderPlan)) errors.push('Surrender Plan')
    if (!hasText(formState.affordVetCare)) errors.push('Vet Care')
    if (!hasText(formState.affordEmergencyCost)) errors.push('Emergency Cost')

    if (species === 'dog') {
      if (!hasText(formState.dogWhySelected)) errors.push('Why Selected')
      if (formState.dogHeardAbout.length === 0) errors.push('Where Heard About')
      if (!hasText(formState.dogFencedBackyard)) errors.push('Fenced Backyard')
      if (!hasText(formState.dogHasPool)) errors.push('Has Pool')
      if (formState.dogHasPool === 'Yes' && !hasText(formState.dogPoolFence)) {
        errors.push('Pool Fence')
      }
      if (formState.dogHouseholdDescription.length === 0) errors.push('Household Description')
      if (formState.dogKeptLocation.length === 0) errors.push('Dog Kept Location')
      if (formState.dogSleepingLocation.length === 0) errors.push('Sleeping Location')
      if (formState.dogAloneLocation.length === 0) errors.push('Alone Location')
      if (!hasText(formState.dogExercisePotty)) errors.push('Exercise & Potty Breaks')
      if (!hasText(formState.dogCareResponsible)) errors.push('Care Responsible Person')
      if (!hasText(formState.dogAnnualExpense)) errors.push('Annual Expense')
      if (!hasText(formState.dogTravelArrangements)) errors.push('Travel Arrangements')
      if (!hasText(formState.dogWillingToPottyTrain)) errors.push('Willing to Potty Train')
      if (formState.dogTrainingExperience.length === 0) errors.push('Training Experience')
      if (!hasText(formState.dogWillingTrainingClass)) {
        errors.push('Willing to Take Training Class')
      }
      if (formState.dogConfinementTypes.length === 0) errors.push('Confinement Types')
      if (!hasText(formState.dogBondingTime)) errors.push('Bonding Time')
      if (!hasText(formState.dogDeniedOwnership)) errors.push('Denied Pet Ownership')
    }
  }

  if (step === 6) {
    if (!hasText(formState.agreementSignature1)) errors.push('Commitment Signature')
    if (!hasText(formState.agreementSignature2)) errors.push('Homecheck Consent')

    const agreementSignature1 = normalizeTypedName(formState.agreementSignature1)
    const agreementSignature2 = normalizeTypedName(formState.agreementSignature2)
    if (agreementSignature1 && agreementSignature2 && agreementSignature1 !== agreementSignature2) {
      errors.push('Typed names must match')
    }

    if (!hasText(formState.signatureData)) errors.push('Final Signature')
  }

  return errors
}

export function findFirstInvalidAdoptionStep(
  formState: FormState,
  species = 'cat',
  isGeneral = false,
): IInvalidAdoptionStep | null {
  for (let validationStep = 0; validationStep <= 6; validationStep++) {
    const errors = getAdoptionValidationErrors(validationStep, formState, species, isGeneral)
    if (errors.length > 0) {
      return {
        validationStep,
        uiStep: validationStep + 1,
        label: ADOPTION_STEP_LABELS[validationStep] ?? `Step ${validationStep + 1}`,
        errors,
      }
    }
  }
  return null
}
