// Turns the live user list into on-screen actors, which outlive their user long
// enough to play the leave animation.
import { useCallback, useState } from 'react'
import type { VoiceUser } from '../../shared/protocol.ts'

export interface Actor extends VoiceUser {
  leaving: boolean
}

function reconcile(actors: Actor[], users: VoiceUser[]): Actor[] {
  const kept = actors.map((actor): Actor => {
    const user = users.find((u) => u.id === actor.id)
    return user ? { ...user, leaving: false } : { ...actor, speaking: false, leaving: true }
  })
  const joined = users
    .filter((user) => !actors.some((actor) => actor.id === user.id))
    .map((user): Actor => ({ ...user, leaving: false }))
  return [...kept, ...joined]
}

export function useActors(users: VoiceUser[]) {
  const [state, setState] = useState<{ users: VoiceUser[]; actors: Actor[] }>({
    users: [],
    actors: [],
  })

  // Adjusting state during render is React's pattern for reacting to new props.
  if (state.users !== users) {
    setState({ users, actors: reconcile(state.actors, users) })
  }

  /** Removes an actor once its leave animation is over. */
  const remove = useCallback((id: string) => {
    setState((previous) => ({
      ...previous,
      actors: previous.actors.filter((actor) => actor.id !== id || !actor.leaving),
    }))
  }, [])

  return { actors: state.actors, remove }
}
