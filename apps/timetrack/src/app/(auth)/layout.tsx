import { Suspense } from "react";
import { GradientBand } from "@mc/ui";
import { PageLoader } from "@/components/skeletons";
import { brandCss, clockedInTheme } from "@/lib/brand";
import { getAuthBrand } from "@/lib/server/auth-brand";
import { requirePinnedTenantOrApex } from "@/lib/server/tenant";
import { AuthBrand } from "./auth-brand";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<AuthShellSkeleton />}>
      <AuthShell>{children}</AuthShell>
    </Suspense>
  );
}

async function AuthShell({ children }: { children: React.ReactNode }) {
  await requirePinnedTenantOrApex();
  const tenant = await getAuthBrand();
  const css = brandCss(tenant?.theme ?? clockedInTheme);

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      {tenant?.isTenantHost ? <title>{tenant.name}</title> : null}
      {css ? <style dangerouslySetInnerHTML={{ __html: css }} /> : null}
      <GradientBand />
      <header className="px-6 py-6 sm:px-12">
        <AuthBrand tenant={tenant} surface="light" />
      </header>
      <main className="flex flex-1 justify-center px-4 pb-12">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}

function AuthShellSkeleton() {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <GradientBand />
      <main className="flex flex-1 items-center justify-center px-4">
        <PageLoader />
      </main>
    </div>
  );
}
