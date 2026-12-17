import { Footer } from "@/components/Footer";
import { Wordmark } from "@mc/portal-core/components/Wordmark";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b border-border px-4 py-6 sm:px-12">
        <Wordmark color="page" />
      </header>
      <main id="main" className="w-full max-w-[1100px] flex-1 px-4 py-6 sm:p-12">
        {children}
      </main>
      <Footer />
    </div>
  );
}
