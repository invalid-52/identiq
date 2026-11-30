import type { PersonaConfig, WorkspaceId } from '../../types/identity'

export interface SharedSeedState {
  workspace: WorkspaceId
  seed?: string
  primaryAestheticId?: string
  secondaryAestheticId?: string | null
  fusionRatio?: number
  preferredWords?: string[]
}

const VALID_WORKSPACES: WorkspaceId[] = [
  'discover',
  'studio',
  'fusion',
  'avatar',
  'vault',
  'export',
]

export function buildShareUrl(
  config: PersonaConfig,
  includeCustomWords: boolean,
  workspace: WorkspaceId = 'studio',
): string {
  const params = new URLSearchParams()
  params.set('seed', config.seed)
  params.set('a', config.primaryAestheticId)
  if (config.secondaryAestheticId) {
    params.set('b', config.secondaryAestheticId)
    params.set('r', String(config.fusionRatio))
  }
  params.set('fmt', config.usernameFormat)
  params.set('intent', config.intent)
  if (includeCustomWords && config.wordAlchemy.preferredWords.length > 0) {
    params.set('w', config.wordAlchemy.preferredWords.join(','))
  }
  const base =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://identiq.local/'
  return `${base}#${workspace}?${params.toString()}`
}

export function parseHashRoute(hash: string): SharedSeedState {
  const cleaned = hash.replace(/^#/, '')
  const [rawWs, rawQuery] = cleaned.split('?')
  const workspace: WorkspaceId = VALID_WORKSPACES.includes(rawWs as WorkspaceId)
    ? (rawWs as WorkspaceId)
    : 'discover'

  if (!rawQuery) return { workspace }
  const params = new URLSearchParams(rawQuery)
  const seed = params.get('seed') ?? undefined
  const primaryAestheticId = params.get('a') ?? undefined
  const secondaryAestheticId = params.get('b')
  const ratioRaw = params.get('r')
  const wordsRaw = params.get('w')

  return {
    workspace,
    seed,
    primaryAestheticId,
    secondaryAestheticId,
    fusionRatio: ratioRaw ? Math.max(0, Math.min(100, Number(ratioRaw))) : undefined,
    preferredWords: wordsRaw
      ? wordsRaw
          .split(',')
          .map((w) => w.trim())
          .filter(Boolean)
          .slice(0, 8)
      : undefined,
  }
}
