// Fake users for working on sprites and layouts without Discord.
import { useEffect, useState } from 'react'
import type { VoiceUser } from '../shared/protocol.ts'

const names = ['Ada', 'Brin', 'Cass', 'Dex', 'Eli']

export function useDemoUsers(enabled: boolean): VoiceUser[] {
  const [users, setUsers] = useState<VoiceUser[]>([])

  useEffect(() => {
    if (!enabled) return
    let tick = 0
    const timer = window.setInterval(() => {
      tick += 1
      // Everyone joins in turn, then one user at a time leaves and returns.
      const away = tick > 20 && tick % 10 < 4 ? Math.floor(tick / 10) % names.length : -1
      setUsers(
        names
          .slice(0, Math.min(tick, names.length))
          .map((name, i) => {
            // Each user is now and then muted, and sometimes deafened as well.
            const phase = (tick + i * 5) % 25
            const muted = phase >= 15
            const deafened = phase >= 20
            const speaking = !muted && (tick + i * 3) % 7 < 3
            return { id: `demo-${i}`, name, speaking, muted, deafened }
          })
          .filter((_, i) => i !== away),
      )
    }, 600)
    return () => window.clearInterval(timer)
  }, [enabled])

  return users
}
