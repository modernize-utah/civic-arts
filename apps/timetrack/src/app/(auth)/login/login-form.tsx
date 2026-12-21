"use client";

import { useSearchParams } from "next/navigation";
import { buttonVariants } from "@mc/ui";
import { cn } from "cn";

export function LoginForm() {
  const next = useSearchParams().get("next") ?? "/dashboard";
  return (
    <a className={cn(buttonVariants(), "mt-1 w-full")} href={`/auth/start?next=${encodeURIComponent(next)}`}>
      Sign in
    </a>
  );
}
