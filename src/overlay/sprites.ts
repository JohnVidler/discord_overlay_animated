import type { Animation, SpriteSet, SpriteState, VoiceUser } from '../../shared/protocol.ts'

export interface SpriteConfig {
  default: SpriteSet
  /** Keyed by Discord user ID. Missing states fall back to the default. */
  users: Record<string, Partial<SpriteSet>>
}

export async function loadSpriteConfig(): Promise<SpriteConfig> {
  const response = await fetch('/sprites/config.json')
  if (!response.ok) throw new Error(`sprites/config.json: ${response.status}`)
  const config: SpriteConfig = await response.json()

  preload([config.default, ...Object.values(config.users)])
  return config
}

/** Loads frames early so the first play of an animation does not flicker. */
export function preload(sets: Partial<SpriteSet>[]) {
  for (const set of sets) {
    for (const animation of Object.values(set)) {
      for (const frame of animation.frames) new Image().src = `/sprites/${frame}`
    }
  }
}

// What to show, in order of preference, when a state has no frames of its own.
const fallbacks: Record<SpriteState, SpriteState[]> = {
  idle: ['idle'],
  speaking: ['speaking'],
  muted: ['muted', 'idle'],
  deafened: ['deafened', 'muted', 'idle'],
}

/** Hand-made sprites win over generated ones, then the default. */
export function animationFor(config: SpriteConfig, user: VoiceUser, state: SpriteState): Animation {
  for (const candidate of fallbacks[state]) {
    const animation = config.users[user.id]?.[candidate] ?? user.sprites?.[candidate]
    if (animation) return animation
  }
  return config.default[state]
}

export function stateOf({ speaking, muted, deafened }: VoiceUser): SpriteState {
  if (deafened) return 'deafened'
  if (muted) return 'muted'
  return speaking ? 'speaking' : 'idle'
}
