// To add a layout, add an entry here and, if it needs its own styling, rules
// for `.layout-<name>` in overlay.css. The name works as `?layout=<name>`.
import type { CSSProperties } from 'react'

export interface Layout {
  /** Sprite size in pixels, unless overridden by `?size=`. */
  size: number
  /** Where the actor at `index` of `count` goes. */
  place: (index: number, count: number, size: number) => CSSProperties
}

export const layouts = {
  /** Like Discord's own overlay: down the left edge, names beside avatars. */
  list: {
    size: 80,
    place: (index, _count, size) => ({ left: 16, top: 16 + index * size }),
  },
  /** Spaced evenly around the centre, starting at the top, going clockwise. */
  circle: {
    size: 160,
    place: (index, count) => {
      const angle = (index / count) * 2 * Math.PI - Math.PI / 2
      // vmin for both axes keeps it circular on a widescreen viewport.
      const offset = (part: number) => `calc(50% + ${(35 * part).toFixed(3)}vmin)`
      return { left: offset(Math.cos(angle)), top: offset(Math.sin(angle)) }
    },
  },
  /** Spread along the bottom edge. */
  row: {
    size: 160,
    place: (index, count) => ({ left: `${((index + 0.5) / count) * 100}%`, top: '80%' }),
  },
} satisfies Record<string, Layout>

export type LayoutName = keyof typeof layouts

export const defaultLayout: LayoutName = 'list'

export function isLayoutName(value: string | null): value is LayoutName {
  return value !== null && Object.hasOwn(layouts, value)
}
