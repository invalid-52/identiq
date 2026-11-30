import { z } from 'zod'
import { artwork } from '../../../shared/avatarDirection'
import type { Persona, SavedPersonaEntry, VaultCollection } from '../../types/identity'

const AvatarSchema = z.object({
  artwork: artwork.optional(),
  seed: z.string(),
  style: z.enum([
    'orbital',
    'constellation',
    'botanical',
    'monogram',
    'cyber-rings',
    'harmonic',
    'pixel',
    'organic',
    'minimal-line',
  ]),
  frame: z.enum(['rounded', 'circle', 'squircle', 'diamond']),
  bgMode: z.enum(['dark', 'tinted', 'gradient', 'transparent']),
  primaryColor: z.string(),
  secondaryColor: z.string(),
  bgColor: z.string(),
  density: z.number(),
  gradientAngle: z.number(),
  initials: z.string(),
})

const PersonaSchema = z.object({
  id: z.string(),
  engineVersion: z.string(),
  seed: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  aestheticId: z.string(),
  secondaryAestheticId: z.string().nullable(),
  fusionRatio: z.number(),
  aestheticLabel: z.string(),
  aestheticIcon: z.string(),
  aura: z.string(),
  aestheticDescription: z.string(),
  archetype: z.string(),
  displayName: z.string(),
  username: z.string(),
  usernameAlternatives: z.array(z.string()),
  bio: z.string(),
  extendedBio: z.string(),
  platformBios: z.record(z.string(), z.string()),
  signature: z.string(),
  tagline: z.string(),
  palette: z.tuple([z.string(), z.string(), z.string(), z.string()]),
  traits: z.array(z.string()),
  interests: z.array(z.string()),
  visualMotifs: z.array(z.string()),
  typography: z.object({
    display: z.string(),
    body: z.string(),
    mono: z.string(),
  }),
  avatar: AvatarSchema,
  artifactStyle: z.enum([
    'editorial',
    'holographic',
    'minimal',
    'cyber',
    'monochromatic',
    'botanical',
    'celestial',
  ]),
  intent: z.enum([
    'personal-branding',
    'creative-portfolio',
    'gaming',
    'content-creation',
    'developer-identity',
    'artist-identity',
    'minimal-social',
    'fictional-character',
    'anonymous-alias',
    'professional-profile',
  ]),
  warnings: z.array(z.string()),
})

const SavedEntrySchema = z.object({
  id: z.string(),
  persona: PersonaSchema,
  favorite: z.boolean(),
  collectionId: z.string().nullable(),
  savedAt: z.string(),
  updatedAt: z.string(),
  legacyMigrated: z.boolean().optional(),
})

const VaultCollectionSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  createdAt: z.string(),
})

export const VaultStoreSchema = z.object({
  version: z.number(),
  entries: z.array(SavedEntrySchema),
  collections: z.array(VaultCollectionSchema),
})

export function parseVaultImportJson(
  jsonText: string,
):
  | { ok: true; entries: SavedPersonaEntry[]; collections: VaultCollection[] }
  | { ok: false; error: string } {
  try {
    const raw = JSON.parse(jsonText)
    const vaultParsed = VaultStoreSchema.safeParse(raw)
    if (vaultParsed.success) {
      return {
        ok: true,
        entries: vaultParsed.data.entries as SavedPersonaEntry[],
        collections: vaultParsed.data.collections as VaultCollection[],
      }
    }

    const singleParsed = PersonaSchema.safeParse(raw)
    if (singleParsed.success) {
      const now = new Date().toISOString()
      return {
        ok: true,
        entries: [
          {
            id: `entry_${singleParsed.data.id}_${Date.now()}`,
            persona: singleParsed.data as Persona,
            favorite: false,
            collectionId: null,
            savedAt: now,
            updatedAt: now,
          },
        ],
        collections: [],
      }
    }

    return {
      ok: false,
      error: 'Invalid JSON file: does not match IDENTIQ vault or persona schema.',
    }
  } catch {
    return {
      ok: false,
      error: 'Malformed JSON file: unable to parse.',
    }
  }
}
