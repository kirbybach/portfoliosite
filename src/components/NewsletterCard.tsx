export default function NewsletterCard() {
    return (
        <section className="more-panel newsletter-panel" aria-labelledby="newsletter-heading">
            <h2 id="newsletter-heading">My <span>Newsletter</span></h2>
            <div className="newsletter-paper">
                <div className="newsletter-form">
                    <iframe
                        src="https://subscribe-forms.beehiiv.com/59a76f52-8332-4625-89ff-aa0c4bcbbdc6"
                        className="beehiiv-embed"
                        data-test-id="beehiiv-embed"
                        title="Beehiiv Subscription Form"
                    />
                </div>
            </div>
            <a
                href="https://getlaunchletter.beehiiv.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="more-action"
            >
                Read the archive <span aria-hidden="true">↗</span>
            </a>
        </section>
    )
}
