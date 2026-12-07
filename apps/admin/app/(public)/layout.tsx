import { Footer } from "@/components/Footer";
import { Wordmark } from "@/components/Wordmark";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="public-shell">
      <header className="public-header">
        <Wordmark color="page" />
      </header>
      <main id="main" className="public-main">
        {children}
      </main>
      <Footer />
    </div>
  );
}
