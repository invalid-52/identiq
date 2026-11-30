import { useState } from 'react'
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  Download,
  Lock,
  Redo2,
  RefreshCw,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  Unlock,
  AlertTriangle,
  X,
} from 'lucide-react'
import { AESTHETICS } from '../../data/aesthetics'
import { IdentityDNA } from '../../components/generative/IdentityDNA'
import { AvatarRenderer } from '../../components/generative/AvatarRenderer'
import { IdentityArtifactCard } from './IdentityArtifactCard'
import { IdentityCopilot } from '../ai/IdentityCopilot'
import { buildPlainTextPersona } from '../../services/exports/exportService'
import { readableTextOn } from '../../engine/palette-engine/color'
import type { IdentityStore } from '../../hooks/useIdentityStore'
import type {
  BioLengthPreference,
  IdentityIntent,
  LengthPreference,
  LockableField,
  UsernameFormat,
  WritingStyle,
} from '../../types/identity'

interface StudioViewProps {
  store: IdentityStore
}

const INTENTS: { id: IdentityIntent; label: string }[] = [
  { id: 'creative-portfolio', label: 'Creative portfolio' },
  { id: 'personal-branding', label: 'Personal branding' },
  { id: 'developer-identity', label: 'Developer identity' },
  { id: 'artist-identity', label: 'Artist identity' },
  { id: 'content-creation', label: 'Content creation' },
  { id: 'gaming', label: 'Gaming' },
  { id: 'minimal-social', label: 'Minimal social profile' },
  { id: 'fictional-character', label: 'Fictional character' },
  { id: 'anonymous-alias', label: 'Anonymous creative alias' },
  { id: 'professional-profile', label: 'Professional profile' },
]

export function StudioView({ store }: StudioViewProps) {
  const { config, persona, locks } = store

  const [wordInput, setWordInput] = useState('')
  const [reqInput, setReqInput] = useState('')
  const [excInput, setExcInput] = useState('')
  const [interestInput, setInterestInput] = useState('')
  const [showAdvancedAlchemy, setShowAdvancedAlchemy] = useState(false)
  const [showAllControls, setShowAllControls] = useState(false)
  const [copiedFull, setCopiedFull] = useState(false)

  const addChip = (
    raw: string,
    list: string[],
    onCommit: (next: string[]) => void,
    clearInput: () => void,
  ) => {
    const tokens = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (tokens.length === 0) return
    const merged = Array.from(new Set([...list, ...tokens])).slice(0, 10)
    onCommit(merged)
    clearInput()
  }

  const updateAlchemy = (patch: Partial<typeof config.wordAlchemy>) => {
    store.applyConfigAndGenerate({
      wordAlchemy: { ...config.wordAlchemy, ...patch },
    })
  }

  const handleSurpriseMe = () => {
    const pool = AESTHETICS.filter((a) => a.id !== config.primaryAestheticId)
    const next = pool[Math.floor(Math.random() * pool.length)]
    store.applyConfigAndGenerate(
      {
        primaryAestheticId: next.id,
        secondaryAestheticId: null,
        fusionRatio: 100,
        artifactStyle: next.defaultArtifactStyle,
      },
      true,
    )
  }

  const handleCopyFull = async () => {
    const text = buildPlainTextPersona(persona, true)
    const ok = await store.copyToClipboard(text, 'Full persona copied to clipboard')
    if (ok) {
      setCopiedFull(true)
      setTimeout(() => setCopiedFull(false), 1600)
    }
  }

  const renderFieldHeader = (
    label: string,
    field: LockableField,
    copyValue?: string,
  ) => {
    const isLocked = locks[field]
    return (
      <div className="field-control-head">
        <span className="field-label">{label}</span>
        <div className="field-actions">
          {copyValue !== undefined && (
            <button
              type="button"
              className="mini-icon-btn"
              onClick={() => store.copyToClipboard(copyValue, `Copied ${label.toLowerCase()}`)}
              aria-label={`Copy ${label}`}
              title={`Copy ${label}`}
            >
              <Copy size={12} />
            </button>
          )}
          <button
            type="button"
            className="mini-icon-btn"
            onClick={() => store.regenerateField(field)}
            disabled={isLocked}
            aria-label={`Regenerate ${label}`}
            title={isLocked ? `${label} is locked` : `Regenerate ${label}`}
          >
            <RefreshCw size={12} />
          </button>
          <button
            type="button"
            className={`mini-icon-btn ${isLocked ? 'is-locked' : ''}`}
            onClick={() => store.toggleLock(field)}
            aria-pressed={isLocked}
            aria-label={isLocked ? `Unlock ${label}` : `Lock ${label}`}
            title={isLocked ? `Locked (preserved on regenerate)` : `Lock ${label}`}
          >
            {isLocked ? <Lock size={12} /> : <Unlock size={12} />}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="studio-page">
      {/* Top Studio Header */}
      <div className="studio-header">
        <div>
          <p className="section-eyebrow">IDENTITY STUDIO / 01</p>
          <h1 className="studio-title">Design your other self.</h1>
          <p className="studio-sub">
            Shape a universe that feels uniquely yours — deterministic, private,
            and infinitely remixable.
          </p>
        </div>

        <div className="studio-header-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={store.undo}
            disabled={!store.canUndo}
            aria-label="Undo last generation or edit"
            title="Undo"
          >
            <Undo2 size={14} />
            <span className="hide-sm">Undo</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={store.redo}
            disabled={!store.canRedo}
            aria-label="Redo generation or edit"
            title="Redo"
          >
            <Redo2 size={14} />
            <span className="hide-sm">Redo</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={store.resetStudio}
            aria-label="Reset studio configuration"
            title="Reset configuration"
          >
            <RotateCcw size={14} />
            <span className="hide-sm">Reset</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleSurpriseMe}
          >
            <Shuffle size={14} />
            <span>Surprise me</span>
          </button>
        </div>
      </div>

      <IdentityCopilot store={store} />

      {/* Warnings Banner if constraints conflict */}
      {persona.warnings.length > 0 && (
        <div className="warning-banner" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <div>
            {persona.warnings.map((w, idx) => (
              <p key={idx}>{w}</p>
            ))}
          </div>
        </div>
      )}

      {/* 3-Column Studio Grid */}
      <div className="studio-grid">
        {/* LEFT PANEL: Configuration */}
        <aside className="studio-panel studio-config" aria-label="Identity configuration">
          <div className="panel-head">
            <h2>Configuration</h2>
            <button
              type="button"
              className="btn-link"
              onClick={() => setShowAllControls((s) => !s)}
            >
              {showAllControls ? 'Compact view' : 'All controls'}
            </button>
          </div>

          <div className="control-group">
            <label htmlFor="primary-aesthetic-select" className="control-label">
              01 / PRIMARY AESTHETIC (30 WORLDS)
            </label>
            <select
              id="primary-aesthetic-select"
              className="studio-select"
              value={config.primaryAestheticId}
              onChange={(e) => {
                const aes = AESTHETICS.find((a) => a.id === e.target.value)
                store.applyConfigAndGenerate({
                  primaryAestheticId: e.target.value,
                  artifactStyle: aes?.defaultArtifactStyle ?? config.artifactStyle,
                })
              }}
            >
              {AESTHETICS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.icon} {a.label}
                </option>
              ))}
            </select>
          </div>

          {/* Word Alchemy */}
          <div className="control-group">
            <div className="control-label-row">
              <span className="control-label">02 / WORD ALCHEMY</span>
              <button
                type="button"
                className="btn-link"
                onClick={() => setShowAdvancedAlchemy((v) => !v)}
              >
                {showAdvancedAlchemy ? 'Hide rules' : 'Rules & exclusions'}
              </button>
            </div>

            <div className="chip-input-box">
              <div className="chip-list">
                {config.wordAlchemy.preferredWords.map((w) => (
                  <span key={w} className="word-chip">
                    <span>{w}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateAlchemy({
                          preferredWords: config.wordAlchemy.preferredWords.filter(
                            (x) => x !== w,
                          ),
                        })
                      }
                      aria-label={`Remove preferred word ${w}`}
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
              </div>
              <div className="chip-entry-row">
                <input
                  type="text"
                  value={wordInput}
                  onChange={(e) => setWordInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault()
                      addChip(
                        wordInput,
                        config.wordAlchemy.preferredWords,
                        (next) => updateAlchemy({ preferredWords: next }),
                        () => setWordInput(''),
                      )
                    }
                  }}
                  placeholder="Add word (e.g. nova, midnight)..."
                  aria-label="Add preferred word for Word Alchemy"
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() =>
                    addChip(
                      wordInput,
                      config.wordAlchemy.preferredWords,
                      (next) => updateAlchemy({ preferredWords: next }),
                      () => setWordInput(''),
                    )
                  }
                >
                  Add
                </button>
              </div>
            </div>

            {showAdvancedAlchemy && (
              <div className="alchemy-advanced">
                <div className="sub-control">
                  <label className="sub-label" htmlFor="req-word-input">
                    Must include (required keywords)
                  </label>
                  <div className="chip-list">
                    {config.wordAlchemy.requiredWords.map((w) => (
                      <span key={w} className="word-chip is-required">
                        <span>{w}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateAlchemy({
                              requiredWords: config.wordAlchemy.requiredWords.filter(
                                (x) => x !== w,
                              ),
                            })
                          }
                          aria-label={`Remove required word ${w}`}
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="chip-entry-row">
                    <input
                      id="req-word-input"
                      type="text"
                      value={reqInput}
                      onChange={(e) => setReqInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          addChip(
                            reqInput,
                            config.wordAlchemy.requiredWords,
                            (next) => updateAlchemy({ requiredWords: next }),
                            () => setReqInput(''),
                          )
                        }
                      }}
                      placeholder="Required keyword..."
                    />
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() =>
                        addChip(
                          reqInput,
                          config.wordAlchemy.requiredWords,
                          (next) => updateAlchemy({ requiredWords: next }),
                          () => setReqInput(''),
                        )
                      }
                    >
                      Add
                    </button>
                  </div>
                </div>

                <div className="sub-control">
                  <label className="sub-label" htmlFor="exc-word-input">
                    Excluded words
                  </label>
                  <div className="chip-list">
                    {config.wordAlchemy.excludedWords.map((w) => (
                      <span key={w} className="word-chip is-excluded">
                        <span>{w}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateAlchemy({
                              excludedWords: config.wordAlchemy.excludedWords.filter(
                                (x) => x !== w,
                              ),
                            })
                          }
                          aria-label={`Remove excluded word ${w}`}
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="chip-entry-row">
                    <input
                      id="exc-word-input"
                      type="text"
                      value={excInput}
                      onChange={(e) => setExcInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          addChip(
                            excInput,
                            config.wordAlchemy.excludedWords,
                            (next) => updateAlchemy({ excludedWords: next }),
                            () => setExcInput(''),
                          )
                        }
                      }}
                      placeholder="Exclude word..."
                    />
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() =>
                        addChip(
                          excInput,
                          config.wordAlchemy.excludedWords,
                          (next) => updateAlchemy({ excludedWords: next }),
                          () => setExcInput(''),
                        )
                      }
                    >
                      Add
                    </button>
                  </div>
                </div>

                <div className="two-col-mini">
                  <div>
                    <label className="sub-label" htmlFor="alchemy-prefix">
                      Prefix
                    </label>
                    <input
                      id="alchemy-prefix"
                      className="studio-input"
                      type="text"
                      value={config.wordAlchemy.prefix}
                      onChange={(e) => updateAlchemy({ prefix: e.target.value })}
                      placeholder="e.g. neo"
                    />
                  </div>
                  <div>
                    <label className="sub-label" htmlFor="alchemy-suffix">
                      Suffix
                    </label>
                    <input
                      id="alchemy-suffix"
                      className="studio-input"
                      type="text"
                      value={config.wordAlchemy.suffix}
                      onChange={(e) => updateAlchemy({ suffix: e.target.value })}
                      placeholder="e.g. lab"
                    />
                  </div>
                </div>

                <div className="two-col-mini">
                  <div>
                    <label className="sub-label" htmlFor="alchemy-initials">
                      Initials
                    </label>
                    <input
                      id="alchemy-initials"
                      className="studio-input"
                      type="text"
                      maxLength={4}
                      value={config.wordAlchemy.initials}
                      onChange={(e) => updateAlchemy({ initials: e.target.value })}
                      placeholder="e.g. NE"
                    />
                  </div>
                  <div className="checkbox-stack">
                    <label className="toggle-row">
                      <input
                        type="checkbox"
                        checked={config.wordAlchemy.preserveExact}
                        onChange={(e) =>
                          updateAlchemy({ preserveExact: e.target.checked })
                        }
                      />
                      <span>Exact words</span>
                    </label>
                    <label className="toggle-row">
                      <input
                        type="checkbox"
                        checked={config.wordAlchemy.includeNumbers}
                        onChange={(e) =>
                          updateAlchemy({ includeNumbers: e.target.checked })
                        }
                      />
                      <span>Optional digits</span>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="control-group">
            <div className="control-label-row">
              <label htmlFor="creativity-slider" className="control-label">
                03 / CREATIVITY &amp; MORPHING
              </label>
              <span className="mono-chip">{config.wordAlchemy.creativity}%</span>
            </div>
            <input
              id="creativity-slider"
              type="range"
              min={0}
              max={100}
              value={config.wordAlchemy.creativity}
              onChange={(e) =>
                updateAlchemy({ creativity: Number(e.target.value) })
              }
              className="studio-slider"
            />
            <div className="slider-hints">
              <span>Structured</span>
              <span>Abstract</span>
            </div>
          </div>

          <div className="control-group">
            <label htmlFor="username-format-select" className="control-label">
              04 / USERNAME FORMAT
            </label>
            <select
              id="username-format-select"
              className="studio-select"
              value={config.usernameFormat}
              onChange={(e) =>
                store.applyConfigAndGenerate({
                  usernameFormat: e.target.value as UsernameFormat,
                })
              }
            >
              <option value="dot">word.word (nova.archive)</option>
              <option value="underscore">word_word (nova_archive)</option>
              <option value="joined">wordword (midnightecho)</option>
              <option value="hyphen">word-word (nova-archive)</option>
              <option value="camel">camelCase (novaArchive)</option>
            </select>
          </div>

          <div className="control-group">
            <label htmlFor="intent-select" className="control-label">
              05 / IDENTITY INTENT
            </label>
            <select
              id="intent-select"
              className="studio-select"
              value={config.intent}
              onChange={(e) =>
                store.applyConfigAndGenerate({
                  intent: e.target.value as IdentityIntent,
                })
              }
            >
              {INTENTS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          {showAllControls && (
            <>
              <div className="control-group">
                <label htmlFor="custom-name-input" className="control-label">
                  06 / CUSTOM ALIAS OR NAME (OPTIONAL)
                </label>
                <input
                  id="custom-name-input"
                  className="studio-input"
                  type="text"
                  value={config.customName}
                  onChange={(e) =>
                    store.applyConfigAndGenerate({ customName: e.target.value })
                  }
                  placeholder="Leave blank to auto-generate..."
                />
              </div>

              <div className="control-group two-col-mini">
                <div>
                  <label htmlFor="u-len-select" className="control-label">
                    HANDLE LENGTH
                  </label>
                  <select
                    id="u-len-select"
                    className="studio-select"
                    value={config.usernameLength}
                    onChange={(e) =>
                      store.applyConfigAndGenerate({
                        usernameLength: e.target.value as LengthPreference,
                      })
                    }
                  >
                    <option value="short">Short</option>
                    <option value="medium">Medium</option>
                    <option value="long">Long</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="b-len-select" className="control-label">
                    BIO LENGTH
                  </label>
                  <select
                    id="b-len-select"
                    className="studio-select"
                    value={config.bioLength}
                    onChange={(e) =>
                      store.applyConfigAndGenerate({
                        bioLength: e.target.value as BioLengthPreference,
                      })
                    }
                  >
                    <option value="concise">Concise</option>
                    <option value="standard">Standard</option>
                    <option value="extended">Extended</option>
                  </select>
                </div>
              </div>

              <div className="control-group">
                <label htmlFor="writing-style-select" className="control-label">
                  WRITING STYLE
                </label>
                <select
                  id="writing-style-select"
                  className="studio-select"
                  value={config.writingStyle}
                  onChange={(e) =>
                    store.applyConfigAndGenerate({
                      writingStyle: e.target.value as WritingStyle,
                    })
                  }
                >
                  <option value="editorial">Editorial</option>
                  <option value="poetic">Poetic</option>
                  <option value="minimal">Minimal</option>
                  <option value="technical">Technical</option>
                  <option value="witty">Witty</option>
                </select>
              </div>

              <div className="control-group">
                <label htmlFor="interests-input" className="control-label">
                  CREATIVE INTERESTS
                </label>
                <div className="chip-list">
                  {config.interests.map((item) => (
                    <span key={item} className="word-chip">
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() =>
                          store.applyConfigAndGenerate({
                            interests: config.interests.filter((i) => i !== item),
                          })
                        }
                        aria-label={`Remove interest ${item}`}
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="chip-entry-row">
                  <input
                    id="interests-input"
                    className="studio-input"
                    type="text"
                    value={interestInput}
                    onChange={(e) => setInterestInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addChip(
                          interestInput,
                          config.interests,
                          (next) => store.applyConfigAndGenerate({ interests: next }),
                          () => setInterestInput(''),
                        )
                      }
                    }}
                    placeholder="Add interest (e.g. synth, film)..."
                  />
                </div>
              </div>

              <div className="control-group">
                <label htmlFor="expression-input" className="control-label">
                  PERSONALITY EXPRESSION
                </label>
                <input
                  id="expression-input"
                  className="studio-input"
                  type="text"
                  value={config.personalityExpression}
                  onChange={(e) =>
                    store.applyConfigAndGenerate({
                      personalityExpression: e.target.value,
                    })
                  }
                  placeholder="e.g. calm, nocturnal, sharp..."
                />
              </div>

              <div className="control-group">
                <div className="control-label-row">
                  <label htmlFor="color-pref-input" className="control-label">
                    ACCENT COLOR OVERRIDE
                  </label>
                  {config.colorPreference && (
                    <button
                      type="button"
                      className="btn-link"
                      onClick={() =>
                        store.applyConfigAndGenerate({ colorPreference: null })
                      }
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="color-pref-row">
                  <input
                    id="color-pref-input"
                    type="color"
                    value={config.colorPreference ?? persona.palette[2]}
                    onChange={(e) =>
                      store.applyConfigAndGenerate({ colorPreference: e.target.value })
                    }
                    className="color-picker-well"
                  />
                  <span className="mono-chip">
                    {config.colorPreference ? config.colorPreference.toUpperCase() : 'Auto from world'}
                  </span>
                </div>
              </div>
            </>
          )}

          <div className="control-group">
            <div className="control-label-row">
              <label htmlFor="seed-input" className="control-label">
                REPRODUCIBLE SEED
              </label>
              <button
                type="button"
                className="btn-link"
                onClick={() => store.copyToClipboard(config.seed, 'Seed copied')}
              >
                Copy seed
              </button>
            </div>
            <input
              id="seed-input"
              className="studio-input mono-input"
              type="text"
              value={config.seed}
              onChange={(e) =>
                store.applyConfigAndGenerate({ seed: e.target.value.toUpperCase() })
              }
              aria-label="Deterministic identity seed"
            />
          </div>

          <button
            type="button"
            className="btn btn-primary btn-generate-main"
            onClick={store.regenerateWithNewSeed}
          >
            <Sparkles size={16} aria-hidden="true" />
            <span>Generate identity</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={() => store.navigate('fusion')}
          >
            <SlidersHorizontal size={14} />
            <span>Blend two aesthetics in Fusion Lab</span>
          </button>
        </aside>

        {/* CENTER PANEL: Live Artifact + Alternatives + Identity DNA */}
        <section className="studio-center" aria-label="Interactive identity preview">
          <div className="studio-panel artifact-panel">
            <div className="panel-head">
              <span className="control-label">LIVE ARTIFACT</span>
              <span className="mono-chip">{persona.seed}</span>
            </div>

            <IdentityArtifactCard
              persona={persona}
              reducedMotion={store.reducedMotion}
              onCopyHex={(hex) =>
                store.copyToClipboard(hex.toUpperCase(), `Copied ${hex.toUpperCase()}`)
              }
            />

            {/* Username Alternatives */}
            <div className="alternatives-box">
              <div className="control-label-row">
                <span className="control-label">WORD ALCHEMY HANDLE ALTERNATIVES</span>
                <span className="hint-text">Click any handle to swap</span>
              </div>
              <div className="alt-handle-grid">
                {persona.usernameAlternatives.map((alt) => {
                  const isCurrent = alt === persona.username
                  return (
                    <button
                      key={alt}
                      type="button"
                      className={`alt-handle-chip ${isCurrent ? 'is-active' : ''}`}
                      onClick={() =>
                        store.updatePersona((prev) => ({ ...prev, username: alt }))
                      }
                      aria-pressed={isCurrent}
                    >
                      @{alt}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Identity DNA Visualization Module */}
          <div className="studio-panel dna-panel">
            <div className="dna-panel__copy">
              <span className="control-label">IDENTITY DNA</span>
              <h3>Harmonic Seed Fingerprint</h3>
              <p>
                A deterministic radial geometry woven from seed{' '}
                <code className="mono-inline">{persona.seed}</code> and your{' '}
                {persona.aestheticLabel} spectrum. Artistic representation only.
              </p>
              <div className="dna-spectrum-bar" aria-hidden="true">
                {persona.palette.map((hex, i) => (
                  <span key={i} style={{ background: hex }} />
                ))}
              </div>
            </div>
            <div className="dna-panel__visual">
              <IdentityDNA
                seed={persona.seed}
                palette={persona.palette}
                fusionRatio={persona.fusionRatio}
                size={180}
              />
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Precision Inline Editor & Field Locking */}
        <aside className="studio-panel studio-inspector" aria-label="Edit and lock identity fields">
          <div className="panel-head">
            <h2>Your identity</h2>
            <span className="hint-text">Inline edit &amp; lock</span>
          </div>

          <div className="inspector-field">
            {renderFieldHeader('DISPLAY NAME', 'displayName', persona.displayName)}
            <input
              type="text"
              className={`studio-input ${locks.displayName ? 'is-locked-input' : ''}`}
              value={persona.displayName}
              onChange={(e) =>
                store.updatePersona((prev) => ({
                  ...prev,
                  displayName: e.target.value,
                }))
              }
              aria-label="Display name"
            />
          </div>

          <div className="inspector-field">
            {renderFieldHeader('USERNAME', 'username', `@${persona.username}`)}
            <div className="prefix-input-wrap">
              <span>@</span>
              <input
                type="text"
                className={`studio-input mono-input ${locks.username ? 'is-locked-input' : ''}`}
                value={persona.username}
                onChange={(e) =>
                  store.updatePersona((prev) => ({
                    ...prev,
                    username: e.target.value.replace(/^@/, ''),
                  }))
                }
                aria-label="Username handle"
              />
            </div>
          </div>

          <div className="inspector-field">
            {renderFieldHeader('BIO', 'bio', persona.bio)}
            <textarea
              rows={3}
              className={`studio-textarea ${locks.bio ? 'is-locked-input' : ''}`}
              value={persona.bio}
              onChange={(e) =>
                store.updatePersona((prev) => ({ ...prev, bio: e.target.value }))
              }
              aria-label="Persona bio"
            />
          </div>

          <div className="inspector-field">
            {renderFieldHeader('COLOR PALETTE', 'palette', persona.palette.join(' · '))}
            <div className="inspector-palette-grid">
              {persona.palette.map((hex, i) => (
                <button
                  key={`${hex}-${i}`}
                  type="button"
                  className="inspector-swatch"
                  style={{ background: hex }}
                  onClick={() =>
                    store.copyToClipboard(hex.toUpperCase(), `Copied ${hex.toUpperCase()}`)
                  }
                  title={`Click to copy ${hex.toUpperCase()}`}
                  aria-label={`Copy swatch ${hex.toUpperCase()}`}
                >
                  <span style={{ color: readableTextOn(hex), textShadow: 'none' }}>
                    {hex.toUpperCase()}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="inspector-field">
            {renderFieldHeader('SIGNATURE', 'signature', persona.signature)}
            <input
              type="text"
              className={`studio-input ${locks.signature ? 'is-locked-input' : ''}`}
              value={persona.signature}
              onChange={(e) =>
                store.updatePersona((prev) => ({
                  ...prev,
                  signature: e.target.value,
                }))
              }
              aria-label="Identity signature"
            />
          </div>

          <div className="inspector-field">
            {renderFieldHeader('EXPRESSIVE TRAITS', 'traits', persona.traits.join(', '))}
            <div className="trait-list">
              {persona.traits.map((t, idx) => (
                <span key={`${t}-${idx}`} className="trait-pill">
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div className="inspector-field">
            {renderFieldHeader('PROCEDURAL AVATAR', 'avatar')}
            <div className="inspector-avatar-row">
              <AvatarRenderer config={persona.avatar} size={56} />
              <div className="inspector-avatar-meta">
                <span>Style: {persona.avatar.style}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => store.navigate('avatar')}
                >
                  Customize in Avatar Studio
                </button>
              </div>
            </div>
          </div>

          <div className="inspector-cta-stack">
            <button
              type="button"
              className={`btn ${store.isCurrentSaved ? 'btn-saved' : 'btn-secondary'}`}
              onClick={() => store.saveCurrentToVault(null)}
            >
              <Bookmark size={15} />
              <span>{store.isCurrentSaved ? 'Saved in Vault' : 'Save to vault'}</span>
            </button>

            <div className="two-col-mini">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleCopyFull}
              >
                {copiedFull ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedFull ? 'Copied' : 'Copy all'}</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => store.navigate('export')}
              >
                <Download size={14} />
                <span>Export &amp; Preview</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
