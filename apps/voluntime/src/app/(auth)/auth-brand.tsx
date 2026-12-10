import Link from "next/link";
import { brandAssetSrc, wordmarkSrc } from "@/lib/brand";
import { portalName } from "@/lib/portal";

export function AuthBrand({
  tenant,
}: {
  tenant: {
    name: string;
    markUrl: string | null;
    wordmarkUrl: string | null;
    wordmarkOnLightUrl: string | null;
  } | null;
  surface: "dark" | "light";
}) {
  const mark = brandAssetSrc("mark", tenant?.markUrl ?? null);
  const wordmark = wordmarkSrc(tenant, "dark") || wordmarkSrc(tenant, "light");
  const name = tenant?.name || portalName();
  const src = mark || "/brand/ca-logo.png";

  return (
    <Link href="/" className="relative flex items-center text-inherit no-underline hover:text-inherit">
      {wordmark ? (
        <img src={wordmark} alt={name} className="h-8 max-w-40 object-contain object-left" />
      ) : (
        <img src={src} alt={mark ? name : "Civic Arts"} width={36} height={36} className="size-9 object-contain" />
      )}
    </Link>
  );
}
