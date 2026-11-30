/**
 * Deterministic seeded PRNG utilities for IDENTIQ.
 * Uses FNV-1a hashing + Mulberry32 so identical seeds and configurations
 * produce identical outputs across sessions.
 */

export function hashString(input: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

export function createSeededRng(seed: string): () => number {
  let state = hashString(seed || 'IDENTIQ-DEFAULT') || 1
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function generateSeedCode(rng?: () => number): string {
  const rand = rng ?? Math.random
  const tags = [
    'NOVA',
    'ECHO',
    'AURA',
    'KAI',
    'VEX',
    'LUX',
    'SOL',
    'NYX',
    'ZEN',
    'ARC',
    'LUMEN',
    'ORBIT',
    'PRISM',
    'DRIFT',
    'VERGE',
  ]
  const tag = tags[Math.floor(rand() * tags.length)]
  const num = String(Math.floor(rand() * 900) + 100)
  return `IQ-${tag}-${num}`
}

export function pickSeeded<T>(items: readonly T[], rng: () => number): T {
  if (items.length === 0) {
    throw new Error('Cannot pick from an empty array')
  }
  return items[Math.floor(rng() * items.length)]
}

export function pickWeighted<T>(
  items: readonly { value: T; weight: number }[],
  rng: () => number,
): T {
  const total = items.reduce((sum, item) => sum + Math.max(0, item.weight), 0)
  if (total <= 0) return items[0].value
  let cursor = rng() * total
  for (const item of items) {
    cursor -= Math.max(0, item.weight)
    if (cursor <= 0) return item.value
  }
  return items[items.length - 1].value
}

export function pickUniqueSeeded<T>(
  items: readonly T[],
  count: number,
  rng: () => number,
): T[] {
  const pool = [...items]
  const selected: T[] = []
  while (selected.length < count && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length)
    selected.push(pool.splice(idx, 1)[0])
  }
  return selected
}
