import type { Metadata } from "next";
import { SectionSync } from "@/components/section-sync";
import { ProfileDocument } from "@/components/profile";
import SceneMount from "@/components/scene/SceneMount";
import { SceneGate } from "@/components/shell";

export const metadata: Metadata = {
  title: "Operator Record",
  description:
    "Identity, education, research experience and technical capabilities of Harshith Bhardwaz Kenkari.",
  alternates: { canonical: "/profile" },
};

export default function ProfilePage() {
  return (
    <>
      <SectionSync section="profile" />
      <div className="field-page-scene" aria-hidden="true">
        <SceneGate>
          <SceneMount />
        </SceneGate>
      </div>
      <ProfileDocument />
    </>
  );
}
