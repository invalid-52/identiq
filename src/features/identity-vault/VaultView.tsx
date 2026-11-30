import { useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Bookmark,
  Columns2,
  CopyPlus,
  Download,
  FolderPlus,
  Pencil,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { AESTHETICS } from '../../data/aesthetics'
import { AvatarRenderer } from '../../components/generative/AvatarRenderer'
import { IdentityDNA } from '../../components/generative/IdentityDNA'
import { downloadTextFile } from '../../services/exports/exportService'
import type { IdentityStore } from '../../hooks/useIdentityStore'
import type { SavedPersonaEntry } from '../../types/identity'

interface VaultViewProps {
  store: IdentityStore
}

export function VaultView({ store }: VaultViewProps) {
  const { vault } = store
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')
  const [aesFilter, setAesFilter] = useState('all')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [activeCollection, setActiveCollection] = useState<string>('all')
  const [newColName, setNewColName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [confirmClear, setConfirmClear] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase()
    return vault.entries.filter((entry) => {
      if (onlyFavorites && !entry.favorite) return false
      if (aesFilter !== 'all' && entry.persona.aestheticId !== aesFilter) return false
      if (activeCollection !== 'all' && entry.collectionId !== activeCollection) return false
      if (!q) return true
      return (
        entry.persona.displayName.toLowerCase().includes(q) ||
        entry.persona.username.toLowerCase().includes(q) ||
        entry.persona.aestheticLabel.toLowerCase().includes(q) ||
        entry.persona.bio.toLowerCase().includes(q) ||
        entry.persona.traits.some((t) => t.toLowerCase().includes(q))
      )
    })
  }, [vault.entries, onlyFavorites, aesFilter, activeCollection, query])

  const comparedEntries = useMemo(
    () =>
      compareIds
        .map((id) => vault.entries.find((e) => e.id === id))
        .filter((e): e is SavedPersonaEntry => Boolean(e)),
    [compareIds, vault.entries],
  )

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev.slice(-2), id],
    )
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImportError(null)
    const text = await file.text()
    const res = await store.importVaultJson(text)
    if (!res.ok && res.error) {
      setImportError(res.error)
    }
    e.target.value = ''
  }

  const handleExportVault = () => {
    downloadTextFile(
      JSON.stringify(vault, null, 2),
      `identiq-vault-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json',
    )
    store.showToast('Exported Identity Vault JSON')
  }

  return (
    <div className="vault-page">
      <div className="studio-header">
        <div>
          <p className="section-eyebrow">IDENTITY VAULT / 04</p>
          <h1 className="studio-title">Your personal archive.</h1>
          <p className="studio-sub">
            Organize saved identities, group them into collections, compare
            palettes side-by-side, and export/import portable JSON backups.
          </p>
        </div>

        <div className="studio-header-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={handleImportFile}
            aria-label="Import Vault JSON file"
          />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={14} />
            <span>Import JSON</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleExportVault}
            disabled={vault.entries.length === 0}
          >
            <Download size={14} />
            <span>Export Vault</span>
          </button>
          {vault.entries.length > 0 && (
            <button
              type="button"
              className={`btn btn-sm ${confirmClear ? 'btn-danger' : 'btn-ghost'}`}
              onClick={() => {
                if (confirmClear) {
                  store.clearVault()
                  setConfirmClear(false)
                  setCompareIds([])
                } else {
                  setConfirmClear(true)
                  setTimeout(() => setConfirmClear(false), 3500)
                }
              }}
            >
              <Trash2 size={14} />
              <span>{confirmClear ? 'Confirm Clear All?' : 'Clear All'}</span>
            </button>
          )}
        </div>
      </div>

      {store.vaultNotice && (
        <div className="info-banner" role="status">
          <span>{store.vaultNotice}</span>
          <button type="button" className="btn-link" onClick={store.dismissVaultNotice}>
            Dismiss
          </button>
        </div>
      )}

      {importError && (
        <div className="warning-banner" role="alert">
          <p>{importError}</p>
        </div>
      )}

      {/* Collections & Filters */}
      <section className="studio-panel vault-controls">
        <div className="vault-filter-row">
          <div className="multiverse-search" style={{ flex: 1 }}>
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search saved names, @handles, traits, bios..."
              aria-label="Search saved identities"
            />
          </div>

          <select
            className="studio-select"
            style={{ width: 'auto', minWidth: 180 }}
            value={aesFilter}
            onChange={(e) => setAesFilter(e.target.value)}
            aria-label="Filter by aesthetic"
          >
            <option value="all">All aesthetics</option>
            {AESTHETICS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className={`btn btn-sm ${onlyFavorites ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setOnlyFavorites((f) => !f)}
            aria-pressed={onlyFavorites}
          >
            <Star size={14} />
            <span>Favorites</span>
          </button>
        </div>

        <div className="vault-collections-bar">
          <div className="category-pills">
            <button
              type="button"
              className={`cat-pill ${activeCollection === 'all' ? 'is-active' : ''}`}
              onClick={() => setActiveCollection('all')}
            >
              All ({vault.entries.length})
            </button>
            {vault.collections.map((col) => (
              <div key={col.id} className="collection-pill-wrap">
                <button
                  type="button"
                  className={`cat-pill ${activeCollection === col.id ? 'is-active' : ''}`}
                  onClick={() => setActiveCollection(col.id)}
                >
                  {col.name} (
                  {vault.entries.filter((e) => e.collectionId === col.id).length})
                </button>
                {col.id !== 'col_favorites' && (
                  <button
                    type="button"
                    className="mini-icon-btn"
                    onClick={() => {
                      store.deleteCollection(col.id)
                      if (activeCollection === col.id) setActiveCollection('all')
                    }}
                    aria-label={`Delete collection ${col.name}`}
                  >
                    <X size={11} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <form
            className="new-col-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (!newColName.trim()) return
              store.createCollection(newColName)
              setNewColName('')
            }}
          >
            <input
              type="text"
              className="studio-input"
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder="New collection..."
              aria-label="New collection name"
            />
            <button type="submit" className="btn btn-ghost btn-sm" aria-label="Create collection">
              <FolderPlus size={14} />
              <span>Add</span>
            </button>
          </form>
        </div>
      </section>

      {/* Comparison Drawer */}
      {comparedEntries.length >= 2 && (
        <section className="studio-panel compare-panel" aria-label="Compare selected identities">
          <div className="panel-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Columns2 size={16} />
              <h2>Comparing {comparedEntries.length} Identities</h2>
            </div>
            <button
              type="button"
              className="btn-link"
              onClick={() => setCompareIds([])}
            >
              Clear comparison
            </button>
          </div>
          <div className="compare-grid">
            {comparedEntries.map((entry) => (
              <div key={entry.id} className="compare-col">
                <div className="compare-col__head">
                  <AvatarRenderer config={entry.persona.avatar} size={48} />
                  <div>
                    <strong>{entry.persona.displayName}</strong>
                    <p className="mono-handle">@{entry.persona.username}</p>
                    <span className="eyebrow-tag">{entry.persona.aestheticLabel}</span>
                  </div>
                </div>
                <p className="compare-bio">&ldquo;{entry.persona.bio}&rdquo;</p>
                <div className="mini-swatches">
                  {entry.persona.palette.map((hex, i) => (
                    <span key={i} className="mini-swatch" style={{ background: hex }} title={hex} />
                  ))}
                </div>
                <div className="trait-list">
                  {entry.persona.traits.map((t) => (
                    <span key={t} className="trait-pill">
                      {t}
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}>
                  <IdentityDNA seed={entry.persona.seed} palette={entry.persona.palette} size={110} compact />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Vault Entries Grid */}
      {filteredEntries.length === 0 ? (
        <div className="studio-panel vault-empty">
          <Bookmark size={28} aria-hidden="true" />
          <h3>
            {vault.entries.length === 0
              ? 'Your Identity Vault is empty'
              : 'No saved identities match your filters'}
          </h3>
          <p>
            {vault.entries.length === 0
              ? 'Craft an identity in the Studio and click "Save to vault" to collect it locally on your device.'
              : 'Try clearing your search query or aesthetic filter.'}
          </p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => store.navigate('studio')}
          >
            <span>Open Identity Studio</span>
            <ArrowUpRight size={14} />
          </button>
        </div>
      ) : (
        <div className="vault-grid">
          {filteredEntries.map((entry) => {
            const isComparing = compareIds.includes(entry.id)
            const isEditing = editingId === entry.id
            return (
              <article key={entry.id} className="vault-card">
                <div className="vault-card__top">
                  <AvatarRenderer config={entry.persona.avatar} size={52} />
                  <div className="vault-card__titles">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          store.renameEntry(entry.id, editingName)
                          setEditingId(null)
                        }}
                        className="inline-rename-form"
                      >
                        <input
                          type="text"
                          className="studio-input"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          autoFocus
                        />
                        <button type="submit" className="btn btn-primary btn-xs">
                          Save
                        </button>
                      </form>
                    ) : (
                      <h3>{entry.persona.displayName}</h3>
                    )}
                    <p className="mono-handle">@{entry.persona.username}</p>
                    <span className="eyebrow-tag">{entry.persona.aestheticLabel}</span>
                  </div>

                  <button
                    type="button"
                    className={`mini-icon-btn ${entry.favorite ? 'is-fav' : ''}`}
                    onClick={() => store.toggleFavoriteEntry(entry.id)}
                    aria-pressed={entry.favorite}
                    aria-label={entry.favorite ? 'Remove favorite' : 'Favorite identity'}
                    title="Favorite"
                  >
                    <Star size={14} fill={entry.favorite ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <p className="vault-card__bio">&ldquo;{entry.persona.bio}&rdquo;</p>

                <div className="vault-card__mid">
                  <div className="mini-swatches">
                    {entry.persona.palette.map((hex, i) => (
                      <span
                        key={i}
                        className="mini-swatch"
                        style={{ background: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                  <select
                    className="vault-col-select"
                    value={entry.collectionId ?? ''}
                    onChange={(e) =>
                      store.assignEntryCollection(entry.id, e.target.value || null)
                    }
                    aria-label={`Assign collection for ${entry.persona.displayName}`}
                  >
                    <option value="">No collection</option>
                    {vault.collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="vault-card__actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-xs"
                    onClick={() => store.restoreSavedEntry(entry)}
                  >
                    <span>Load</span>
                    <ArrowUpRight size={12} />
                  </button>
                  <button
                    type="button"
                    className={`btn btn-xs ${isComparing ? 'btn-secondary' : 'btn-ghost'}`}
                    onClick={() => toggleCompare(entry.id)}
                    aria-pressed={isComparing}
                  >
                    <Columns2 size={12} />
                    <span>{isComparing ? 'Comparing' : 'Compare'}</span>
                  </button>
                  <button
                    type="button"
                    className="mini-icon-btn"
                    onClick={() => {
                      setEditingId(entry.id)
                      setEditingName(entry.persona.displayName)
                    }}
                    aria-label="Rename identity"
                    title="Rename"
                  >
                    <Pencil size={12} />
                  </button>
                  <button
                    type="button"
                    className="mini-icon-btn"
                    onClick={() => store.duplicateEntry(entry.id)}
                    aria-label="Duplicate identity"
                    title="Duplicate"
                  >
                    <CopyPlus size={12} />
                  </button>
                  <button
                    type="button"
                    className="mini-icon-btn"
                    onClick={() => store.deleteEntry(entry.id)}
                    aria-label="Delete identity"
                    title="Delete"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
