import type { Metadata } from "next";
import { brandFontVariables } from "@mc/brand/fonts";
import { brandForCookie } from "@mc/brand/server";
import { Analytics } from "@vercel/analytics/next";
import { cookies } from "next/headers";
import { THEME_COOKIE, parseTheme, themeAttribute } from "@mc/portal-core/theme";
import { ToastProviders } from "@mc/portal-core/components/ToastProviders";
import "@mc/portal-core/styles/tokens.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Arts IS", template: "%s | Arts IS" },
  description: "Information Systems for the Arts",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // THM-01: the saved theme, written on <html> before the page is sent (no flash). Match my device writes nothing,
  // and the stylesheet follows the device. Signed out, there is no cookie, so the page follows the device.
  const theme = themeAttribute(parseTheme((await cookies()).get(THEME_COOKIE)?.value));
  const brand = await brandForCookie("portal");
  const htmlClass = [brandFontVariables, theme === "dark" ? "dark" : undefined].filter(Boolean).join(" ");
  return (
    <html lang="en" data-theme={theme} className={htmlClass || undefined} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: brand.css }} />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var d=document.documentElement;var t=d.getAttribute("data-theme");var dark=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);d.classList.toggle("dark",dark);}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <a
          href="#main"
          className="absolute -left-[9999px] focus:left-4 focus:top-4 focus:z-50 focus:bg-paper focus:px-4 focus:py-3"
        >
          Skip to main content
        </a>
        <ToastProviders>{children}</ToastProviders>
        <Analytics />
      </body>
    </html>
  );
}
