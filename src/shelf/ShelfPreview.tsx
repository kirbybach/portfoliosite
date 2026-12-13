import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { categories } from './editions'
import { useShelf } from './useShelf'

const preview = categories[0]?.rows[0] ?? []

export default function ShelfPreview() {
    const [failed, setFailed] = useState(false)
    const [hovered, setHovered] = useState(false)
    const [focused, setFocused] = useState(false)
    const fallback = useCallback(() => setFailed(true), [])
    const active = hovered || focused ? preview[0] : null
    const { ref } = useShelf(active, null, fallback)

    return (
        <Link className="more-panel shelf-preview" to="/reading" aria-labelledby="preview-heading preview-open"
            onPointerEnter={e => setHovered(e.pointerType === 'mouse')}
            onPointerLeave={() => setHovered(false)}
            onFocus={e => setFocused(e.currentTarget.matches(':focus-visible'))}
            onBlur={() => setFocused(false)}>
            <h2 id="preview-heading">My <span>Bookshelf</span></h2>
            <div className="shelf-stage" aria-hidden="true">
                {failed ? <div className="preview-covers">
                    {preview.map(({ book }) => <img key={book.cover} src={book.cover} alt="" />)}
                </div> : <canvas ref={ref} />}
            </div>
            <p>{failed ? 'What I’m reading and what I thought of each book.' : 'Pull a book off the shelf and read my notes.'}</p>
            <span id="preview-open" className="more-action">{failed ? 'Browse my books' : 'Explore in 3D'} <span aria-hidden="true">→</span></span>
        </Link>
    )
}
