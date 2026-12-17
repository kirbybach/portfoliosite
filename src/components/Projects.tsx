import { TerminalIcon, BoxIcon, ChromeIcon, GithubIcon, MessageCircleIcon, BirdIcon } from './Icons'
import WorkNote, { type WorkProps } from './WorkNote'

interface Project {
    id: string
    subtitle: string
    title: string
    description: string
    features?: string[]
    tech: string[]
    icon: React.ReactNode
    github?: string
    website?: string
    demo?: string
}

const projects: Project[] = [
    {
        id: 'workflowycli',
        title: 'WorkflowyCLI',
        subtitle: 'Manage Workflowy from the terminal',
        description: 'Browse your Workflowy notes with ls, cd, and tree. The interactive shell supports fuzzy tab completion and command history. Edits appear immediately while they sync in the background.',
        tech: ['TypeScript', 'Node.js', 'CLI'],
        icon: <TerminalIcon />,
        github: 'https://github.com/kirbybach/workflowycli',
        demo: '/demos/wf2.gif',
    },
    {
        id: 'commitcrew',
        title: 'CommitCrew',
        subtitle: 'Accountability groups on WhatsApp',
        description: 'A WhatsApp bot for accountability groups, originally called DysbTrack. Members commit to tasks in their group chat.',
        features: ['OpenAI grades each commitment for effort and specificity.', 'The bot connects to WhatsApp through Baileys.'],
        tech: ['TypeScript', 'WhatsApp API', 'Supabase', 'OpenAI'],
        icon: <MessageCircleIcon />,
        github: 'https://github.com/kirbybach/CommitCrew',
        website: 'https://commitcrew.kirbybach.me/',
    },
    {
        id: 'python-lab',
        title: 'Python Lab',
        subtitle: 'Coding drills in your browser',
        description: 'Interactive Python interview practice with short concept cards, runnable code drills, and instant test feedback.',
        features: ['15 focused drills across dictionaries, sorting, strings, and event streams', 'Python runs in the browser with test feedback', 'Progress and drafts saved on your device'],
        tech: ['Python', 'React', 'TypeScript', 'Pyodide'],
        icon: <TerminalIcon />,
        website: 'https://python.kirbybach.me/',
    },
    {
        id: 'tweet-generator',
        title: 'Tweet Generator CLI',
        subtitle: 'Turn files and videos into drafts',
        description: 'Draft tweets from a file, link, or YouTube transcript. Style Mirror learns from your writing, and you can compare revisions side by side. Use OpenAI or run a local model with Ollama.',
        tech: ['TypeScript', 'OpenAI', 'Ollama', 'CLI'],
        icon: <BirdIcon />,
        github: 'https://github.com/kirbybach/tweet-gen',
        demo: '/demos/tweetgendemo.gif',
    },
    {
        id: 'bk-dispatcher',
        title: 'BK Dispatcher',
        subtitle: 'Match contractors to open jobs',
        description: 'A Chrome extension built for a Go High Level CRM migration. It helps dispatchers find a contractor for each new job.',
        features: ['Checks live schedules in Airtable for booking conflicts.', 'Matches available contractors to their service areas.'],
        tech: ['TypeScript', 'Chrome Extension', 'Airtable API'],
        icon: <ChromeIcon />,
    },
    {
        id: 'sales-call-analyzer',
        title: 'AI Sales Call Analyzer',
        subtitle: 'Find patterns in sales calls',
        description: 'AWS-powered tool using Lambda and SQS to reliably process and analyze client call transcripts with LLMs for actionable sales feedback.',
        tech: ['AWS Lambda', 'SQS', 'LLM'],
        icon: <BoxIcon />,
    },
    {
        id: 'communication-extension',
        title: 'AI Communication Extension',
        subtitle: 'Write replies inside OpenPhone',
        description: 'JavaScript Chrome extension integrating OpenAI and OpenPhone APIs, enabling AI-powered communication workflows directly within the browser.',
        tech: ['JavaScript', 'Chrome Extension', 'OpenAI'],
        icon: <ChromeIcon />,
    }
]

function selectProject(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return
    if (event.key === 'Enter' && event.target instanceof HTMLHeadingElement) {
        const list = event.currentTarget.querySelector('.work-list')
        const highlighted = list?.querySelector<HTMLAnchorElement>('a:hover') ?? list?.querySelector('a')
        highlighted?.click()
        return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    const links = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>('.work-list a'))
    if (!links.length) return
    event.preventDefault()
    const index = links.findIndex(link => link === document.activeElement)
    const next = event.key === 'ArrowDown' ? links[index + 1] ?? links[0] : links[index - 1] ?? links[links.length - 1]
    next.focus({ preventScroll: true })
    next.scrollIntoView({ block: 'nearest', behavior: 'instant' })
}

export default function Projects({ onClose, ...props }: WorkProps & { onClose: () => void }) {
    return (
        <div className="project-screen" onKeyDown={selectProject}>
            {/* A constant green channel keeps the interference horizontal. */}
            <svg width="0" height="0" aria-hidden="true">
                <filter id="crt-tear" colorInterpolationFilters="sRGB">
                    <feTurbulence type="fractalNoise" baseFrequency="0 .085" numOctaves="2" />
                    <feColorMatrix values="3 0 0 0 -1   0 0 0 0 .5   0 0 0 0 0   0 0 0 0 1" result="bands" />
                    <feDisplacementMap in="SourceGraphic" in2="bands" scale="64" xChannelSelector="R" yChannelSelector="G" />
                </filter>
            </svg>
            <div className="project-output">
                <button type="button" className="showcase-close" onClick={onClose} aria-label="Close projects">
                    <svg width="18" height="18" viewBox="0 0 9 9" fill="currentColor" aria-hidden="true">
                        <path d="M0 0h2v1h1v1h1v1h1V2h1V1h1V0h2v2H8v1H7v1H6v1h1v1h1v1h1v2H7V8H6V7H5V6H4v1H3v1H2v1H0V7h1V6h1V5h1V4H2V3H1V2H0z" />
                    </svg>
                </button>
                <ProjectFiles {...props} />
                <div className="project-keys" aria-hidden="true">
                    <span><kbd>↑↓</kbd> Select</span>
                    <span><kbd>Enter</kbd> Open</span>
                    <span><kbd>Esc</kbd> Exit</span>
                </div>
            </div>
        </div>
    )
}

function ProjectFiles(props: WorkProps) {
    return (
        <WorkNote {...props} title="Projects" entries={projects}>
            {project => <>
                <p className="work-meta">{project.tech.join(' · ')}</p>
                <p>{project.description}</p>
                {project.features && (
                    <ul>{project.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
                )}
                {(project.github || project.website) && (
                    <div className="work-links">
                        {project.website && (
                            <a className="showcase-link" href={project.website} target="_blank" rel="noreferrer">
                                Open live demo <span aria-hidden="true">↗</span>
                            </a>
                        )}
                        {project.github && (
                            <a className="showcase-link" href={project.github} target="_blank" rel="noreferrer">
                                <GithubIcon /> GitHub <span aria-hidden="true">↗</span>
                            </a>
                        )}
                    </div>
                )}
                {project.demo && <img className="work-demo" src={project.demo} width="1200" height="600" alt={project.title + ' demo'} />}
            </>}
        </WorkNote>
    )
}
