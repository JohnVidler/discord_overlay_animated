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
    place: (index, count, size) => {
      if (count === 1) return { left: '50%', top: '50%' }
      // Start at the top, or at the left for a pair so they sit side by side.
      const start = count === 2 ? Math.PI : -Math.PI / 2
      const angle = (index / count) * 2 * Math.PI + start
      // Sprites are centred on their point, so each radius leaves room for half a
      // sprite plus a 10% margin (45% of the axis, less size/2). Width and height
      // are used separately, so on a widescreen viewport the ring becomes an
      // ellipse that spreads horizontally.
      const radiusX = `(45vw - ${size / 2}px)`
      const radiusY = `(45vh - ${size / 2}px)`
      return {
        left: `calc(50% + ${radiusX} * ${Math.cos(angle).toFixed(4)})`,
        top: `calc(50% + ${radiusY} * ${Math.sin(angle).toFixed(4)})`,
      }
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
