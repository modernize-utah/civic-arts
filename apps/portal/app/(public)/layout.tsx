import { brandForCookie } from "@mc/brand/server";
import { Footer } from "@/components/Footer";
import { Wordmark } from "@/components/Wordmark";

// Pages anyone can open: sign in, access ended, privacy, terms. No navigation.
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const brand = await brandForCookie("portal");
  return (
    <div className="public-shell">
      <header className="public-header">
        {brand.wordmarkOnLight ? <img src={brand.wordmarkOnLight} alt="Civic Arts" className="h-10 w-auto" /> : <Wordmark color="page" />}
      </header>
      <main id="main" className="public-main">
        {children}
      </main>
      <Footer />
    </div>
  );
}
