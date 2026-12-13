import Navbar from '../components/Navbar'
import NewsletterCard from '../components/NewsletterCard'
import Footer from '../components/Footer'
import ScrollProgress from '../components/ScrollProgress'
import ShelfPreview from '../shelf/ShelfPreview'
import '../styles/more.css'

export default function MorePage() {
    return (
        <>
            <ScrollProgress />
            <Navbar />
            <main className="content-page more-page">
                <h1 className="content-header-title">More</h1>
                <div className="more-grid container">
                    <ShelfPreview />
                    <NewsletterCard />
                </div>
            </main>
            <Footer />
        </>
    )
}
