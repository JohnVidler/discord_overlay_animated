// Loads StreamKit and follows the messages it receives from the local Discord
// client, then publishes the voice channel's users to the overlay.
import { chromium } from 'playwright'
import { WebSocketServer } from 'ws'
import type { Snapshot, SpriteSet, VoiceUser } from '../shared/protocol.ts'
import { spritesFor } from './avatars.ts'
import { applyMessage, type RpcMessage } from './voice.ts'

const url = process.env.STREAMKIT_URL
if (!url?.startsWith('https://streamkit.discord.com/overlay/voice/') || url.includes('SERVER_ID')) {
  console.error('Set STREAMKIT_URL in .env to your voice widget URL (see .env.example).')
  process.exit(1)
}

const snapshot: Snapshot = { users: [], log: [] }

const server = new WebSocketServer({
  host: '127.0.0.1',
  port: 8787,
  // Stop other websites open in your browser from reading the voice channel.
  verifyClient: ({ origin }: { origin?: string }) =>
    origin === 'http://localhost:5173' || origin === 'http://127.0.0.1:5173',
})
server.on('connection', (socket) => socket.send(JSON.stringify(snapshot)))

function publish() {
  for (const client of server.clients) client.send(JSON.stringify(snapshot))
}

function log(line: string) {
  console.log(line)
  snapshot.log = [...snapshot.log.slice(-49), line]
  publish()
}

// Everyone Discord reports. The overlay only sees those whose sprites are ready,
// so that the join animation uses their own avatar.
let channel: VoiceUser[] = []
const ready = new Map<string, Partial<SpriteSet> | undefined>()
const pending = new Set<string>()
const spriteKey = (user: VoiceUser) => `${user.id}/${user.avatar ?? 'default'}`

function refresh() {
  snapshot.users = channel.flatMap((user) => {
    const key = spriteKey(user)
    return ready.has(key) ? [{ ...user, sprites: ready.get(key) }] : []
  })
  publish()
}

async function prepare(user: VoiceUser) {
  const key = spriteKey(user)
  if (ready.has(key) || pending.has(key)) return
  pending.add(key)
  try {
    ready.set(key, await spritesFor(user))
  } catch (error) {
    log(`No avatar sprites for ${user.name}, using the default: ${(error as Error).message}`)
    ready.set(key, undefined)
  }
  pending.delete(key)
  refresh()
}

function setUsers(users: VoiceUser[]) {
  if (users === channel) return
  channel = users
  // Forget failures once the user has left, so that rejoining tries again.
  for (const [key, sprites] of ready) {
    if (!sprites && !users.some((user) => spriteKey(user) === key)) ready.delete(key)
  }
  log(`users: ${users.map((u) => {
    const state = u.deafened ? 'deafened' : u.muted ? 'muted' : u.speaking && 'speaking'
    return state ? `${u.name} (${state})` : u.name
  }).join(', ') || 'none'}`)
  refresh()
  for (const user of users) void prepare(user)
}

function parse(payload: string | Buffer): RpcMessage {
  try {
    return JSON.parse(payload.toString()) ?? {}
  } catch {
    return {}
  }
}

// Only command, event and error fields are logged: payloads carry auth tokens.
function describe({ cmd, evt, data }: RpcMessage): string {
  const error = evt === 'ERROR' ? ` (${data?.code}: ${data?.message})` : ''
  return `${cmd}${evt ? ` ${evt}` : ''}${error}`
}

const context = await chromium.launchPersistentContext('.profile', {
  channel: 'chromium',
  headless: process.env.HEADLESS === '1',
})

// Newer Chromium blocks public pages from reaching localhost without this.
await context
  .grantPermissions(['local-network-access'], { origin: 'https://streamkit.discord.com' })
  .catch((error) => log(`Could not grant local network access: ${error.message}`))

const page = context.pages()[0] ?? (await context.newPage())

page.on('console', (message) => {
  if (message.type() === 'error') log(`page error: ${message.text()}`)
})
// Reload StreamKit if it has no working connection to Discord, for example
// after Discord restarts.
let retry: NodeJS.Timeout | undefined

function scheduleReload(delay: number) {
  clearTimeout(retry)
  retry = setTimeout(async () => {
    log('Reloading StreamKit to reconnect to Discord.')
    scheduleReload(15_000)
    await page.reload().catch((error) => log(`Reload failed: ${error.message}`))
  }, delay)
}

page.on('websocket', (socket) => {
  const { hostname, host } = new URL(socket.url())
  if (hostname !== '127.0.0.1' && hostname !== 'localhost') return
  log(`socket opening: ${host}`)
  socket.on('framesent', ({ payload }) => log(`-> ${describe(parse(payload))}`))
  socket.on('framereceived', ({ payload }) => {
    const message = parse(payload)
    // Speaking events are frequent and already show up in the users line.
    if (!message.evt?.startsWith('SPEAKING')) log(`<- ${describe(message)}`)
    if (message.evt === 'READY') clearTimeout(retry)
    setUsers(applyMessage(channel, message))
  })
  socket.on('socketerror', (error) => log(`socket error (${host}): ${error}`))
  socket.on('close', () => {
    log(`socket closed: ${host}`)
    setUsers([])
    scheduleReload(5_000)
  })
})
context.on('close', () => process.exit(0))

scheduleReload(15_000)
await page.goto(url)
log('StreamKit loaded.')
