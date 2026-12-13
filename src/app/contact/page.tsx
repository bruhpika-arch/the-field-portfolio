import type { Metadata } from "next";
import { SectionSync } from "@/components/section-sync";
import { ChannelPanel } from "@/components/contact";
import SceneMount from "@/components/scene/SceneMount";
import { SceneGate } from "@/components/shell";

export const metadata: Metadata = {
  title: "Open Channel",
  description:
    "For research conversations, engineering projects and collaboration.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <>
      <SectionSync section="contact" />
      <div className="field-page-scene" aria-hidden="true">
        <SceneGate>
          <SceneMount />
        </SceneGate>
      </div>
      <ChannelPanel />
    </>
  );
}
