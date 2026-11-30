import { useId } from 'react'

interface IdentiqMarkProps {
  size?: number
  monochrome?: boolean
  animate?: boolean
  accent?: string
  accentSecondary?: string
  className?: string
}

export function IdentiqMark({
  size = 32,
  monochrome = false,
  animate = false,
  accent = '#9584ff',
  accentSecondary = '#76d9ee',
  className = '',
}: IdentiqMarkProps) {
  const uid = useId().replace(/:/g, '')
  const foilId = `identiq_foil_${uid}`

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 128 128"
      className={`identiq-mark ${animate ? 'is-animating' : ''} ${className}`.trim()}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={foilId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={monochrome ? 'currentColor' : '#f1edff'} />
          <stop offset="28%" stopColor={monochrome ? 'currentColor' : accent} />
          <stop offset="65%" stopColor={monochrome ? 'currentColor' : '#5947aa'} />
          <stop offset="85%" stopColor={monochrome ? 'currentColor' : accentSecondary} />
          <stop offset="100%" stopColor={monochrome ? 'currentColor' : '#eee3ff'} />
        </linearGradient>
      </defs>
      <g
        fill="none"
        stroke={monochrome ? 'currentColor' : `url(#${foilId})`}
        strokeWidth="3.5"
        strokeLinejoin="round"
      >
        <path d="M64 8 120 64 64 120 8 64Z" />
        <path d="M64 23 105 64 64 105 23 64Z" opacity="0.62" />
        <path d="M64 39 89 64 64 89 39 64Z" />
      </g>
      <circle
        cx="64"
        cy="64"
        r="6"
        fill={monochrome ? 'currentColor' : '#e8e0ff'}
      />
      <path
        d="M64 8V23M105 64H120M64 105V120M8 64H23"
        stroke={monochrome ? 'currentColor' : accent}
        strokeWidth="2"
        opacity="0.85"
      />
    </svg>
  )
}
