import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, ArrowUpRight, Pause, Play, Search, Sparkles } from 'lucide-react'
import { AESTHETICS, AESTHETIC_CATEGORIES } from '../../data/aesthetics'
import { generatePersona, createDefaultConfig } from '../../engine/generator/personaGenerator'
import { IdentityCore } from '../../components/generative/IdentityCore'
import { AvatarRenderer } from '../../components/generative/AvatarRenderer'
import { IdentiqWordmark } from '../../components/branding/IdentiqWordmark'
import type { IdentityStore } from '../../hooks/useIdentityStore'
import type { AestheticCategory } from '../../types/identity'

interface DiscoverViewProps {
  store: IdentityStore
}

const SHOWCASE_IDS = ['cosmic-explorer', 'dark-academia', 'cyberpunk', 'solarpunk']

export function DiscoverView({ store }: DiscoverViewProps) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<AestheticCategory | 'all'>('all')
  const [activeShowcaseIdx, setActiveShowcaseIdx] = useState(0)
  const [autoRotate, setAutoRotate] = useState(true)
  const rotating = autoRotate && !store.reducedMotion

  const showcasePersonas = useMemo(() => {
    return SHOWCASE_IDS.map((id, idx) =>
      generatePersona(
        createDefaultConfig({
          primaryAestheticId: id,
          seed: `IQ-SHOW-${104 + idx * 17}`,
        }),
      ),
    )
  }, [])

  useEffect(() => {
    if (!rotating) return
    let timer: ReturnType<typeof setInterval>
    const syncRotation = () => {
      clearInterval(timer)
      if (!document.hidden) {
        timer = setInterval(() => {
          setActiveShowcaseIdx((prev) => (prev + 1) % showcasePersonas.length)
        }, 4500)
      }
    }
    syncRotation()
    document.addEventListener('visibilitychange', syncRotation)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', syncRotation)
    }
  }, [rotating, showcasePersonas.length])

  const activeShowcase = showcasePersonas[activeShowcaseIdx]
  const currentAes = useMemo(
    () => AESTHETICS.find((a) => a.id === store.config.primaryAestheticId) ?? AESTHETICS[0],
    [store.config.primaryAestheticId],
  )

  const filteredAesthetics = useMemo(() => {
    const q = search.trim().toLowerCase()
    return AESTHETICS.filter((a) => {
      if (category !== 'all' && a.category !== category) return false
      if (!q) return true
      return (
        a.label.toLowerCase().includes(q) ||
        a.aura.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.visualMotifs.some((m) => m.toLowerCase().includes(q))
      )
    })
  }, [search, category])

  const scrollToMultiverse = () => {
    document.getElementById('aesthetic-multiverse')?.scrollIntoView({
      behavior: store.reducedMotion ? 'auto' : 'smooth',
    })
  }

  return (
    <div className="discover-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            <span>THE DIGITAL IDENTITY STUDIO / 01</span>
          </div>

          <h1 className="hero-title">
            Identity is infinite.{' '}
            <span className="hero-title__accent">Create yours.</span>
          </h1>

          <p className="hero-subtitle">
            Choose from 30 aesthetic worlds. Shape a handle, blend a palette,
            and create an avatar that feels like yours.
          </p>

          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => store.navigate('studio')}
            >
              <span>Create your identity</span>
              <ArrowUpRight size={17} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={scrollToMultiverse}
            >
              <span>Explore aesthetics</span>
            </button>
          </div>

          <div className="hero-quick-themes" aria-label="Preview atmosphere themes">
            <span className="quick-themes__label">Atmosphere:</span>
            {['cosmic-explorer', 'dark-academia', 'cyberpunk', 'cottagecore', 'minimalist'].map(
              (id) => {
                const aes = AESTHETICS.find((a) => a.id === id)!
                const active = store.config.primaryAestheticId === id
                return (
                  <button
                    key={id}
                    type="button"
                    className={`theme-pill ${active ? 'is-active' : ''}`}
                    onClick={() => store.applyConfigAndGenerate({ primaryAestheticId: id })}
                    aria-pressed={active}
                  >
                    <span
                      className="theme-pill__dot"
                      style={{ background: aes.theme.accent }}
                    />
                    <span>{aes.label}</span>
                  </button>
                )
              },
            )}
          </div>
        </div>

        <div className="hero-visual">
          <IdentityCore
            seed={store.persona.seed}
            palette={store.persona.palette}
            accent={currentAes.theme.accent}
            accentSecondary={currentAes.theme.accentSecondary}
            reducedMotion={store.reducedMotion}
          />
          <div className="hero-core-caption">
            <IdentiqWordmark showSubtitle size="sm" />
            <span className="mono-chip">{store.persona.seed}</span>
          </div>
          <p className="hero-motion-note">
            {currentAes.icon} {currentAes.label} · {currentAes.motionCharacter}
          </p>
        </div>
      </section>

      {/* Live Rotating Showcase */}
      <section className="showcase-band" aria-label="Live identity examples">
        <div className="section-header-row">
          <div>
            <p className="section-eyebrow">LIVE IDENTITY STREAM</p>
            <h2 className="section-heading">Beyond usernames. Beyond aesthetics.</h2>
          </div>
          <div className="showcase-controls">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setAutoRotate((r) => !r)}
              disabled={store.reducedMotion}
              aria-label={store.reducedMotion ? 'Rotation paused for reduced motion' : rotating ? 'Pause identity rotation' : 'Resume identity rotation'}
            >
              {rotating ? <Pause size={13} /> : <Play size={13} />}
              <span>{store.reducedMotion ? 'Paused' : rotating ? 'Pause' : 'Play'}</span>
            </button>
          </div>
        </div>

        <div className="showcase-grid">
          <div className="showcase-tabs" role="tablist" aria-label="Example identities">
            {showcasePersonas.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={idx === activeShowcaseIdx}
                className={`showcase-tab ${idx === activeShowcaseIdx ? 'is-active' : ''}`}
                onClick={() => {
                  setActiveShowcaseIdx(idx)
                  setAutoRotate(false)
                }}
              >
                <AvatarRenderer config={item.avatar} size={42} />
                <div className="showcase-tab__meta">
                  <strong>{item.displayName}</strong>
                  <span>@{item.username}</span>
                </div>
                <span className="showcase-tab__tag">{item.aestheticLabel}</span>
              </button>
            ))}
          </div>

          <article
            className="showcase-spotlight"
            style={
              {
                '--spot-c2': activeShowcase.palette[2],
                '--spot-c3': activeShowcase.palette[3],
              } as React.CSSProperties
            }
          >
            <div className="showcase-spotlight__top">
              <div className="showcase-spotlight__id">
                <AvatarRenderer config={activeShowcase.avatar} size={72} />
                <div>
                  <span className="eyebrow-tag">
                    {activeShowcase.aestheticLabel} · {activeShowcase.archetype}
                  </span>
                  <h3>{activeShowcase.displayName}</h3>
                  <p className="mono-handle">@{activeShowcase.username}</p>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  store.applyConfigAndGenerate(
                    {
                      primaryAestheticId: activeShowcase.aestheticId,
                      seed: activeShowcase.seed,
                    },
                    false,
                  )
                  store.navigate('studio')
                }}
              >
                <span>Open in Studio</span>
                <ArrowRight size={14} />
              </button>
            </div>
            <div>
              <p className="showcase-spotlight__bio">&ldquo;{activeShowcase.bio}&rdquo;</p>
              <p className="showcase-spotlight__sig">
                Signature — <span>&ldquo;{activeShowcase.signature}&rdquo;</span>
              </p>
            </div>
            <div className="showcase-spotlight__footer">
              <div className="mini-swatches">
                {activeShowcase.palette.map((hex, i) => (
                  <span
                    key={i}
                    className="mini-swatch"
                    style={{ background: hex }}
                    title={hex}
                  />
                ))}
              </div>
              <div className="trait-list">
                {activeShowcase.traits.map((t) => (
                  <span key={t} className="trait-pill">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* Three Stage Flow */}
      <section className="stages-section" aria-label="How IDENTIQ works">
        <div className="stages-grid">
          <div className="stage-card">
            <div className="stage-card__top">
              <span className="stage-num">01 / IMAGINE</span>
              <span className="stage-arrow" aria-hidden="true">→</span>
            </div>
            <h3>Imagine</h3>
            <p>
              Choose from 30 curated aesthetic worlds or blend two opposing
              atmospheres in the Fusion Lab. Feed in your own fragments with
              Word Alchemy.
            </p>
          </div>
          <div className="stage-card">
            <div className="stage-card__top">
              <span className="stage-num">02 / GENERATE</span>
              <span className="stage-arrow" aria-hidden="true">→</span>
            </div>
            <h3>Generate</h3>
            <p>
              Our deterministic local engine synthesizes coherent display names,
              handle alternatives, bios, color palettes, Identity DNA geometry,
              and procedural avatars.
            </p>
          </div>
          <div className="stage-card">
            <div className="stage-card__top">
              <span className="stage-num">03 / PERSONALIZE</span>
              <span className="stage-arrow" aria-hidden="true">✦</span>
            </div>
            <h3>Personalize</h3>
            <p>
              Lock any field you love, refine the rest, preview across real
              social contexts, collect in your Vault, and export high-resolution
              artifacts.
            </p>
          </div>
        </div>
      </section>

      {/* Aesthetic Multiverse Explorer */}
      <section id="aesthetic-multiverse" className="multiverse-section">
        <div className="section-header-row">
          <div>
            <p className="section-eyebrow">AESTHETIC MULTIVERSE / 30 WORLDS</p>
            <h2 className="section-heading">Select a universe to inhabit</h2>
          </div>

          <div className="multiverse-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search worlds, motifs, moods..."
              aria-label="Search 30 aesthetic worlds"
            />
          </div>
        </div>

        <div className="category-pills" role="tablist" aria-label="Filter aesthetics by category">
          {AESTHETIC_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={category === cat.id}
              className={`cat-pill ${category === cat.id ? 'is-active' : ''}`}
              onClick={() => setCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="multiverse-grid">
          {filteredAesthetics.map((aes, idx) => {
            const isSelected = store.config.primaryAestheticId === aes.id
            const num = String(idx + 1).padStart(2, '0')
            return (
              <article
                key={aes.id}
                className={`world-card ${isSelected ? 'is-selected' : ''}`}
                style={
                  {
                    '--card-accent': aes.theme.accent,
                    '--card-accent-2': aes.theme.accentSecondary,
                  } as React.CSSProperties
                }
              >
                <div
                  className="world-card__spectrum"
                  style={{
                    background: `linear-gradient(90deg, ${aes.palettes[0].join(', ')})`,
                  }}
                  aria-hidden="true"
                />
                <div className="world-card__head">
                  <span className="world-card__icon" aria-hidden="true">
                    {aes.icon}
                  </span>
                  <span className="world-card__cat">
                    {num} / {aes.category}
                  </span>
                </div>
                <h3 className="world-card__title">{aes.label}</h3>
                <p className="world-card__aura">{aes.aura}</p>
                <p className="world-card__desc">{aes.description}</p>
                <div className="world-card__motifs">
                  {aes.visualMotifs.slice(0, 2).map((m) => (
                    <span key={m} className="motif-tag">
                      {m}
                    </span>
                  ))}
                </div>
                <div className="world-card__foot">
                  <div className="mini-swatches">
                    {aes.palettes[0].map((hex, i) => (
                      <span
                        key={i}
                        className="mini-swatch"
                        style={{ background: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => {
                      store.applyConfigAndGenerate(
                        {
                          primaryAestheticId: aes.id,
                          secondaryAestheticId: null,
                          fusionRatio: 100,
                          artifactStyle: aes.defaultArtifactStyle,
                        },
                        true,
                      )
                      store.navigate('studio')
                    }}
                  >
                    <Sparkles size={12} aria-hidden="true" />
                    <span>Enter Studio</span>
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
