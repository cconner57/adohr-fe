import type {
  ISACCohort,
  ISACReport,
  ISACSpeciesMatrix,
  ITransparencyStats,
} from '@/models/transparency'

export type TSACCohortKey = keyof ISACCohort

export interface ISACDisplayRow {
  label: string
  rowClass?: 'subtotal-row' | 'total-row'
  canine: number
  feline: number
  other: number
  total: number
}

export interface ISACDisplaySection {
  title: string
  rows: ISACDisplayRow[]
}

const cohortCount = (cohort: ISACCohort | undefined, key: TSACCohortKey): number =>
  cohort?.[key] ?? 0

// eslint-disable-next-line no-unused-vars
type TPickCohort = (matrix: ISACSpeciesMatrix) => ISACCohort | undefined

const makeRow = (
  sac: ISACReport | undefined,
  cohort: TSACCohortKey,
  label: string,
  pick: TPickCohort,
  fallbackTotal = 0,
  rowClass?: ISACDisplayRow['rowClass'],
): ISACDisplayRow => ({
  label,
  rowClass,
  canine: sac ? cohortCount(pick(sac.canine), cohort) : 0,
  feline: sac ? cohortCount(pick(sac.feline), cohort) : 0,
  other: sac ? cohortCount(pick(sac.other), cohort) : 0,
  total: sac ? cohortCount(pick(sac.total), cohort) : fallbackTotal,
})

export const buildSacSections = (
  stats: ITransparencyStats | null,
  cohort: TSACCohortKey = 'total',
): ISACDisplaySection[] => {
  const sac = stats?.sacMatrix
  const adoptedFallback = cohort === 'total' ? (stats?.adoptedThisYear ?? 0) : 0
  const endingFallback = cohort === 'total' ? (stats?.currentlyAvailable ?? 0) : 0

  return [
    {
      title: 'A. Beginning Animal Census (Jan 1)',
      rows: [makeRow(sac, cohort, 'Beginning Count', (matrix) => matrix.beginningCount)],
    },
    {
      title: 'B. Live Intakes & Admissions',
      rows: [
        makeRow(sac, cohort, 'Stray / At-Large', (matrix) => matrix.intakes.stray),
        makeRow(
          sac,
          cohort,
          'Relinquished by Owner',
          (matrix) => matrix.intakes.relinquishedByOwner,
        ),
        makeRow(
          sac,
          cohort,
          'Transferred In from Agency',
          (matrix) => matrix.intakes.transferredIn,
        ),
        makeRow(sac, cohort, 'Other Live Intakes', (matrix) => matrix.intakes.otherLiveIntake),
        makeRow(
          sac,
          cohort,
          'Total Live Intakes',
          (matrix) => matrix.intakes.total,
          0,
          'subtotal-row',
        ),
      ],
    },
    {
      title: 'C. Live Outcomes',
      rows: [
        makeRow(sac, cohort, 'Adoptions', (matrix) => matrix.outcomes.adoption, adoptedFallback),
        makeRow(
          sac,
          cohort,
          'Returned to Owner',
          (matrix) => matrix.outcomes.returnedToOwner,
        ),
        makeRow(sac, cohort, 'Transferred Out', (matrix) => matrix.outcomes.transferredOut),
        makeRow(sac, cohort, 'Returned to Field', (matrix) => matrix.outcomes.returnedToField),
        makeRow(
          sac,
          cohort,
          'Other Live Outcomes',
          (matrix) => matrix.outcomes.otherLiveOutcome,
        ),
        makeRow(
          sac,
          cohort,
          'Total Live Outcomes',
          (matrix) => matrix.outcomes.totalLiveOutcomes,
          adoptedFallback,
          'subtotal-row',
        ),
      ],
    },
    {
      title: 'D. Other Outcomes & Euthanasia',
      rows: [
        makeRow(sac, cohort, 'Died in Care', (matrix) => matrix.outcomes.diedInCare),
        makeRow(
          sac,
          cohort,
          'Lost / Missing in Care',
          (matrix) => matrix.outcomes.lostInCare ?? matrix.outcomes.otherOutcomes,
        ),
        makeRow(
          sac,
          cohort,
          'Owner-Intended Euthanasia',
          (matrix) => matrix.outcomes.ownerIntendedEuthanasia,
        ),
        makeRow(
          sac,
          cohort,
          'Shelter Euthanasia',
          (matrix) => matrix.outcomes.shelterEuthanasia,
        ),
        makeRow(
          sac,
          cohort,
          'Total Non-Live Outcomes',
          (matrix) => matrix.outcomes.totalOtherOutcomes,
          0,
          'subtotal-row',
        ),
        makeRow(
          sac,
          cohort,
          'Ending Animal Census (Dec 31)',
          (matrix) => matrix.endingCount,
          endingFallback,
          'total-row',
        ),
      ],
    },
  ]
}

const escapeCsvCell = (value: string | number): string => {
  const raw = String(value)
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  return `"${neutralized.replace(/"/g, '""')}"`
}

export const buildSacCsvRows = (
  stats: ITransparencyStats,
  cohort: TSACCohortKey = 'total',
): string => {
  const header: Array<string | number> = [
    'Section',
    'Reporting Metric',
    'Cohort',
    'Canine',
    'Feline',
    'Other',
    'Total All Species',
  ]

  const rows: Array<Array<string | number>> = [header]
  for (const section of buildSacSections(stats, cohort)) {
    for (const item of section.rows) {
      rows.push([
        section.title,
        item.label,
        cohort,
        item.canine,
        item.feline,
        item.other,
        item.total,
      ])
    }
  }

  return rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n')
}
