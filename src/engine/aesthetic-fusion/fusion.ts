import type { AestheticDefinition } from '../../types/identity'
import { blendPalettes, contrastRatio, interpolateHex } from '../palette-engine/color'

export interface FusedAestheticResult {
  isFused: boolean
  primary: AestheticDefinition
  secondary: AestheticDefinition | null
  ratioPrimary: number // 0..100
  hybridTitle: string
  aura: string
  description: string
  blendedPalette: [string, string, string, string]
  blendedTheme: {
    accent: string
    accentSecondary: string
  }
  visualMotifs: string[]
  contrastScore: number
  contrastWarning: string | null
  merged: {
    prefixes: string[]
    cores: string[]
    suffixes: string[]
    displayFirst: string[]
    displaySecond: string[]
    archetypes: string[]
    bioParts: [string[], string[], string[]]
    traits: string[]
    interests: string[]
    signatures: string[]
    taglines: string[]
  }
}

const HYBRID_TITLES: Record<string, string> = {
  'dark-academia|cyberpunk': 'Neon Scholar',
  'cyberpunk|dark-academia': 'Encrypted Antiquarian',
  'cottagecore|cosmic-explorer': 'Astral Botanist',
  'cosmic-explorer|cottagecore': 'Orbital Meadow',
  'minimalist|cyberpunk': 'Mono Terminal',
  'dark-academia|celestial': 'Nocturne Astrolabe',
  'solarpunk|cyberpunk': 'Solar Netrunner',
  'vaporwave|dreamcore': 'Liminal Atrium',
  'old-money|techwear': 'Stealth Heritage',
  'japanese-minimalism|cosmic-explorer': 'Zenith Ma',
  'gothic|cyber-noir': 'Obsidian Dossier',
  'botanical|abstract-futurism': 'Parametric Flora',
}

function buildHybridTitle(
  primary: AestheticDefinition,
  secondary: AestheticDefinition,
  ratioPrimary: number,
): string {
  const key = `${primary.id}|${secondary.id}`
  if (HYBRID_TITLES[key]) return HYBRID_TITLES[key]
  const pFirst = primary.label.split(' ')[0]
  const sWords = secondary.label.split(' ')
  const sLast = sWords[sWords.length - 1]
  if (ratioPrimary >= 50) {
    return `${pFirst} ${sLast === pFirst ? secondary.archetypes[0].split(' ')[1] || 'Flux' : sLast}`
  }
  return `${sWords[0]} ${primary.label.split(' ').slice(-1)[0]}`
}

function weightedMerge<T>(listA: T[], listB: T[], ratioA: number): T[] {
  const countA = Math.max(1, Math.round((ratioA / 100) * listA.length))
  const countB = Math.max(1, Math.round(((100 - ratioA) / 100) * listB.length))
  return [...listA.slice(0, countA), ...listB.slice(0, countB)]
}

export function fuseAesthetics(
  primary: AestheticDefinition,
  secondary: AestheticDefinition | null,
  ratioPrimary: number,
  paletteIndexA = 0,
  paletteIndexB = 0,
): FusedAestheticResult {
  const clampedRatio = Math.max(0, Math.min(100, Math.round(ratioPrimary)))
  if (!secondary || secondary.id === primary.id || clampedRatio === 100) {
    const basePalette = primary.palettes[paletteIndexA % primary.palettes.length]
    return {
      isFused: false,
      primary,
      secondary: null,
      ratioPrimary: 100,
      hybridTitle: primary.label,
      aura: primary.aura,
      description: primary.description,
      blendedPalette: basePalette,
      blendedTheme: {
        accent: primary.theme.accent,
        accentSecondary: primary.theme.accentSecondary,
      },
      visualMotifs: primary.visualMotifs,
      contrastScore: Number(contrastRatio(basePalette[0], basePalette[3]).toFixed(2)),
      contrastWarning: null,
      merged: {
        prefixes: primary.username.prefixes,
        cores: primary.username.cores,
        suffixes: primary.username.suffixes,
        displayFirst: primary.displayNames.first,
        displaySecond: primary.displayNames.second,
        archetypes: primary.archetypes,
        bioParts: primary.bioParts,
        traits: primary.traits,
        interests: primary.interests,
        signatures: primary.signatures,
        taglines: primary.taglines,
      },
    }
  }

  const r01 = clampedRatio / 100
  const palA = primary.palettes[paletteIndexA % primary.palettes.length]
  const palB = secondary.palettes[paletteIndexB % secondary.palettes.length]
  const blendedPalette = blendPalettes(palA, palB, r01)

  const accent = interpolateHex(primary.theme.accent, secondary.theme.accent, r01)
  const accentSecondary = interpolateHex(
    primary.theme.accentSecondary,
    secondary.theme.accentSecondary,
    r01,
  )

  const contrastScore = Number(contrastRatio(blendedPalette[0], blendedPalette[3]).toFixed(2))
  const contrastWarning =
    contrastScore < 4.5
      ? `Blended background/highlight contrast is ${contrastScore}:1 — UI text automatically shifts to high-contrast ink for readability.`
      : null

  const hybridTitle = buildHybridTitle(primary, secondary, clampedRatio)

  return {
    isFused: true,
    primary,
    secondary,
    ratioPrimary: clampedRatio,
    hybridTitle,
    aura: `${clampedRatio}% ${primary.label} × ${100 - clampedRatio}% ${secondary.label}`,
    description: `${primary.label} meets ${secondary.label}: ${primary.visualMotifs[0].toLowerCase()} fused with ${secondary.visualMotifs[0].toLowerCase()}.`,
    blendedPalette,
    blendedTheme: { accent, accentSecondary },
    visualMotifs: [
      primary.visualMotifs[0],
      secondary.visualMotifs[0],
      primary.visualMotifs[1] ?? secondary.visualMotifs[1],
      secondary.visualMotifs[1] ?? primary.visualMotifs[1],
    ].filter(Boolean),
    contrastScore,
    contrastWarning,
    merged: {
      prefixes: weightedMerge(primary.username.prefixes, secondary.username.prefixes, clampedRatio),
      cores: weightedMerge(primary.username.cores, secondary.username.cores, clampedRatio),
      suffixes: weightedMerge(primary.username.suffixes, secondary.username.suffixes, clampedRatio),
      displayFirst: weightedMerge(primary.displayNames.first, secondary.displayNames.first, clampedRatio),
      displaySecond: weightedMerge(primary.displayNames.second, secondary.displayNames.second, clampedRatio),
      archetypes: [
        hybridTitle,
        ...weightedMerge(primary.archetypes, secondary.archetypes, clampedRatio),
      ],
      bioParts: [
        weightedMerge(primary.bioParts[0], secondary.bioParts[0], clampedRatio),
        weightedMerge(primary.bioParts[1], secondary.bioParts[1], clampedRatio),
        weightedMerge(primary.bioParts[2], secondary.bioParts[2], clampedRatio),
      ],
      traits: Array.from(
        new Set(weightedMerge(primary.traits, secondary.traits, clampedRatio)),
      ),
      interests: Array.from(
        new Set(weightedMerge(primary.interests, secondary.interests, clampedRatio)),
      ),
      signatures: weightedMerge(primary.signatures, secondary.signatures, clampedRatio),
      taglines: weightedMerge(primary.taglines, secondary.taglines, clampedRatio),
    },
  }
}
