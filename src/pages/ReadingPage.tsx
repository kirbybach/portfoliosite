import Navbar from '../components/Navbar'
import Library from '../shelf/Library'
import Footer from '../components/Footer'
import ScrollProgress from '../components/ScrollProgress'

export default function ReadingPage() {
    return (
        <>
            <ScrollProgress />
            <Navbar />
            <Library />
            <Footer />
        </>
    )
}
