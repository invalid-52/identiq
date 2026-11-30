import { useId, useMemo, useState } from 'react'
import { createSeededRng } from '../../engine/seeded-random/prng'

interface IdentityCoreProps {
  seed: string
  palette: [string, string, string, string]
  accent: string
  accentSecondary: string
  reducedMotion?: boolean
  size?: number
  interactive?: boolean
  label?: string
}

/**
 * Interactive generative Identity Core orb inspired by IDENTIQ-visual-kit/assets/identity-core.svg.
 * Reacts subtly to pointer movement, seed changes, and aesthetic palettes.
 */
export function IdentityCore({
  seed,
  palette,
  accent,
  accentSecondary,
  reducedMotion = false,
  size = 440,
  interactive = true,
  label = 'Interactive Identity Core sculpture',
}: IdentityCoreProps) {
  const uid = useId().replace(/:/g, '')
  const [tilt, setTilt] = useState({ x: 0, y: 0 })

  const wavePaths = useMemo(() => {
    const rng = createSeededRng(`core:${seed}`)
    const phase = rng() * 80
    const amp = 135 + rng() * 55
    const paths: { d: string; stroke: string; width: number; opacity: number }[] = []
    const colors = [palette[3], palette[2], accentSecondary, accent]

    for (let i = 0; i < 34; i++) {
      const y = 110 + i * 16
      const yCtrl1 = y - amp + Math.sin(i * 0.25 + phase) * 45
      const yCtrl2 = y + amp + Math.cos(i * 0.22 + phase) * 45
      const d = `M 90 ${y} C 245 ${yCtrl1.toFixed(1)}, 305 ${yCtrl2.toFixed(1)}, 455 ${(y + 25).toFixed(1)} S 615 ${(y - 45).toFixed(1)}, 720 ${(y + 30).toFixed(1)}`
      paths.push({
        d,
        stroke: colors[i % colors.length],
        width: 1.05 + (i % 4) * 0.36,
        opacity: 0.16 + ((i % 6) / 6) * 0.28,
      })
    }
    return paths
  }, [seed, palette, accent, accentSecondary])

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || reducedMotion) return
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    setTilt({ x: nx * 10, y: ny * 10 })
  }

  const handlePointerLeave = () => {
    setTilt({ x: 0, y: 0 })
  }

  return (
    <div
      className={`identity-core-wrap ${reducedMotion ? 'is-reduced' : ''}`}
      style={{ maxWidth: size }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 800 800"
        className="identity-core-svg"
        role="img"
        aria-label={label}
        style={
          reducedMotion
            ? undefined
            : {
                transform: `translate3d(${tilt.x * 0.7}px, ${tilt.y * 0.7}px, 0) rotateX(${-tilt.y * 0.4}deg) rotateY(${tilt.x * 0.4}deg)`,
              }
        }
      >
        <defs>
          <linearGradient id={`core_foil_${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={palette[3]} />
            <stop offset="30%" stopColor={accent} />
            <stop offset="65%" stopColor={palette[1]} />
            <stop offset="88%" stopColor={accentSecondary} />
            <stop offset="100%" stopColor={palette[3]} />
          </linearGradient>
          <radialGradient id={`core_halo_${uid}`}>
            <stop offset="0%" stopColor={accent} stopOpacity="0.38" />
            <stop offset="55%" stopColor={accentSecondary} stopOpacity="0.1" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </radialGradient>
          <radialGradient
            id={`core_sphere_${uid}`}
            cx={`${35 + tilt.x * 0.8}%`}
            cy={`${25 + tilt.y * 0.8}%`}
            r="82%"
          >
            <stop offset="0%" stopColor={palette[3]} />
            <stop offset="24%" stopColor={accent} />
            <stop offset="58%" stopColor={palette[1]} />
            <stop offset="84%" stopColor={palette[0]} />
            <stop offset="100%" stopColor={accentSecondary} stopOpacity="0.7" />
          </radialGradient>
          <clipPath id={`core_disc_${uid}`}>
            <circle cx="400" cy="400" r="244" />
          </clipPath>
          <radialGradient
            id={`core_shine_${uid}`}
            cx={`${30 + tilt.x * 0.9}%`}
            cy={`${22 + tilt.y * 0.9}%`}
          >
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="400" cy="400" r="386" fill={`url(#core_halo_${uid})`} />

        <g className="identity-core-orbits" fill="none" stroke={accent} opacity="0.28">
          <circle cx="400" cy="400" r="308" strokeWidth="1.2" />
          <circle cx="400" cy="400" r="344" strokeDasharray="2 12" strokeWidth="1.4" />
          <ellipse
            cx="400"
            cy="400"
            rx="360"
            ry="118"
            transform="rotate(-27 400 400)"
            strokeWidth="1.3"
          />
          <ellipse
            cx="400"
            cy="400"
            rx="340"
            ry="96"
            transform="rotate(34 400 400)"
            stroke={accentSecondary}
            strokeWidth="1"
            opacity="0.55"
          />
        </g>

        <circle
          cx="400"
          cy="400"
          r="244"
          fill={`url(#core_sphere_${uid})`}
          stroke={`url(#core_foil_${uid})`}
          strokeWidth="1.75"
        />

        <g clipPath={`url(#core_disc_${uid})`} className="identity-core-waves">
          {wavePaths.map((p, idx) => (
            <path
              key={idx}
              d={p.d}
              fill="none"
              stroke={p.stroke}
              strokeWidth={p.width}
              opacity={p.opacity}
            />
          ))}
        </g>

        <circle cx="400" cy="400" r="244" fill={`url(#core_shine_${uid})`} opacity="0.38" />

        <g fill={palette[3]} className="identity-core-satellites">
          <circle cx="107" cy="279" r="4" opacity="0.9" />
          <circle cx="662" cy="222" r="3" opacity="0.75" />
          <circle cx="683" cy="514" r="5" opacity="0.85" />
          <circle cx="273" cy="685" r="3.5" opacity="0.7" />
        </g>
      </svg>
    </div>
  )
}
