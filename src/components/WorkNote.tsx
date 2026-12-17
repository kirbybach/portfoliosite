import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export type WorkProps = { item?: string, onBack: () => void, highlighted?: string }

type Entry = { id: string, title: string, subtitle: string, icon: ReactNode, date?: string }

type WorkNoteProps<T extends Entry> = WorkProps & {
    title: 'Projects' | 'Experience'
    entries: T[]
    children: (entry: T) => ReactNode
}

export default function WorkNote<T extends Entry>({ title, entries, item, onBack, highlighted, children }: WorkNoteProps<T>) {
    const section = title.toLowerCase()
    const selected = entries.find(entry => entry.id === item)
    const page = useRef<HTMLDivElement>(null)
    const previous = useRef<string | undefined>(undefined)

    useLayoutEffect(() => {
        const note = page.current!
        const row = !selected && previous.current
            ? note.querySelector<HTMLAnchorElement>('[href$="#' + section + '/' + previous.current + '"]')
            : null
        // Restore focus after the browser finishes handling the hash on Back.
        const frame = requestAnimationFrame(() => {
            const target = row ?? note.querySelector<HTMLElement>('h2')
            target?.focus({ preventScroll: true })
            if (row) row.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
        })
        previous.current = selected?.id
        return () => cancelAnimationFrame(frame)
    }, [selected, section])

    return (
        <div className="work-page" ref={page} key={selected?.id ?? section}>
            {selected ? (
                <>
                    <button type="button" className="work-back" onClick={onBack}>
                        <span aria-hidden="true">←</span> All {section === 'experience' ? 'roles' : 'projects'}
                    </button>
                    <div className="work-detail">
                        <h2 id="showcase-title" tabIndex={-1}>{selected.title}</h2>
                        {children(selected)}
                    </div>
                </>
            ) : (
                <>
                    <h2 id="showcase-title" tabIndex={-1}>{title}</h2>
                    <ul className="work-list">
                        {entries.map(entry => (
                            <li key={entry.id}>
                                <Link to={'#' + section + '/' + entry.id} state={{ fromWorkList: true }}
                                    data-highlight={highlighted === '#' + section + '/' + entry.id || undefined}>
                                    <span className="work-icon" aria-hidden="true">{entry.icon}</span>
                                    <span>
                                        <strong>{entry.title}</strong>
                                        <span className="work-subtitle">{entry.subtitle}</span>
                                        {entry.date && <span className="work-date">{entry.date}</span>}
                                    </span>
                                    <span className="work-arrow" aria-hidden="true">→</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </div>
    )
}
