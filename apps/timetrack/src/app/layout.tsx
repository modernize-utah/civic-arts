import type { Metadata, Viewport } from "next";
import { timetrackFontVariables } from "@mc/brand/fonts";
import { Providers } from "@/components/providers";
import { defaultIcons } from "@/lib/favicon";
import { portalName, portalTagline } from "@/lib/portal";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: portalName(), template: `%s · ${portalName()}` },
  description: portalTagline(),
  icons: defaultIcons,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`h-full antialiased ${timetrackFontVariables}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var d=document.documentElement;var t=d.getAttribute("data-theme");var dark=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);d.classList.toggle("dark",dark);}catch(e){}})();`,
          }}
        />
      </head>
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
