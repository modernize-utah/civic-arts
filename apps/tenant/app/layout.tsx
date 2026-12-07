import type { Metadata } from "next";
import { brandForCookie } from "@mc/brand/server";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Civic Arts Tenants", template: "%s | Civic Arts Tenants" },
  description: "Create and configure your Civic Arts tenant.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const brand = await brandForCookie("tenant");
  return (
    <html lang="en">
      <head>
        <style dangerouslySetInnerHTML={{ __html: brand.css }} />
        <link href="https://fonts.googleapis.com/css2?family=Arimo:wght@400;700&family=Nunito+Sans:wght@400;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-background font-sans text-foreground antialiased">{children}</body>
    </html>
  );
}
