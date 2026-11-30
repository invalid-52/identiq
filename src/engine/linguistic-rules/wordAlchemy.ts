import type { LengthPreference, UsernameFormat, WordAlchemyConfig } from '../../types/identity'
import { pickSeeded } from '../seeded-random/prng'

const CREATIVE_MORPH_SUFFIXES = [
  'lith',
  'verse',
  'flux',
  'ora',
  'ia',
  'core',
  'ix',
  'is',
  'scape',
  'form',
]

const CREATIVE_MORPH_PREFIXES = [
  'neo',
  'meta',
  'hyper',
  'arc',
  'vel',
  'lum',
  'noct',
  'sol',
]

export function normalizeWordToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/^[._-]+|[._-]+$/g, '')
}

export function normalizeWordList(words: string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of words) {
    const clean = normalizeWordToken(raw)
    if (clean && !seen.has(clean)) {
      seen.add(clean)
      out.push(clean)
    }
  }
  return out
}

export function detectWordConflicts(
  alchemy: WordAlchemyConfig,
  usernameLength: LengthPreference,
): string[] {
  const warnings: string[] = []
  const required = normalizeWordList(alchemy.requiredWords)
  const excluded = normalizeWordList(alchemy.excludedWords)
  const preferred = normalizeWordList(alchemy.preferredWords)

  for (const req of required) {
    if (excluded.some((ex) => req.includes(ex) || ex.includes(req))) {
      warnings.push(
        `Conflict: required keyword "${req}" overlaps with an excluded word. Required constraint took priority or excluded match was skipped.`,
      )
    }
  }

  for (const pref of preferred) {
    if (excluded.some((ex) => pref.includes(ex))) {
      warnings.push(`Preferred word "${pref}" was skipped because it matches an excluded term.`)
    }
  }

  if (usernameLength === 'short' && required.join('').length > 14) {
    warnings.push(
      'Short username length conflicts with combined required keywords; length limit expanded to preserve required words.',
    )
  }

  if (required.length > 3) {
    warnings.push(
      'More than 3 required words provided; only the first 2-3 can fit cleanly into a single handle.',
    )
  }

  return warnings
}

function formatPair(a: string, b: string, format: UsernameFormat): string {
  if (!a) return b
  if (!b) return a
  switch (format) {
    case 'dot':
      return `${a}.${b}`
    case 'underscore':
      return `${a}_${b}`
    case 'hyphen':
      return `${a}-${b}`
    case 'camel':
      return `${a}${b.charAt(0).toUpperCase()}${b.slice(1)}`
    case 'joined':
    default:
      return `${a}${b}`
  }
}

function isExcluded(candidate: string, excluded: string[]): boolean {
  const lower = candidate.toLowerCase()
  return excluded.some((ex) => ex.length >= 2 && lower.includes(ex))
}

function transformWord(
  word: string,
  creativity: number,
  rng: () => number,
): string {
  if (creativity < 35 || word.length < 3) return word
  if (creativity >= 70 && rng() > 0.45) {
    const suf = pickSeeded(CREATIVE_MORPH_SUFFIXES, rng)
    const stem = word.length > 5 ? word.slice(0, word.length - 1) : word
    return `${stem}${suf}`
  }
  if (creativity >= 45 && rng() > 0.6) {
    const pre = pickSeeded(CREATIVE_MORPH_PREFIXES, rng)
    return `${pre}${word}`
  }
  return word
}

export interface UsernameGenerationInput {
  prefixes: string[]
  cores: string[]
  suffixes: string[]
  alchemy: WordAlchemyConfig
  format: UsernameFormat
  length: LengthPreference
  rng: () => number
}

export function generateUsernameCandidates(
  input: UsernameGenerationInput,
  count = 6,
): string[] {
  const { prefixes, cores, suffixes, alchemy, format, length, rng } = input
  const excluded = normalizeWordList(alchemy.excludedWords)
  const required = normalizeWordList(alchemy.requiredWords)
  const preferred = normalizeWordList(alchemy.preferredWords).filter(
    (w) => !isExcluded(w, excluded),
  )

  const cleanPrefixes = prefixes.map(normalizeWordToken).filter((w) => w && !isExcluded(w, excluded))
  const cleanCores = cores.map(normalizeWordToken).filter((w) => w && !isExcluded(w, excluded))
  const cleanSuffixes = suffixes.map(normalizeWordToken).filter((w) => w && !isExcluded(w, excluded))

  const safeCores = cleanCores.length > 0 ? cleanCores : ['nova', 'echo', 'lumen', 'arc']
  const safePrefixes = cleanPrefixes.length > 0 ? cleanPrefixes : ['arc', 'sol', 'neo']
  const safeSuffixes = cleanSuffixes.length > 0 ? cleanSuffixes : ['lab', 'core', 'archive']

  const userPrefix = normalizeWordToken(alchemy.prefix)
  const userSuffix = normalizeWordToken(alchemy.suffix)
  const initials = normalizeWordToken(alchemy.initials)

  const candidates: string[] = []
  const seen = new Set<string>()

  const pushCandidate = (raw: string) => {
    let cleaned = raw
      .replace(/\.{2,}/g, '.')
      .replace(/_{2,}/g, '_')
      .replace(/-{2,}/g, '-')
      .replace(/^[._-]+|[._-]+$/g, '')

    if (!cleaned) return

    // Enforce required keywords if user provided them
    if (required.length > 0) {
      const lower = cleaned.toLowerCase()
      const missing = required.filter((req) => !lower.includes(req))
      if (missing.length > 0) {
        cleaned = formatPair(missing[0], cleaned, format)
      }
    }

    // Length trim only when safe (don't chop required words)
    const maxLen = length === 'short' ? 14 : length === 'medium' ? 20 : 28
    if (cleaned.length > maxLen && required.length === 0) {
      const parts = cleaned.split(/[._-]/)
      if (parts.length > 1 && parts[0].length >= 4) {
        cleaned = parts[0].slice(0, maxLen)
      } else {
        cleaned = cleaned.slice(0, maxLen)
      }
    }

    if (isExcluded(cleaned, excluded) && required.length === 0) return
    const key = cleaned.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      candidates.push(cleaned)
    }
  }

  let attempts = 0
  while (candidates.length < count && attempts < 60) {
    attempts++
    const mode = attempts % 7

    const basePreferred =
      preferred.length > 0 ? pickSeeded(preferred, rng) : pickSeeded(safeCores, rng)
    const secondWord =
      preferred.length > 1 && rng() > 0.35
        ? pickSeeded(preferred.filter((w) => w !== basePreferred), rng)
        : pickSeeded(safeCores, rng)

    const primaryWord = alchemy.preserveExact
      ? basePreferred
      : transformWord(basePreferred, alchemy.creativity, rng)

    const aesPrefix = userPrefix || pickSeeded(safePrefixes, rng)
    const aesSuffix = userSuffix || pickSeeded(safeSuffixes, rng)
    const num = String(Math.floor(rng() * 98) + 1).padStart(2, '0')

    let built = ''
    if (required.length >= 2) {
      built = formatPair(required[0], required[1], format)
      if (userSuffix) built = formatPair(built, userSuffix, format)
    } else if (required.length === 1) {
      const req = required[0]
      if (mode === 0) built = formatPair(req, secondWord, format)
      else if (mode === 1) built = formatPair(aesPrefix, req, format)
      else if (mode === 2) built = formatPair(req, aesSuffix, format)
      else if (mode === 3) built = alchemy.preserveExact ? req : transformWord(req, alchemy.creativity, rng)
      else built = formatPair(req, initials || secondWord, format)
    } else {
      switch (mode) {
        case 0:
          built = formatPair(primaryWord, aesSuffix, format)
          break
        case 1:
          built = formatPair(aesPrefix, primaryWord, format)
          break
        case 2:
          built = formatPair(primaryWord, secondWord, format)
          break
        case 3:
          built = initials
            ? formatPair(initials, primaryWord, format)
            : formatPair(primaryWord, pickSeeded(safeSuffixes, rng), format)
          break
        case 4:
          built = transformWord(primaryWord, Math.max(55, alchemy.creativity), rng)
          break
        case 5:
          built =
            length === 'long'
              ? formatPair(formatPair(aesPrefix, primaryWord, format), aesSuffix, format)
              : formatPair(primaryWord, secondWord, format)
          break
        default:
          built = alchemy.includeNumbers
            ? `${primaryWord}${num}`
            : formatPair(primaryWord, aesSuffix, format)
      }
    }

    if (alchemy.includeNumbers && !/\d$/.test(built) && attempts % 3 === 0) {
      built = `${built}${num}`
    }

    pushCandidate(built)
  }

  if (candidates.length === 0) {
    const fallback = required[0] || preferred[0] || safeCores[0] || 'identiq'
    candidates.push(fallback)
  }

  return candidates.slice(0, count)
}
