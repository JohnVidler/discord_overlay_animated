import { useEffect, useState } from 'react'
import type { Snapshot } from '../shared/protocol.ts'

const empty: Snapshot = { users: [], log: [] }

/** Follows the reader, reconnecting whenever the connection drops. */
export function useSnapshot() {
  const [snapshot, setSnapshot] = useState(empty)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    let socket: WebSocket
    let retry: number | undefined
    let stopped = false

    function connect() {
      socket = new WebSocket(`ws://${location.host}/events`)
      socket.onopen = () => setConnected(true)
      socket.onmessage = (event) => setSnapshot(JSON.parse(event.data))
      socket.onclose = () => {
        if (stopped) return
        setConnected(false)
        // The old user list is stale without a reader; keep the log for debugging.
        setSnapshot((previous) => ({ ...previous, users: [] }))
        retry = window.setTimeout(connect, 1000)
      }
    }

    connect()
    return () => {
      stopped = true
      window.clearTimeout(retry)
      socket.close()
    }
  }, [])

  return { snapshot, connected }
}
