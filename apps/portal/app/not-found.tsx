import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Wordmark } from "@/components/Wordmark";

// Design review 2026-11: the missing-page screen uses the public layout (wordmark, spacing, footer)
// instead of bare text in the corner of the window.
export default function NotFound() {
  return (
    <div className="public-shell">
      <header className="public-header">
        <Wordmark color="page" />
      </header>
      <main id="main" className="public-main">
        <h1>Page not found</h1>
        <p>
          We could not find that page. <Link href="/">Go to Home</Link>.
        </p>
      </main>
      <Footer />
    </div>
  );
}
