import { useEffect, useRef, useState } from 'react'
import type { Edition, Filter } from './editions'
import type { createShelf } from './scene'

export function useShelf(active: Edition | null, hovered: Edition | null, fallback: () => void, filter: Filter = 'all') {
    const ref = useRef<HTMLCanvasElement>(null)
    const stage = useRef<ReturnType<typeof createShelf> | null>(null)
    const [ready, setReady] = useState(false)

    useEffect(() => {
        let cancelled = false
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return
            observer.disconnect()
            import('./scene').then(({createShelf}) => {
                if (!cancelled && ref.current) {
                    stage.current = createShelf(ref.current, fallback)
                    setReady(true)
                }
            }).catch(() => { if (!cancelled) fallback() })
        }, { rootMargin: '280px 0px' })
        observer.observe(ref.current!)
        return () => {
            cancelled = true
            observer.disconnect()
            stage.current?.dispose()
            stage.current = null
        }
    },[fallback])

    useEffect(() => { if (ready) stage.current?.select(active) },[active,ready])
    useEffect(() => { if (ready) stage.current?.hover(hovered) },[hovered,ready])
    useEffect(() => { if (ready) stage.current?.filter(filter) },[filter,ready])

    return { ref, stage }
}
