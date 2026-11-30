export type WorkspaceId =
  | 'discover'
  | 'studio'
  | 'fusion'
  | 'avatar'
  | 'vault'
  | 'export'

export type AppearanceMode = 'dark' | 'light'

export type AestheticCategory =
  | 'scholarly'
  | 'nature'
  | 'cyber'
  | 'retro'
  | 'minimal'
  | 'cosmic'
  | 'subculture'

export type IdentityIntent =
  | 'personal-branding'
  | 'creative-portfolio'
  | 'gaming'
  | 'content-creation'
  | 'developer-identity'
  | 'artist-identity'
  | 'minimal-social'
  | 'fictional-character'
  | 'anonymous-alias'
  | 'professional-profile'

export type WritingStyle =
  | 'editorial'
  | 'poetic'
  | 'minimal'
  | 'technical'
  | 'witty'

export type UsernameFormat =
  | 'dot'
  | 'underscore'
  | 'joined'
  | 'hyphen'
  | 'camel'

export type LengthPreference = 'short' | 'medium' | 'long'

export type BioLengthPreference = 'concise' | 'standard' | 'extended'

export type ArtifactStyle =
  | 'editorial'
  | 'holographic'
  | 'minimal'
  | 'cyber'
  | 'monochromatic'
  | 'botanical'
  | 'celestial'

export type AvatarStyle =
  | 'orbital'
  | 'constellation'
  | 'botanical'
  | 'monogram'
  | 'cyber-rings'
  | 'harmonic'
  | 'pixel'
  | 'organic'
  | 'minimal-line'

export type AvatarFrame = 'rounded' | 'circle' | 'squircle' | 'diamond'

export type AvatarBgMode = 'dark' | 'tinted' | 'gradient' | 'transparent'

export type PlatformId =
  | 'instagram'
  | 'discord'
  | 'github'
  | 'x'
  | 'portfolio'
  | 'gaming'
  | 'creator'

export type ExportPreset =
  | 'square-card'
  | 'portrait-story'
  | 'landscape-showcase'
  | 'minimal-text'
  | 'transparent-avatar'

export interface AestheticTheme {
  accent: string
  accentSecondary: string
  glow: string
  surfaceTint: string
  displayMode: 'grotesk' | 'serif' | 'mono'
  atmosphere: string
}

export interface AestheticDefinition {
  id: string
  label: string
  icon: string
  category: AestheticCategory
  aura: string
  description: string
  visualMotifs: string[]
  motionCharacter: string
  typographyPairing: {
    display: string
    body: string
    mono: string
  }
  defaultAvatarStyle: AvatarStyle
  defaultArtifactStyle: ArtifactStyle
  theme: AestheticTheme
  palettes: [string, string, string, string][]
  username: {
    prefixes: string[]
    cores: string[]
    suffixes: string[]
  }
  displayNames: {
    first: string[]
    second: string[]
  }
  archetypes: string[]
  bioParts: [string[], string[], string[]]
  traits: string[]
  interests: string[]
  signatures: string[]
  taglines: string[]
}

export interface AvatarConfig {
  artwork?: { d: string; fill: string }[]
  seed: string
  style: AvatarStyle
  frame: AvatarFrame
  bgMode: AvatarBgMode
  primaryColor: string
  secondaryColor: string
  bgColor: string
  density: number // 3..14
  gradientAngle: number // 0..360
  initials: string
}

export interface WordAlchemyConfig {
  preferredWords: string[]
  requiredWords: string[]
  excludedWords: string[]
  prefix: string
  suffix: string
  initials: string
  preserveExact: boolean
  includeNumbers: boolean
  creativity: number // 0..100
}

export interface PersonaConfig {
  seed: string
  primaryAestheticId: string
  secondaryAestheticId: string | null
  fusionRatio: number // 0..100 (100 = pure primary, 70 = 70% primary + 30% secondary)
  intent: IdentityIntent
  customName: string
  interests: string[]
  personalityExpression: string
  usernameLength: LengthPreference
  bioLength: BioLengthPreference
  writingStyle: WritingStyle
  usernameFormat: UsernameFormat
  colorPreference: string | null
  platformPreference: PlatformId
  wordAlchemy: WordAlchemyConfig
  artifactStyle: ArtifactStyle
}

export type LockableField =
  | 'username'
  | 'displayName'
  | 'bio'
  | 'palette'
  | 'signature'
  | 'avatar'
  | 'traits'

export type FieldLocks = Record<LockableField, boolean>

export interface Persona {
  id: string
  engineVersion: string
  seed: string
  createdAt: string
  updatedAt: string
  aestheticId: string
  secondaryAestheticId: string | null
  fusionRatio: number
  aestheticLabel: string
  aestheticIcon: string
  aura: string
  aestheticDescription: string
  archetype: string
  displayName: string
  username: string
  usernameAlternatives: string[]
  bio: string
  extendedBio: string
  platformBios: Record<PlatformId, string>
  signature: string
  tagline: string
  palette: [string, string, string, string]
  traits: string[]
  interests: string[]
  visualMotifs: string[]
  typography: {
    display: string
    body: string
    mono: string
  }
  avatar: AvatarConfig
  artifactStyle: ArtifactStyle
  intent: IdentityIntent
  warnings: string[]
}

export interface VaultCollection {
  id: string
  name: string
  description: string
  createdAt: string
}

export interface SavedPersonaEntry {
  id: string
  persona: Persona
  config?: PersonaConfig
  favorite: boolean
  collectionId: string | null
  savedAt: string
  updatedAt: string
  legacyMigrated?: boolean
}

export interface VaultStoreData {
  version: number
  entries: SavedPersonaEntry[]
  collections: VaultCollection[]
}
