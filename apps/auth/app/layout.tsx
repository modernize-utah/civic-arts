import type { Metadata } from "next";
import { brandCss, defaultTheme, readSelectedTenantId } from "@mc/brand";
import { brandFontVariables } from "@mc/brand/fonts";
import { brandForSubject } from "@mc/brand/server";
import { cookies, headers } from "next/headers";
import { auth } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = { title: "Sign in" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let css = brandCss(defaultTheme);
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (session?.user?.id) {
      const selected = readSelectedTenantId(await cookies());
      css = brandCss((await brandForSubject(session.user.id, selected)).theme);
    }
  } catch {
    css = brandCss(defaultTheme);
  }
  return (
    <html lang="en" className={brandFontVariables}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: css }} />
      </head>
      <body className="bg-background font-sans text-foreground antialiased">{children}</body>
    </html>
  );
}
