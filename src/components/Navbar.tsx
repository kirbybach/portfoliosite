import { useState, useEffect, useLayoutEffect } from 'react'
import { Link, useLocation, useNavigationType } from 'react-router-dom'
import { useMark } from '../mark/selection'

function Monogram() {
    const { logo } = useMark()
    return <img key={logo} className="nav-monogram" src={logo} alt="KB" width="64" height="48" />
}

export default function Navbar() {
    const [isOpen, setIsOpen] = useState(false)
    const [scrolled, setScrolled] = useState(false)
    const location = useLocation()
    const navigation = useNavigationType()
    const isHome = location.pathname === '/'
    const isMoreSection = location.pathname === '/more' || location.pathname === '/reading'
    const isServices = location.pathname === '/services'

    // Start at the first shelf or the featured link, even from deep on the homepage.
    useLayoutEffect(() => {
        if (navigation === 'PUSH' && ['/more', '/reading'].includes(location.pathname)) {
            window.scrollTo({ top: 0, behavior: 'instant' })
        }
    }, [location.pathname, navigation])

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 50)
        window.addEventListener('scroll', handleScroll)
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    const handleLinkClick = () => setIsOpen(false)

    return (
        <nav className="navbar" style={{ background: scrolled ? 'rgba(10, 10, 15, 0.95)' : 'rgba(10, 10, 15, 0.8)' }}>
            <div className="nav-container">
                <Link to="/" className="nav-logo"><Monogram /></Link>
                <ul className={`nav-links ${isOpen ? 'active' : ''}`}>
                    {isHome ? (
                        <>
                            <li><a href="#about" onClick={handleLinkClick}>About</a></li>
                            <li><a href="#projects" onClick={handleLinkClick}>Projects</a></li>
                            <li><a href="#experience" onClick={handleLinkClick}>Experience</a></li>
                            <li><a href="#contact" onClick={handleLinkClick}>Contact</a></li>
                        </>
                    ) : (
                        <>
                            <li><Link to="/" onClick={handleLinkClick}>Home</Link></li>
                        </>
                    )}
                    <li>
                        <Link to="/services" onClick={handleLinkClick} className={isServices ? 'nav-active' : ''}>Services</Link>
                    </li>
                    <li>
                        <Link
                            to="/more"
                            aria-current={isMoreSection ? (location.pathname === '/more' ? 'page' : 'location') : undefined}
                            onClick={handleLinkClick}
                            className={isMoreSection ? 'nav-active' : ''}
                        >
                            More
                        </Link>
                    </li>
                </ul>
                <button className={`nav-toggle ${isOpen ? 'active' : ''}`} onClick={() => setIsOpen(!isOpen)} aria-label="Toggle navigation">
                    <span></span>
                    <span></span>
                    <span></span>
                </button>
            </div>
        </nav>
    )
}
