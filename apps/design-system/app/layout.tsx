import type { Metadata } from "next";
import { brandCss, defaultTheme } from "@mc/brand";
import "./globals.css";

export const metadata: Metadata = {
  title: "Arts IS",
  description: "Information Systems for the Arts",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <style dangerouslySetInnerHTML={{ __html: brandCss(defaultTheme) }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Arimo:wght@400;700&family=Nunito+Sans:wght@400;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-background font-sans text-foreground antialiased">{children}</body>
    </html>
  );
}
