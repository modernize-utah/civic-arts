import type { Metadata } from "next";
import { brandFontVariables } from "@mc/brand/fonts";
import { brandForCookie } from "@mc/brand/server";
import { cookies } from "next/headers";
import { THEME_COOKIE, parseTheme, themeAttribute } from "@mc/portal-core/theme";
import { ToastProviders } from "@mc/portal-core/components/ToastProviders";
import "@mc/portal-core/styles/tokens.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Arts IS Admin", template: "%s | Arts IS Admin" },
  description: "Configure organizations, people, roles, and services.",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = themeAttribute(parseTheme((await cookies()).get(THEME_COOKIE)?.value));
  const brand = await brandForCookie("admin");
  const htmlClass = [brandFontVariables, theme === "dark" ? "dark" : undefined].filter(Boolean).join(" ");
  return (
    <html lang="en" data-theme={theme} className={htmlClass || undefined} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: brand.css }} />
      </head>
      <body>
        <a
          href="#main"
          className="absolute -left-[9999px] focus:left-4 focus:top-4 focus:z-50 focus:bg-paper focus:px-4 focus:py-3"
        >
          Skip to main content
        </a>
        <ToastProviders>{children}</ToastProviders>
      </body>
    </html>
  );
}
