import { books, type Book } from '../content/books'

type Design = {
    color: string
    ink: string
    w: number
    h: number
    name?: string
    style?: 'classic' | 'bold' | 'type' | 'space'
    volume?: string
}

const gold = '#ffdc89'
const cream = '#fff4da'
const designs: Record<string, Design> = {
    'atomic-habits-cover.jpg': { color: '#ffefca', ink: '#9e5417', w: 49, h: 254, style: 'bold' },
    'navalmanack-cover.jpg': { color: '#263347', ink: cream, w: 45, h: 243, name: 'The Almanack of Naval Ravikant' },
    'project-hail-mary-cover.jpg': { color: '#11647d', ink: cream, w: 55, h: 276, style: 'space' },
    'the-martian-cover.jpg': { color: '#e55222', ink: cream, w: 47, h: 264, style: 'space' },
    'chatter-cover.jpg': { color: '#f1aa26', ink: '#522021', w: 43, h: 233, style: 'bold' },
    'game-of-thrones-cover.jpg': { color: '#234f89', ink: gold, w: 57, h: 281, volume: 'I' },
    'clashofkingscover.jpg': { color: '#bd462d', ink: gold, w: 60, h: 286, volume: 'II' },
    'stormofswords.jpg': { color: '#22645a', ink: gold, w: 65, h: 294, volume: 'III' },
    'feastforcrowscover.jpg': { color: '#70314b', ink: gold, w: 60, h: 280, volume: 'IV' },
    'dancewithdragons.jpg': { color: '#27376a', ink: gold, w: 63, h: 289, volume: 'V' },
    'dont-believe-everything-you-thnk.jpg': { color: '#edb9b8', ink: '#5f2540', w: 40, h: 238, name: "Don't Believe Everything You Think" },
    'operating-systems-three-easy-pieces-cover.png': { color: '#b53926', ink: cream, w: 58, h: 305, name: 'Operating Systems', style: 'type' },
    'the-happiness-trap-cover.png': { color: '#57bbbe', ink: '#10394a', w: 48, h: 254, name: 'The Happiness Trap', style: 'bold' },
}

export const editions = books.map(book => {
    const design = designs[book.cover.split('/').pop()!] ?? { color: '#355b7d', ink: cream, w: 50, h: 260 }
    return { ...design, book, name: design.name ?? book.title }
})
export type Edition = typeof editions[number]
export const statuses: Record<Book['status'], string> = {
    reading: 'Reading', finished: 'Finished', 'want-to-read': 'Up next', shelved: 'Shelved',
}


export const categories = (Object.keys(statuses) as Book['status'][]).map(status => {
    const items = editions.filter(item => item.book.status === status)
    // Keep the covers large enough to recognise, even on a narrow phone.
    const rows: Edition[][] = []
    const perRow = Math.ceil(items.length / Math.max(1, Math.ceil(items.length / 4)))
    for (let i = 0; i < items.length; i += perRow) rows.push(items.slice(i, i + perRow))
    return { status, items, rows }
}).filter(category => category.items.length)

export const levels = categories.flatMap(category => category.rows)
export type Filter = 'all' | Book['status']
