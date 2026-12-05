import { useEffect, useState } from 'react'
import type { Animation } from '../../shared/protocol.ts'

/** Loops an animation from its first frame. Give it a new key to restart. */
export function Sprite({ animation }: { animation: Animation }) {
  const [index, setIndex] = useState(0)
  // Every snapshot brings new objects, so restart only if the content changes.
  const { fps } = animation
  const length = animation.frames.length

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % length), 1000 / fps)
    return () => window.clearInterval(timer)
  }, [fps, length])

  return <img className="sprite" src={`/sprites/${animation.frames[index % length]}`} alt="" />
}
