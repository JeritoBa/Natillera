import { describe, expect, it } from 'vitest'
import { feesLabel, formatPercent, perHundred, progressMessage, progressState, returnCaption } from '@/features/members/model/shareProgress'

describe('progressState (DASH-17)', () => {
  const today = { year: 2026, month: 5 }
  it('is complete only with 12 paid fees (DASH-17)', () => {
    expect(progressState(12, 2026, today)).toBe('complete')
    expect(progressState(11, 2026, { year: 2027, month: 1 })).toBe('progress')
  })
  it('is upToDate when paid fees equal the started months (DASH-17)', () => {
    expect(progressState(5, 2026, today)).toBe('upToDate')
    expect(progressState(3, 2026, today)).toBe('progress')
  })
  it('is start with no paid fees', () => {
    expect(progressState(0, 2026, today)).toBe('start')
    expect(progressState(0, 2027, today)).toBe('start')
  })
})

describe('share progress formatting (DASH-15/16/17)', () => {
  it('labels the counter', () => expect(feesLabel(4)).toBe('4 de 12 cuotas pagadas'))
  it('formats the backend percent with at most 1 decimal in es-CO', () => {
    expect(formatPercent(12.5)).toBe('12,5 %')
    expect(formatPercent(10)).toBe('10 %')
    expect(formatPercent(1.33)).toBe('1,3 %')
    expect(formatPercent(0)).toBe('0 %')
  })
  it('rounds the pesos per hundred', () => expect(perHundred(34.6)).toBe(35))
  it('builds the return caption for each case', () => {
    expect(returnCaption(null)).toBe('La rentabilidad aparece cuando haya cuotas pagadas.')
    expect(returnCaption(0)).toBe('Las ganancias llegan con las actividades y los intereses de préstamos.')
    expect(returnCaption(0.3)).toBe('Por cada $100 en cuotas se ganó menos de $1')
    expect(returnCaption(35)).toBe('Por cada $100 en cuotas se ganaron $35')
  })
  it('uses the owner congratulation text only when complete and never mentions debts (DASH-17)', () => {
    const complete = progressMessage('complete', 'Ana', 2026)
    expect(complete.title).toBe('¡Lo lograste, Ana!')
    expect(complete.text).toBe('La disciplina con la que ahorras hoy es el cimiento de tu libertad financiera de mañana.')
    for (const state of ['upToDate', 'progress', 'start'] as const) {
      const message = progressMessage(state, 'Ana', 2026)
      expect(message.title).not.toContain('Lo lograste')
      expect(`${message.title} ${message.text}`).not.toMatch(/atrasad|deuda|pendiente/i)
    }
  })
})
