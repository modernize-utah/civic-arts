import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CASWJ review",
  description: "Discussion materials for Dillon on the CASWJ tools and the three ways to proceed.",
};

export default function ReviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
