export type SpriteState = 'idle' | 'speaking' | 'muted' | 'deafened'

export interface Animation {
  /** Image paths relative to public/sprites. */
  frames: string[]
  fps: number
}

export type SpriteSet = Record<SpriteState, Animation>

export interface VoiceUser {
  id: string
  name: string
  speaking: boolean
  muted: boolean
  /** A deafened user is always muted too. */
  deafened: boolean
  /** Discord avatar hash; absent for users with a default avatar. */
  avatar?: string
  /** Sprites generated from the avatar by the reader. */
  sprites?: Partial<SpriteSet>
}

export interface Snapshot {
  /** In the order they were first seen. */
  users: VoiceUser[]
  log: string[]
}
