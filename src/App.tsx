import { useDemoUsers } from './demo.ts'
import { defaultLayout, isLayoutName } from './overlay/layouts.ts'
import { Overlay } from './overlay/Overlay.tsx'
import { Status } from './Status.tsx'
import { useSnapshot } from './useSnapshot.ts'

const params = new URLSearchParams(location.search)
const requested = params.get('layout')
const layout = isLayoutName(requested) ? requested : defaultLayout
const size = Number(params.get('size')) || undefined
const demo = params.has('demo')

export function App() {
  const { snapshot, connected } = useSnapshot()
  const demoUsers = useDemoUsers(demo)

  if (params.has('debug')) return <Status snapshot={snapshot} connected={connected} />
  return <Overlay users={demo ? demoUsers : snapshot.users} layout={layout} size={size} />
}
