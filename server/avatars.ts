// Downloads a user's Discord avatar and turns it into sprite frames, with the
// top two thirds of the head flapping above the bottom third as a mouth.
import { access, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import type { SpriteSet, VoiceUser } from '../shared/protocol.ts'

const spritesDir = fileURLToPath(new URL('../public/sprites', import.meta.url))

const SIZE = 256 // avatar
const CANVAS = 320 // leaves room above and beside for the flap
const LEFT = (CANVAS - SIZE) / 2
const TOP = CANVAS - SIZE
const CUT = Math.round((SIZE * 2) / 3)

interface Pose {
  /** How far the top of the head rises, in pixels. */
  lift?: number
  /** Tilt of the top of the head, in degrees. */
  tilt?: number
  /** Greys the avatar and adds an icon. */
  badge?: 'mic' | 'headphones'
}

const closed: Pose = {}

const poses: Record<keyof SpriteSet, { fps: number; frames: Pose[] }> = {
  idle: { fps: 1, frames: [closed] },
  speaking: {
    fps: 12,
    frames: [{ lift: 14, tilt: -4 }, { lift: 36, tilt: -8 }, closed, { lift: 24, tilt: 7 }, { lift: 8, tilt: 3 }, closed],
  },

  muted: { fps: 1, frames: [{ badge: 'mic' }] },
  deafened: { fps: 1, frames: [{ badge: 'headphones' }] },
}

// Drawn in a 24x24 box.
const icons = {
  mic: '<rect x="9" y="3" width="6" height="11" rx="3" fill="white"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
  headphones: '<path d="M4 17v-5a8 8 0 0 1 16 0v5"/><path d="M4 14h4v6H4zM16 14h4v6h-4z" fill="white"/>',
}

function badgeSvg(badge: keyof typeof icons): string {
  return `<g transform="translate(160 160) scale(4)">
  <circle cx="12" cy="12" r="12" fill="#da373c"/>
  <g transform="translate(4 4) scale(0.667)" fill="none" stroke="white" stroke-width="2" stroke-linecap="round">
    ${icons[badge]}<path d="M3 3l18 18" stroke-width="2.5"/>
  </g>
</g>`
}

function frameSvg(avatar: string, { lift = 0, tilt = 0, badge }: Pose): string {
  const radius = SIZE / 2
  const image = `<image href="${avatar}" width="${SIZE}" height="${SIZE}" clip-path="url(#head)"/>`
  // A closed mouth is drawn unsplit, which avoids a visible seam.
  const split = `<g clip-path="url(#bottom)">${image}</g>
  <g transform="translate(0 ${-lift}) rotate(${tilt} ${radius} ${CUT})"><g clip-path="url(#top)">${image}</g></g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS}" height="${CANVAS}">
<defs>
  <filter id="grey"><feColorMatrix type="saturate" values="0"/></filter>
  <clipPath id="head"><circle cx="${radius}" cy="${radius}" r="${radius}"/></clipPath>
  <clipPath id="top"><rect width="${SIZE}" height="${CUT}"/></clipPath>
  <clipPath id="bottom"><rect y="${CUT}" width="${SIZE}" height="${SIZE - CUT}"/></clipPath>
</defs>
<g transform="translate(${LEFT} ${TOP})">
  ${badge ? `<g filter="url(#grey)">${image}</g>${badgeSvg(badge)}` : lift ? split : image}
</g>
</svg>`
}

/** Writes every frame into `dir` and returns the set, with paths under `base`. */
export async function renderSprites(source: Buffer, dir: string, base: string): Promise<SpriteSet> {
  const png = await sharp(source).resize(SIZE, SIZE).png().toBuffer()
  const avatar = `data:image/png;base64,${png.toString('base64')}`
  await mkdir(dir, { recursive: true })

  const set = {} as SpriteSet
  for (const [state, { fps, frames }] of Object.entries(poses)) {
    const names = frames.map((_, i) => `${state}-${i}.png`)
    for (const [i, pose] of frames.entries()) {
      await sharp(Buffer.from(frameSvg(avatar, pose))).png().toFile(join(dir, names[i]!))
    }
    set[state as keyof SpriteSet] = { fps, frames: names.map((name) => `${base}/${name}`) }
  }
  return set
}

function avatarUrl({ id, avatar }: VoiceUser): string {
  if (avatar) return `https://cdn.discordapp.com/avatars/${id}/${avatar}.png?size=${SIZE}`
  return `https://cdn.discordapp.com/embed/avatars/${(BigInt(id) >> 22n) % 6n}.png`
}

const exists = (path: string) => access(path).then(() => true, () => false)

/**
 * Returns the sprites in the user's folder, creating the folder from their
 * avatar only if there isn't one. An existing folder is never written to, so
 * anything in it is safe to edit.
 */
export async function spritesFor(user: VoiceUser): Promise<SpriteSet | undefined> {
  // Both values become part of a file path or a URL.
  if (!/^\d+$/.test(user.id) || !/^\w*$/.test(user.avatar ?? '')) throw new Error('unexpected ID')

  const dir = join(spritesDir, user.id)
  if (await exists(dir)) {
    // Without a manifest, the folder is left to config.json to describe.
    const manifest = join(dir, 'sprites.json')
    return (await exists(manifest)) ? JSON.parse(await readFile(manifest, 'utf8')) : undefined
  }

  const response = await fetch(avatarUrl(user), { signal: AbortSignal.timeout(5000) })
  if (!response.ok) throw new Error(`avatar download failed (${response.status})`)

  // Build elsewhere and rename, so a folder is never left half made.
  const partial = join(spritesDir, `.partial-${user.id}`)
  await rm(partial, { recursive: true, force: true })
  const set = await renderSprites(Buffer.from(await response.arrayBuffer()), partial, user.id)
  await writeFile(join(partial, 'sprites.json'), JSON.stringify(set, null, 2))
  await rename(partial, dir)
  return set
}
