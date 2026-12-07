import type { Metadata } from "next";
import { brandForCookie } from "@mc/brand/server";
import { Analytics } from "@vercel/analytics/next";
import { cookies } from "next/headers";
import { THEME_COOKIE, parseTheme, themeAttribute } from "@/lib/theme";
import "./tokens.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "CASWJ Portal", template: "%s | CASWJ Portal" },
  description: "Operations, information, and reporting for the Cultural Arts Society of West Jordan.",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // THM-01: the saved theme, written on <html> before the page is sent (no flash). Match my device writes nothing,
  // and the stylesheet follows the device. Signed out, there is no cookie, so the page follows the device.
  const theme = themeAttribute(parseTheme((await cookies()).get(THEME_COOKIE)?.value));
  const brand = await brandForCookie("portal");
  return (
    <html lang="en" data-theme={theme} className={theme === "dark" ? "dark" : undefined} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: brand.css }} />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var d=document.documentElement;var t=d.getAttribute("data-theme");var dark=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);d.classList.toggle("dark",dark);}catch(e){}})();`,
          }}
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Arimo:wght@400;700&family=Nunito+Sans:wght@400;600;700&display=swap"
        />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to main content
        </a>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
