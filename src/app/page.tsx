import type { Metadata } from "next";
import { ExperienceSelector } from "@/components/experiences/ExperienceSelector";

export const metadata: Metadata = {
  title: "Choose your experience",
  description:
    "One portfolio, four experiences: THE FIELD, THE EDITORIAL, THE TERMINAL and THE LAB — by Harshith Bhardwaz Kenkari.",
  alternates: { canonical: "/" },
};

/** V4 root: the experience selector. Content and links are in the DOM
 *  from first paint; Sequence A choreography never gates interaction. */
export default function SelectorPage() {
  return <ExperienceSelector />;
}
