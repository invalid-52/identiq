import { useCallback, useEffect, useMemo, useState } from 'react'
import { getAestheticById } from '../data/aesthetics'
import {
  createDefaultConfig,
  generatePersona,
} from '../engine/generator/personaGenerator'
import { generateSeedCode } from '../engine/seeded-random/prng'
import { contrastRatio, interpolateHex } from '../engine/palette-engine/color'
import {
  createEmptyVault,
  loadVaultFromStorage,
  saveVaultToStorage,
} from '../services/storage/vaultStorage'
import { parseHashRoute } from '../services/sharing/shareService'
import type {
  AppearanceMode,
  AvatarConfig,
  FieldLocks,
  LockableField,
  Persona,
  PersonaConfig,
  SavedPersonaEntry,
  VaultStoreData,
  WorkspaceId,
} from '../types/identity'

const DEFAULT_LOCKS: FieldLocks = {
  username: false,
  displayName: false,
  bio: false,
  palette: false,
  signature: false,
  avatar: false,
  traits: false,
}

const MAX_HISTORY = 30

interface HistorySnapshot {
  config: PersonaConfig
  persona: Persona
}

export function useIdentityStore() {
  const initialRoute = useMemo(() => {
    if (typeof window === 'undefined') return { workspace: 'discover' as WorkspaceId }
    return parseHashRoute(window.location.hash)
  }, [])

  const initialConfig = useMemo(() => {
    return createDefaultConfig({
      ...(initialRoute.seed ? { seed: initialRoute.seed } : {}),
      ...(initialRoute.primaryAestheticId
        ? { primaryAestheticId: initialRoute.primaryAestheticId }
        : {}),
      ...(initialRoute.secondaryAestheticId !== undefined
        ? { secondaryAestheticId: initialRoute.secondaryAestheticId }
        : {}),
      ...(initialRoute.fusionRatio !== undefined
        ? { fusionRatio: initialRoute.fusionRatio }
        : {}),
    })
  }, [initialRoute])

  const [workspace, setWorkspaceState] = useState<WorkspaceId>(initialRoute.workspace)
  const [appearance, setAppearance] = useState<AppearanceMode>('dark')
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  const [config, setConfig] = useState<PersonaConfig>(initialConfig)
  const [persona, setPersona] = useState<Persona>(() => generatePersona(initialConfig))
  const [locks, setLocks] = useState<FieldLocks>(DEFAULT_LOCKS)

  const [past, setPast] = useState<HistorySnapshot[]>([])
  const [future, setFuture] = useState<HistorySnapshot[]>([])

  const [vault, setVault] = useState<VaultStoreData>(() => createEmptyVault())
  const [vaultNotice, setVaultNotice] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState<string>('')

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    setAnnouncement(msg)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  // Load Vault + migrate legacy localStorage key on mount
  useEffect(() => {
    const loaded = loadVaultFromStorage()
    setVault(loaded.data)
    if (loaded.migratedCount > 0) {
      setVaultNotice(
        `Migrated ${loaded.migratedCount} saved persona${loaded.migratedCount > 1 ? 's' : ''} from your previous session.`,
      )
    } else if (loaded.error) {
      setVaultNotice(loaded.error)
    }
  }, [])

  // Persist Vault on change
  const persistVault = useCallback((nextVault: VaultStoreData) => {
    setVault(nextVault)
    const res = saveVaultToStorage(nextVault)
    if (!res.ok && res.error) {
      setVaultNotice(res.error)
    }
  }, [])

  // Sync URL hash navigation
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute(window.location.hash)
      setWorkspaceState(parsed.workspace)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const navigate = useCallback((ws: WorkspaceId) => {
    setWorkspaceState(ws)
    if (typeof window !== 'undefined') {
      const targetHash = `#${ws}`
      if (!window.location.hash.startsWith(targetHash)) {
        window.history.pushState(null, '', targetHash)
      }
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  }, [])

  // Sync appearance & aesthetic adaptive CSS custom properties onto documentElement
  useEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    root.setAttribute('data-appearance', appearance)
    root.setAttribute('data-reduced-motion', reducedMotion ? 'true' : 'false')

    const primaryAes = getAestheticById(config.primaryAestheticId)
    const secondaryAes = config.secondaryAestheticId
      ? getAestheticById(config.secondaryAestheticId)
      : null

    const r01 = secondaryAes ? config.fusionRatio / 100 : 1
    const rawAccent = secondaryAes
      ? interpolateHex(primaryAes.theme.accent, secondaryAes.theme.accent, r01)
      : primaryAes.theme.accent
    const accentSec = secondaryAes
      ? interpolateHex(
          primaryAes.theme.accentSecondary,
          secondaryAes.theme.accentSecondary,
          r01,
        )
      : primaryAes.theme.accentSecondary

    const accent =
      appearance === 'light' && contrastRatio(rawAccent, '#F6F4EF') < 4.2
        ? interpolateHex(rawAccent, '#141418', 0.45)
        : rawAccent

    root.style.setProperty('--theme-accent', accent)
    root.style.setProperty('--theme-accent-2', accentSec)
    root.style.setProperty('--theme-glow', primaryAes.theme.glow)
    root.style.setProperty('--theme-surface-tint', primaryAes.theme.surfaceTint)
    root.style.setProperty(
      '--theme-display-font',
      primaryAes.theme.displayMode === 'serif'
        ? "'Instrument Serif', Georgia, serif"
        : primaryAes.theme.displayMode === 'mono'
          ? "'JetBrains Mono', monospace"
          : "'Space Grotesk', 'Inter', sans-serif",
    )
    root.setAttribute('data-atmosphere', primaryAes.theme.atmosphere)
  }, [appearance, reducedMotion, config.primaryAestheticId, config.secondaryAestheticId, config.fusionRatio])

  const commitGeneration = useCallback(
    (nextConfig: PersonaConfig, overrideAvatar?: AvatarConfig | null) => {
      setPast((prev) => [...prev.slice(-(MAX_HISTORY - 1)), { config, persona }])
      setFuture([])
      const nextPersona = generatePersona(nextConfig, {
        previousPersona: persona,
        locks,
        overrideAvatar,
      })
      setConfig(nextConfig)
      setPersona(nextPersona)
      setAnnouncement(
        `Generated identity ${nextPersona.displayName}, handle @${nextPersona.username}, in ${nextPersona.aestheticLabel}.`,
      )
    },
    [config, persona, locks],
  )

  const regenerateWithNewSeed = useCallback(() => {
    const nextSeed = generateSeedCode()
    commitGeneration({ ...config, seed: nextSeed })
  }, [config, commitGeneration])

  const applyConfigAndGenerate = useCallback(
    (partial: Partial<PersonaConfig>, newSeed = false) => {
      const nextConfig: PersonaConfig = {
        ...config,
        ...partial,
        seed: newSeed ? generateSeedCode() : (partial.seed ?? config.seed),
      }
      commitGeneration(nextConfig)
    },
    [config, commitGeneration],
  )

  const regenerateField = useCallback(
    (field: LockableField) => {
      const tempSeed = generateSeedCode()
      const fresh = generatePersona({ ...config, seed: tempSeed })
      setPast((prev) => [...prev.slice(-(MAX_HISTORY - 1)), { config, persona }])
      setFuture([])
      setPersona((prev) => {
        const next = { ...prev, updatedAt: new Date().toISOString() }
        if (field === 'username') {
          next.username = fresh.username
          next.usernameAlternatives = fresh.usernameAlternatives
        } else if (field === 'displayName') {
          next.displayName = fresh.displayName
        } else if (field === 'bio') {
          next.bio = fresh.bio
          next.extendedBio = fresh.extendedBio
          next.platformBios = fresh.platformBios
        } else if (field === 'palette') {
          next.palette = fresh.palette
          next.avatar = {
            ...prev.avatar,
            primaryColor: fresh.palette[2],
            secondaryColor: fresh.palette[3],
            bgColor: fresh.palette[0],
          }
        } else if (field === 'signature') {
          next.signature = fresh.signature
        } else if (field === 'traits') {
          next.traits = fresh.traits
        } else if (field === 'avatar') {
          next.avatar = fresh.avatar
        }
        return next
      })
      showToast(`Regenerated ${field}`)
    },
    [config, persona, showToast],
  )

  const toggleLock = useCallback((field: LockableField) => {
    setLocks((prev) => ({ ...prev, [field]: !prev[field] }))
  }, [])

  const updatePersona = useCallback(
    (updater: (prev: Persona) => Persona) => {
      setPast((prev) => [...prev.slice(-(MAX_HISTORY - 1)), { config, persona }])
      setFuture([])
      setPersona((prev) => ({ ...updater(prev), updatedAt: new Date().toISOString() }))
    },
    [config, persona],
  )

  const undo = useCallback(() => {
    if (past.length === 0) return
    const previous = past[past.length - 1]
    setPast((prev) => prev.slice(0, -1))
    setFuture((prev) => [{ config, persona }, ...prev.slice(0, MAX_HISTORY - 1)])
    setConfig(previous.config)
    setPersona(previous.persona)
    showToast('Undid last change')
  }, [past, config, persona, showToast])

  const redo = useCallback(() => {
    if (future.length === 0) return
    const next = future[0]
    setFuture((prev) => prev.slice(1))
    setPast((prev) => [...prev.slice(-(MAX_HISTORY - 1)), { config, persona }])
    setConfig(next.config)
    setPersona(next.persona)
    showToast('Restored change')
  }, [future, config, persona, showToast])

  const resetStudio = useCallback(() => {
    const freshConfig = createDefaultConfig({ seed: generateSeedCode() })
    setLocks(DEFAULT_LOCKS)
    commitGeneration(freshConfig)
    showToast('Configuration reset')
  }, [commitGeneration, showToast])

  const copyToClipboard = useCallback(
    async (text: string, message = 'Copied to clipboard') => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text)
          showToast(message)
          return true
        }
      } catch {
        // fallback below
      }
      try {
        const el = document.createElement('textarea')
        el.value = text
        el.setAttribute('readonly', '')
        el.style.position = 'fixed'
        el.style.opacity = '0'
        document.body.appendChild(el)
        el.select()
        const ok = document.execCommand('copy')
        document.body.removeChild(el)
        showToast(ok ? message : 'Clipboard unavailable — copy manually')
        return ok
      } catch {
        showToast('Clipboard unavailable — copy manually')
        return false
      }
    },
    [showToast],
  )

  // Vault operations
  const isCurrentSaved = useMemo(() => {
    return vault.entries.some(
      (e) =>
        e.persona.username === persona.username &&
        e.persona.bio === persona.bio &&
        e.persona.seed === persona.seed,
    )
  }, [vault.entries, persona])

  const saveCurrentToVault = useCallback(
    (collectionId: string | null = null) => {
      if (isCurrentSaved) {
        const filtered = vault.entries.filter(
          (e) =>
            !(
              e.persona.username === persona.username &&
              e.persona.bio === persona.bio &&
              e.persona.seed === persona.seed
            ),
        )
        persistVault({ ...vault, entries: filtered })
        showToast('Removed from Identity Vault')
        return
      }
      const now = new Date().toISOString()
      const entry: SavedPersonaEntry = {
        id: `entry_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        persona,
        config,
        favorite: false,
        collectionId,
        savedAt: now,
        updatedAt: now,
      }
      persistVault({ ...vault, entries: [entry, ...vault.entries] })
      showToast('Saved to Identity Vault')
    },
    [isCurrentSaved, vault, persona, config, persistVault, showToast],
  )

  const toggleFavoriteEntry = useCallback(
    (entryId: string) => {
      const next = vault.entries.map((e) =>
        e.id === entryId ? { ...e, favorite: !e.favorite, updatedAt: new Date().toISOString() } : e,
      )
      persistVault({ ...vault, entries: next })
    },
    [vault, persistVault],
  )

  const renameEntry = useCallback(
    (entryId: string, newDisplayName: string) => {
      const clean = newDisplayName.trim()
      if (!clean) return
      const next = vault.entries.map((e) =>
        e.id === entryId
          ? {
              ...e,
              persona: { ...e.persona, displayName: clean },
              updatedAt: new Date().toISOString(),
            }
          : e,
      )
      persistVault({ ...vault, entries: next })
      showToast('Identity renamed')
    },
    [vault, persistVault, showToast],
  )

  const duplicateEntry = useCallback(
    (entryId: string) => {
      const found = vault.entries.find((e) => e.id === entryId)
      if (!found) return
      const now = new Date().toISOString()
      const copy: SavedPersonaEntry = {
        ...found,
        id: `entry_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        persona: {
          ...found.persona,
          displayName: `${found.persona.displayName} (Copy)`,
        },
        savedAt: now,
        updatedAt: now,
      }
      persistVault({ ...vault, entries: [copy, ...vault.entries] })
      showToast('Duplicated identity')
    },
    [vault, persistVault, showToast],
  )

  const deleteEntry = useCallback(
    (entryId: string) => {
      persistVault({
        ...vault,
        entries: vault.entries.filter((e) => e.id !== entryId),
      })
      showToast('Deleted from vault')
    },
    [vault, persistVault, showToast],
  )

  const assignEntryCollection = useCallback(
    (entryId: string, collectionId: string | null) => {
      persistVault({
        ...vault,
        entries: vault.entries.map((e) =>
          e.id === entryId ? { ...e, collectionId, updatedAt: new Date().toISOString() } : e,
        ),
      })
    },
    [vault, persistVault],
  )

  const createCollection = useCallback(
    (name: string, description = '') => {
      const clean = name.trim()
      if (!clean) return
      const newCol = {
        id: `col_${Date.now()}`,
        name: clean,
        description,
        createdAt: new Date().toISOString(),
      }
      persistVault({ ...vault, collections: [...vault.collections, newCol] })
      showToast(`Created collection "${clean}"`)
    },
    [vault, persistVault, showToast],
  )

  const deleteCollection = useCallback(
    (colId: string) => {
      persistVault({
        ...vault,
        collections: vault.collections.filter((c) => c.id !== colId),
        entries: vault.entries.map((e) =>
          e.collectionId === colId ? { ...e, collectionId: null } : e,
        ),
      })
      showToast('Collection removed')
    },
    [vault, persistVault, showToast],
  )

  const restoreSavedEntry = useCallback(
    (entry: SavedPersonaEntry) => {
      setPast((prev) => [...prev.slice(-(MAX_HISTORY - 1)), { config, persona }])
      setFuture([])
      if (entry.config) {
        setConfig(entry.config)
      } else {
        setConfig((prev) => ({
          ...prev,
          seed: entry.persona.seed,
          primaryAestheticId: entry.persona.aestheticId,
          secondaryAestheticId: entry.persona.secondaryAestheticId,
          fusionRatio: entry.persona.fusionRatio,
          artifactStyle: entry.persona.artifactStyle,
        }))
      }
      setPersona(entry.persona)
      navigate('studio')
      showToast(`Loaded "${entry.persona.displayName}" into Studio`)
    },
    [config, persona, navigate, showToast],
  )

  const clearVault = useCallback(() => {
    persistVault(createEmptyVault())
    showToast('Vault cleared')
  }, [persistVault, showToast])

  const importVaultJson = useCallback(
    async (jsonText: string) => {
      const { parseVaultImportJson } = await import('../services/storage/vaultImport')
      const parsed = parseVaultImportJson(jsonText)
      if (!parsed.ok) {
        showToast(parsed.error)
        return { ok: false, error: parsed.error }
      }
      const existingIds = new Set(vault.entries.map((e) => e.id))
      const newEntries = parsed.entries.filter((e) => !existingIds.has(e.id))
      const existingColIds = new Set(vault.collections.map((c) => c.id))
      const newCols = parsed.collections.filter((c) => !existingColIds.has(c.id))
      persistVault({
        ...vault,
        entries: [...newEntries, ...vault.entries],
        collections: [...vault.collections, ...newCols],
      })
      showToast(`Imported ${newEntries.length} identit${newEntries.length === 1 ? 'y' : 'ies'}`)
      return { ok: true, count: newEntries.length }
    },
    [vault, persistVault, showToast],
  )

  return {
    workspace,
    navigate,
    appearance,
    setAppearance,
    reducedMotion,
    setReducedMotion,
    config,
    persona,
    locks,
    toggleLock,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    undo,
    redo,
    resetStudio,
    regenerateWithNewSeed,
    applyConfigAndGenerate,
    regenerateField,
    updatePersona,
    copyToClipboard,
    vault,
    vaultNotice,
    dismissVaultNotice: () => setVaultNotice(null),
    isCurrentSaved,
    saveCurrentToVault,
    toggleFavoriteEntry,
    renameEntry,
    duplicateEntry,
    deleteEntry,
    assignEntryCollection,
    createCollection,
    deleteCollection,
    restoreSavedEntry,
    clearVault,
    importVaultJson,
    toast,
    showToast,
    announcement,
  }
}

export type IdentityStore = ReturnType<typeof useIdentityStore>
