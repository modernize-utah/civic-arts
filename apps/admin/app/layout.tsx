import type { Metadata } from "next";
import { brandForCookie } from "@mc/brand/server";
import { cookies } from "next/headers";
import { THEME_COOKIE, parseTheme, themeAttribute } from "@/lib/theme";
import "./tokens.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Civic Arts Admin", template: "%s | Civic Arts Admin" },
  description: "Configure organizations, people, roles, and services.",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = themeAttribute(parseTheme((await cookies()).get(THEME_COOKIE)?.value));
  const brand = await brandForCookie("admin");
  return (
    <html lang="en" data-theme={theme} className={theme === "dark" ? "dark" : undefined} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: brand.css }} />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
