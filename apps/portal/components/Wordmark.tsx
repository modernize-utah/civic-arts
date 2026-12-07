import Image from "next/image";

// The official CASWJ wordmark (docs/brand.md "Logo"). Files in public/brand are copied unchanged
// from the CASWJ Marketing Resources drive. Never retype, recolor, stretch, or crop it.
// Width and height keep the artwork's own proportions (viewBox 798.26 x 208.38).
// The artwork has empty space built into its left edge (3.75% of its width); shifting it left by that much
// lines the first letter up with the text below it (LOG-01, design fixes 1, in globals.css). The file is not cropped.
const FILES = {
  white: "/brand/caswj_text_white_transparent.svg",
  navy: "/brand/caswj_text_blue_transparent.svg",
} as const;

// "page": on the page background, which is light or dark with the theme (THM-01). Both files are sent and the
// stylesheet shows one: the navy wordmark (LOG-02) never shows on a dark page.
export function Wordmark({ color, width = 160 }: { color: keyof typeof FILES | "page"; width?: number }) {
  const w = Math.max(width, 120); // brand minimum
  // Only the first is preloaded; the second (white on a dark page) loads normally.
  const one = (file: keyof typeof FILES, className: string, priority = true) => (
    <Image
      key={file}
      src={FILES[file]}
      alt="Cultural Arts Society of West Jordan"
      width={w}
      height={Math.round((w * 208.38) / 798.26)}
      className={className}
      unoptimized
      priority={priority}
    />
  );
  if (color !== "page") return one(color, "wordmark");
  return (
    <>
      {one("navy", "wordmark on-light")}
      {one("white", "wordmark on-dark", false)}
    </>
  );
}
