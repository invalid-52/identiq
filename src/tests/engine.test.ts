import { describe, expect, it, beforeEach } from 'vitest'
import { AESTHETICS, getAestheticById } from '../data/aesthetics'
import { createDefaultConfig, generatePersona } from '../engine/generator/personaGenerator'
import { fuseAesthetics } from '../engine/aesthetic-fusion/fusion'
import { buildAvatarSvgMarkup } from '../engine/avatar-engine/avatarGenerator'
import {
  buildIdentityCardSvg,
  buildMarkdownProfileKit,
  buildPaletteExportData,
  buildPlainTextPersona,
} from '../services/exports/exportService'
import {
  LEGACY_STORAGE_KEY,
  VAULT_STORAGE_KEY,
  loadVaultFromStorage,
} from '../services/storage/vaultStorage'
import { parseVaultImportJson } from '../services/storage/vaultImport'
import { buildShareUrl, parseHashRoute } from '../services/sharing/shareService'

describe('IDENTIQ Core Generation Engine', () => {
  it('provides at least 30 curated aesthetics with complete datasets', () => {
    expect(AESTHETICS.length).toBeGreaterThanOrEqual(30)
    for (const aes of AESTHETICS) {
      expect(aes.palettes.length).toBeGreaterThanOrEqual(3)
      expect(aes.username.cores.length).toBeGreaterThanOrEqual(10)
      expect(aes.bioParts).toHaveLength(3)
      expect(aes.traits.length).toBeGreaterThanOrEqual(4)
      expect(aes.signatures.length).toBeGreaterThanOrEqual(4)

      const persona = generatePersona(
        createDefaultConfig({ primaryAestheticId: aes.id, seed: 'IQ-TEST-101' }),
      )
      expect(persona.aestheticId).toBe(aes.id)
      expect(persona.username.length).toBeGreaterThan(1)
      expect(persona.palette).toHaveLength(4)
    }
  })

  it('produces identical personas for identical seed and configuration', () => {
    const config = createDefaultConfig({
      primaryAestheticId: 'dark-academia',
      seed: 'IQ-NOVA-017',
      intent: 'creative-portfolio',
    })
    const first = generatePersona(config)
    const second = generatePersona(config)

    expect(first.username).toBe(second.username)
    expect(first.displayName).toBe(second.displayName)
    expect(first.bio).toBe(second.bio)
    expect(first.signature).toBe(second.signature)
    expect(first.palette).toEqual(second.palette)
    expect(first.traits).toEqual(second.traits)
    expect(first.avatar).toEqual(second.avatar)
  })

  it('enforces required words and excludes forbidden words', () => {
    const config = createDefaultConfig({
      primaryAestheticId: 'cosmic-explorer',
      seed: 'IQ-WORD-202',
      wordAlchemy: {
        preferredWords: ['nova', 'midnight'],
        requiredWords: ['echo'],
        excludedWords: ['void', 'rift'],
        prefix: '',
        suffix: '',
        initials: '',
        preserveExact: true,
        includeNumbers: false,
        creativity: 40,
      },
    })
    const persona = generatePersona(config)
    expect(persona.username.toLowerCase()).toContain('echo')
    for (const alt of persona.usernameAlternatives) {
      expect(alt.toLowerCase()).toContain('echo')
      expect(alt.toLowerCase()).not.toContain('void')
      expect(alt.toLowerCase()).not.toContain('rift')
    }
  })

  it('reports clear warnings when required and excluded constraints conflict', () => {
    const config = createDefaultConfig({
      usernameLength: 'short',
      wordAlchemy: {
        preferredWords: ['nova'],
        requiredWords: ['obsidian', 'midnight', 'archive', 'extra'],
        excludedWords: ['obsidian'],
        prefix: '',
        suffix: '',
        initials: '',
        preserveExact: false,
        includeNumbers: false,
        creativity: 50,
      },
    })
    const persona = generatePersona(config)
    expect(persona.warnings.length).toBeGreaterThanOrEqual(2)
    expect(persona.warnings.some((w) => w.toLowerCase().includes('conflict'))).toBe(true)
  })

  it('preserves locked fields during regeneration', () => {
    const cfgA = createDefaultConfig({ seed: 'IQ-LOCK-111', primaryAestheticId: 'cyberpunk' })
    const initial = generatePersona(cfgA)

    const cfgB = createDefaultConfig({ seed: 'IQ-LOCK-999', primaryAestheticId: 'solarpunk' })
    const regenerated = generatePersona(cfgB, {
      previousPersona: initial,
      locks: {
        username: true,
        palette: true,
        signature: true,
      },
    })

    expect(regenerated.username).toBe(initial.username)
    expect(regenerated.palette).toEqual(initial.palette)
    expect(regenerated.signature).toBe(initial.signature)
    expect(regenerated.bio).not.toBe(initial.bio)
  })

  it('blends two aesthetics smoothly in Fusion Lab', () => {
    const da = getAestheticById('dark-academia')
    const cp = getAestheticById('cyberpunk')
    const fused = fuseAesthetics(da, cp, 70)

    expect(fused.isFused).toBe(true)
    expect(fused.hybridTitle).toBe('Neon Scholar')
    expect(fused.blendedPalette).toHaveLength(4)
    expect(fused.contrastScore).toBeGreaterThan(0)
  })

  it('generates deterministic SVG avatars across all 9 styles including transparent mode', () => {
    const styles = [
      'orbital',
      'constellation',
      'botanical',
      'monogram',
      'cyber-rings',
      'harmonic',
      'pixel',
      'organic',
      'minimal-line',
    ] as const

    for (const style of styles) {
      const svg1 = buildAvatarSvgMarkup(
        {
          seed: 'IQ-AV-01',
          style,
          frame: 'rounded',
          bgMode: style === 'minimal-line' ? 'transparent' : 'tinted',
          primaryColor: '#8B7CFF',
          secondaryColor: '#67E8F9',
          bgColor: '#0F1018',
          density: 8,
          gradientAngle: 45,
          initials: 'IQ',
        },
        320,
      )
      const svg2 = buildAvatarSvgMarkup(
        {
          seed: 'IQ-AV-01',
          style,
          frame: 'rounded',
          bgMode: style === 'minimal-line' ? 'transparent' : 'tinted',
          primaryColor: '#8B7CFF',
          secondaryColor: '#67E8F9',
          bgColor: '#0F1018',
          density: 8,
          gradientAngle: 45,
          initials: 'IQ',
        },
        320,
      )
      expect(svg1).toContain('<svg')
      expect(svg1).toBe(svg2)
    }
  })

  it('builds valid SVG, Plain Text, Markdown, and Palette exports', () => {
    const persona = generatePersona(createDefaultConfig())
    const cardSvg = buildIdentityCardSvg(persona, 'square-card', true)
    const txt = buildPlainTextPersona(persona, true)
    const md = buildMarkdownProfileKit(persona, true)
    const palJson = buildPaletteExportData(persona)

    expect(cardSvg).toContain('<svg')
    expect(cardSvg).toContain('IDENTIQ')
    expect(cardSvg).toContain('RHLIVERSE')
    expect(txt).toContain(persona.username)
    expect(md).toContain(`# ${persona.displayName}`)
    expect(JSON.parse(palJson).palette).toHaveLength(4)
  })

  it('builds privacy-first share URLs excluding custom words by default', () => {
    const cfg = createDefaultConfig({
      seed: 'IQ-SHARE-77',
      wordAlchemy: {
        preferredWords: ['secretword'],
        requiredWords: [],
        excludedWords: [],
        prefix: '',
        suffix: '',
        initials: '',
        preserveExact: false,
        includeNumbers: false,
        creativity: 40,
      },
    })
    const privateUrl = buildShareUrl(cfg, false)
    expect(privateUrl).not.toContain('secretword')
    const publicUrl = buildShareUrl(cfg, true)
    expect(publicUrl).toContain('secretword')

    const parsed = parseHashRoute('#studio?seed=IQ-SHARE-77&a=cyberpunk&b=dark-academia&r=65')
    expect(parsed.workspace).toBe('studio')
    expect(parsed.seed).toBe('IQ-SHARE-77')
    expect(parsed.primaryAestheticId).toBe('cyberpunk')
    expect(parsed.secondaryAestheticId).toBe('dark-academia')
    expect(parsed.fusionRatio).toBe(65)
  })
})

describe('Vault Storage & Legacy Migration', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('migrates legacy v1 saved personas without losing data', () => {
    const legacy = [
      {
        aestheticId: 'dark-academia',
        aestheticLabel: 'Dark Academia',
        aestheticIcon: '✦',
        aura: 'Old soul',
        username: 'ladykeats',
        bio: 'reading dead poets · candlelight only · currently in 1849',
        palette: ['#1a1410', '#3d2817', '#8b6f47', '#d4a574'],
        traits: ['literary', 'autumnal', 'romantic', 'wistful'],
        signature: 'memento mori',
      },
    ]
    localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacy))

    const loaded = loadVaultFromStorage()
    expect(loaded.migratedCount).toBe(1)
    expect(loaded.data.entries).toHaveLength(1)
    expect(loaded.data.entries[0].persona.username).toBe('ladykeats')
    expect(loaded.data.entries[0].legacyMigrated).toBe(true)
    expect(localStorage.getItem(LEGACY_STORAGE_KEY)).not.toBeNull()
  })

  it('handles malformed storage and invalid JSON imports safely', () => {
    localStorage.setItem(VAULT_STORAGE_KEY, '{not valid json')
    const loaded = loadVaultFromStorage()
    expect(loaded.error).toBeTruthy()
    expect(loaded.data.entries).toEqual([])

    const badImport = parseVaultImportJson('{"hello": "world"}')
    expect(badImport.ok).toBe(false)
    if (!badImport.ok) {
      expect(badImport.error).toContain('Invalid JSON')
    }
  })
})
