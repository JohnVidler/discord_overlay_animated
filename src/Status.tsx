import type { Snapshot } from '../shared/protocol.ts'
import { stateOf } from './overlay/sprites.ts'

export function Status({ snapshot, connected }: { snapshot: Snapshot; connected: boolean }) {
  return (
    <main style={{ fontFamily: 'system-ui', padding: 16, background: 'white' }}>
      <p>Reader: {connected ? 'connected' : 'not connected, retrying…'}</p>
      <h2>In channel</h2>
      <ul>
        {snapshot.users.map((user) => (
          <li key={user.id}>
            {user.name} ({user.id}): {stateOf(user)}
          </li>
        ))}
      </ul>
      <h2>Log</h2>
      <pre>{snapshot.log.join('\n')}</pre>
    </main>
  )
}
