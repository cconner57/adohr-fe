<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

import Footer from '@/components/common/footer/Footer.vue'
import Spinner from '@/components/common/ui/Spinner.vue'
import { removeStructuredData, setStructuredData } from '@/composables/useSeoMeta'
import { buildCanonicalUrl, SITE_ORIGIN } from '@/constants/seo'
import { useTransparencyStore } from '@/stores/transparency'
import { buildSacCsvRows, buildSacSections, type TSACCohortKey } from '@/utils/transparencyCsv'

const transparencyStore = useTransparencyStore()
const { stats, selectedYear, isLoading, error, availableYears, liveReleaseRate, isNoKill, maddiesFundSaveRate } =
  storeToRefs(transparencyStore)

const selectedCohort = ref<TSACCohortKey>('total')

const sacSections = computed(() => buildSacSections(stats.value, selectedCohort.value))
const methodology = computed(() => stats.value?.methodology ?? null)

const maxMonthlyAdoptions = computed(() => {
  const counts = (stats.value?.monthlyAdoptions ?? []).map((m) => m.count)
  return Math.max(1, ...counts)
})

const formattedAvgLos = computed(() => {
  const val = stats.value?.avgLengthOfStay ?? 0
  return val > 0 ? `${val.toFixed(1)} days` : '—'
})

const formattedLastUpdated = computed(() => {
  const raw = stats.value?.lastUpdatedAt
  if (!raw) return ''
  const dt = new Date(raw)
  if (Number.isNaN(dt.getTime())) return ''
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
})

const barHeight = (count: number): string => {
  if (count <= 0) return '4%'
  const pct = Math.round((count / maxMonthlyAdoptions.value) * 100)
  return `${Math.min(100, Math.max(10, pct))}%`
}

const handleYearSelect = (year: number) => {
  if (year === selectedYear.value) return
  transparencyStore.fetchTransparency(year)
}

const handleDownloadCsv = () => {
  if (!stats.value || typeof document === 'undefined') return
  const csvContent = buildSacCsvRows(stats.value, selectedCohort.value)
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `adohr-sac-transparency-${stats.value.year}-${selectedCohort.value}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const handlePrintReport = () => {
  if (typeof window !== 'undefined') {
    window.print()
  }
}

watch(
  stats,
  (current) => {
    if (!current) return
    setStructuredData('transparency-dataset', {
      '@context': 'https://schema.org',
      '@type': 'Dataset',
      name: `${current.orgName || 'A Dream of Home Rescue'} ${current.year} Shelter Animals Count (SAC) Transparency Report`,
      description: `Verified ${current.year} Shelter Animals Count (SAC) intake/outcome matrix, Asilomar live release rate (${liveReleaseRate.value}%), and Maddie's Fund save rate (${maddiesFundSaveRate.value}%).`,
      url: buildCanonicalUrl('/transparency'),
      isAccessibleForFree: true,
      creator: {
        '@type': 'NGO',
        name: current.orgName || 'A Dream of Home Rescue',
        url: SITE_ORIGIN,
        taxID: current.ein || '42-3096944',
      },
      temporalCoverage: `${current.year}-01-01/${current.year}-12-31`,
      dateModified: current.lastUpdatedAt || new Date().toISOString(),
    })
  },
  { immediate: true },
)

onMounted(() => {
  transparencyStore.fetchTransparency()
})

onUnmounted(() => {
  removeStructuredData('transparency-dataset')
})
</script>

<template>
  <div class="transparency-page">
    <header class="transparency-hero">
      <div class="content-wrapper">
        <p class="hero-eyebrow">Open Shelter Telemetry · Public Accountability</p>
        <h1 class="hero-title">Shelter Transparency &amp; Annual Report</h1>
        <p class="hero-subtitle">
          Certified statistics adhering to Maddie's Fund transparency benchmarks and the Shelter Animals Count (SAC) Core Data Matrix
        </p>

        <div class="hero-controls">
          <div class="year-selector" role="group" aria-label="Select reporting year">
            <span class="year-label">Reporting Year:</span>
            <button
              v-for="yr in availableYears"
              :key="yr"
              type="button"
              class="year-btn"
              :class="{ active: yr === selectedYear }"
              :aria-pressed="yr === selectedYear"
              @click="handleYearSelect(yr)"
            >
              {{ yr }}
            </button>
          </div>
          <p v-if="formattedLastUpdated" class="last-updated-note">
            Live database sync · Updated {{ formattedLastUpdated }}
          </p>
        </div>
      </div>
    </header>

    <main class="content-wrapper main-body">
      <div v-if="isLoading" class="loading-state" aria-live="polite">
        <Spinner />
        <p>Loading certified transparency report for {{ selectedYear }}...</p>
      </div>

      <div v-else-if="error" class="error-state" role="alert">
        <p class="error-msg">{{ error }}</p>
        <button type="button" class="retry-btn" @click="transparencyStore.fetchTransparency(selectedYear)">
          Retry
        </button>
      </div>

      <template v-else-if="stats">
        <!-- Top Metrics KPI Grid -->
        <section class="kpi-grid" aria-label="Key Performance Indicators">
          <article class="kpi-card highlight">
            <span class="kpi-label">Asilomar Live Release Rate</span>
            <div class="kpi-value-row">
              <span class="kpi-value">{{ liveReleaseRate }}%</span>
              <span v-if="isNoKill" class="kpi-badge no-kill">No-Kill Standard</span>
            </div>
            <p class="kpi-caption">Exceeds the 90% national benchmark for no-kill animal welfare</p>
          </article>

          <article class="kpi-card highlight">
            <span class="kpi-label">Maddie's Fund Save Rate</span>
            <div class="kpi-value-row">
              <span class="kpi-value">{{ maddiesFundSaveRate }}%</span>
              <span class="kpi-badge certified">Maddie's Benchmark</span>
            </div>
            <p class="kpi-caption">(Live Intakes - Shelter Euthanasia) / Live Intakes</p>
          </article>

          <article class="kpi-card">
            <span class="kpi-label">Total Lives Saved (All-Time)</span>
            <span class="kpi-value">{{ stats.totalSaved }}</span>
            <p class="kpi-caption">Forever adoptions finalized since inception</p>
          </article>

          <article class="kpi-card">
            <span class="kpi-label">Adoptions in {{ selectedYear }}</span>
            <span class="kpi-value">{{ stats.adoptedThisYear }}</span>
            <p class="kpi-caption">Animals matched into loving adoptive homes</p>
          </article>

          <article class="kpi-card">
            <span class="kpi-label">Available for Adoption</span>
            <span class="kpi-value">{{ stats.currentlyAvailable }}</span>
            <p class="kpi-caption">Pets currently cared for in foster homes awaiting adoption</p>
          </article>

          <article class="kpi-card">
            <span class="kpi-label">Avg Length of Stay</span>
            <span class="kpi-value">{{ formattedAvgLos }}</span>
            <p class="kpi-caption">Average days from shelter intake to adoption in {{ selectedYear }}</p>
          </article>

          <article class="kpi-card">
            <span class="kpi-label">Active Foster Homes</span>
            <span class="kpi-value">{{ stats.activeFosterHomes ?? 0 }}</span>
            <p class="kpi-caption">Approved foster households supporting our home-based network</p>
          </article>

          <article class="kpi-card">
            <span class="kpi-label">Donated Volunteer Care</span>
            <span class="kpi-value">{{ stats.volunteerHoursThisYear }} hrs</span>
            <p class="kpi-caption">Dedicated community hours logged in {{ selectedYear }}</p>
          </article>
        </section>

        <!-- Maddie's Fund & Asilomar Methodology Disclosure -->
        <section class="methodology-card" aria-labelledby="methodology-heading">
          <div class="methodology-badge">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <span id="methodology-heading">Methodology &amp; Maddie's Fund Compliance</span>
          </div>
          <p class="methodology-intro">
            {{ methodology?.compliance || "Certified public shelter statistics conforming to Maddie's Fund Transparency guidelines and Shelter Animals Count (SAC) Core Data Matrix standards" }}
          </p>
          <div class="formula-grid">
            <div class="formula-box">
              <span class="formula-title">Asilomar Live Release Rate:</span>
              <code class="formula-code">{{ methodology?.asilomarFormula || "Live Outcomes / (Total Outcomes - Owner Intended Euthanasia) * 100" }}</code>
            </div>
            <div class="formula-box">
              <span class="formula-title">Maddie's Fund Save Rate:</span>
              <code class="formula-code">{{ methodology?.maddiesFundFormula || "(Total Live Intakes - Shelter Euthanasia) / Total Live Intakes * 100" }}</code>
            </div>
          </div>
        </section>

        <!-- Shelter Animals Count (SAC) Core Data Matrix -->
        <section class="sac-section" aria-labelledby="sac-table-heading">
          <div class="section-header sac-header-row">
            <div>
              <h2 id="sac-table-heading" class="section-title">Shelter Animals Count (SAC) Core Data Matrix</h2>
              <p class="section-subtitle">
                Official standardized telemetry for animal admissions, live releases, and shelter mortality for {{ selectedYear }}
              </p>
            </div>
            <div class="sac-toolbar">
              <div class="cohort-toggle" role="group" aria-label="Age cohort view">
                <button
                  v-for="cohortOpt in ([
                    { key: 'total', label: 'All Ages' },
                    { key: 'adult', label: 'Adult' },
                    { key: 'juvenile', label: 'Juvenile' },
                  ] as const)"
                  :key="cohortOpt.key"
                  type="button"
                  class="cohort-btn"
                  :class="{ active: selectedCohort === cohortOpt.key }"
                  :aria-pressed="selectedCohort === cohortOpt.key"
                  @click="selectedCohort = cohortOpt.key"
                >
                  {{ cohortOpt.label }}
                </button>
              </div>
              <button type="button" class="action-btn" @click="handleDownloadCsv">
                Download SAC CSV
              </button>
              <button type="button" class="action-btn secondary" @click="handlePrintReport">
                Print Report
              </button>
            </div>
          </div>

          <div class="table-container">
            <table class="sac-table">
              <thead>
                <tr>
                  <th scope="col" class="row-header">Reporting Metric</th>
                  <th scope="col">Canine</th>
                  <th scope="col">Feline</th>
                  <th scope="col">Other</th>
                  <th scope="col" class="col-total">Total All Species</th>
                </tr>
              </thead>
              <tbody>
                <template v-for="section in sacSections" :key="section.title">
                  <tr class="group-header">
                    <td colspan="5">{{ section.title }}</td>
                  </tr>
                  <tr v-for="row in section.rows" :key="row.label" :class="row.rowClass">
                    <td class="row-label">{{ row.label }}</td>
                    <td>{{ row.canine }}</td>
                    <td>{{ row.feline }}</td>
                    <td>{{ row.other }}</td>
                    <td class="cell-total">{{ row.total }}</td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Species Breakdown & Monthly Adoptions -->
        <section class="breakdown-grid">
          <article class="breakdown-card">
            <h3>Species Distribution</h3>
            <p class="breakdown-caption">All-time intakes by animal species</p>
            <ul class="species-list">
              <li v-for="sp in stats.speciesBreakdown" :key="sp.species" class="species-item">
                <span class="species-name">{{ sp.species }}</span>
                <span class="species-count">{{ sp.count }}</span>
              </li>
            </ul>
            <p
              v-if="(stats.spayedOrNeuteredCount ?? 0) > 0 || (stats.microchippedCount ?? 0) > 0"
              class="medical-care-summary"
            >
              <strong>Medical Readiness:</strong>
              {{ stats.spayedOrNeuteredCount ?? 0 }} spayed/neutered &bull;
              {{ stats.microchippedCount ?? 0 }} microchipped
            </p>
          </article>

          <article class="breakdown-card">
            <h3>Monthly Adoptions ({{ selectedYear }})</h3>
            <p class="breakdown-caption">Adoptions completed each calendar month</p>
            <div class="monthly-bars">
              <div v-for="m in stats.monthlyAdoptions" :key="m.month" class="month-col">
                <span class="month-count">{{ m.count }}</span>
                <div class="bar-track">
                  <div
                    class="bar-fill"
                    :style="{
                      height: barHeight(m.count)
                    }"
                  ></div>
                </div>
                <span class="month-label">{{ m.month }}</span>
              </div>
            </div>
          </article>
        </section>

        <!-- Verification & Charity Disclosure -->
        <section class="charity-card" aria-label="Nonprofit verification">
          <div class="charity-content">
            <span class="charity-badge">501(c)(3) Nonprofit Public Disclosure</span>
            <h3>{{ stats.orgName || 'A Dream of Home Rescue' }}</h3>
            <p class="charity-meta">
              <strong>Federal Tax ID / EIN:</strong> {{ stats.ein || '42-3096944' }} &bull;
              <strong>Rescue Model:</strong> 100% Foster-Home Network
            </p>
            <p class="charity-text">
              ADOHR publishes animal welfare telemetry directly from its live database, providing transparent accountability to grantmakers, foundation evaluators, and the Southern California community
            </p>
          </div>
        </section>
      </template>
    </main>

    <Footer borderTopColor="white" />
  </div>
</template>

<style scoped src="./Transparency.css"></style>
