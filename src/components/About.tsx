import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Experience from './Experience'
import GuessPedal from './GuessPedal'
import Projects from './Projects'
import type { createShowcase } from '../showcase/scene'
import '../showcase/showcase.css'
import '../showcase/guess-pedal.css'

const slides = [
    {
        id: 'about', title: 'About me', color: '#efa91a',
        art: 'Gold Notre Dame monogram', note: 'Go Irish!',
        summary: 'I study computer science at Notre Dame, class of 2028.',
        copy: 'Outside of class, I build games, play rec league basketball, and listen to a lot of John Mayer.',
        link: 'My experience', href: '#experience',
    },
    {
        id: 'game', title: 'Guess Pedal', color: '#ed4853',
        art: 'Red Guess Pedal race car', note: 'Guess Pedal',
        summary: 'I built a trivia race where closer guesses take you farther.',
        copy: 'You get 60 seconds on a new course every day. Send a friend your score and they can race your ghost.',
        link: 'Play Guess Pedal', href: 'https://guesspedal.com/',
    },
    {
        id: 'club', title: 'President of CS4Good', color: '#fa7523',
        art: 'Orange and red CS4Good ribbon', note: 'CS4Good',
        summary: 'I’m president of a club that builds software for local nonprofits.',
        copy: 'Our club has 75 members at Notre Dame. I work with each nonprofit to figure out what they need, then pair them with a team of student developers.',
        link: 'Visit CS4Good', href: 'https://sites.nd.edu/cs4good/',
    },
    {
        id: 'openai', title: 'OpenAI Campus Lead', color: '#18ad96',
        art: 'OpenAI knot', note: 'OpenAI Campus Lead',
        summary: 'I run workshops and studio hours for students at Notre Dame.',
        copy: 'At my OpenAI Student Collective sessions, students bring an idea and we work together to build it with ChatGPT.',
        link: 'My experience', href: '#experience',
    },
    {
        id: 'projects', title: 'Projects', color: '#4585ef',
        art: 'Blue computer with a glowing terminal', note: 'My projects',
        summary: 'I build tools to take notes, practice Python, and track goals.',
    },
] as const

const ids = slides.map(slide => slide.id)
const wrap = (index: number) => (index % slides.length + slides.length) % slides.length
const nearest = (index: number, target: number) => target + Math.round((index - target) / slides.length) * slides.length

function SketchArrow() {
    return (
        <svg width="58" height="58" viewBox="0 0 58 58" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M46 8C31 -2 5 6 3.8 27.5C2 52 28 61 46 48C62 36 55 10 36 5" />
            <path d="M16 29.5Q28 28 41.5 29M32 19.5L42 29L32 39.5" strokeWidth="3" />
        </svg>
    )
}

function Annotation({ note, summary }: { note: string, summary: string }) {
    return (
        <span className="showcase-details" aria-hidden="true">
            <span className="showcase-note">
                <span className="showcase-label">{note}</span>
                <span className="showcase-summary">{summary}</span>
                <svg viewBox="0 0 84 48" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M80 3Q66 42 5 35M19 24L4 35L20 44" />
                </svg>
            </span>
        </span>
    )
}

type AboutProps = { work: 'projects' | 'experience' | null, item?: string }

export default function About({ work, item }: AboutProps) {
    const location = useLocation()
    const navigate = useNavigate()
    const [selection, setSelection] = useState(0)
    const [ready, setReady] = useState(false)
    const [noteKey, setNoteKey] = useState<string | null>(null)
    const expanded = !!work || noteKey === location.key
    // A direct work link picks the matching model without losing the visitor's
    // place in the carousel when they use the browser's Back button.
    const role = item || ids[wrap(selection)]
    const experienceModel = role === 'openai' ? 'openai' : role === 'cs4good' ? 'club' : 'about'
    const model = work === 'experience' ? experienceModel : work
    const index = model ? nearest(selection, ids.indexOf(model)) : selection
    const current = wrap(index)
    const slide = slides[current]
    const racing = expanded && !work && slide.id === 'game'
    const canvas = useRef<HTMLCanvasElement>(null)
    const paper = useRef<HTMLDivElement>(null)
    const center = useRef<HTMLButtonElement>(null)
    const picker = useRef<HTMLDivElement>(null)
    const scene = useRef<ReturnType<typeof createShowcase> | null>(null)
    const drag = useRef<{ id: number, start: number, moved: boolean } | null>(null)
    const swiped = useRef(false)
    const position = useRef(index)

    useLayoutEffect(() => {
        position.current = index
        scene.current?.select(index)
    }, [index])

    useEffect(() => {
        let cancelled = false
        let requested = false
        let visible = false
        const surface = canvas.current!
        function stop() {
            scene.current?.dispose()
            scene.current = null
        }
        function fallback(event: Event) {
            event.preventDefault()
            stop()
            setReady(false)
        }
        function load() {
            requested = true
            import('../showcase/scene').then(({ createShowcase }) => {
                if (cancelled || !center.current) return
                scene.current = createShowcase(surface, center.current, ids, position.current)
                scene.current.setVisible(visible)
                setReady(true)
            }).catch(() => { /* Keep the still renders when WebGL is unavailable. */ })
        }
        const observer = new IntersectionObserver(([entry]) => {
            // A canvas touching the edge of the hero can intersect with zero visible pixels.
            visible = entry.intersectionRatio >= 0.01
            if (visible && !requested) load()
            scene.current?.setVisible(visible)
        }, { threshold: 0.01 })
        observer.observe(surface)
        surface.addEventListener('webglcontextlost', fallback)
        surface.addEventListener('webglcontextrestored', load)
        return () => {
            cancelled = true
            observer.disconnect()
            surface.removeEventListener('webglcontextlost', fallback)
            surface.removeEventListener('webglcontextrestored', load)
            stop()
        }
    }, [])

    useLayoutEffect(() => {
        scene.current?.expand(expanded, racing ? paper.current : null)
    }, [expanded, racing, ready])

    function select(next: number) {
        if (work) navigate('#about', { replace: true })
        if (racing && paper.current?.contains(document.activeElement)) center.current?.focus({ preventScroll: true })
        setNoteKey(null)
        if (next === index) scene.current?.select(next)
        setSelection(next)
    }

    function dismiss() {
        select(index)
        center.current?.focus({ preventScroll: true })
    }

    function showList() {
        if (location.state?.fromWorkList) navigate(-1)
        else navigate('#' + work, { replace: true })
    }

    function openSlide() {
        if (expanded) dismiss()
        else if (slide.id === 'projects') navigate('#projects')
        else setNoteKey(location.key)
    }

    function startDrag(event: PointerEvent<HTMLDivElement>) {
        if (!event.isPrimary || event.button !== 0) return
        swiped.current = false
        drag.current = { id: event.pointerId, start: event.clientX, moved: false }
        const target = event.target as HTMLElement
        target.setPointerCapture(event.pointerId)
    }

    function move(event: PointerEvent<HTMLDivElement>) {
        if (drag.current?.id === event.pointerId) {
            const distance = drag.current.start - event.clientX
            if (Math.abs(distance) > 5) drag.current.moved = true
            if (drag.current.moved) scene.current?.drag(distance)
        } else if (event.pointerType === 'mouse' && center.current) {
            const box = center.current.getBoundingClientRect()
            const x = 2 * (event.clientX - box.left) / box.width - 1
            const y = 2 * (event.clientY - box.top) / box.height - 1
            const near = Math.max(0, Math.min(1, 1.6 - Math.hypot(x, y)))
            scene.current?.point(x * near, y * near)
        }
    }

    function endDrag(event: PointerEvent<HTMLDivElement>) {
        if (drag.current?.id !== event.pointerId) return
        const distance = drag.current.start - event.clientX
        const change = event.type === 'pointerup' && Math.abs(distance) > 32
        if (drag.current.moved || change) {
            select(index + (change ? Math.sign(distance) : 0))
            // The browser dispatches a click after releasing a captured pointer.
            swiped.current = true
        }
        drag.current = null
    }

    return (
        <section id={work ?? 'about'} className="showcase" data-slide={slide.id} data-expanded={expanded} data-work={work} data-racing={racing || undefined} tabIndex={-1}
            aria-label="About me and my work" aria-roledescription="carousel"
            style={{ '--ink': slide.color } as CSSProperties}
            onKeyDown={event => {
                if (event.altKey || event.ctrlKey || event.metaKey) return
                if (event.key === 'Escape' && expanded) {
                    if (work && item) showList()
                    else dismiss()
                }
                if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                    event.preventDefault()
                    const next = index + (event.key === 'ArrowRight' ? 1 : -1)
                    select(next)
                    if (picker.current?.contains(event.target as Node)) {
                        picker.current.querySelectorAll('button')[wrap(next)].focus()
                    }
                }
            }}>
            <div className="showcase-stage"
                onPointerDown={startDrag} onPointerMove={move}
                onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}
                onClickCapture={event => {
                    if (swiped.current && event.detail) event.stopPropagation()
                }}
                onPointerLeave={() => scene.current?.point(0, 0)}>
                <canvas ref={canvas} aria-hidden="true" />
                {!ready && [-1, 0, 1].map(side => (
                    <img key={side} alt="" loading="lazy" className="showcase-still"
                        data-side={side} src={`/images/showcase/${slides[wrap(index + side)].id}.webp`} />
                ))}
                <button ref={center} className="showcase-center" type="button"
                    aria-expanded={expanded} aria-controls="showcase-paper"
                    aria-describedby={expanded ? undefined : 'showcase-description'}
                    aria-label={`${slide.title}, ${slide.art}`}
                    onClick={openSlide}>
                    <Annotation key={slide.id} note={slide.note} summary={slide.summary} />
                </button>
                <div ref={paper} key={work ? 'work' : racing ? 'race' : 'note'} id="showcase-paper" className="showcase-paper" hidden={!expanded} role="region" aria-labelledby="showcase-title"
                    onPointerDown={event => {
                        swiped.current = false
                        if (racing && !(event.target as Element).closest('button, a')) return
                        event.stopPropagation()
                    }}>
                    <button type="button" className="showcase-close" aria-label={racing ? 'Close Guess Pedal' : 'Close note'} onClick={dismiss}>
                        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor"
                            strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                            <path d="M4 4Q9 10 18 18M18 4L4 18" />
                        </svg>
                    </button>
                    {work === 'projects' ? <Projects item={item} onBack={showList} />
                        : work === 'experience' ? <Experience item={item} onBack={showList} />
                        : racing ? <GuessPedal href={slide.href} copy={slide.copy} canFly={ready}
                            onReplay={() => scene.current?.expand(true, paper.current)} />
                        : slide.id !== 'projects' && <>
                            <h2 id="showcase-title">{slide.title}</h2>
                            <p>{slide.copy}</p>
                            {slide.href === '#experience'
                                ? <Link className="showcase-link" to={slide.href}>{slide.link} <span aria-hidden="true">→</span></Link>
                                : <a className="showcase-link" href={slide.href} target="_blank" rel="noreferrer">
                                    {slide.link} <span aria-hidden="true">↗</span>
                                </a>}
                        </>}
                </div>
                {[-1, 1].map(side => (
                    <button type="button" key={side} className="showcase-side" data-side={side}
                        aria-label={`${side < 0 ? 'Previous' : 'Next'} slide, ${slides[wrap(index + side)].title}`}
                        onClick={() => select(index + side)}>
                        <SketchArrow />
                    </button>
                ))}
            </div>
            <span className="showcase-status" aria-live="polite" aria-atomic="true">
                {slide.title}, {current + 1} of {slides.length}. <span id="showcase-description">{slide.summary}</span>
            </span>
            <div className="showcase-picker" ref={picker} role="group" aria-label="Choose a slide">
                {slides.map(({ id, title }, i) => (
                    <button key={id} type="button" aria-label={title} aria-current={i === current ? 'true' : undefined}
                        onClick={() => select(nearest(index, i))} />
                ))}
            </div>
        </section>
    )
}
