import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Experience from './Experience'
import GuessPedal from './GuessPedal'
import Projects from './Projects'
import type { createShowcase } from '../showcase/scene'
import '../showcase/showcase.css'
import '../showcase/guess-pedal.css'
import '../showcase/terminal.css'

const objects = [
    { id: 'about', title: 'About me', caption: 'Notre Dame CS ’28', color: '#efa91a', to: '#about/me' },
    { id: 'openai', title: 'OpenAI', caption: 'Campus Lead', color: '#18ad96', to: '#experience/openai' },
    { id: 'kahua', title: 'Kahua', caption: 'App Dev Intern', color: '#ff9826', to: '#experience/kahua' },
    { id: 'club', title: 'CS4Good', caption: 'President', color: '#fa7523', to: '#experience/cs4good' },
    { id: 'rover', title: 'Rover House Cleaners', caption: 'Software Intern', color: '#58bfff', to: '#experience/rover' },
    { id: 'game', title: 'Guess Pedal', caption: 'My daily trivia race', color: '#ed4853', to: '#about/guess-pedal' },
    { id: 'projects', title: 'Projects', caption: 'Tools, bots & experiments', color: '#4585ef', to: '#projects' },
] as const

type AboutProps = { work: 'projects' | 'experience' | null, item?: string }

type SkyObject = typeof objects[number]
type Selection = SkyObject['id'] | 'experience' | null

function placement(object: SkyObject, selected: Selection) {
    if (!selected || selected === 'game') return 'orbit'
    if (selected === 'projects' && object.id === 'projects') return 'orbit'
    if (selected === 'experience' && object.to.startsWith('#experience/')) return 'role'
    return object.id === selected ? 'solo' : 'away'
}

export default function About({ work, item }: AboutProps) {
    const location = useLocation()
    const navigate = useNavigate()
    const [rendering, setRendering] = useState<'waiting' | 'preview' | 'ready'>('waiting')
    const ready = rendering === 'ready'
    const [highlighted, setHighlighted] = useState<string>()
    const activeObject = objects.find(object => object.to === location.hash)
    const selected = activeObject?.id ?? work
    const expanded = selected !== null
    const racing = selected === 'game'
    const showingProjects = selected === 'projects'
    const canvas = useRef<HTMLCanvasElement>(null)
    const paper = useRef<HTMLDivElement>(null)
    const map = useRef<HTMLDivElement>(null)
    const scene = useRef<ReturnType<typeof createShowcase> | null>(null)
    const returnTo = useRef<SkyObject['id'] | null>(null)

    useEffect(() => {
        let cancelled = false
        let requested = false
        let visible = false
        let previewTimer: number
        const surface = canvas.current!
        function stop() {
            scene.current?.dispose()
            scene.current = null
        }
        function fallback(event: Event) {
            event.preventDefault()
            stop()
            setRendering('preview')
        }
        function load() {
            requested = true
            // Native lazy loading can fetch an entire screen ahead. Give WebGL
            // a head start and only request visible posters if it needs time.
            previewTimer = window.setTimeout(() => setRendering('preview'), 240)
            import('../showcase/scene').then(({ createShowcase }) => {
                if (cancelled || !map.current) return
                const links = map.current.querySelectorAll<HTMLElement>('[data-object]')
                scene.current = createShowcase(surface, objects.map(({ id }, i) => ({ id, link: links[i] })))
                scene.current.setVisible(visible)
                setRendering('ready')
            }).catch(() => {
                if (!cancelled) setRendering('preview')
            }).finally(() => clearTimeout(previewTimer))
        }
        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.intersectionRatio >= 0.01
            if (visible && !requested) load()
            scene.current?.setVisible(visible)
        }, { threshold: 0.01 })
        observer.observe(surface)
        surface.addEventListener('webglcontextlost', fallback)
        surface.addEventListener('webglcontextrestored', load)
        return () => {
            cancelled = true
            clearTimeout(previewTimer)
            observer.disconnect()
            surface.removeEventListener('webglcontextlost', fallback)
            surface.removeEventListener('webglcontextrestored', load)
            stop()
        }
    }, [])

    useLayoutEffect(() => {
        scene.current?.focus({ race: racing ? paper.current : null, computer: showingProjects ? paper.current : null })
    }, [selected, racing, showingProjects, ready])

    useLayoutEffect(() => {
        if (activeObject) returnTo.current = activeObject.id
        else if (work === 'projects') returnTo.current = 'projects'
        // WorkNote manages focus when moving between a list and its detail.
        if (work) return
        const target = expanded ? paper.current :
            map.current?.querySelector<HTMLElement>(`[data-object="${returnTo.current}"]`)
        if (!target) return
        const frame = requestAnimationFrame(() => {
            target.focus({ preventScroll: true })
            if (!expanded) returnTo.current = null
        })
        return () => cancelAnimationFrame(frame)
    }, [activeObject, work, expanded])

    // A role's model and its row on the note point to the same destination.
    function highlight(target: EventTarget | null) {
        const hash = target instanceof Element ? target.closest('a')?.hash : null
        const object = objects.find(entry => entry.to === hash)
        scene.current?.highlight(object?.id ?? null)
        setHighlighted(selected === 'experience' ? object?.to : undefined)
    }

    function dismiss() {
        navigate('#about', { replace: true })
    }

    function showList() {
        if (location.state?.fromWorkList) navigate(-1)
        else navigate('#' + work, { replace: true })
    }

    return (
        <section id={work ?? 'about'} className="showcase" data-expanded={expanded} data-work={work}
            data-racing={racing || undefined} tabIndex={-1} aria-label="About me and my work"
            onKeyDown={event => {
                if (event.key !== 'Escape' || !expanded) return
                if (work && item) showList()
                else dismiss()
            }}>
            <div className="showcase-stage"
                onPointerOver={event => highlight(event.target)}
                onFocus={event => highlight(event.target)}
                onBlur={() => highlight(null)}
                onPointerMove={event => {
                    if (event.pointerType !== 'mouse') return
                    const box = event.currentTarget.getBoundingClientRect()
                    scene.current?.point(2 * (event.clientX - box.left) / box.width - 1,
                        2 * (event.clientY - box.top) / box.height - 1)
                }}
                onPointerLeave={() => {
                    highlight(null)
                    scene.current?.point(0, 0)
                }}>
                <svg className="sky-orbits" aria-hidden="true" viewBox="0 0 1200 680" preserveAspectRatio="none">
                    <ellipse cx="600" cy="296" rx="469" ry="234" />
                    <path d="M 174 400 C 272 579 1030 588 1086 306 M 970 134 C 875 42 398 2 196 155" />
                </svg>
                <canvas ref={canvas} aria-hidden="true" />
                <div className="sky-map" ref={map}>
                    {objects.map(object => {
                        const { id, title, to } = object
                        const state = placement(object, selected)
                        const interactive = !expanded ? state === 'orbit' : state === 'role'
                        return (
                            <Link key={id} to={to} data-object={id} data-state={state} className="sky-object"
                                aria-label={state === 'role' ? title : undefined} inert={!interactive}
                                state={state === 'role' ? { fromWorkList: true } : undefined}
                                style={{ '--ink': object.color } as CSSProperties}>
                                {!ready && state !== 'away' && !racing && !showingProjects && (
                                    <span className="showcase-still" aria-hidden="true">
                                        {rendering === 'preview' && <img alt="" src={`/images/showcase/${id}.webp`} />}
                                    </span>
                                )}
                                <span className="sky-note">
                                    {id === 'about' && <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.6"
                                        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M52 4C24 5 7 30 19 58M6 48L19 59L26 41" />
                                    </svg>}
                                    <span className="sky-title">{title}</span>
                                    <span className="sky-caption">{object.caption}</span>
                                </span>
                            </Link>
                        )
                    })}
                </div>
                <div ref={paper} key={work ?? selected} className={showingProjects ? 'project-computer' : 'showcase-paper'} hidden={!expanded}
                    data-renderer={showingProjects ? rendering : undefined}
                    role="region" aria-labelledby="showcase-title" tabIndex={-1}>
                    {!showingProjects && <button type="button" className="showcase-close" aria-label={racing ? 'Close Guess Pedal' : 'Close note'} onClick={dismiss}>
                        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor"
                            strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                            <path d="M4 4Q9 10 18 18M18 4L4 18" />
                        </svg>
                    </button>}
                    {showingProjects ? <Projects item={item} onBack={showList} onClose={dismiss} />
                        : work === 'experience' ? <Experience item={item} onBack={showList} highlighted={highlighted} />
                        : racing ? <GuessPedal href="https://guesspedal.com/" canFly={ready}
                            copy="You get 60 seconds on a new course every day. Send a friend your score and they can race your ghost."
                            onReplay={() => scene.current?.focus({ race: paper.current })} />
                        : selected === 'about' && <>
                            <h2 id="showcase-title">About me</h2>
                            <p>I’m Kirby. I study computer science at Notre Dame, class of 2028.</p>
                            <p>Outside of class, I build games, play rec league basketball, and listen to a lot of John Mayer.</p>
                            <Link className="showcase-link" to="#experience">My experience <span aria-hidden="true">→</span></Link>
                        </>}
                </div>
            </div>
        </section>
    )
}
