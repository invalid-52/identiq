import type {
  AvatarConfig,
  FieldLocks,
  IdentityIntent,
  Persona,
  PersonaConfig,
  PlatformId,
  WritingStyle,
} from '../../types/identity'
import { getAestheticById } from '../../data/aesthetics'
import { fuseAesthetics } from '../aesthetic-fusion/fusion'
import { generateUsernameCandidates, detectWordConflicts, normalizeWordList } from '../linguistic-rules/wordAlchemy'
import { createSeededRng, pickSeeded, pickUniqueSeeded } from '../seeded-random/prng'
import { interpolateHex } from '../palette-engine/color'

export const ENGINE_VERSION = '2.0.0'

const INTENT_MODIFIERS: Record<IdentityIntent, string> = {
  'personal-branding': 'personal studio',
  'creative-portfolio': 'curated portfolio',
  gaming: 'night queue',
  'content-creation': 'storyteller feed',
  'developer-identity': 'systems & code',
  'artist-identity': 'visual archive',
  'minimal-social': 'quiet presence',
  'fictional-character': 'character study',
  'anonymous-alias': 'unlisted alias',
  'professional-profile': 'creative direction',
}

function buildDisplayName(
  customName: string,
  firstPool: string[],
  secondPool: string[],
  rng: () => number,
): string {
  const clean = customName.trim()
  if (clean) return clean
  const first = pickSeeded(firstPool, rng)
  const second = pickSeeded(secondPool, rng)
  return first === second ? first : `${first} ${second}`
}

function formatBioWithStyle(
  parts: [string, string, string],
  style: WritingStyle,
  bioLength: PersonaConfig['bioLength'],
  intent: IdentityIntent,
  customInterests: string[],
  personalityExpression: string,
): { shortBio: string; extendedBio: string } {
  const [a, b, c] = parts
  const extraInterest = customInterests.length > 0 ? customInterests[0] : ''
  const expression = personalityExpression.trim()

  let shortBio = `${a} · ${b} · ${c}`
  if (bioLength === 'concise') {
    shortBio = `${a} · ${c}`
  }

  if (style === 'poetic') {
    shortBio = bioLength === 'concise' ? `${a}; ${c}.` : `${a}, ${b} — ${c}.`
  } else if (style === 'minimal') {
    shortBio = bioLength === 'concise' ? a : `${a}. ${c}.`
  } else if (style === 'technical') {
    shortBio = `[${INTENT_MODIFIERS[intent]}] ${a} // ${b}`
  } else if (style === 'witty') {
    shortBio = `${a} · ${b} (${c})`
  }

  const extraSegments = [
    extraInterest ? `exploring ${extraInterest.toLowerCase()}` : null,
    expression ? `${expression.toLowerCase()} energy` : null,
    `tuned for ${INTENT_MODIFIERS[intent]}`,
  ].filter(Boolean)

  const extendedBio = `${shortBio} — ${extraSegments.join(' · ')}.`
  return { shortBio, extendedBio }
}

function buildPlatformBios(
  shortBio: string,
  extendedBio: string,
  archetype: string,
  signature: string,
  traits: string[],
): Record<PlatformId, string> {
  return {
    instagram: `${shortBio}\n${signature}`,
    discord: `${archetype} · ${traits.slice(0, 3).join(' / ')} — "${signature}"`,
    github: `${archetype} | ${shortBio}`,
    x: `${shortBio} — ${signature}`.slice(0, 160),
    portfolio: `${extendedBio} Signature: "${signature}".`,
    gaming: `[${archetype}] ${traits.slice(0, 2).join(' · ')} · ${signature}`,
    creator: `${shortBio}\n\n${extendedBio}`,
  }
}

export function createDefaultConfig(overrides?: Partial<PersonaConfig>): PersonaConfig {
  return {
    seed: 'IQ-NOVA-017',
    primaryAestheticId: 'cosmic-explorer',
    secondaryAestheticId: null,
    fusionRatio: 100,
    intent: 'creative-portfolio',
    customName: '',
    interests: [],
    personalityExpression: '',
    usernameLength: 'medium',
    bioLength: 'standard',
    writingStyle: 'editorial',
    usernameFormat: 'dot',
    colorPreference: null,
    platformPreference: 'portfolio',
    artifactStyle: 'holographic',
    wordAlchemy: {
      preferredWords: ['nova', 'archive'],
      requiredWords: [],
      excludedWords: [],
      prefix: '',
      suffix: '',
      initials: '',
      preserveExact: false,
      includeNumbers: false,
      creativity: 45,
    },
    ...overrides,
  }
}

export interface GeneratePersonaOptions {
  previousPersona?: Persona | null
  locks?: Partial<FieldLocks>
  overrideAvatar?: AvatarConfig | null
}

export function generatePersona(
  config: PersonaConfig,
  options: GeneratePersonaOptions = {},
): Persona {
  const rng = createSeededRng(`${ENGINE_VERSION}|${config.seed}|${config.primaryAestheticId}|${config.secondaryAestheticId ?? ''}|${config.fusionRatio}|${config.intent}|${config.writingStyle}|${config.usernameFormat}`)
  const primary = getAestheticById(config.primaryAestheticId)
  const secondary = config.secondaryAestheticId
    ? getAestheticById(config.secondaryAestheticId)
    : null

  const palIdxA = Math.floor(rng() * primary.palettes.length)
  const palIdxB = secondary ? Math.floor(rng() * secondary.palettes.length) : 0

  const fused = fuseAesthetics(
    primary,
    secondary,
    config.fusionRatio,
    palIdxA,
    palIdxB,
  )

  const warnings: string[] = [
    ...detectWordConflicts(config.wordAlchemy, config.usernameLength),
  ]
  if (fused.contrastWarning) warnings.push(fused.contrastWarning)

  const prev = options.previousPersona
  const locks = options.locks ?? {}

  const displayName =
    locks.displayName && prev
      ? prev.displayName
      : buildDisplayName(
          config.customName,
          fused.merged.displayFirst,
          fused.merged.displaySecond,
          rng,
        )

  const usernameCandidates = generateUsernameCandidates(
    {
      prefixes: fused.merged.prefixes,
      cores: fused.merged.cores,
      suffixes: fused.merged.suffixes,
      alchemy: config.wordAlchemy,
      format: config.usernameFormat,
      length: config.usernameLength,
      rng,
    },
    6,
  )

  const username = locks.username && prev ? prev.username : usernameCandidates[0]

  const bioSegmentA = pickSeeded(fused.merged.bioParts[0], rng)
  const bioSegmentB = pickSeeded(fused.merged.bioParts[1], rng)
  const bioSegmentC = pickSeeded(fused.merged.bioParts[2], rng)

  const customInterests = normalizeWordList(config.interests)
  const { shortBio, extendedBio: computedExtended } = formatBioWithStyle(
    [bioSegmentA, bioSegmentB, bioSegmentC],
    config.writingStyle,
    config.bioLength,
    config.intent,
    customInterests,
    config.personalityExpression,
  )

  const bio = locks.bio && prev ? prev.bio : shortBio
  const extendedBio = locks.bio && prev ? prev.extendedBio : computedExtended

  let palette: [string, string, string, string] = [...fused.blendedPalette] as [
    string,
    string,
    string,
    string,
  ]
  if (config.colorPreference) {
    palette = [
      palette[0],
      interpolateHex(palette[1], config.colorPreference, 0.4),
      config.colorPreference,
      palette[3],
    ]
  }
  if (locks.palette && prev) {
    palette = prev.palette
  }

  const traits =
    locks.traits && prev
      ? prev.traits
      : pickUniqueSeeded(fused.merged.traits, 4, rng)

  const interests =
    customInterests.length > 0
      ? [
          ...config.interests.slice(0, 3),
          ...pickUniqueSeeded(fused.merged.interests, 2, rng),
        ].slice(0, 4)
      : pickUniqueSeeded(fused.merged.interests, 4, rng)

  const signature =
    locks.signature && prev
      ? prev.signature
      : pickSeeded(fused.merged.signatures, rng)

  const archetype = pickSeeded(fused.merged.archetypes, rng)
  const tagline = pickSeeded(fused.merged.taglines, rng)

  const initialsFromName = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

  const avatar: AvatarConfig =
    locks.avatar && prev
      ? prev.avatar
      : options.overrideAvatar ?? {
          seed: config.seed,
          style: primary.defaultAvatarStyle,
          frame: 'rounded',
          bgMode: 'tinted',
          primaryColor: palette[2],
          secondaryColor: palette[3],
          bgColor: palette[0],
          density: 6 + Math.floor(rng() * 6),
          gradientAngle: Math.floor(rng() * 180),
          initials:
            primary.defaultAvatarStyle === 'monogram'
              ? config.wordAlchemy.initials.toUpperCase() || initialsFromName || 'IQ'
              : '',
        }

  const timestamp = new Date().toISOString()
  const deterministicId = `id_${config.seed.toLowerCase().replace(/[^a-z0-9]/g, '')}_${primary.id}`

  return {
    id: deterministicId,
    engineVersion: ENGINE_VERSION,
    seed: config.seed,
    createdAt: prev?.createdAt ?? timestamp,
    updatedAt: timestamp,
    aestheticId: primary.id,
    secondaryAestheticId: fused.isFused && secondary ? secondary.id : null,
    fusionRatio: fused.ratioPrimary,
    aestheticLabel: fused.hybridTitle,
    aestheticIcon: primary.icon,
    aura: fused.aura,
    aestheticDescription: fused.description,
    archetype,
    displayName,
    username,
    usernameAlternatives: usernameCandidates,
    bio,
    extendedBio,
    platformBios: buildPlatformBios(bio, extendedBio, archetype, signature, traits),
    signature,
    tagline,
    palette,
    traits,
    interests,
    visualMotifs: fused.visualMotifs,
    typography: primary.typographyPairing,
    avatar,
    artifactStyle: config.artifactStyle || primary.defaultArtifactStyle,
    intent: config.intent,
    warnings,
  }
}
