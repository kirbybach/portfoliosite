import { useEffect, useRef, useState } from 'react'
import { useMark } from './selection'

export default function HeroWordmark() {
  const ref = useRef<HTMLCanvasElement>(null)
  const handle = useRef<HTMLButtonElement>(null)
  const { index, name, poster } = useMark()
  const initial = useRef(index)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    let stop: (() => void) | undefined
    // Opening a project or the galaxy directly doesn't need a second WebGL
    // context for the offscreen hero.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      import('./animate').then(async ({ animateWordmark }) => {
        if (cancelled || !ref.current || !handle.current) return
        const dispose = await animateWordmark(ref.current, handle.current, initial.current)
        if (cancelled) return dispose()
        stop = dispose
        setReady(true)
      }).catch((error) => {
        console.warn('Using the still wordmark because 3D is unavailable.', error)
      })
    })
    observer.observe(ref.current!)
    return () => {
      cancelled = true
      observer.disconnect()
      stop?.()
    }
  }, [])

  return (
    <span className={ready ? 'hero-mark is-ready' : 'hero-mark'}>
      <span className="hero-mark-text">Kirby Bach</span>
      <span className="hero-mark-art" aria-hidden="true">
        {!ready && <img src={poster} alt="" fetchPriority="high" />}
        <canvas ref={ref} />
      </span>
      <button
        ref={handle}
        type="button"
        hidden={!ready}
        className="hero-mark-handle"
        aria-label={`Change name style. Current style is ${name}`}
        aria-description="Click or tap to change the font and color. Drag or use the arrow keys to rotate."
      >
        <span className="hero-mark-hint" aria-hidden="true">
          <span className="hero-mark-mouse">click or drag</span>
          <span className="hero-mark-touch">tap or drag</span>
          <svg width="36" height="20" viewBox="0 0 36 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 3Q24 -1 31 16M21 13L32 17L33 7" />
          </svg>
        </span>
      </button>
    </span>
  )
}
