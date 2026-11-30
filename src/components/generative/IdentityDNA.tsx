import { useId, useMemo } from 'react'
import { createSeededRng } from '../../engine/seeded-random/prng'

interface IdentityDNAProps {
  seed: string
  palette: [string, string, string, string]
  fusionRatio?: number
  size?: number
  compact?: boolean
}

/**
 * Identity DNA visualization inspired by IDENTIQ-visual-kit/assets/identity-dna.svg.
 * Generates reproducible harmonic radial geometry & constellation markers from the persona seed.
 * Explicitly labeled as an artistic representation, not a scientific assessment.
 */
export function IdentityDNA({
  seed,
  palette,
  fusionRatio = 100,
  size = 240,
  compact = false,
}: IdentityDNAProps) {
  const uid = useId().replace(/:/g, '')

  const { layers, markers } = useMemo(() => {
    const rng = createSeededRng(`dna:${seed}:${fusionRatio}`)
    const lobesA = 4 + Math.floor(rng() * 4)
    const lobesB = 2 + Math.floor(rng() * 5)
    const phaseA = rng() * Math.PI * 2
    const phaseB = rng() * Math.PI * 2
    const layerCount = compact ? 6 : 8
    const computedLayers: { points: string; stroke: string; opacity: number }[] = []

    const strokePalette = [palette[2], palette[3], palette[1], palette[2]]

    for (let l = 0; l < layerCount; l++) {
      const baseR = 32 + l * (compact ? 11 : 10)
      const ampA = 5 + l * 1.65
      const ampB = 3 + (layerCount - l) * 0.9
      const pts: string[] = []
      const steps = 96

      for (let s = 0; s <= steps; s++) {
        const theta = (s / steps) * Math.PI * 2
        const r =
          baseR +
          Math.sin(theta * lobesA + phaseA + l * 0.14) * ampA +
          Math.cos(theta * lobesB + phaseB - l * 0.1) * ampB
        const x = 160 + Math.cos(theta) * r
        const y = 160 + Math.sin(theta) * r
        pts.push(`${x.toFixed(1)},${y.toFixed(1)}`)
      }

      computedLayers.push({
        points: pts.join(' '),
        stroke: strokePalette[l % strokePalette.length],
        opacity: 0.34 + (l / layerCount) * 0.45,
      })
    }

    const computedMarkers: { cx: number; cy: number; major: boolean }[] = []
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2
      const r = 142
      computedMarkers.push({
        cx: Number((160 + Math.cos(angle) * r).toFixed(1)),
        cy: Number((160 + Math.sin(angle) * r).toFixed(1)),
        major: i % 6 === 0,
      })
    }

    return { layers: computedLayers, markers: computedMarkers }
  }, [seed, fusionRatio, palette, compact])

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 320 320"
      className="identity-dna-svg"
      role="img"
      aria-label={`Generative Identity DNA artistic mark for seed ${seed}`}
    >
      <defs>
        <radialGradient id={`dna_halo_${uid}`}>
          <stop offset="0%" stopColor={palette[2]} stopOpacity="0.34" />
          <stop offset="100%" stopColor={palette[2]} stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="160" cy="160" r="150" fill={`url(#dna_halo_${uid})`} />
      {[48, 78, 106, 132].map((r) => (
        <circle
          key={r}
          cx="160"
          cy="160"
          r={r}
          fill="none"
          stroke={palette[3]}
          opacity="0.18"
          strokeDasharray="2 6"
        />
      ))}

      {layers.map((layer, idx) => (
        <polyline
          key={idx}
          points={layer.points}
          fill="none"
          stroke={layer.stroke}
          strokeWidth="1.25"
          opacity={layer.opacity}
        />
      ))}

      {markers.map((m, i) => (
        <circle
          key={i}
          cx={m.cx}
          cy={m.cy}
          r={m.major ? 2.6 : 1.2}
          fill={palette[3]}
          opacity={m.major ? 0.9 : 0.45}
        />
      ))}

      <circle cx="160" cy="160" r="8" fill={palette[3]} />
      <circle cx="160" cy="160" r="14" fill="none" stroke={palette[2]} strokeWidth="1.2" />
    </svg>
  )
}
