import { getAestheticById } from '../../data/aesthetics'
import type { Persona, SavedPersonaEntry, VaultStoreData } from '../../types/identity'
import { ENGINE_VERSION } from '../../engine/generator/personaGenerator'

export const LEGACY_STORAGE_KEY = 'internet-persona-generator-v1'
export const VAULT_STORAGE_KEY = 'identiq-vault-v2'
export const VAULT_SCHEMA_VERSION = 2

export function createEmptyVault(): VaultStoreData {
  return {
    version: VAULT_SCHEMA_VERSION,
    entries: [],
    collections: [
      {
        id: 'col_favorites',
        name: 'Core Personas',
        description: 'Primary digital identities & studio experiments',
        createdAt: new Date().toISOString(),
      },
    ],
  }
}

interface LegacyPersonaShape {
  aestheticId: string
  aestheticLabel?: string
  aestheticIcon?: string
  aura?: string
  username: string
  bio: string
  palette: string[]
  traits?: string[]
  signature?: string
}

function isLegacyPersona(obj: unknown): obj is LegacyPersonaShape {
  if (!obj || typeof obj !== 'object') return false
  const rec = obj as Record<string, unknown>
  return (
    typeof rec.aestheticId === 'string' &&
    typeof rec.username === 'string' &&
    rec.username.length > 0 &&
    typeof rec.bio === 'string' &&
    Array.isArray(rec.palette) &&
    rec.palette.length >= 3
  )
}

function isValidVaultData(obj: unknown): obj is VaultStoreData {
  if (!obj || typeof obj !== 'object') return false
  const rec = obj as Record<string, unknown>
  return (
    typeof rec.version === 'number' &&
    Array.isArray(rec.entries) &&
    Array.isArray(rec.collections)
  )
}

function upgradeLegacyPersona(raw: LegacyPersonaShape, idx: number): SavedPersonaEntry {
  const aes = getAestheticById(raw.aestheticId)
  const now = new Date().toISOString()
  const seed = `IQ-MIG-${String(idx + 1).padStart(3, '0')}`
  const palette: [string, string, string, string] = [
    raw.palette[0] ?? aes.palettes[0][0],
    raw.palette[1] ?? aes.palettes[0][1],
    raw.palette[2] ?? aes.palettes[0][2],
    raw.palette[3] ?? aes.palettes[0][3],
  ]
  const displayName = raw.username
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
  const signature = raw.signature ?? aes.signatures[0]
  const traits = raw.traits && raw.traits.length > 0 ? raw.traits : aes.traits.slice(0, 4)

  const persona: Persona = {
    id: `migrated_${idx}_${raw.username.replace(/[^a-z0-9]/gi, '')}`,
    engineVersion: ENGINE_VERSION,
    seed,
    createdAt: now,
    updatedAt: now,
    aestheticId: aes.id,
    secondaryAestheticId: null,
    fusionRatio: 100,
    aestheticLabel: raw.aestheticLabel ?? aes.label,
    aestheticIcon: raw.aestheticIcon ?? aes.icon,
    aura: raw.aura ?? aes.aura,
    aestheticDescription: aes.description,
    archetype: aes.archetypes[0],
    displayName,
    username: raw.username,
    usernameAlternatives: [raw.username],
    bio: raw.bio,
    extendedBio: `${raw.bio} — migrated from original persona collection.`,
    platformBios: {
      instagram: `${raw.bio}\n${signature}`,
      discord: `${aes.archetypes[0]} · ${signature}`,
      github: `${aes.label} | ${raw.bio}`,
      x: `${raw.bio} — ${signature}`,
      portfolio: `${raw.bio}`,
      gaming: `[${aes.label}] ${signature}`,
      creator: `${raw.bio}\n${signature}`,
    },
    signature,
    tagline: aes.taglines[0],
    palette,
    traits,
    interests: aes.interests.slice(0, 4),
    visualMotifs: aes.visualMotifs,
    typography: aes.typographyPairing,
    avatar: {
      seed,
      style: aes.defaultAvatarStyle,
      frame: 'rounded',
      bgMode: 'tinted',
      primaryColor: palette[2],
      secondaryColor: palette[3],
      bgColor: palette[0],
      density: 7,
      gradientAngle: 45,
      initials: displayName.slice(0, 2).toUpperCase(),
    },
    artifactStyle: aes.defaultArtifactStyle,
    intent: 'personal-branding',
    warnings: [],
  }

  return {
    id: `entry_${persona.id}`,
    persona,
    favorite: false,
    collectionId: null,
    savedAt: now,
    updatedAt: now,
    legacyMigrated: true,
  }
}

export interface VaultLoadResult {
  data: VaultStoreData
  migratedCount: number
  error: string | null
}

export function loadVaultFromStorage(): VaultLoadResult {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { data: createEmptyVault(), migratedCount: 0, error: null }
    }

    const rawV2 = window.localStorage.getItem(VAULT_STORAGE_KEY)
    let data = createEmptyVault()
    let error: string | null = null

    if (rawV2) {
      const parsed = JSON.parse(rawV2)
      if (isValidVaultData(parsed)) {
        data = parsed
      } else {
        error = 'Stored vault data had an invalid structure and was safely reset to a clean state.'
      }
    }

    let migratedCount = 0
    const rawLegacy = window.localStorage.getItem(LEGACY_STORAGE_KEY)
    if (rawLegacy) {
      try {
        const legacyJson = JSON.parse(rawLegacy)
        if (Array.isArray(legacyJson)) {
          const existingKeys = new Set(
            data.entries.map((e) => `${e.persona.username}::${e.persona.bio}`),
          )
          legacyJson.forEach((item, idx) => {
            if (isLegacyPersona(item)) {
              const sigKey = `${item.username}::${item.bio}`
              if (!existingKeys.has(sigKey)) {
                existingKeys.add(sigKey)
                data.entries.push(upgradeLegacyPersona(item, idx))
                migratedCount++
              }
            }
          })
          if (migratedCount > 0) {
            saveVaultToStorage(data)
          }
        }
      } catch {
        // Legacy key unreadable; keep existing v2 vault intact
      }
    }

    return { data, migratedCount, error }
  } catch {
    return {
      data: createEmptyVault(),
      migratedCount: 0,
      error: 'Browser local storage is unavailable or contains corrupted JSON.',
    }
  }
}

export function saveVaultToStorage(data: VaultStoreData): { ok: boolean; error: string | null } {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ok: false, error: 'Browser storage is unavailable.' }
    }
    window.localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(data))
    return { ok: true, error: null }
  } catch {
    return {
      ok: false,
      error: 'Unable to save to browser storage (storage quota exceeded or blocked).',
    }
  }
}
