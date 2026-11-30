import { useMemo } from 'react'
import type { AvatarConfig } from '../../types/identity'
import { buildAvatarSvgMarkup } from '../../engine/avatar-engine/avatarGenerator'

interface AvatarRendererProps {
  config: AvatarConfig
  size?: number
  className?: string
}

export function AvatarRenderer({ config, size = 80, className = '' }: AvatarRendererProps) {
  const svgMarkup = useMemo(
    () => buildAvatarSvgMarkup(config, size),
    [config, size],
  )

  return (
    <div
      className={`avatar-renderer ${config.bgMode === 'transparent' ? 'is-checker' : ''} ${className}`.trim()}
      style={{ width: size, height: size }}
      // Safe: svgMarkup is strictly produced by our internal XML-escaped generator
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  )
}
