import type { Metadata } from "next";
import { brandCss, defaultTheme } from "@mc/brand";
import { brandFontVariables } from "@mc/brand/fonts";
import { Toaster } from "@mc/ui";
import "./globals.css";

export const metadata: Metadata = {
  title: "Arts IS",
  description: "Information Systems for the Arts",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={brandFontVariables}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: brandCss(defaultTheme) }} />
      </head>
      <body className="bg-background font-sans text-foreground antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
