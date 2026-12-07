import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/providers";
import { defaultIcons } from "@/lib/favicon";
import { portalName } from "@/lib/portal";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: portalName(), template: `%s · ${portalName()}` },
  description: "Log volunteer hours, value them for grants, and report on impact.",
  icons: defaultIcons,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      suppressHydrationWarning
      style={{
        ["--font-arimo" as string]: '"Arimo", sans-serif',
        ["--font-geist" as string]: '"Geist", sans-serif',
        ["--font-source-sans" as string]: '"Source Sans 3", sans-serif',
        ["--font-nunito" as string]: '"Nunito Sans", sans-serif',
        ["--font-geist-mono" as string]: '"Geist Mono", ui-monospace, monospace',
      }}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var d=document.documentElement;var t=d.getAttribute("data-theme");var dark=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);d.classList.toggle("dark",dark);}catch(e){}})();`,
          }}
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Arimo:wght@400;700&family=Geist:wght@400;700&family=Geist+Mono:wght@400;700&family=Nunito+Sans:wght@400;600;700&family=Source+Sans+3:wght@400;600;700&display=swap"
        />
      </head>
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
