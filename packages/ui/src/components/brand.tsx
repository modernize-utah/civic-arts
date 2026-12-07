function Wordmark({ tone = "navy" }: { tone?: "navy" | "white" }) {
  const src = tone === "white" ? "/brand/caswj_text_white_transparent.svg" : "/brand/caswj_text_blue_transparent.svg";
  return <img src={src} alt="Cultural Arts Society of West Jordan" width={160} height={48} className="h-12 w-auto" />;
}

function FlameBadge() {
  return <img src="/brand/caswj_flame_badge_100.png" alt="" width={40} height={40} className="size-10" />;
}

function GradientBand() {
  return (
    <div
      aria-hidden
      className="h-1.5 w-full bg-[radial-gradient(circle_at_8%_50%,#ff5e9f_0,transparent_38%),radial-gradient(circle_at_34%_40%,#ff9a4d_0,transparent_36%),radial-gradient(circle_at_58%_60%,#0e6e73_0,transparent_38%),radial-gradient(circle_at_80%_40%,#4ebfae_0,transparent_36%),radial-gradient(circle_at_100%_55%,#c6e05a_0,transparent_34%),linear-gradient(90deg,#ff5e9f,#ff9a4d,#0e6e73,#4ebfae,#c6e05a)]"
    />
  );
}

export { FlameBadge, GradientBand, Wordmark };
