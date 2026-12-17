import { Arimo, Geist, Geist_Mono, Nunito_Sans, Source_Sans_3 } from "next/font/google";

/** Shared CASWJ / brand fonts. Apply `*.variable` on `<html>` and drop Google Fonts `<link>` tags. */
export const fontArimo = Arimo({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-arimo",
  display: "swap",
});

export const fontNunito = Nunito_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-nunito",
  display: "swap",
});

export const fontGeist = Geist({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-geist",
  display: "swap",
});

export const fontGeistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const fontSourceSans = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-source-sans",
  display: "swap",
});

/** Arimo + Nunito Sans — portal, auth, marketing, design-system. */
export const brandFontVariables = `${fontArimo.variable} ${fontNunito.variable}`;

/** Full brand + Geist set — voluntime. */
export const voluntimeFontVariables = `${fontArimo.variable} ${fontNunito.variable} ${fontGeist.variable} ${fontGeistMono.variable} ${fontSourceSans.variable}`;
