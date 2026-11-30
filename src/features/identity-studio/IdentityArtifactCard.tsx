import { useState } from 'react'
import { Eye, RotateCw } from 'lucide-react'
import type { ArtifactStyle, Persona } from '../../types/identity'
import { IdentiqMark } from '../../components/branding/IdentiqMark'
import { AvatarRenderer } from '../../components/generative/AvatarRenderer'
import { IdentityDNA } from '../../components/generative/IdentityDNA'
import { readableTextOn } from '../../engine/palette-engine/color'

interface IdentityArtifactCardProps {
  persona: Persona
  staticMode?: boolean
  reducedMotion?: boolean
  onCopyHex?: (hex: string) => void
}

const STYLE_LABELS: { id: ArtifactStyle; label: string }[] = [
  { id: 'holographic', label: 'Holographic' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'cyber', label: 'Cyber' },
  { id: 'monochromatic', label: 'Mono' },
  { id: 'botanical', label: 'Botanical' },
  { id: 'celestial', label: 'Celestial' },
]

export function IdentityArtifactCard({
  persona,
  staticMode = false,
  reducedMotion = false,
  onCopyHex,
}: IdentityArtifactCardProps) {
  const [flipped, setFlipped] = useState(false)
  const [userStatic, setUserStatic] = useState(false)
  const [pointer, setPointer] = useState({ x: 0.5, y: 0.5, active: false })
  const [styleOverride, setStyleOverride] = useState<ArtifactStyle | null>(null)

  const activeStyle = styleOverride ?? persona.artifactStyle
  const disable3D = staticMode || reducedMotion || userStatic

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disable3D) return
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width
    const ny = (e.clientY - rect.top) / rect.height
    setPointer({ x: nx, y: ny, active: true })
  }

  const handlePointerLeave = () => {
    setPointer({ x: 0.5, y: 0.5, active: false })
  }

  const tiltX = pointer.active && !disable3D ? (0.5 - pointer.y) * 10 : 0
  const tiltY = pointer.active && !disable3D ? (pointer.x - 0.5) * 12 : 0

  return (
    <div className="artifact-stage">
      <div className="artifact-toolbar">
        <div className="artifact-style-pills" role="group" aria-label="Artifact presentation style">
          {STYLE_LABELS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`style-chip ${activeStyle === s.id ? 'is-active' : ''}`}
              onClick={() => setStyleOverride(s.id)}
              aria-pressed={activeStyle === s.id}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="artifact-view-actions">
          <button
            type="button"
            className={`btn btn-ghost btn-xs ${userStatic ? 'is-active-chip' : ''}`}
            onClick={() => setUserStatic((s) => !s)}
            aria-pressed={userStatic}
            title="Toggle flat static mode without 3D tilt"
          >
            <Eye size={12} aria-hidden="true" />
            <span>{userStatic ? 'Static' : '3D'}</span>
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={() => setFlipped((f) => !f)}
            aria-pressed={flipped}
          >
            <RotateCw size={12} aria-hidden="true" />
            <span>{flipped ? 'Front' : 'Back / DNA'}</span>
          </button>
        </div>
      </div>

      <div
        className={`artifact-card-wrapper style-${activeStyle} ${disable3D ? 'is-static' : ''}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={
          {
            '--card-c0': persona.palette[0],
            '--card-c1': persona.palette[1],
            '--card-c2': persona.palette[2],
            '--card-c3': persona.palette[3],
            '--tilt-x': `${tiltX}deg`,
            '--tilt-y': `${tiltY}deg`,
            '--spot-x': `${Math.round(pointer.x * 100)}%`,
            '--spot-y': `${Math.round(pointer.y * 100)}%`,
          } as React.CSSProperties
        }
      >
        <div className="artifact-card">
          {/* Subtle orbital background artwork from visual kit */}
          <svg
            className="artifact-orbit-deco"
            viewBox="0 0 360 220"
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <ellipse
                key={i}
                cx="285"
                cy="105"
                rx={55 + i * 14}
                ry={22 + i * 5}
                transform="rotate(-28 285 105)"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
              />
            ))}
          </svg>

          {!flipped ? (
            <div className="artifact-face artifact-front">
              <div className="artifact-head">
                <div className="artifact-brand">
                  <IdentiqMark
                    size={24}
                    accent={persona.palette[2]}
                    accentSecondary={persona.palette[3]}
                  />
                  <span>IDENTIQ</span>
                </div>
                <span className="artifact-archetype">{persona.archetype}</span>
              </div>

              <div className="artifact-main">
                <div className="artifact-identity-text">
                  <p className="artifact-aes-tag">
                    {persona.aestheticIcon} {persona.aestheticLabel.toUpperCase()}
                  </p>
                  <h2 className="artifact-display-name">{persona.displayName}</h2>
                  <p className="artifact-username">@{persona.username}</p>
                </div>
                <div className="artifact-avatar-box">
                  <AvatarRenderer config={persona.avatar} size={86} />
                </div>
              </div>

              <p className="artifact-bio">&ldquo;{persona.bio}&rdquo;</p>

              <div className="artifact-palette" aria-label="Identity color palette">
                {persona.palette.map((hex, i) => (
                  <button
                    key={`${hex}-${i}`}
                    type="button"
                    className="artifact-swatch"
                    style={{ background: hex, color: readableTextOn(hex) }}
                    onClick={() => onCopyHex?.(hex)}
                    title={`Copy ${hex.toUpperCase()}`}
                    aria-label={`Copy color ${hex.toUpperCase()}`}
                  >
                    <span style={{ color: readableTextOn(hex), textShadow: 'none' }}>
                      {hex.toUpperCase()}
                    </span>
                  </button>
                ))}
              </div>

              <div className="artifact-traits">
                {persona.traits.map((t) => (
                  <span key={t} className="artifact-trait">
                    {t}
                  </span>
                ))}
              </div>

              <div className="artifact-foot">
                <span className="artifact-seed">SEED / {persona.seed}</span>
                <span className="artifact-signature">&ldquo;{persona.signature}&rdquo;</span>
                <span className="artifact-studio-mark">Crafted by RHLIVERSE</span>
              </div>
            </div>
          ) : (
            <div className="artifact-face artifact-back">
              <div className="artifact-head">
                <span className="artifact-aes-tag">IDENTITY METADATA &amp; DNA</span>
                <span className="artifact-seed">v{persona.engineVersion}</span>
              </div>

              <div className="artifact-back-grid">
                <div className="artifact-back-dna">
                  <IdentityDNA
                    seed={persona.seed}
                    palette={persona.palette}
                    fusionRatio={persona.fusionRatio}
                    size={164}
                    compact
                  />
                  <span className="dna-disclaimer">Artistic seed geometry</span>
                </div>

                <div className="artifact-back-details">
                  <div>
                    <span className="meta-label">EXTENDED BIO</span>
                    <p className="meta-text">{persona.extendedBio}</p>
                  </div>
                  <div>
                    <span className="meta-label">INTERESTS</span>
                    <p className="meta-text">{persona.interests.join(' · ')}</p>
                  </div>
                  <div>
                    <span className="meta-label">TYPOGRAPHY PAIRING</span>
                    <p className="meta-mono">
                      {persona.typography.display} / {persona.typography.body} /{' '}
                      {persona.typography.mono}
                    </p>
                  </div>
                  <div>
                    <span className="meta-label">VISUAL MOTIFS</span>
                    <p className="meta-text">{persona.visualMotifs.join(' · ')}</p>
                  </div>
                </div>
              </div>

              <div className="artifact-foot">
                <span className="artifact-seed">INTENT / {persona.intent.toUpperCase()}</span>
                <span className="artifact-studio-mark">Crafted by RHLIVERSE</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
