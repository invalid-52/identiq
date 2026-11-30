/**
 * Color manipulation, WCAG 2.2 contrast calculation, and palette interpolation.
 */

export interface RgbColor {
  r: number
  g: number
  b: number
}

export function normalizeHex(hex: string): string {
  const clean = hex.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return (
      '#' +
      clean
        .split('')
        .map((c) => c + c)
        .join('')
        .toLowerCase()
    )
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return '#' + clean.toLowerCase()
  }
  return '#8b7cff'
}

export function hexToRgb(hex: string): RgbColor {
  const norm = normalizeHex(hex).slice(1)
  return {
    r: parseInt(norm.slice(0, 2), 16),
    g: parseInt(norm.slice(2, 4), 16),
    b: parseInt(norm.slice(4, 6), 16),
  }
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)))
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  )
}

export function interpolateHex(hexA: string, hexB: string, ratioA: number): string {
  const t = Math.max(0, Math.min(1, 1 - ratioA))
  const a = hexToRgb(hexA)
  const b = hexToRgb(hexB)
  return rgbToHex({
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  })
}

export function blendPalettes(
  paletteA: [string, string, string, string],
  paletteB: [string, string, string, string],
  ratioA01: number,
): [string, string, string, string] {
  return [
    interpolateHex(paletteA[0], paletteB[0], ratioA01),
    interpolateHex(paletteA[1], paletteB[1], ratioA01),
    interpolateHex(paletteA[2], paletteB[2], ratioA01),
    interpolateHex(paletteA[3], paletteB[3], ratioA01),
  ]
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex)
  const channel = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA)
  const lumB = relativeLuminance(hexB)
  const brightest = Math.max(lumA, lumB)
  const darkest = Math.min(lumA, lumB)
  return (brightest + 0.05) / (darkest + 0.05)
}

export function readableTextOn(bgHex: string): string {
  const darkText = '#08090e'
  const lightText = '#f5f4ff'
  return contrastRatio(bgHex, lightText) >= contrastRatio(bgHex, darkText)
    ? lightText
    : darkText
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex)
  const a = Math.max(0, Math.min(1, alpha))
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`
}
