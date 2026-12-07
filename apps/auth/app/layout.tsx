import type { Metadata } from "next";
import { brandCss, defaultTheme } from "@mc/brand";
import { brandForSubject } from "@mc/brand/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = { title: "Sign in" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let css = brandCss(defaultTheme);
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (session?.user?.id) css = brandCss((await brandForSubject(session.user.id)).theme);
  } catch {
    css = brandCss(defaultTheme);
  }
  return (
    <html lang="en">
      <head>
        <style dangerouslySetInnerHTML={{ __html: css }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Arimo:wght@400;700&family=Nunito+Sans:wght@400;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-background font-sans text-foreground antialiased">{children}</body>
    </html>
  );
}
