import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Wordmark } from "@mc/portal-core/components/Wordmark";

// Design review 2026-11: the missing-page screen uses the public layout (wordmark, spacing, footer)
// instead of bare text in the corner of the window.
export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b border-border px-4 py-6 sm:px-12">
        <Wordmark color="page" />
      </header>
      <main id="main" className="w-full max-w-[1100px] flex-1 px-4 py-6 sm:p-12">
        <h1>Page not found</h1>
        <p>
          We could not find that page. <Link href="/">Go to Home</Link>.
        </p>
      </main>
      <Footer />
    </div>
  );
}
