import { useEffect, useRef, useState } from 'react'
import { yearMonthOf } from '@/features/monthlyPayments/model/feeLedger'
import { feesLabel, formatPercent, progressMessage, progressState, returnCaption, shareImageFileName } from '@/features/members/model/shareProgress'
import { formatCurrency } from '@/shared/lib/formatters'
import { downloadNodeAsPng } from '@/shared/lib/downloadNodeImage'
import { Icon } from '@/shared/ui/Icon'
import { Modal } from '@/shared/ui/Modal'

interface ShareProgressModalProps {
  fullName: string
  firstName: string
  year: number
  total: number
  savings: number
  activityEarnings: number
  performanceEarnings: number
  paidFeesCount: number
  returnPercent: number | null
  isDemo: boolean
  onClose: () => void
}

const money = (value: number) => `${value < 0 ? '−' : ''}${formatCurrency(value)}`
type DownloadState = 'idle' | 'generating' | 'done' | 'error'
const hintCopy: Record<Exclude<DownloadState, 'error'>, string> = {
  idle: 'Descárgala o toma una captura de pantalla para compartirla.',
  generating: 'Preparando la imagen…',
  done: 'Imagen descargada. Búscala en tus descargas.',
}
const focusClass = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
const buttonClass = 'flex-1 min-h-10 rounded-full text-sm font-medium inline-flex items-center justify-center gap-1.5'
const rowClass = 'flex justify-between gap-3 border-t border-[#eef4f0] pt-2'

// DASH-15/16/17 (spec 030): a chromeless card meant to be screenshotted. No email, phone, debts or pending items.
export function ShareProgressModal({ fullName, firstName, year, total, savings, activityEarnings, performanceEarnings, paidFeesCount, returnPercent, isDemo, onClose }: ShareProgressModalProps) {
  const state = progressState(paidFeesCount, year, yearMonthOf(new Date()))
  const message = progressMessage(state, firstName, year)
  const complete = state === 'complete'
  const cardRef = useRef<HTMLElement>(null)
  const mounted = useRef(true)
  const [download, setDownload] = useState<DownloadState>('idle')
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  const generating = download === 'generating'

  async function handleDownload() {
    if (generating || !cardRef.current) return
    setDownload('generating')
    try {
      await downloadNodeAsPng(cardRef.current, shareImageFileName(fullName))
      if (mounted.current) setDownload('done')
    } catch {
      if (mounted.current) setDownload('error')
    }
  }

  const today = new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <Modal variant="bare" title={`Progreso de ahorro de ${fullName}`} onClose={onClose}>
      <article ref={cardRef} className="rounded-2xl overflow-hidden bg-white shadow-xl fade-up">
        <div className="px-5 pt-4 pb-5" style={{ background: '#0c5c38' }}>
          <div className="flex items-center justify-between gap-3">
            <img src="/logo-gallego-nanclares-invertido.png" alt="Gallego Nanclares" className="h-7 w-auto" />
            <span className="mono text-xs text-white rounded-full border border-white/30 px-2.5 py-0.5">Ahorro {year}</span>
          </div>
          <p className="mt-4 text-lg font-semibold text-white line-clamp-2 break-words" style={{ fontFamily: 'Outfit, sans-serif' }}>{fullName}</p>
          {isDemo && <span className="badge-pending mt-1.5 inline-block">Datos ficticios de ejemplo</span>}
          <p className="mt-3 text-sm text-[#cfe8da]">Ahorro total</p>
          <p className="mono text-4xl sm:text-5xl font-bold text-white leading-none break-words mt-1">{money(total)}</p>
          <p className="text-xs text-[#cfe8da] mt-1.5">Cuotas más lo que ha ganado</p>
        </div>
        <div className="px-5 py-4">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt>
                <span className="text-[#0c1a12]">Cuotas mensuales</span>
                <span className="flex items-center gap-1 text-xs text-[#4e7460]">{complete && <Icon.Check />}{feesLabel(paidFeesCount)}</span>
              </dt>
              <dd className="mono text-[#0c1a12]">{money(savings)}</dd>
            </div>
            <div className={rowClass}><dt className="text-[#0c1a12]">Ganancia en actividades</dt><dd className="mono text-[#0a6635]">{money(activityEarnings)}</dd></div>
            <div className={rowClass}><dt className="text-[#0c1a12]">Rendimientos de préstamos</dt><dd className="mono text-[#0a6635]">{money(performanceEarnings)}</dd></div>
          </dl>
          <div className="rounded-lg bg-[#eef4f0] px-3 py-2.5 mt-3">
            {returnPercent === null
              ? <p className="text-xs text-[#4e7460]">{returnCaption(null)}</p>
              : <>
                <div className="flex justify-between items-center gap-3">
                  <span className="text-sm text-[#0c1a12] font-medium">Rentabilidad {year}</span>
                  <span className="mono text-2xl font-bold text-[#0a6635]">{formatPercent(returnPercent)}</span>
                </div>
                <p className="text-xs text-[#4e7460]">{returnCaption(returnPercent)}</p>
              </>}
          </div>
          <div className={`rounded-lg px-3 py-2.5 mt-3 border ${complete ? 'bg-[#dcf5e8] border-[#b8e2c8]' : 'bg-[#f8fbf8] border-[#d6e8dc]'}`}>
            <p className={`text-sm font-semibold flex items-center gap-1.5 ${complete ? 'text-[#0a6635]' : 'text-[#0c1a12]'}`}>
              {complete && <span className="inline-flex items-center justify-center w-5 h-5 shrink-0 rounded-full border border-[#0a6635]"><Icon.Check /></span>}
              {message.title}
            </p>
            <p className={`text-xs ${complete ? 'text-[#0a6635]' : 'text-[#4e7460]'}`}>{message.text}</p>
          </div>
          <p className="text-[11px] text-[#4e7460] text-center mt-3">Natillera Gallego Nanclares · {today}</p>
        </div>
      </article>
      <div className="mt-3">
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className={`${buttonClass} border border-white/60 text-white bg-transparent hover:bg-white/10 ${focusClass}`}>
            <Icon.X /> Cerrar
          </button>
          <button
            type="button"
            onClick={handleDownload}
            aria-disabled={generating || undefined}
            aria-busy={generating || undefined}
            className={`${buttonClass} bg-white text-[#0c5c38] hover:bg-[#eef4f0] ${focusClass} ${generating ? 'opacity-70 cursor-wait' : ''}`}
          >
            {generating
              ? <><span className="w-3.5 h-3.5 border-2 border-[#0c5c38]/30 border-t-[#0c5c38] rounded-full animate-spin" /> Generando…</>
              : <><Icon.Download /> Descargar imagen</>}
          </button>
        </div>
        <p aria-live="polite" className="mt-2 text-[11px] leading-4 text-center text-white">{download === 'error' ? '' : hintCopy[download]}</p>
        {download === 'error' && <p role="alert" className="mt-2 text-[11px] leading-4 text-center text-white">No se pudo generar la imagen. Intenta de nuevo o toma una captura de pantalla.</p>}
      </div>
    </Modal>
  )
}
