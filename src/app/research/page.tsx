import type { Metadata } from "next";
import { SectionSync } from "@/components/section-sync";
import { ResearchIndex } from "@/components/research";

export const metadata: Metadata = {
  title: "Research",
  description:
    "Three documented research stations: ParaLLM-PyBaMM, ChemE-LLM and battery thermal modelling.",
  alternates: { canonical: "/research" },
};

export default function ResearchPage() {
  return (
    <>
      <SectionSync section="research" />
      <ResearchIndex />
    </>
  );
}
