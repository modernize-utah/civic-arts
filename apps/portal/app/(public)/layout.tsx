import { brandForCookie } from "@mc/brand/server";
import { Footer } from "@/components/Footer";
import { Wordmark } from "@mc/portal-core/components/Wordmark";

// Pages anyone can open: sign in, access ended, privacy, terms. No navigation.
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const brand = await brandForCookie("portal");
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b border-border px-4 py-6 sm:px-12">
        {brand.wordmarkOnLight ? (
          <img src={brand.wordmarkOnLight} alt="Arts IS" className="my-2 h-10 w-auto" />
        ) : (
          <Wordmark color="page" />
        )}
      </header>
      <main id="main" className="w-full max-w-[1100px] flex-1 px-4 py-6 sm:p-12">
        {children}
      </main>
      <Footer />
    </div>
  );
}
