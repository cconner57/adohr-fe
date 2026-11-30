import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { API_ENDPOINTS } from '@/constants/api'
import type { ITransparencyStats } from '@/models/transparency'

const MIN_REPORTING_YEAR = 2026

export const useTransparencyStore = defineStore('transparency', () => {
  const stats = ref<ITransparencyStats | null>(null)
  const selectedYear = ref<number>(Math.max(MIN_REPORTING_YEAR, new Date().getFullYear()))
  const isLoading = ref<boolean>(false)
  const error = ref<string | null>(null)

  const availableYears = computed(() => {
    const current = Math.max(MIN_REPORTING_YEAR, new Date().getFullYear())
    const fromStats = (stats.value?.availableYears ?? []).filter((y) => y >= MIN_REPORTING_YEAR)
    if (fromStats.length > 0) {
      return fromStats
    }
    const years: number[] = []
    for (let yr = current; yr >= MIN_REPORTING_YEAR; yr -= 1) {
      years.push(yr)
    }
    return years
  })

  const liveReleaseRate = computed(() => {
    if (stats.value?.liveReleaseRate !== undefined) {
      return stats.value.liveReleaseRate
    }
    return stats.value?.saveRate ?? 0
  })

  const isNoKill = computed(() => {
    return liveReleaseRate.value >= 90.0
  })

  const maddiesFundSaveRate = computed(() => {
    if (stats.value?.maddiesFundSaveRate !== undefined) {
      return stats.value.maddiesFundSaveRate
    }
    return liveReleaseRate.value
  })

  const fetchTransparency = async (year?: number) => {
    isLoading.value = true
    error.value = null
    const targetYear = year ?? selectedYear.value

    try {
      const url = API_ENDPOINTS.TRANSPARENCY_PUBLIC(targetYear)
      const res = await fetch(url)
      if (!res.ok) {
        throw new Error(`Failed to load transparency report (HTTP ${res.status})`)
      }
      const rawPayload: { data?: ITransparencyStats } & Partial<ITransparencyStats> =
        await res.json()
      const data = (rawPayload.data ?? rawPayload) as ITransparencyStats
      stats.value = data
      selectedYear.value = data.year || targetYear
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unable to load transparency data'
    } finally {
      isLoading.value = false
    }
  }

  return {
    stats,
    selectedYear,
    isLoading,
    error,
    availableYears,
    liveReleaseRate,
    isNoKill,
    maddiesFundSaveRate,
    fetchTransparency,
  }
})
