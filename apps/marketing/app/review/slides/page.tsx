import type { Metadata } from "next";
import { ReviewFrame } from "../frame";
import { SlideDeck } from "./deck";

export const metadata: Metadata = {
  title: "Slides · CASWJ review",
};

export default function SlidesPage() {
  return (
    <ReviewFrame>
      <SlideDeck />
    </ReviewFrame>
  );
}
