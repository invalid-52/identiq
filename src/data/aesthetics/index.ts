import type { AestheticCategory, AestheticDefinition } from '../../types/identity'
import { ORIGINAL_TEN_AESTHETICS } from './originalTen'
import { EXPANDED_TWENTY_AESTHETICS } from './expandedTwenty'

export const AESTHETICS: AestheticDefinition[] = [
  ...ORIGINAL_TEN_AESTHETICS,
  ...EXPANDED_TWENTY_AESTHETICS,
]

export const AESTHETIC_CATEGORIES: { id: AestheticCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All Worlds (30)' },
  { id: 'cosmic', label: 'Cosmic & Surreal' },
  { id: 'cyber', label: 'Digital & Cyber' },
  { id: 'scholarly', label: 'Scholarly & Heritage' },
  { id: 'nature', label: 'Nature & Botanical' },
  { id: 'minimal', label: 'Minimal & Editorial' },
  { id: 'retro', label: 'Retro & Analog' },
  { id: 'subculture', label: 'Creative & Subculture' },
]

export function getAestheticById(id: string): AestheticDefinition {
  return AESTHETICS.find((a) => a.id === id) ?? AESTHETICS[0]
}
