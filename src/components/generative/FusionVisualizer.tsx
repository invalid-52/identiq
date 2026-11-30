import { useId, useMemo } from 'react'

interface FusionVisualizerProps {
  colorA: string
  colorB: string
  blendedAccent: string
  ratioPrimary: number // 0..100
  labelA: string
  labelB: string
}

/**
 * Interactive Fusion Lab orbital convergence visualizer inspired by IDENTIQ-visual-kit/assets/fusion-lab.svg.
 * Responds dynamically to the influence ratio slider and both aesthetic colors.
 */
export function FusionVisualizer({
  colorA,
  colorB,
  blendedAccent,
  ratioPrimary,
  labelA,
  labelB,
}: FusionVisualizerProps) {
  const uid = useId().replace(/:/g, '')

  const { ellipses, offset } = useMemo(() => {
    const closeness = 1 - Math.abs(ratioPrimary - 50) / 50 // 1 at 50/50, 0 at extremes
    const sep = 155 - closeness * 48
    const items: {
      side: 'A' | 'B'
      cx: number
      rx: number
      ry: number
      rot: number
      opacity: number
    }[] = []
    for (let i = 0; i < 16; i++) {
      const rx = 175 - i * 3
      const ry = 76 + i * 4.2
      const rot = -54 + i * 7.2
      items.push({
        side: 'A',
        cx: 450 - sep,
        rx,
        ry,
        rot,
        opacity: 0.14 + (ratioPrimary / 100) * 0.16,
      })
      items.push({
        side: 'B',
        cx: 450 + sep,
        rx,
        ry,
        rot: -rot,
        opacity: 0.14 + ((100 - ratioPrimary) / 100) * 0.16,
      })
    }
    return { ellipses: items, offset: sep }
  }, [ratioPrimary])

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 900 540"
      className="fusion-visualizer-svg"
      role="img"
      aria-label={`Fusion visualization blending ${ratioPrimary}% ${labelA} and ${100 - ratioPrimary}% ${labelB}`}
    >
      <defs>
        <radialGradient id={`fus_a_${uid}`} cx="35%" cy="35%">
          <stop offset="0%" stopColor={colorA} stopOpacity="0.65" />
          <stop offset="50%" stopColor={colorA} stopOpacity="0.2" />
          <stop offset="100%" stopColor={colorA} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`fus_b_${uid}`} cx="65%" cy="35%">
          <stop offset="0%" stopColor={colorB} stopOpacity="0.65" />
          <stop offset="50%" stopColor={colorB} stopOpacity="0.2" />
          <stop offset="100%" stopColor={colorB} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`fus_foil_${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={colorA} />
          <stop offset="50%" stopColor={blendedAccent} />
          <stop offset="100%" stopColor={colorB} />
        </linearGradient>
      </defs>

      <circle cx={450 - offset * 0.72} cy="270" r="230" fill={`url(#fus_a_${uid})`} />
      <circle cx={450 + offset * 0.72} cy="270" r="230" fill={`url(#fus_b_${uid})`} />

      {ellipses.map((el, idx) => (
        <ellipse
          key={idx}
          cx={el.cx}
          cy="270"
          rx={el.rx}
          ry={el.ry}
          transform={`rotate(${el.rot} ${el.cx} 270)`}
          fill="none"
          stroke={el.side === 'A' ? colorA : colorB}
          strokeWidth="1.35"
          opacity={el.opacity}
        />
      ))}

      {/* Central fusion prism */}
      <path
        d="M450 198 522 270 450 342 378 270Z"
        fill={blendedAccent}
        fillOpacity="0.22"
        stroke={`url(#fus_foil_${uid})`}
        strokeWidth="2.4"
      />
      <path
        d="M450 220 500 270 450 320 400 270Z"
        fill="none"
        stroke={blendedAccent}
        strokeWidth="1.2"
        opacity="0.7"
      />
      <circle cx="450" cy="270" r="9" fill="#f7e9ff" />
    </svg>
  )
}
