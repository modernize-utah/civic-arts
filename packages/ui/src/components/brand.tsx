const logo = "/brand/ca-logo.png";

function Wordmark(_props: { tone?: "navy" | "white" }) {
  return <img src={logo} alt="Arts IS" width={40} height={40} className="h-10 w-10 object-contain" />;
}

function FlameBadge() {
  return <img src={logo} alt="Arts IS" width={32} height={32} className="size-8 object-contain" />;
}

function GradientBand() {
  return (
    <div
      aria-hidden
      className="h-1.5 w-full bg-[linear-gradient(90deg,var(--band-navy),var(--band-accent),var(--band-gold))] print:hidden"
    />
  );
}

export { FlameBadge, GradientBand, Wordmark };
