import Image from "next/image";

export function Wordmark({ color, width = 40 }: { color: "white" | "navy" | "page"; width?: number }) {
  const size = Math.min(Math.max(width, 40), 48);
  return (
    <Image
      src="/brand/ca-logo.png"
      alt="Civic Arts"
      width={size}
      height={size}
      className="h-10 w-10 object-contain"
      data-tone={color}
      unoptimized
      priority
    />
  );
}
