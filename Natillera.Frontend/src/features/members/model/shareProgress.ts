import { startedMonths, type YearMonth } from '@/features/monthlyPayments/model/feeLedger'

// DASH-17 (spec 030): the share-progress card never mentions debts; the congratulation needs all 12 fees Paid.
export const FEES_IN_PERIOD = 12
export type ProgressState = 'complete' | 'upToDate' | 'progress' | 'start'

export function progressState(paidFeesCount: number, year: number, today: YearMonth): ProgressState {
  if (paidFeesCount >= FEES_IN_PERIOD) return 'complete'
  const started = startedMonths(year, today)
  if (paidFeesCount > 0 && paidFeesCount === started) return 'upToDate'
  return paidFeesCount > 0 ? 'progress' : 'start'
}

export const feesLabel = (paidFeesCount: number) => `${paidFeesCount} de ${FEES_IN_PERIOD} cuotas pagadas`

// The percent comes from the backend (DASH-16); it is only formatted here.
export const formatPercent = (percent: number) =>
  `${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 }).format(percent)} %`

export const perHundred = (percent: number) => Math.round(percent)

export function returnCaption(percent: number | null): string {
  if (percent === null) return 'La rentabilidad aparece cuando haya cuotas pagadas.'
  if (percent === 0) return 'Las ganancias llegan con las actividades y los intereses de préstamos.'
  const pesos = perHundred(percent)
  return pesos === 0 ? 'Por cada $100 en cuotas se ganó menos de $1' : `Por cada $100 en cuotas se ganaron $${pesos}`
}

export interface ProgressMessage { title: string, text: string }

export function progressMessage(state: ProgressState, firstName: string, year: number): ProgressMessage {
  switch (state) {
    case 'complete': return { title: `¡Lo lograste, ${firstName}!`, text: 'La disciplina con la que ahorras hoy es el cimiento de tu libertad financiera de mañana.' }
    case 'upToDate': return { title: `${firstName} va al día con sus cuotas`, text: 'Cada cuota suma. ¡Así crece el ahorro de la familia!' }
    case 'progress': return { title: 'Cada cuota cuenta', text: 'Paso a paso, el ahorro crece. ¡A seguir sumando!' }
    case 'start': return { title: `El ahorro de ${year} empieza con la primera cuota`, text: 'Cada mes es una nueva oportunidad para sumar.' }
  }
}

export const EXPORT_WIDTH_PX = 1200

// Scale so the exported PNG is about 1200 px wide, kept between 2x and 4x.
export function exportScale(renderedWidth: number): number {
  if (!Number.isFinite(renderedWidth) || renderedWidth <= 0) return 3
  return Math.min(4, Math.max(2, EXPORT_WIDTH_PX / renderedWidth))
}

// Keeps the name as shown on the card; only strips characters invalid in file names.
export function shareImageFileName(fullName: string): string {
  const clean = fullName
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f/\\:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return `${clean || 'Miembro'} - Resumen Natillera.png`
}
