import { z } from 'zod'

export const geometry = z.enum(['orbital', 'constellation', 'botanical', 'monogram', 'cyber-rings', 'harmonic', 'pixel', 'organic', 'minimal-line'])
export const frame = z.enum(['rounded', 'circle', 'squircle', 'diamond'])
export const background = z.enum(['dark', 'tinted', 'gradient', 'transparent'])
const color = z.string().regex(/^#[0-9a-f]{6}$/i)

export const artwork = z.array(z.object({
  d: z.string().min(4).max(1800).regex(/^\s*[Mm][MmZzLlHhVvCcSsQqTtAa0-9.,+\s-]+$/),
  fill: z.union([z.enum(['primary', 'secondary', 'gradient']), color]),
})).min(2).max(32)

export const avatarSettings = z.object({
  style: geometry,
  frame,
  bgMode: background,
  primaryColor: color,
  secondaryColor: color,
  bgColor: color,
  density: z.number().int().min(3).max(14),
  gradientAngle: z.number().int().min(0).max(360),
  initials: z.string().regex(/^[a-z0-9]{0,3}$/i),
})

export const avatarDirection = avatarSettings.extend({ artwork })
