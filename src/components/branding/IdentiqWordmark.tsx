import { IdentiqMark } from './IdentiqMark'

interface IdentiqWordmarkProps {
  showSubtitle?: boolean
  size?: 'sm' | 'md' | 'lg'
  accent?: string
  accentSecondary?: string
}

export function IdentiqWordmark({
  showSubtitle = false,
  size = 'md',
  accent,
  accentSecondary,
}: IdentiqWordmarkProps) {
  const iconSize = size === 'lg' ? 40 : size === 'sm' ? 26 : 32
  return (
    <span className={`identiq-wordmark identiq-wordmark--${size}`}>
      <IdentiqMark
        size={iconSize}
        accent={accent}
        accentSecondary={accentSecondary}
      />
      <span className="identiq-wordmark__text">
        <span className="identiq-wordmark__title">IDENTIQ</span>
        {showSubtitle && (
          <span className="identiq-wordmark__sub">DIGITAL IDENTITY STUDIO</span>
        )}
      </span>
    </span>
  )
}
