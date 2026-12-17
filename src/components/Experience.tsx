import WorkNote, { type WorkProps } from './WorkNote'

const experiences = [
    {
        date: 'August 2026 – Present',
        id: 'openai',
        title: 'OpenAI',
        subtitle: 'Campus Lead',
        company: 'OpenAI • Notre Dame, Indiana',
        url: 'https://openai.com/',
        icon: <img src="/images/showcase/openai.webp" alt="" />,
        details: [
            'Serve as a Campus Lead for the OpenAI Student Collective, working to ensure that AI benefits students at the University of Notre Dame',
            'Host workshops, studio hours, and other opportunities for students to explore, learn, and build with ChatGPT and OpenAI tools',
            'Help students move beyond simply using AI to think critically and creatively about what they can build with it',
        ],
    },
    {
        date: 'May 2026 – August 2026',
        id: 'kahua',
        title: 'Kahua',
        subtitle: 'Application Developer Intern',
        company: 'Kahua • Alpharetta, Georgia',
        url: 'https://kahua.com',
        icon: <img src="/images/showcase/kahua.webp" alt="" />,
        details: [
            'Won Best Presentation award at an internal hackathon for building a React app that used the Kahua API to capture asset photos, populate records, and support inspection workflows',
            "Developed automated unit tests in C# using .NET for Kahua's WinUI platform, expanding validation of core desktop workflows and improving regression coverage",
            "Built and configured an XML-based application for a customer, translating business requirements into a tailored workflow within Kahua's construction project management platform",
        ],
    },
    {
        date: 'January 2026 – Present',
        id: 'cs4good',
        title: 'CS4Good',
        subtitle: 'President',
        company: 'CS For Good Club • Notre Dame, Indiana',
        url: 'https://sites.nd.edu/cs4good/',
        icon: <img src="/images/showcase/club.webp" alt="" />,
        details: [
            'Led a 75-member student organization dedicated to developing software solutions for local nonprofits',
            'Oversaw 7+ technical projects, bridging client requirements with student development teams',
            'Led communications with community partners to define project scope and ensure successful deployment',
        ],
    },
    {
        date: 'May 2025 – May 2026',
        id: 'rover',
        icon: <img src="/images/showcase/rover.webp" alt="" />,
        title: 'Rover House Cleaners',
        subtitle: 'Software Intern',
        company: 'Rover House Cleaners • Dallas, Texas',
        details: [
            'Designed and deployed an automation workflow to reduce manual data entry and client communication time by 5-10 hours weekly using the OpenPhone and Airtable APIs and Google Apps Script',
            'Engineered a JavaScript Chrome extension that integrates the OpenAI and OpenPhone APIs, enabling AI-powered communication workflows directly within the browser',
            'Fixed critical PHP security vulnerabilities that placed the personal information of more than 1,000 customers at risk',
        ],
    },
]

export default function Experience(props: WorkProps) {
    return (
        <WorkNote {...props} title="Experience" entries={experiences}>
            {role => <>
                <h3>{role.subtitle}</h3>
                <p className="work-meta">{role.date}</p>
                <ul>{role.details.map(detail => <li key={detail}>{detail}</li>)}</ul>
                {role.url ? (
                    <a className="showcase-link" href={role.url} target="_blank" rel="noreferrer">
                        {role.company} <span aria-hidden="true">↗</span>
                    </a>
                ) : <p>{role.company}</p>}
            </>}
        </WorkNote>
    )
}
