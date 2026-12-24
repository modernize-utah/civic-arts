"use client";

import { Toaster } from "@mc/ui";
import { Suspense, type ReactNode } from "react";
import { FlashToast } from "./FlashToast";

export function ToastProviders({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Toaster />
      <Suspense fallback={null}>
        <FlashToast />
      </Suspense>
    </>
  );
}
