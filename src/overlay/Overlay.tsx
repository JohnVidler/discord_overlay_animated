import { motion, type Variants } from 'motion/react'
import { useEffect, useState, type CSSProperties } from 'react'
import type { VoiceUser } from '../../shared/protocol.ts'
import { layouts, type LayoutName } from './layouts.ts'
import { Sprite } from './Sprite.tsx'
import { animationFor, loadSpriteConfig, preload, stateOf, type SpriteConfig } from './sprites.ts'
import { useActors } from './useActors.ts'
import './overlay.css'

// How actors arrive and depart.
const presence: Variants = {
  out: { opacity: 0, scale: 0.2, transition: { duration: 0.35, ease: 'easeIn' } },
  in: { opacity: 1, scale: 1, transition: { type: 'spring', duration: 0.6, bounce: 0.4 } },
}

interface Props {
  users: VoiceUser[]
  layout: LayoutName
  /** Sprite size in pixels; each layout has its own default. */
  size?: number
}

export function Overlay({ users, layout, size }: Props) {
  const [config, setConfig] = useState<SpriteConfig>()
  const [error, setError] = useState<string>()

  useEffect(() => {
    loadSpriteConfig().then(setConfig, (reason) => setError(String(reason)))
  }, [])

  if (error) return <p className="error">{error}</p>
  return config ? <Stage config={config} users={users} layout={layout} size={size} /> : null
}

function Stage({ config, users, layout, size = layouts[layout].size }: Props & { config: SpriteConfig }) {
  const { actors, remove } = useActors(users)

  useEffect(() => {
    preload(users.flatMap((user) => user.sprites ?? []))
  }, [users])

  return (
    <div className={`stage layout-${layout}`}>
      {actors.map((actor, index) => {
        const position = layouts[layout].place(index, actors.length, size)
        const state = stateOf(actor)
        return (
          <div
            className="actor"
            key={actor.id}
            data-speaking={actor.speaking}
            style={{ ...position, '--size': `${size}px` } as CSSProperties & { '--size': string }}
          >
            <motion.div
              className="presence"
              variants={presence}
              initial="out"
              animate={actor.leaving ? 'out' : 'in'}
              onAnimationComplete={(finished) => {
                if (finished === 'out') remove(actor.id)
              }}
            >
              <Sprite key={state} animation={animationFor(config, actor, state)} />
              <span className="name">{actor.name}</span>
            </motion.div>
          </div>
        )
      })}
    </div>
  )
}
