import { useEffect, useRef, useState } from 'react'
import { avatarDirection } from '../../../shared/avatarDirection'
import { Check, Download, RefreshCw, Sparkles } from 'lucide-react'
import { AvatarRenderer } from '../../components/generative/AvatarRenderer'
import {
  exportAvatarPngFile,
  exportAvatarSvgFile,
} from '../../services/exports/exportService'
import { createSeededRng, generateSeedCode } from '../../engine/seeded-random/prng'
import type { IdentityStore } from '../../hooks/useIdentityStore'
import type { AvatarBgMode, AvatarConfig, AvatarFrame, AvatarStyle } from '../../types/identity'

interface AvatarStudioViewProps {
  store: IdentityStore
}

const AVATAR_STYLES: { id: AvatarStyle; label: string }[] = [
  { id: 'orbital', label: 'Orbital Geometry' },
  { id: 'constellation', label: 'Constellation' },
  { id: 'botanical', label: 'Botanical' },
  { id: 'monogram', label: 'Monogram' },
  { id: 'cyber-rings', label: 'Cyber Rings' },
  { id: 'harmonic', label: 'Harmonic DNA' },
  { id: 'pixel', label: 'Pixel Matrix' },
  { id: 'organic', label: 'Organic Contours' },
  { id: 'minimal-line', label: 'Minimal Line' },
]

const FRAMES: { id: AvatarFrame; label: string }[] = [
  { id: 'rounded', label: 'Rounded' },
  { id: 'circle', label: 'Circle' },
  { id: 'squircle', label: 'Squircle' },
  { id: 'diamond', label: 'Diamond' },
]

const BG_MODES: { id: AvatarBgMode; label: string }[] = [
  { id: 'tinted', label: 'Radial Glow' },
  { id: 'dark', label: 'Solid' },
  { id: 'gradient', label: 'Gradient' },
  { id: 'transparent', label: 'Transparent' },
]

export function AvatarStudioView({ store }: AvatarStudioViewProps) {
  const [draft, setDraft] = useState<AvatarConfig>(() => ({ ...store.persona.avatar }))
  const [applied, setApplied] = useState(false)
  const [brief, setBrief] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const request = useRef<AbortController | null>(null)
  const customization = useRef<Partial<Omit<AvatarConfig, 'seed' | 'artwork'>>>({})
  useEffect(() => () => request.current?.abort(), [])

  const updateDraft = (patch: Partial<AvatarConfig>) => {
    request.current?.abort()
    request.current = null
    setBusy(false)
    setMessage('')
    const { seed, artwork: _artwork, ...settings } = patch
    Object.assign(customization.current, settings)
    setDraft((prev) => ({ ...prev, ...(patch.style || seed !== undefined ? { artwork: undefined } : {}), ...patch }))
    setApplied(false)
  }

  async function generateAvatar() {
    if (!brief.trim() || request.current) return
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setMessage('')
    const input = { brief: brief.trim(), aesthetic: store.persona.aestheticLabel, intent: store.config.intent, customization: customization.current }
    const rng = createSeededRng(JSON.stringify(input))
    const seed = generateSeedCode(rng)
    try {
      const response = await fetch('/api/identiq/avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(60000)]),
      })
      if (!response.ok) throw new Error('Provider unavailable')
      const { result, model } = await response.json()
      const direction = avatarDirection.parse(result)
      if (controller.signal.aborted) return
      setDraft({ ...direction, seed })
      setMessage(`Groq avatar ready${model ? ` · ${model}` : ''}. Review the drawing before applying.`)
    } catch {
      if (controller.signal.aborted) return
      const text = input.brief.toLowerCase()
      const styles: [RegExp, AvatarStyle][] = [
        [/botanical|leaf|leaves|floral|garden/, 'botanical'],
        [/constellation|star/, 'constellation'], [/pixel|8-bit/, 'pixel'],
        [/monogram|initials/, 'monogram'], [/cyber|neon/, 'cyber-rings'],
        [/minimal|line art/, 'minimal-line'], [/organic|contour/, 'organic'],
        [/harmonic|wave/, 'harmonic'], [/orbital|planet/, 'orbital'],
      ]
      const style = styles.find(([pattern]) => pattern.test(text))?.[1] ?? draft.style
      const colors = text.match(/#[a-f0-9]{6}\b/g) ?? []
      setDraft(prev => ({
        ...prev, artwork: undefined, seed, style, density: 3 + Math.floor(rng() * 12),
        frame: FRAMES.find(option => text.includes(option.id))?.id ?? prev.frame,
        bgMode: BG_MODES.find(option => text.includes(option.id))?.id ?? prev.bgMode,
        primaryColor: colors[0] ?? prev.primaryColor, secondaryColor: colors[1] ?? prev.secondaryColor,
        ...customization.current,
      }))
      setMessage('Groq is unavailable. A local avatar draft is ready to edit.')
    } finally {
      if (request.current === controller) {
        request.current = null
        setBusy(false)
        setApplied(false)
      }
    }
  }

  const handleApplyToPersona = () => {
    store.updatePersona((prev) => ({ ...prev, avatar: draft }))
    setApplied(true)
    store.showToast('Avatar applied to active identity')
    setTimeout(() => setApplied(false), 1800)
  }

  const handleDownloadPng = async () => {
    const ok = await exportAvatarPngFile(
      draft,
      `identiq-avatar-${draft.seed.toLowerCase()}.png`,
    )
    store.showToast(ok ? 'Downloaded Avatar PNG' : 'Unable to render PNG in this browser')
  }

  return (
    <div className="avatar-page">
      <div className="studio-header">
        <div>
          <p className="section-eyebrow">AVATAR STUDIO / 03</p>
          <h1 className="studio-title">Create your avatar.</h1>
          <p className="studio-sub">
            Describe a character, its features and accessories, or build an emblem with the geometry controls.
          </p>
        </div>

        <div className="studio-header-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => updateDraft({ seed: generateSeedCode() })}
          >
            <RefreshCw size={14} />
            <span>New Seed</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleApplyToPersona}
            disabled={busy}
          >
            {applied ? <Check size={14} /> : <Sparkles size={14} />}
            <span>{applied ? 'Applied!' : 'Apply to Persona'}</span>
          </button>
        </div>
      </div>

      <section className="copilot-shell copilot-input" aria-label="Avatar direction">
        <label htmlFor="avatar-brief">Describe your avatar</label>
        <textarea id="avatar-brief" rows={2} maxLength={800} value={brief} disabled={busy}
          placeholder="A copper fox wearing teal headphones, with pointed ears and a cream muzzle"
          onChange={event => { setBrief(event.target.value); setMessage('') }} />
        <div className="copilot-actions">
          <p>Groq draws your description using your aesthetic, identity intent and chosen settings. You can recolor the illustration and export it as PNG or SVG.</p>
          <button type="button" className="btn btn-primary" onClick={generateAvatar} disabled={busy || !brief.trim()}>
            <Sparkles size={16} /> {busy ? 'Designing avatar…' : 'Generate avatar'}
          </button>
        </div>
        {message && <p role="status" className="copilot-message">{message}</p>}
      </section>
      <div className="avatar-studio-grid">
        {/* Preview Stage */}
        <section className="studio-panel avatar-stage-panel">
          <div className="panel-head">
            <span className="control-label">{draft.artwork ? 'AI illustration' : 'Geometry preview'}</span>
            <span className="mono-chip">{draft.seed}</span>
          </div>

          <div className="avatar-canvas-well">
            <AvatarRenderer config={draft} size={240} />
          </div>

          <div className="avatar-export-bar">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                exportAvatarSvgFile(
                  draft,
                  `identiq-avatar-${draft.seed.toLowerCase()}.svg`,
                )
              }
            >
              <Download size={14} />
              <span>Export SVG</span>
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleDownloadPng}
            >
              <Download size={14} />
              <span>
                Export PNG {draft.bgMode === 'transparent' ? '(Transparent)' : ''}
              </span>
            </button>
          </div>
        </section>

        {/* Controls */}
        <section className="studio-panel avatar-controls-panel">
          <div className="control-group">
            <span className="control-label">{draft.artwork ? 'Switch to a geometry preset' : '01 / GEOMETRY STYLE'}</span>
            <div className="style-grid-9">
              {AVATAR_STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`style-card-btn ${!draft.artwork && draft.style === s.id ? 'is-active' : ''}`}
                  onClick={() => updateDraft({ style: s.id })}
                  aria-pressed={!draft.artwork && draft.style === s.id}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="two-col-mini">
            <div className="control-group">
              <label htmlFor="av-frame" className="control-label">
                02 / FRAME SHAPE
              </label>
              <select
                id="av-frame"
                className="studio-select"
                value={draft.frame}
                onChange={(e) =>
                  updateDraft({ frame: e.target.value as AvatarFrame })
                }
              >
                {FRAMES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="control-group">
              <label htmlFor="av-bg-mode" className="control-label">
                03 / BACKGROUND MODE
              </label>
              <select
                id="av-bg-mode"
                className="studio-select"
                value={draft.bgMode}
                onChange={(e) =>
                  updateDraft({ bgMode: e.target.value as AvatarBgMode })
                }
              >
                {BG_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="control-group">
            <div className="control-label-row">
              <span className="control-label">04 / COLORS</span>
              <button
                type="button"
                className="btn-link"
                onClick={() =>
                  updateDraft({
                    bgColor: store.persona.palette[0],
                    primaryColor: store.persona.palette[2],
                    secondaryColor: store.persona.palette[3],
                  })
                }
              >
                Sync persona palette
              </button>
            </div>
            <div className="three-color-row">
              <label className="color-Well-label">
                <span>Primary</span>
                <input
                  type="color"
                  value={draft.primaryColor}
                  onChange={(e) => updateDraft({ primaryColor: e.target.value })}
                />
              </label>
              <label className="color-Well-label">
                <span>Secondary</span>
                <input
                  type="color"
                  value={draft.secondaryColor}
                  onChange={(e) => updateDraft({ secondaryColor: e.target.value })}
                />
              </label>
              <label className="color-Well-label">
                <span>Backdrop</span>
                <input
                  type="color"
                  value={draft.bgColor}
                  onChange={(e) => updateDraft({ bgColor: e.target.value })}
                  disabled={draft.bgMode === 'transparent'}
                />
              </label>
            </div>
          </div>

          <div className="two-col-mini">
            <div className="control-group">
              <div className="control-label-row">
                <label htmlFor="av-density" className="control-label">
                  PATTERN DENSITY
                </label>
                <span className="mono-chip">{draft.density}</span>
              </div>
              <input
                id="av-density"
                type="range"
                min={3}
                max={14}
                value={draft.density}
                onChange={(e) => updateDraft({ density: Number(e.target.value) })}
                className="studio-slider"
              />
            </div>

            <div className="control-group">
              <div className="control-label-row">
                <label htmlFor="av-angle" className="control-label">
                  GRADIENT ANGLE
                </label>
                <span className="mono-chip">{draft.gradientAngle}°</span>
              </div>
              <input
                id="av-angle"
                type="range"
                min={0}
                max={360}
                value={draft.gradientAngle}
                onChange={(e) =>
                  updateDraft({ gradientAngle: Number(e.target.value) })
                }
                className="studio-slider"
              />
            </div>
          </div>

          <div className="two-col-mini">
            <div className="control-group">
              <label htmlFor="av-initials" className="control-label">
                INITIALS OVERLAY (OPTIONAL)
              </label>
              <input
                id="av-initials"
                className="studio-input"
                type="text"
                maxLength={3}
                value={draft.initials}
                onChange={(e) => updateDraft({ initials: e.target.value.toUpperCase() })}
                placeholder="e.g. NE"
              />
            </div>

            <div className="control-group">
              <label htmlFor="av-seed" className="control-label">
                AVATAR SEED
              </label>
              <input
                id="av-seed"
                className="studio-input mono-input"
                type="text"
                value={draft.seed}
                onChange={(e) => updateDraft({ seed: e.target.value.toUpperCase() })}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
