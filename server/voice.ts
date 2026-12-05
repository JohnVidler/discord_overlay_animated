// Applies Discord RPC messages to the list of users in the voice channel.
import type { VoiceUser } from '../shared/protocol.ts'

interface Member {
  nick?: string
  user?: { id?: string; username?: string; avatar?: string | null }
  voice_state?: {
    mute?: boolean // by the server
    deaf?: boolean // by the server
    self_mute?: boolean
    self_deaf?: boolean
    suppress?: boolean // not allowed to speak, e.g. a stage audience
  }
}

export interface RpcMessage {
  cmd?: string
  evt?: string | null
  data?: any
}

function toUser(member: Member, existing: VoiceUser[]): VoiceUser | undefined {
  const id = member.user?.id
  if (!id) return undefined
  const state = member.voice_state
  const deafened = Boolean(state?.self_deaf || state?.deaf)
  return {
    id,
    muted: deafened || Boolean(state?.self_mute || state?.mute || state?.suppress),
    deafened,
    name: member.nick ?? member.user?.username ?? id,
    speaking: existing.find((user) => user.id === id)?.speaking ?? false,
    ...(member.user?.avatar && { avatar: member.user.avatar }),
  }
}

function upsert(users: VoiceUser[], next: VoiceUser): VoiceUser[] {
  return users.some((user) => user.id === next.id)
    ? users.map((user) => (user.id === next.id ? next : user))
    : [...users, next]
}

/** Returns the same array when the message changes nothing. */
export function applyMessage(users: VoiceUser[], { cmd, evt, data }: RpcMessage): VoiceUser[] {
  if (evt === 'ERROR' || !data) return users
  let next = users

  if (cmd === 'GET_CHANNEL' && Array.isArray(data.voice_states)) {
    next = (data.voice_states as Member[]).flatMap((member) => toUser(member, users) ?? [])
  } else if (cmd === 'DISPATCH') {
    if (evt === 'VOICE_STATE_CREATE' || evt === 'VOICE_STATE_UPDATE') {
      const user = toUser(data, users)
      if (user) next = upsert(users, user)
    } else if (evt === 'VOICE_STATE_DELETE') {
      next = users.filter((user) => user.id !== data.user?.id)
    } else if (evt === 'SPEAKING_START' || evt === 'SPEAKING_STOP') {
      const speaking = evt === 'SPEAKING_START'
      next = users.map((user) => (user.id === data.user_id ? { ...user, speaking } : user))
    }
  }

  return JSON.stringify(next) === JSON.stringify(users) ? users : next
}
