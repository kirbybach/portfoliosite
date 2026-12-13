import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import BookShelf from '../components/BookShelf'
import { categories, editions, statuses, type Edition, type Filter } from './editions'
import { useShelf } from './useShelf'
import './library.css'

type Gesture = {
    x: number
    y: number
    id: number
    item: Edition | 'cat' | null
    moved: boolean
}

function Case({ filter, setFilter, fallback, selected, select, children }: {
    children: React.ReactNode
    selected: Edition | null
    select: (item: Edition | null) => void
    filter: Filter
    setFilter: (status: Filter) => void
    fallback: () => void
}) {
    const pointer = useRef<Gesture | null>(null)
    const [hovered, setHovered] = useState<Edition | null>(null)
    const index = useRef<HTMLDivElement>(null)
    const note = useRef<HTMLDivElement>(null)
    const { ref, stage } = useShelf(selected, hovered, fallback, filter)
    const shown = categories.filter(group => filter === 'all' || filter === group.status)
    const order = shown.flatMap(group => group.items)

    function advance(step: number) {
        if (!selected) return
        const next = order[(order.indexOf(selected) + step + order.length) % order.length]
        select(next)
    }

    useEffect(() => {
        if (!selected) return
        const panel = note.current!.getBoundingClientRect()
        const visual = ref.current!.parentElement!.getBoundingClientRect()
        if (window.matchMedia('(max-width: 760px)').matches && (panel.bottom > window.innerHeight-8 || visual.top < 74)) {
            window.scrollBy({
                top: visual.top-74,
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
            })
        }
    }, [ref,selected])

    useEffect(() => {
        if (!selected) return
        function navigate(e: KeyboardEvent) {
            if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return
            if (e.key === 'Escape') select(null)
            if (e.key === 'ArrowRight') advance(1)
            if (e.key === 'ArrowLeft') advance(-1)
        }
        window.addEventListener('keydown',navigate)
        return () => window.removeEventListener('keydown',navigate)
    })

    function toggle(item: Edition) {
        setHovered(null)
        if (filter !== 'all' && filter !== item.book.status) setFilter('all')
        select(selected === item ? null : item)
    }

    function cancel() {
        pointer.current = null
        stage.current?.rotate(0)
        stage.current?.orbit(0)
        setHovered(null)
    }

    return <div className="shelf-collection" data-open={!!selected}>
        {children}
        <div className="case-visual">
            <div className="shelf-stage case-frame">
                <canvas ref={ref} aria-hidden="true"
                    onPointerMove={e => {
                        const p = pointer.current
                        if (p) {
                            if (p.id !== e.pointerId) return
                            const dx = e.clientX - p.x
                            p.moved ||= Math.hypot(dx,e.clientY-p.y)>5
                            if (p.moved) {
                                setHovered(null)
                                if (selected && p.item === selected) stage.current?.rotate(dx*.012,(e.clientY-p.y)*.008)
                                else stage.current?.orbit(dx*.007)
                                e.currentTarget.style.cursor = 'grabbing'
                            }
                            return
                        }
                        if (e.pointerType === 'touch') return
                        const hit = stage.current?.hit(e.clientX,e.clientY)
                        e.currentTarget.style.cursor = hit && hit !== selected ? 'pointer' : 'grab'
                        setHovered(hit && hit !== 'cat' ? hit : null)
                    }}
                    onPointerLeave={() => setHovered(null)}
                    onPointerDown={e => {
                        if (!e.isPrimary || e.button !== 0) return
                        const item = stage.current?.hit(e.clientX,e.clientY) ?? null
                        e.currentTarget.setPointerCapture(e.pointerId)
                        pointer.current = { item, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }
                    }}
                    onPointerUp={e => {
                        const p = pointer.current
                        if (!p || p.id !== e.pointerId) return
                        if (!p.moved && p.item) {
                            if (p.item === 'cat') stage.current?.wake()
                            else toggle(p.item)
                        }
                        e.currentTarget.style.cursor = ''
                        cancel()
                    }}
                    onPointerCancel={cancel} onLostPointerCapture={cancel}
                />
            </div>
            <p className="case-hint">{hovered && !selected
                ? <><strong>{hovered.name}</strong> · {hovered.book.author}</>
                : selected ? 'Drag the book to turn it' : 'Pick a book or drag to turn the shelf'}</p>
            {selected && <div ref={note} className="shelf-note" aria-live="polite">
                <div className="note-copy" key={selected.book.cover} data-status={selected.book.status}>
                    <div className="note-meta">
                        <span className="note-status">{statuses[selected.book.status]}</span>
                        <span>{order.indexOf(selected)+1} / {order.length}</span>
                    </div>
                    <h2>{selected.book.title}</h2>
                    <p className="shelf-author">{selected.book.author}</p>
                    {selected.book.thoughts && <p className="note-text">{selected.book.thoughts}</p>}
                </div>
                <div className="note-actions">
                    <button onClick={() => advance(-1)} aria-label="Previous book" aria-keyshortcuts="ArrowLeft">←</button>
                    <button onClick={() => select(null)} aria-keyshortcuts="Escape">Put back</button>
                    <button onClick={() => advance(1)} aria-label="Next book" aria-keyshortcuts="ArrowRight">→</button>
                </div>
            </div>}
        </div>
        <div className="case-catalog">
            <div className="case-index" ref={index}>
                {shown.map(group => <section key={group.status} data-status={group.status}>
                    <h2>
                        <svg width="16" height="23" viewBox="0 0 21 30" fill="currentColor" aria-hidden="true">
                            <path d="M1 3Q1 1 3 1H18Q20 1 20 3V28L10 21 1 28Z"/>
                        </svg>
                        {group.status === 'reading' ? 'Currently reading' : statuses[group.status]}
                    </h2>
                    <ul className="shelf-index">
                        {group.items.map(item => {
                            const {book} = item
                            const open = selected === item
                            return <li key={book.cover} className={open ? 'picked' : hovered === item ? 'previewing' : ''}>
                                <button className="book-pick" aria-pressed={open} aria-label={`${item.name} by ${book.author}`}
                                    onClick={() => toggle(item)}
                                    onKeyDown={e => {
                                        if (!['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key)) return
                                        e.preventDefault()
                                        const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
                                        const next = (order.indexOf(item)+delta+order.length)%order.length
                                        index.current?.querySelectorAll<HTMLButtonElement>('.book-pick')[next].focus()
                                        if (selected) select(order[next])
                                    }}
                                    onFocus={e => { if(e.target.matches(':focus-visible')) setHovered(item) }}
                                    onBlur={() => setHovered(null)}
                                    onPointerMove={e => { if(e.pointerType !== 'touch') setHovered(item) }}
                                    onPointerLeave={() => setHovered(null)}>
                                    <img loading="lazy" src={book.cover} alt="" width="30" height="44"/>
                                    <span><strong>{item.name}</strong><span className="shelf-author">{book.author}</span></span>
                                    <span className="pick-icon" aria-hidden="true">{open ? '−' : '+'}</span>
                                </button>
                            </li>
                        })}
                    </ul>
                </section>)}
            </div>
        </div>
    </div>
}

export default function Library() {
    const [selected, select] = useState<Edition | null>(null)
    const [filter,setFilter] = useState<Filter>('all')
    const [list,setList] = useState(false)
    const [unavailable,setUnavailable] = useState(false)
    const showList = useCallback(() => setUnavailable(true),[])

    const tabs = <div className="library-tabs" role="group" aria-label="Filter books">
        {[{status:'all' as const,items:editions},...categories].map(({status,items}) =>
            <button key={status} aria-pressed={filter===status} onClick={() => { select(null); setFilter(status) }}>
                {status==='all' ? 'All' : statuses[status]} <span>{items.length}</span>
            </button>)}
    </div>

    return <main className="content-page library">
        <div className="library-header">
            <Link to="/more" className="library-back">← More</Link>
            <h1>My <span>Bookshelf</span></h1>
            {!unavailable && <button className="library-switch" onClick={() => setList(!list)}>
                <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
                    <path d={list ? 'M2 3v14 M6 5v12 M10 3v14 M13 5l4 12' : 'M2 4h1 M7 4h11 M2 10h1 M7 10h11 M2 16h1 M7 16h11'}/>
                </svg>
                {list ? 'Shelf' : 'List'} view
            </button>}
        </div>
        {list || unavailable ? <>
            {tabs}
            <div className="container library-list">
                <BookShelf collection={editions.filter(item => filter === 'all' || filter === item.book.status).map(item => item.book)} />
            </div>
        </> : <Case selected={selected} select={select} filter={filter} setFilter={setFilter} fallback={showList}>{tabs}</Case>}
    </main>
}
