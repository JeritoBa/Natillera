import { exportScale } from '@/features/members/model/shareProgress'

// Same stylesheets as the @import lines in src/index.css.
const FONT_STYLESHEETS = [
  'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap',
  'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap',
]

let fontCssPromise: Promise<string | undefined> | undefined

const toDataUrl = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(reader.result as string)
  reader.onerror = () => reject(reader.error)
  reader.readAsDataURL(blob)
})

// Google serves one variable font file for several weights, so the CSS repeats the same URL per weight.
// modern-screenshot de-duplicates by URL and keeps the font data for only one of those @font-face rules
// (randomly), which left the body text (Inter 400) without its font in the image. We build the font CSS
// ourselves (it is used as-is, so the files are embedded here): one rule per file with a weight range,
// latin subset only (Spanish text; adding latin-ext made the fonts fail to apply in the image).
async function buildFontCss(): Promise<string | undefined> {
  try {
    const sheets = await Promise.all(FONT_STYLESHEETS.map(async (url) => {
      const response = await fetch(url)
      if (!response.ok) throw new Error('Font stylesheet unavailable')
      return response.text()
    }))
    const merged = new Map<string, { block: string, weights: number[] }>()
    for (const [, subset, block] of Array.from(sheets.join('\n').matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*{[^}]*})/g))) {
      if (subset !== 'latin') continue
      const weight = /font-weight:\s*(\d+)/.exec(block)
      if (!weight) continue
      const key = block.replace(/font-weight:\s*\d+;?/, '')
      const entry = merged.get(key)
      if (entry) entry.weights.push(Number(weight[1]))
      else merged.set(key, { block, weights: [Number(weight[1])] })
    }
    if (merged.size === 0) return undefined
    const rules = await Promise.all([...merged.values()].map(async ({ block, weights }) => {
      const fileUrl = /url\(([^)]+)\)/.exec(block)?.[1].replace(/['"]/g, '')
      if (!fileUrl) throw new Error('Font file missing')
      const response = await fetch(fileUrl)
      if (!response.ok) throw new Error('Font file unavailable')
      const data = await toDataUrl(new Blob([await response.arrayBuffer()], { type: 'font/woff2' }))
      return block
        .replace(/font-weight:\s*\d+/, `font-weight: ${Math.min(...weights)} ${Math.max(...weights)}`)
        .replace(/url\([^)]+\)/, `url("${data}")`)
    }))
    return rules.join('\n')
  } catch {
    return undefined // fall back to the page's own @font-face rules
  }
}

// Renders a DOM node to a PNG and downloads it. modern-screenshot is loaded lazily (separate chunk).
export async function downloadNodeAsPng(node: HTMLElement, fileName: string): Promise<void> {
  await document.fonts.ready
  fontCssPromise ??= buildFontCss()
  const [{ domToBlob }, cssText] = await Promise.all([import('modern-screenshot'), fontCssPromise])
  const blob = await domToBlob(node, {
    type: 'image/png',
    scale: exportScale(node.getBoundingClientRect().width),
    backgroundColor: '#ffffff',
    style: { animation: 'none', opacity: '1', transform: 'none', boxShadow: 'none', borderRadius: '0', margin: '0' },
    font: { preferredFormat: 'woff2', ...(cssText ? { cssText } : {}) },
    timeout: 15000,
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
