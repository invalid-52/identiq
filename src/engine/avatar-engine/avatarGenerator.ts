import type { AvatarConfig } from '../../types/identity'
import { createSeededRng } from '../seeded-random/prng'
import { hexWithAlpha, readableTextOn } from '../palette-engine/color'

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Generates deterministic standalone SVG markup for any AvatarConfig.
 * Visually aligned with the IDENTIQ visual source kit while supporting
 * 9 procedural styles, custom colors, framing, density, initials, and transparent export.
 */
export function buildAvatarSvgMarkup(config: AvatarConfig, size = 320): string {
  const rng = createSeededRng(`${config.seed}:${config.style}:${config.density}`)
  const idSuffix = Math.abs(
    config.seed.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7),
  ).toString(36)

  const gradId = `av_grad_${idSuffix}`
  const haloId = `av_halo_${idSuffix}`
  const bgGradId = `av_bg_${idSuffix}`
  const clipId = `av_clip_${idSuffix}`

  const angleRad = (config.gradientAngle * Math.PI) / 180
  const x2 = (0.5 + 0.5 * Math.cos(angleRad)).toFixed(2)
  const y2 = (0.5 + 0.5 * Math.sin(angleRad)).toFixed(2)

  const cx = 160
  const cy = 160

  let bgRect = ''
  if (config.bgMode === 'dark') {
    bgRect = `<rect width="320" height="320" fill="${escapeXml(config.bgColor)}" />`
  } else if (config.bgMode === 'tinted') {
    bgRect = `<rect width="320" height="320" fill="${escapeXml(config.bgColor)}" /><circle cx="160" cy="160" r="158" fill="url(#${haloId})" />`
  } else if (config.bgMode === 'gradient') {
    bgRect = `<rect width="320" height="320" fill="url(#${bgGradId})" />`
  }

  let clipShape = `<rect width="320" height="320" rx="44" />`
  if (config.frame === 'circle') {
    clipShape = `<circle cx="160" cy="160" r="156" />`
  } else if (config.frame === 'squircle') {
    clipShape = `<rect x="6" y="6" width="308" height="308" rx="84" />`
  } else if (config.frame === 'diamond') {
    clipShape = `<path d="M160 10 L310 160 L160 310 L10 160 Z" />`
  }

  const shapes: string[] = []
  const count = Math.max(3, Math.min(14, config.density))

  // Outer dotted ring from IDENTIQ visual kit avatars
  shapes.push(
    `<circle cx="${cx}" cy="${cy}" r="122" fill="none" stroke="${escapeXml(config.primaryColor)}" opacity="0.24" stroke-dasharray="2 8" />`,
  )

  switch (config.style) {
    case 'orbital': {
      for (let i = 0; i < count; i++) {
        const deg = ((360 / count) * i + rng() * 12).toFixed(1)
        const ry = 22 + Math.round(rng() * 14)
        shapes.push(
          `<ellipse cx="${cx}" cy="${cy}" rx="88" ry="${ry}" transform="rotate(${deg} ${cx} ${cy})" fill="none" stroke="url(#${gradId})" stroke-width="2.3" opacity="0.72" />`,
        )
      }
      shapes.push(
        `<path d="M160 104 L216 160 L160 216 L104 160 Z" fill="${escapeXml(config.bgMode === 'transparent' ? 'none' : config.bgColor)}" stroke="url(#${gradId})" stroke-width="2.2" />`,
        `<circle cx="${cx}" cy="${cy}" r="11" fill="url(#${gradId})" />`,
      )
      break
    }
    case 'cyber-rings': {
      for (let i = 0; i < count; i++) {
        const deg = ((180 / count) * i).toFixed(1)
        const rx = 74 + (i % 3) * 6
        const ry = 34 + (i % 2) * 8
        shapes.push(
          `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${deg} ${cx} ${cy})" fill="none" stroke="url(#${gradId})" stroke-width="2.2" opacity="0.68" />`,
        )
      }
      shapes.push(
        `<circle cx="${cx}" cy="${cy}" r="40" fill="${escapeXml(config.bgMode === 'transparent' ? 'none' : config.bgColor)}" stroke="url(#${gradId})" stroke-width="2.2" />`,
        `<circle cx="${cx}" cy="${cy}" r="11" fill="url(#${gradId})" />`,
      )
      break
    }
    case 'botanical': {
      for (let i = 0; i < count; i++) {
        const deg = ((360 / count) * i).toFixed(2)
        shapes.push(
          `<ellipse cx="${cx}" cy="${cy}" rx="86" ry="28" transform="rotate(${deg} ${cx} ${cy})" fill="${hexWithAlpha(config.primaryColor, 0.04)}" stroke="url(#${gradId})" stroke-width="2.1" opacity="0.75" />`,
        )
      }
      shapes.push(
        `<circle cx="${cx}" cy="${cy}" r="36" fill="${escapeXml(config.bgMode === 'transparent' ? 'none' : config.bgColor)}" stroke="url(#${gradId})" stroke-width="2" />`,
        `<circle cx="${cx}" cy="${cy}" r="10" fill="url(#${gradId})" />`,
      )
      break
    }
    case 'constellation': {
      const nodes: [number, number][] = []
      const nodeCount = Math.max(5, Math.min(12, count + 2))
      for (let i = 0; i < nodeCount; i++) {
        const a = (i / nodeCount) * Math.PI * 2 + rng() * 0.45
        const r = 42 + rng() * 68
        nodes.push([
          Math.round(cx + Math.cos(a) * r),
          Math.round(cy + Math.sin(a) * r),
        ])
      }
      for (let i = 0; i < nodes.length; i++) {
        const [xA, yA] = nodes[i]
        const [xB, yB] = nodes[(i + 1) % nodes.length]
        const [xC, yC] = nodes[(i + 2) % nodes.length]
        shapes.push(
          `<line x1="${xA}" y1="${yA}" x2="${xB}" y2="${yB}" stroke="url(#${gradId})" stroke-width="1.6" opacity="0.6" />`,
          `<line x1="${xA}" y1="${yA}" x2="${xC}" y2="${yC}" stroke="${escapeXml(config.secondaryColor)}" stroke-width="1" opacity="0.28" />`,
        )
      }
      nodes.forEach(([nx, ny], idx) => {
        const r = idx % 3 === 0 ? 5.5 : 3.2
        shapes.push(
          `<circle cx="${nx}" cy="${ny}" r="${r}" fill="${idx % 2 === 0 ? escapeXml(config.primaryColor) : escapeXml(config.secondaryColor)}" />`,
        )
      })
      shapes.push(`<circle cx="${cx}" cy="${cy}" r="7" fill="url(#${gradId})" />`)
      break
    }
    case 'monogram': {
      shapes.push(
        `<path d="M160 54 L266 160 L160 266 L54 160 Z" fill="none" stroke="url(#${gradId})" stroke-width="2.5" />`,
        `<path d="M160 76 L244 160 L160 244 L76 160 Z" fill="none" stroke="url(#${gradId})" stroke-width="1.5" opacity="0.55" />`,
        `<circle cx="${cx}" cy="${cy}" r="54" fill="${hexWithAlpha(config.primaryColor, 0.08)}" stroke="url(#${gradId})" stroke-width="2" />`,
      )
      break
    }
    case 'harmonic': {
      const rings = Math.max(4, Math.min(9, Math.round(count * 0.7)))
      for (let r = 0; r < rings; r++) {
        const baseR = 34 + r * 11
        const pts: string[] = []
        const lobes = 4 + (r % 3)
        const phase = rng() * Math.PI * 2
        for (let step = 0; step <= 72; step++) {
          const theta = (step / 72) * Math.PI * 2
          const rad = baseR + Math.sin(theta * lobes + phase) * (6 + r * 1.4)
          pts.push(
            `${(cx + Math.cos(theta) * rad).toFixed(1)},${(cy + Math.sin(theta) * rad).toFixed(1)}`,
          )
        }
        shapes.push(
          `<polygon points="${pts.join(' ')}" fill="none" stroke="url(#${gradId})" stroke-width="1.6" opacity="${(0.32 + (r / rings) * 0.52).toFixed(2)}" />`,
        )
      }
      shapes.push(`<circle cx="${cx}" cy="${cy}" r="9" fill="url(#${gradId})" />`)
      break
    }
    case 'pixel': {
      const grid = 7
      const cell = 24
      const start = cx - (grid * cell) / 2
      for (let row = 0; row < grid; row++) {
        for (let col = 0; col <= Math.floor(grid / 2); col++) {
          const on = rng() > 0.42
          if (!on) continue
          const color = rng() > 0.45 ? config.primaryColor : config.secondaryColor
          const xL = start + col * cell
          const xR = start + (grid - 1 - col) * cell
          const y = start + row * cell
          shapes.push(
            `<rect x="${xL}" y="${y}" width="${cell - 3}" height="${cell - 3}" rx="4" fill="${escapeXml(color)}" opacity="0.9" />`,
          )
          if (xL !== xR) {
            shapes.push(
              `<rect x="${xR}" y="${y}" width="${cell - 3}" height="${cell - 3}" rx="4" fill="${escapeXml(color)}" opacity="0.9" />`,
            )
          }
        }
      }
      break
    }
    case 'organic': {
      const blobs = Math.max(3, Math.min(7, Math.floor(count / 2) + 2))
      for (let b = 0; b < blobs; b++) {
        const rBase = 96 - b * 12
        const pts: [number, number][] = []
        const verts = 8
        for (let v = 0; v < verts; v++) {
          const a = (v / verts) * Math.PI * 2
          const rad = rBase * (0.78 + rng() * 0.34)
          pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad])
        }
        const d =
          pts
            .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
            .join(' ') + ' Z'
        shapes.push(
          `<path d="${d}" fill="${hexWithAlpha(b % 2 === 0 ? config.primaryColor : config.secondaryColor, 0.14)}" stroke="url(#${gradId})" stroke-width="1.8" opacity="0.82" />`,
        )
      }
      shapes.push(`<circle cx="${cx}" cy="${cy}" r="10" fill="url(#${gradId})" />`)
      break
    }
    case 'minimal-line':
    default: {
      shapes.push(
        `<circle cx="${cx}" cy="${cy}" r="94" fill="none" stroke="url(#${gradId})" stroke-width="1.8" />`,
        `<circle cx="${cx}" cy="${cy}" r="62" fill="none" stroke="${escapeXml(config.secondaryColor)}" stroke-width="1.4" opacity="0.65" />`,
        `<line x1="66" y1="160" x2="254" y2="160" stroke="url(#${gradId})" stroke-width="1.4" opacity="0.5" />`,
        `<line x1="160" y1="66" x2="160" y2="254" stroke="url(#${gradId})" stroke-width="1.4" opacity="0.5" />`,
        `<path d="M160 116 L204 160 L160 204 L116 160 Z" fill="none" stroke="url(#${gradId})" stroke-width="2" />`,
        `<circle cx="${cx}" cy="${cy}" r="7" fill="url(#${gradId})" />`,
      )
      break
    }
  }

  const trimmedInitials = config.initials.trim().slice(0, 3).toUpperCase()
  const initialsMarkup = trimmedInitials
    ? `<text x="160" y="169" text-anchor="middle" font-family="Space Grotesk, Inter, sans-serif" font-size="${
        config.style === 'monogram' ? '34' : '22'
      }" font-weight="700" letter-spacing="3" fill="${escapeXml(
        config.bgMode === 'transparent' ? config.primaryColor : readableTextOn(config.bgColor),
      )}">${escapeXml(trimmedInitials)}</text>`
    : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 320 320" role="img" aria-label="Procedural identity avatar">
  <defs>
    <linearGradient id="${gradId}" x1="0" y1="0" x2="${x2}" y2="${y2}">
      <stop offset="0%" stop-color="${escapeXml(config.primaryColor)}" />
      <stop offset="100%" stop-color="${escapeXml(config.secondaryColor)}" />
    </linearGradient>
    <radialGradient id="${haloId}">
      <stop offset="0%" stop-color="${escapeXml(config.primaryColor)}" stop-opacity="0.34" />
      <stop offset="100%" stop-color="${escapeXml(config.bgColor)}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="${bgGradId}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${escapeXml(config.bgColor)}" />
      <stop offset="100%" stop-color="${escapeXml(config.primaryColor)}" stop-opacity="0.32" />
    </linearGradient>
    <clipPath id="${clipId}">
      ${clipShape}
    </clipPath>
  </defs>
  <g clip-path="url(#${clipId})">
    ${bgRect}
    ${config.artwork?.length ? config.artwork.map(layer => {
      const fills: Record<string, string> = { primary: config.primaryColor, secondary: config.secondaryColor, gradient: `url(#${gradId})` }
      const fill = Object.hasOwn(fills, layer.fill) ? fills[layer.fill] : /^#[0-9a-f]{6}$/i.test(layer.fill) ? layer.fill : config.primaryColor
      return `<path data-avatar-layer="" d="${escapeXml(layer.d)}" fill="${escapeXml(fill)}" />`
    }).join('\n    ') : shapes.join('\n    ')}
    ${initialsMarkup}
  </g>
</svg>`
}
