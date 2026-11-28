import type { Metadata } from "next";
import { SectionSync } from "@/components/section-sync";
import { ProfileDocument } from "@/components/profile";

export const metadata: Metadata = {
  title: "Operator Record",
  description:
    "Identity, education, research experience and technical capabilities of Harshith Bhardwaz Kenkari.",
};

export default function ProfilePage() {
  return (
    <>
      <SectionSync section="profile" />
      <ProfileDocument />
    </>
  );
}
