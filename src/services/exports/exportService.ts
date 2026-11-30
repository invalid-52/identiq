import type { AvatarConfig, ExportPreset, Persona } from '../../types/identity'
import { buildAvatarSvgMarkup } from '../../engine/avatar-engine/avatarGenerator'
import { readableTextOn } from '../../engine/palette-engine/color'

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function wrapTextLines(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let current = ''
  for (const w of words) {
    if ((current + ' ' + w).trim().length <= maxChars) {
      current = (current + ' ' + w).trim()
    } else {
      if (current) lines.push(current)
      current = w
    }
  }
  if (current) lines.push(current)
  return lines.slice(0, 4)
}

export function buildIdentityCardSvg(
  persona: Persona,
  preset: ExportPreset = 'landscape-showcase',
  includeBranding = true,
): string {
  const dims =
    preset === 'square-card'
      ? { w: 1080, h: 1080 }
      : preset === 'portrait-story'
        ? { w: 1080, h: 1920 }
        : { w: 1200, h: 740 }

  const [c0, c1, c2, c3] = persona.palette
  const bgText = readableTextOn(c0)
  const avatarMarkup = buildAvatarSvgMarkup(persona.avatar, 160)
  const avatarInner = avatarMarkup
    .replace(/^<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')

  const bioLines = wrapTextLines(persona.bio, preset === 'portrait-story' ? 38 : 48)
  const isPortrait = preset === 'portrait-story'
  const isSquare = preset === 'square-card'

  const pad = isPortrait ? 86 : 72
  const avatarScale = isPortrait ? 0.65 : isSquare ? 0.56 : 0.44
  const avatarX = isPortrait ? dims.w / 2 - 160 * avatarScale : dims.w - pad - 320 * avatarScale
  const avatarY = isPortrait ? 210 : 108

  const contentStartY = isPortrait ? 520 : isSquare ? 245 : 176
  const swatchSize = isPortrait ? 86 : 62
  const swatchY = isPortrait ? dims.h - 440 : dims.h - 196
  const traitsY = swatchY - 68

  const brandBlock = includeBranding
    ? `<g transform="translate(${pad} ${pad - 12}) scale(0.32)">
        <g fill="none" stroke="url(#idq_foil)" stroke-width="4" stroke-linejoin="round">
          <path d="M64 8 120 64 64 120 8 64Z"/>
          <path d="M64 23 105 64 64 105 23 64Z" opacity="0.65"/>
          <path d="M64 39 89 64 64 89 39 64Z"/>
        </g>
        <circle cx="64" cy="64" r="6" fill="#e8e0ff"/>
      </g>
      <text x="${pad + 54}" y="${pad + 16}" fill="${bgText}" font-family="Space Grotesk, Inter, sans-serif" font-size="22" font-weight="600" letter-spacing="5">IDENTIQ</text>`
    : ''

  const footerBlock = `<line x1="${pad}" y1="${dims.h - 96}" x2="${dims.w - pad}" y2="${dims.h - 96}" stroke="${escapeXml(c2)}" stroke-opacity="0.28" />
    <text x="${pad}" y="${dims.h - 52}" fill="${escapeXml(c3)}" font-family="JetBrains Mono, monospace" font-size="18">SEED / ${escapeXml(persona.seed)}</text>
    ${
      includeBranding
        ? `<text x="${dims.w - pad}" y="${dims.h - 52}" text-anchor="end" fill="${escapeXml(c2)}" font-family="Space Grotesk, sans-serif" font-size="18" letter-spacing="3">Crafted by RHLIVERSE</text>`
        : ''
    }`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${dims.w}" height="${dims.h}" viewBox="0 0 ${dims.w} ${dims.h}">
  <defs>
    <linearGradient id="idq_foil" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${escapeXml(c3)}"/>
      <stop offset="50%" stop-color="${escapeXml(c2)}"/>
      <stop offset="100%" stop-color="${escapeXml(c1)}"/>
    </linearGradient>
    <linearGradient id="idq_card" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${escapeXml(c0)}"/>
      <stop offset="55%" stop-color="#0d0e18"/>
      <stop offset="100%" stop-color="${escapeXml(c1)}"/>
    </linearGradient>
    <radialGradient id="idq_glow" cx="25%" cy="15%" r="75%">
      <stop offset="0%" stop-color="${escapeXml(c2)}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${escapeXml(c0)}" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect width="${dims.w}" height="${dims.h}" rx="36" fill="url(#idq_card)"/>
  <rect width="${dims.w}" height="${dims.h}" rx="36" fill="url(#idq_glow)"/>
  <rect x="2" y="2" width="${dims.w - 4}" height="${dims.h - 4}" rx="34" fill="none" stroke="url(#idq_foil)" stroke-width="2" opacity="0.7"/>

  <g opacity="0.16" fill="none" stroke="${escapeXml(c2)}">
    <ellipse cx="${dims.w - 140}" cy="${dims.h * 0.45}" rx="180" ry="70" transform="rotate(-28 ${dims.w - 140} ${dims.h * 0.45})"/>
    <ellipse cx="${dims.w - 140}" cy="${dims.h * 0.45}" rx="230" ry="92" transform="rotate(-28 ${dims.w - 140} ${dims.h * 0.45})"/>
    <ellipse cx="${dims.w - 140}" cy="${dims.h * 0.45}" rx="280" ry="114" transform="rotate(-28 ${dims.w - 140} ${dims.h * 0.45})"/>
  </g>

  ${brandBlock}

  <g transform="translate(${avatarX} ${avatarY}) scale(${avatarScale})">
    ${avatarInner}
  </g>

  <text x="${pad}" y="${contentStartY}" fill="${escapeXml(c2)}" font-family="Space Grotesk, sans-serif" font-size="18" font-weight="600" letter-spacing="4">${escapeXml(persona.aestheticLabel.toUpperCase())} · ${escapeXml(persona.archetype.toUpperCase())}</text>
  <text x="${pad}" y="${contentStartY + 72}" fill="${bgText}" font-family="Space Grotesk, sans-serif" font-size="${isPortrait ? 68 : 60}" font-weight="700">${escapeXml(persona.displayName)}</text>
  <text x="${pad}" y="${contentStartY + 116}" fill="${escapeXml(c3)}" font-family="JetBrains Mono, monospace" font-size="26">@${escapeXml(persona.username)}</text>

  ${bioLines
    .map(
      (line, idx) =>
        `<text x="${pad}" y="${contentStartY + 184 + idx * 36}" fill="${bgText}" opacity="0.88" font-family="Inter, sans-serif" font-size="24">${escapeXml(line)}</text>`,
    )
    .join('\n  ')}

  <text x="${pad}" y="${traitsY}" fill="${escapeXml(c3)}" font-family="JetBrains Mono, monospace" font-size="18">${escapeXml(persona.traits.map((t) => `#${t}`).join('   '))}</text>
  <text x="${pad}" y="${traitsY + 34}" fill="${bgText}" opacity="0.72" font-style="italic" font-family="Inter, sans-serif" font-size="20">"${escapeXml(persona.signature)}"</text>

  ${persona.palette
    .map(
      (hex, i) =>
        `<g transform="translate(${pad + i * (swatchSize + 18)} ${swatchY})">
          <rect width="${swatchSize}" height="${swatchSize}" rx="12" fill="${escapeXml(hex)}" stroke="#ffffff" stroke-opacity="0.2"/>
          <text x="0" y="${swatchSize + 24}" fill="${bgText}" opacity="0.72" font-family="JetBrains Mono, monospace" font-size="14">${escapeXml(hex.toUpperCase())}</text>
        </g>`,
    )
    .join('\n  ')}

  ${footerBlock}
</svg>`
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` })
  triggerBlobDownload(blob, filename)
}

export async function renderSvgToPngAndDownload(
  svgMarkup: string,
  width: number,
  height: number,
  filename: string,
): Promise<boolean> {
  return new Promise((resolve) => {
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(svgBlob)
    const img = new Image()
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          URL.revokeObjectURL(url)
          resolve(false)
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        canvas.toBlob((pngBlob) => {
          URL.revokeObjectURL(url)
          if (!pngBlob) {
            resolve(false)
            return
          }
          triggerBlobDownload(pngBlob, filename)
          resolve(true)
        }, 'image/png')
      } catch {
        URL.revokeObjectURL(url)
        resolve(false)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      resolve(false)
    }
    img.src = url
  })
}

export function buildPlainTextPersona(persona: Persona, includeBranding = true): string {
  return [
    `${persona.displayName} (@${persona.username})`,
    `${persona.aestheticLabel} · ${persona.archetype}`,
    `Aura: ${persona.aura}`,
    '',
    persona.bio,
    '',
    `Extended: ${persona.extendedBio}`,
    `Palette: ${persona.palette.map((h) => h.toUpperCase()).join(' · ')}`,
    `Traits: ${persona.traits.join(', ')}`,
    `Interests: ${persona.interests.join(', ')}`,
    `Signature: "${persona.signature}"`,
    `Seed: ${persona.seed}`,
    includeBranding ? '\nIDENTIQ — Crafted by RHLIVERSE' : '',
  ]
    .filter(Boolean)
    .join('\n')
}

export function buildMarkdownProfileKit(persona: Persona, includeBranding = true): string {
  return [
    `# ${persona.displayName} (\`@${persona.username}\`)`,
    `> *${persona.tagline}*`,
    '',
    `- **Aesthetic:** ${persona.aestheticLabel} (${persona.aura})`,
    `- **Archetype:** ${persona.archetype}`,
    `- **Seed:** \`${persona.seed}\``,
    '',
    '## Bio',
    persona.bio,
    '',
    '## Extended Profile',
    persona.extendedBio,
    '',
    '## Color Palette',
    ...persona.palette.map((hex, i) => `- Swatch ${i + 1}: \`${hex.toUpperCase()}\``),
    '',
    '## Traits & Interests',
    `- **Traits:** ${persona.traits.join(', ')}`,
    `- **Interests:** ${persona.interests.join(', ')}`,
    `- **Signature:** *"${persona.signature}"*`,
    '',
    '## Platform Variations',
    `- **GitHub:** ${persona.platformBios.github}`,
    `- **Discord:** ${persona.platformBios.discord}`,
    `- **X:** ${persona.platformBios.x}`,
    `- **Portfolio:** ${persona.platformBios.portfolio}`,
    includeBranding ? '\n---\n*IDENTIQ — Crafted by RHLIVERSE*' : '',
  ].join('\n')
}

export function buildPaletteExportData(persona: Persona): string {
  const [c0, c1, c2, c3] = persona.palette
  return JSON.stringify(
    {
      seed: persona.seed,
      aesthetic: persona.aestheticLabel,
      palette: persona.palette.map((h) => h.toUpperCase()),
      cssVariables: {
        '--identity-bg': c0,
        '--identity-surface': c1,
        '--identity-accent': c2,
        '--identity-highlight': c3,
      },
    },
    null,
    2,
  )
}

export function exportAvatarSvgFile(avatar: AvatarConfig, filename: string): void {
  const svg = buildAvatarSvgMarkup(avatar, 640)
  downloadTextFile(svg, filename, 'image/svg+xml')
}

export async function exportAvatarPngFile(
  avatar: AvatarConfig,
  filename: string,
): Promise<boolean> {
  const svg = buildAvatarSvgMarkup(avatar, 640)
  return renderSvgToPngAndDownload(svg, 640, 640, filename)
}
