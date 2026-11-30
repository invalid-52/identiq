import { useMemo, useState } from 'react'
import { ArrowRight, RefreshCw, Sparkles, CheckCircle2, AlertTriangle } from 'lucide-react'
import { AESTHETICS, getAestheticById } from '../../data/aesthetics'
import { fuseAesthetics } from '../../engine/aesthetic-fusion/fusion'
import { generatePersona } from '../../engine/generator/personaGenerator'
import { generateSeedCode } from '../../engine/seeded-random/prng'
import { FusionVisualizer } from '../../components/generative/FusionVisualizer'
import { AvatarRenderer } from '../../components/generative/AvatarRenderer'
import { readableTextOn } from '../../engine/palette-engine/color'
import type { IdentityStore } from '../../hooks/useIdentityStore'

interface FusionLabViewProps {
  store: IdentityStore
}

const FUSION_PRESETS = [
  { a: 'dark-academia', b: 'cyberpunk', ratio: 70, label: '70/30 Neon Scholar' },
  { a: 'cottagecore', b: 'cosmic-explorer', ratio: 55, label: '55/45 Astral Botanist' },
  { a: 'old-money', b: 'techwear', ratio: 60, label: '60/40 Stealth Heritage' },
  { a: 'japanese-minimalism', b: 'vaporwave', ratio: 65, label: '65/35 Zen Atrium' },
]

export function FusionLabView({ store }: FusionLabViewProps) {
  const [aesAId, setAesAId] = useState(store.config.primaryAestheticId || 'dark-academia')
  const [aesBId, setAesBId] = useState(
    store.config.secondaryAestheticId ||
      (store.config.primaryAestheticId === 'cyberpunk' ? 'cosmic-explorer' : 'cyberpunk'),
  )
  const [ratio, setRatio] = useState(
    store.config.secondaryAestheticId ? store.config.fusionRatio : 70,
  )
  const [fusionSeed, setFusionSeed] = useState(store.config.seed)

  const aesA = getAestheticById(aesAId)
  const aesB = getAestheticById(aesBId)

  const fused = useMemo(() => fuseAesthetics(aesA, aesB, ratio), [aesA, aesB, ratio])

  const previewPersona = useMemo(
    () =>
      generatePersona({
        ...store.config,
        seed: fusionSeed,
        primaryAestheticId: aesAId,
        secondaryAestheticId: aesBId,
        fusionRatio: ratio,
      }),
    [store.config, fusionSeed, aesAId, aesBId, ratio],
  )

  const handleApplyToStudio = () => {
    store.applyConfigAndGenerate({
      primaryAestheticId: aesAId,
      secondaryAestheticId: aesBId,
      fusionRatio: ratio,
      seed: fusionSeed,
    })
    store.navigate('studio')
    store.showToast(`Applied ${fused.hybridTitle} fusion to Studio`)
  }

  return (
    <div className="fusion-page">
      <div className="studio-header">
        <div>
          <p className="section-eyebrow">FUSION LAB / 02</p>
          <h1 className="studio-title">Converge two worlds.</h1>
          <p className="studio-sub">
            Blend vocabularies, palettes, motifs, and visual signatures across any
            two aesthetics to synthesize a hybrid identity.
          </p>
        </div>

        <div className="studio-header-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setFusionSeed(generateSeedCode())}
          >
            <RefreshCw size={14} />
            <span>Reroll seed</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleApplyToStudio}
          >
            <span>Send to Studio</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Presets */}
      <div className="fusion-presets">
        <span className="control-label">CURATED COMBINATIONS:</span>
        {FUSION_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            className={`theme-pill ${
              aesAId === p.a && aesBId === p.b && ratio === p.ratio ? 'is-active' : ''
            }`}
            onClick={() => {
              setAesAId(p.a)
              setAesBId(p.b)
              setRatio(p.ratio)
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="fusion-grid">
        {/* Controls & Visualizer */}
        <section className="studio-panel fusion-stage-panel">
          <div className="fusion-selectors">
            <div className="control-group">
              <label htmlFor="fusion-aes-a" className="control-label">
                PRIMARY WORLD ({ratio}%)
              </label>
              <select
                id="fusion-aes-a"
                className="studio-select"
                value={aesAId}
                onChange={(e) => setAesAId(e.target.value)}
              >
                {AESTHETICS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.icon} {a.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="control-group">
              <label htmlFor="fusion-aes-b" className="control-label">
                SECONDARY WORLD ({100 - ratio}%)
              </label>
              <select
                id="fusion-aes-b"
                className="studio-select"
                value={aesBId}
                onChange={(e) => setAesBId(e.target.value)}
              >
                {AESTHETICS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.icon} {a.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="control-group">
            <div className="control-label-row">
              <label htmlFor="fusion-ratio-slider" className="control-label">
                INFLUENCE RATIO
              </label>
              <span className="mono-chip">
                {aesA.label} {ratio}% / {aesB.label} {100 - ratio}%
              </span>
            </div>
            <input
              id="fusion-ratio-slider"
              type="range"
              min={10}
              max={90}
              value={ratio}
              onChange={(e) => setRatio(Number(e.target.value))}
              className="studio-slider"
            />
          </div>

          <div className="fusion-visual-box">
            <FusionVisualizer
              colorA={aesA.theme.accent}
              colorB={aesB.theme.accent}
              blendedAccent={fused.blendedTheme.accent}
              ratioPrimary={ratio}
              labelA={aesA.label}
              labelB={aesB.label}
            />
            <div className="fusion-hybrid-badge">
              <Sparkles size={14} aria-hidden="true" />
              <span>Resulting Archetype: {fused.hybridTitle}</span>
            </div>
          </div>

          {/* Palette Interpolation */}
          <div className="fusion-palette-strip">
            <div className="control-label-row">
              <span className="control-label">INTERPOLATED PALETTE</span>
              <span
                className={`contrast-badge ${
                  fused.contrastScore >= 4.5 ? 'is-pass' : 'is-warn'
                }`}
              >
                {fused.contrastScore >= 4.5 ? (
                  <CheckCircle2 size={12} />
                ) : (
                  <AlertTriangle size={12} />
                )}
                <span>Contrast {fused.contrastScore}:1</span>
              </span>
            </div>
            <div className="inspector-palette-grid">
              {fused.blendedPalette.map((hex, i) => (
                <button
                  key={`${hex}-${i}`}
                  type="button"
                  className="inspector-swatch"
                  style={{ background: hex }}
                  onClick={() =>
                    store.copyToClipboard(hex.toUpperCase(), `Copied ${hex.toUpperCase()}`)
                  }
                  aria-label={`Copy blended color ${hex.toUpperCase()}`}
                >
                  <span style={{ color: readableTextOn(hex), textShadow: 'none' }}>
                    {hex.toUpperCase()}
                  </span>
                </button>
              ))}
            </div>
            {fused.contrastWarning && (
              <p className="hint-text">{fused.contrastWarning}</p>
            )}
          </div>
        </section>

        {/* Live Fused Persona Preview */}
        <aside className="studio-panel fusion-output-panel">
          <div className="panel-head">
            <span className="control-label">SYNTHESIZED IDENTITY</span>
            <span className="mono-chip">{previewPersona.seed}</span>
          </div>

          <div className="fusion-preview-head">
            <AvatarRenderer config={previewPersona.avatar} size={80} />
            <div>
              <span className="eyebrow-tag">{fused.hybridTitle}</span>
              <h2 className="fusion-preview-name">{previewPersona.displayName}</h2>
              <p className="mono-handle">@{previewPersona.username}</p>
            </div>
          </div>

          <p className="fusion-preview-bio">&ldquo;{previewPersona.bio}&rdquo;</p>

          <div className="fusion-meta-block">
            <span className="control-label">CONVERGED TRAITS</span>
            <div className="trait-list">
              {previewPersona.traits.map((t) => (
                <span key={t} className="trait-pill">
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div className="fusion-meta-block">
            <span className="control-label">MERGED VISUAL MOTIFS</span>
            <div className="trait-list">
              {fused.visualMotifs.map((m) => (
                <span key={m} className="motif-tag">
                  {m}
                </span>
              ))}
            </div>
          </div>

          <div className="fusion-meta-block">
            <span className="control-label">BLENDED SIGNATURE</span>
            <p className="fusion-sig">&ldquo;{previewPersona.signature}&rdquo;</p>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={handleApplyToStudio}
          >
            <span>Load into Identity Studio</span>
            <ArrowRight size={15} />
          </button>
        </aside>
      </div>
    </div>
  )
}
