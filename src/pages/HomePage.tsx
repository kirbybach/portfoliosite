import { useLayoutEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import About from '../components/About'
import Contact from '../components/Contact'
import Footer from '../components/Footer'
import ScrollProgress from '../components/ScrollProgress'

export default function HomePage() {
    const { hash, key } = useLocation()
    const navigation = useNavigationType()
    const [section, item] = hash.slice(1).split('/')
    const work = section === 'projects' || section === 'experience' ? section : null

    useLayoutEffect(() => {
        // The map and its details share one scroll position. Leave normal scroll
        // restoration alone when going back to an unanchored homepage.
        if (!section && navigation === 'POP') return
        const destination = document.getElementById(section || 'hero')
        if (!work && !item) destination?.focus({ preventScroll: true })
        destination?.scrollIntoView({ behavior: navigation === 'POP' ? 'instant' : 'auto' })
    }, [key, navigation, section, item, work])

    return (
        <>
            <ScrollProgress />
            <Navbar />
            <Hero />
            <About work={work} item={work || section === 'about' ? item : undefined} />
            <Contact />
            <Footer />
        </>
    )
}
