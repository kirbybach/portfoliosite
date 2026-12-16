import { useEffect, useRef, useState } from 'react'

type Props = { href: string, copy: string, canFly: boolean, onReplay: () => void }

export default function GuessPedal({ href, copy, canFly, onReplay }: Props) {
    const track = useRef<HTMLDivElement>(null)
    const [paused, setPaused] = useState(false)

    useEffect(() => {
        const road = track.current!
        const observer = new IntersectionObserver(([entry]) => {
            road.toggleAttribute('data-visible', entry.isIntersecting)
        })
        observer.observe(road)
        return () => observer.disconnect()
    }, [])

    return (
        <>
            <div ref={track} className="race-track" aria-hidden="true" data-paused={paused}>
                <div className="race-road" />
                <div className="race-sprite" />
            </div>
            <h2 id="showcase-title">
                <img src="/images/guess-pedal/sunset-logo.svg" alt="Guess Pedal" width="77" height="14" />
            </h2>
            <p>{copy}</p>
            <a className="showcase-link race-play" href={href} target="_blank" rel="noreferrer">
                Play Guess Pedal
            </a>
            <div className="race-controls">
                {canFly && <button type="button" aria-label="Replay car flight" title="Replay car flight"
                    onClick={() => { setPaused(false); onReplay() }}>
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                        <path d="M3 3v6h6M3 9a7 7 0 1 1 2 6" />
                    </svg>
                </button>}
                <button type="button" aria-label={paused ? 'Resume driving' : 'Pause driving'} title={paused ? 'Resume driving' : 'Pause driving'}
                    onClick={() => setPaused(value => !value)}>
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
                        <path d={paused ? 'M4 2v14l11-7z' : 'M3 2h4v14H3zM11 2h4v14h-4z'} />
                    </svg>
                </button>
            </div>
            <canvas className="race-pixels" aria-hidden="true" />
        </>
    )
}
