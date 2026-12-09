<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, onMounted, reactive, watch } from 'vue'
import { useRouter } from 'vue-router'

import FormSubmitted from '@/components/common/form-submitted/FormSubmitted.vue'
import Button from '@/components/common/ui/Button.vue'
import type { ISelectOption } from '@/components/common/ui/Select.vue'
import AdoptionSteps from '@/components/pet-adoption/adoption-steps/AdoptionSteps.vue'
import CatAdoptionInfoSection from '@/components/pet-adoption/cat-adoption/CatAdoptionInfoSection.vue'
import CurrentPetsSection from '@/components/pet-adoption/cat-adoption/CurrentPetsSection.vue'
import GeneralSection from '@/components/pet-adoption/cat-adoption/GeneralSection.vue'
import HomeSection from '@/components/pet-adoption/cat-adoption/HomeSection.vue'
import NewCatSection from '@/components/pet-adoption/cat-adoption/NewCatSection.vue'
import OtherSection from '@/components/pet-adoption/cat-adoption/OtherSection.vue'
import PastPetsSection from '@/components/pet-adoption/cat-adoption/PastPetsSection.vue'
import SummarySection from '@/components/pet-adoption/cat-adoption/SummarySection.vue'
import ApplicationHeader from '@/components/volunteer/application-header/ApplicationHeader.vue'
import { useMetrics } from '@/composables/useMetrics'
import { useAdoptionStore } from '@/stores/adoption'
import { usePetStore } from '@/stores/pets'
import { calculateAge } from '@/utils/date'
import { vibrate } from '@/utils/haptics'

const router = useRouter()
const adoptionStore = useAdoptionStore()
const petStore = usePetStore()

const {
  formState,
  step,
  isSubmitting,
  isSubmitted,
  hasAttemptedSubmit,
  validationErrors,
  submissionError,
  hasSavedDraft,
} = storeToRefs(adoptionStore)
const { selectedPet } = storeToRefs(petStore)

const { prevStep, resetForm, clearPersistedState } = adoptionStore

const { submitMetric } = useMetrics()

const species = computed(() => selectedPet.value?.species ?? 'cat')
const animalLabel = computed(() => (species.value === 'dog' ? 'dog' : 'cat'))
const isIntroStep = computed(() => step.value === 0)
const visibleStep = computed(() => Math.max(step.value - 1, 0))
const stepPrefix = computed(() => {
  const pageNum = Math.max(step.value, 1)
  return String(pageNum).padStart(2, '0')
})

const isKitten = computed(() => {
  const fullPet = petStore.currentPets.find((p) => p.id === selectedPet.value?.id)
  const dob = fullPet?.physical.dateOfBirth
  if (!dob) return false
  const sixMonthsAgo = new Date()
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
  return new Date(dob) > sixMonthsAgo
})

const adoptionSteps = computed(() => [
  'General',
  'Home',
  species.value === 'dog' ? 'New Dog' : 'New Cat',
  'Current Pets',
  'Past Pets',
  'Other',
  'Summary',
])
const finalStep = computed(() => 7)

const r2BaseUrl = computed(() => (import.meta.env.VITE_R2_PUBLIC_URL as string) ?? '')

const availablePetsOptions = computed<ISelectOption[]>(() => {
  const currentSelectedId = selectedPet.value?.id?.toLowerCase()
  const currentSelectedName = (selectedPet.value?.petName || selectedPet.value?.name)?.toLowerCase()

  return petStore.currentPets
    .filter((p) => {
      if (currentSelectedId && (p.id.toLowerCase() === currentSelectedId || p.slug?.toLowerCase() === currentSelectedId)) {
        return false
      }
      if (currentSelectedName && p.name.trim().toLowerCase() === currentSelectedName.trim()) {
        return false
      }
      const status = p.details?.status?.trim().toLowerCase()
      if (status && status !== 'available') {
        return false
      }
      if (p.profileSettings?.allowAdoptionInquiries === false) {
        return false
      }
      return true
    })
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
    .map((p) => {
      const primaryPhoto = p.photos?.find((photo) => photo.isPrimary) ?? p.photos?.[0]
      let image: string | null = null
      if (primaryPhoto?.url) {
        image = primaryPhoto.url.startsWith('http')
          ? primaryPhoto.url
          : `${r2BaseUrl.value}/${primaryPhoto.url.replace(/^pets\//, '')}`
      }

      const speciesLabel = p.species
        ? p.species.charAt(0).toUpperCase() + p.species.slice(1).toLowerCase()
        : null

      const sexLabel =
        p.sex && p.sex !== 'unknown'
          ? p.sex.charAt(0).toUpperCase() + p.sex.slice(1).toLowerCase()
          : null

      let ageLabel: string | null = null
      if (p.physical?.dateOfBirth) {
        const computedAge = calculateAge(p.physical.dateOfBirth)
        if (computedAge && computedAge !== '-') {
          ageLabel = computedAge
        }
      }
      if (!ageLabel && p.physical?.ageGroup) {
        ageLabel =
          p.physical.ageGroup.charAt(0).toUpperCase() + p.physical.ageGroup.slice(1).toLowerCase()
      }

      return {
        label: p.name,
        value: p.id,
        image,
        species: speciesLabel,
        sex: sexLabel,
        age: ageLabel,
      }
    })
})

const headerText = computed(() => {
  if (!isIntroStep.value) {
    return undefined
  }

  if (species.value === 'cat') {
    return 'This application is intended as a means to match the right cat with the right home. The more detail you provide, the better. Most adoptable pets are spayed/neutered, vaccinated, and microchipped. For younger kittens, we offer a foster-to-adopt program where you take them home now and return for scheduled vet care until they are ready for official adoption. Typical adoption fees are $300 for kittens and $250 for adults. Adoption fees are tax-deductible donations, not purchase prices. Thank you for considering adoption!'
  }

  return 'This application is intended as a means to match the right dog with the right home. The more detail you provide, the better. Most adoptable pets are spayed/neutered, vaccinated, and microchipped. Typical adoption fees are $450 for puppies, $400 for adults, and $350 for seniors. Adoption fees are tax-deductible donations, not purchase prices. Thank you for considering adoption!'
})

onMounted(async () => {
  if (selectedPet.value) {
    submitMetric('pet_view', {
      petId: selectedPet.value.id,
      petName: selectedPet.value.petName,
      species: selectedPet.value.species,
    })
    submitMetric('form_start', { form: 'adoption', petId: selectedPet.value.id })
  }

  // Ensure currentPets is populated for second pet selection
  if (petStore.currentPets.length <= 1) {
    await petStore.fetchPetsList(true)
  } else {
    petStore.fetchPetsList()
  }
})

const touched = reactive<Record<string, boolean>>({})

const handleBlur = (field: string) => {
  touched[field] = true
}

const handleBack = () => {
  if (step.value === 0) {
    router.push('/adopt')
  } else {
    prevStep()
    globalThis.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

const handleSubmit = async () => {
  if (step.value > 0 && !adoptionStore.isStepValid) {
    hasAttemptedSubmit.value = true
    setTimeout(() => {
      const errorSummary = document.querySelector('.validation-summary') as HTMLElement
      if (errorSummary) {
        errorSummary.focus()
        errorSummary.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }, 0)
    return
  }

  if (step.value < finalStep.value) {
    adoptionStore.nextStep()
    globalThis.scrollTo({ top: 0, behavior: 'smooth' })
  } else {
    submitMetric('form_submit', { form: 'adoption', petId: selectedPet.value?.id })
    console.log('Submitting form...')
    vibrate(50)
    const isSubmissionSuccessful = await adoptionStore.submitApplication()
    if (isSubmissionSuccessful) {
      petStore.clearSelectedPet()
      globalThis.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      setTimeout(() => {
        const errorBanner = document.querySelector(
          '.error-summary, .validation-summary',
        ) as HTMLElement | null
        if (errorBanner) {
          errorBanner.focus()
          errorBanner.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }, 0)
    }
  }
}

const handleReset = async () => {
  await router.push('/')
  resetForm()
}

const handleClearDraft = () => {
  clearPersistedState()
  resetForm()
}

watch(
  formState,
  () => {
    adoptionStore.persistState()
  },
  { deep: true },
)

const secondPetName = computed(() => {
  if (!formState.value.secondPetId) return null
  return petStore.currentPets.find((p) => p.id === formState.value.secondPetId)?.name
})
</script>

<template>
  <section class="page-shell">
    <div v-if="!isSubmitted" class="form-container">
      <form
        class="form-card"
        :style="{ '--step-prefix': `'${stepPrefix}'` }"
        aria-label="Adoption Application"
        novalidate
        @submit.prevent
      >
        <ApplicationHeader
          :header-title="species === 'cat' ? 'Cat' : 'Dog'"
          :header-text="headerText"
        />

        <!-- Horizontal Stepper inside the card when not on intro step -->
        <section v-if="!isIntroStep" class="progress-panel">
          <AdoptionSteps :currentStep="visibleStep" :steps="adoptionSteps" />
        </section>

        <!-- Draft Auto-Save Banner -->
        <div v-if="hasSavedDraft && !isIntroStep" class="draft-badge-bar">
          <span class="draft-indicator">
            <span class="dot"></span>
            Draft auto-saved · Step {{ visibleStep + 1 }} of {{ adoptionSteps.length }}
          </span>
          <button type="button" class="clear-draft-btn" @click="handleClearDraft">
            Clear Draft
          </button>
        </div>

        <div v-show="!isIntroStep" class="cat-name-display">
          <h2>Adopting Pet{{ secondPetName ? 's' : '' }}:</h2>
          <p>
            <template v-if="selectedPet?.id === 'unspecified'">
              Custom: {{ formState.generalPetName || '' }}
            </template>
            <template v-else>
              {{ selectedPet?.petName || selectedPet?.name
              }}{{ secondPetName ? ` & ${secondPetName}` : '' }}
            </template>
          </p>
        </div>

        <div
          v-if="hasAttemptedSubmit && validationErrors.length > 0"
          class="validation-summary"
          tabindex="-1"
          role="alert"
          aria-live="assertive"
        >
          <p class="summary-title">Please complete the following required fields:</p>
          <div class="tags">
            <span v-for="err in validationErrors" :key="err" class="tag is-danger">{{ err }}</span>
          </div>
        </div>

        <CatAdoptionInfoSection
          v-show="isIntroStep"
          :species="species"
          :animal-label="animalLabel"
          :is-kitten="isKitten"
          :second-pet-id="formState.secondPetId"
          :available-pets-options="availablePetsOptions"
          :is-general="selectedPet?.id === 'unspecified'"
          :general-pet-name="formState.generalPetName || ''"
          @update:second-pet-id="(id: string | null) => (formState.secondPetId = id)"
          @update:general-pet-name="(name: string) => (formState.generalPetName = name)"
        />

        <GeneralSection
          v-show="step === 1"
          :touched="touched"
          :handleBlur="handleBlur"
          :hasAttemptedSubmit="hasAttemptedSubmit"
        />
        <HomeSection
          v-show="step === 2"
          :touched="touched"
          :handleBlur="handleBlur"
          :hasAttemptedSubmit="hasAttemptedSubmit"
          :animalLabel="animalLabel"
        />
        <NewCatSection
          v-show="step === 3"
          :touched="touched"
          :handleBlur="handleBlur"
          :hasAttemptedSubmit="hasAttemptedSubmit"
          :animalLabel="animalLabel"
        />
        <CurrentPetsSection
          v-show="step === 4"
          :touched="touched"
          :handleBlur="handleBlur"
          :hasAttemptedSubmit="hasAttemptedSubmit"
          :animalLabel="animalLabel"
        />
        <PastPetsSection
          v-show="step === 5"
          :touched="touched"
          :handleBlur="handleBlur"
          :hasAttemptedSubmit="hasAttemptedSubmit"
        />
        <OtherSection
          v-show="step === 6"
          :touched="touched"
          :handleBlur="handleBlur"
          :hasAttemptedSubmit="hasAttemptedSubmit"
          :animalLabel="animalLabel"
        />
        <SummarySection
          v-show="step === 7"
          :touched="touched"
          :handleBlur="handleBlur"
          :hasAttemptedSubmit="hasAttemptedSubmit"
          :animalLabel="animalLabel"
        />

        <div
          v-if="submissionError"
          class="validation-summary error-summary"
          tabindex="-1"
          role="alert"
          aria-live="assertive"
        >
          <p class="summary-title">There was an error submitting your application:</p>
          <p class="error-message">{{ submissionError }}</p>
        </div>

        <div class="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {{
            `Step ${visibleStep + 1} of ${adoptionSteps.length}: ${adoptionSteps[visibleStep] || 'Application'}`
          }}
        </div>

        <div class="actions">
          <Button
            @click="handleBack"
            title="Back"
            :color="'white'"
            size="large"
            style="border: 1px solid var(--color-primary); color: var(--color-primary)"
            :disabled="isSubmitted || isSubmitting"
          />
          <Button
            @click="handleSubmit"
            type="submit"
            :title="step < finalStep ? 'Next' : 'Submit Application'"
            color="green"
            size="large"
            :loading="step === finalStep && isSubmitting"
            :disabled="isSubmitted || isSubmitting"
          />
        </div>
      </form>
    </div>

    <FormSubmitted
      v-else
      @reset="handleReset"
      title="Application Submitted"
      text="Thank you for your application! We will review it as soon as possible."
      form-type="adoption"
    />
  </section>
</template>

<style scoped src="./PetAdoption.css"></style>
