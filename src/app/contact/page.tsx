import type { Metadata } from "next";
import { SectionSync } from "@/components/section-sync";
import { ChannelPanel } from "@/components/contact";

export const metadata: Metadata = {
  title: "Open Channel",
  description:
    "For research conversations, engineering projects and collaboration.",
};

export default function ContactPage() {
  return (
    <>
      <SectionSync section="contact" />
      <ChannelPanel />
    </>
  );
}
