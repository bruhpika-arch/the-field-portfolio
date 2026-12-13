import type { ExperienceId } from "@/types";

/**
 * V4 experience registry — the single source for the selector portals,
 * the SWITCH EXPERIENCE controls and routing metadata. Descriptions
 * describe each experience's design, never owner facts (those live in
 * `site.ts` / `profile.ts` / `projects.ts`).
 */
export interface Experience {
  id: ExperienceId;
  index: string;
  title: string;
  href: string;
  short: string;
  description: string;
}

export const experiences: Experience[] = [
  {
    id: "field",
    index: "01",
    title: "THE FIELD",
    href: "/field",
    short: "Immersive instrument",
    description:
      "The cinematic WebGL research instrument: aperture assembly, spatial stations and the ten-signature motion system.",
  },
  {
    id: "editorial",
    index: "02",
    title: "THE EDITORIAL",
    href: "/editorial",
    short: "Publication",
    description:
      "A print-inspired portfolio: masked typography, asymmetric grids and project case studies that open like journal spreads.",
  },
  {
    id: "terminal",
    index: "03",
    title: "THE TERMINAL",
    href: "/terminal",
    short: "Command line",
    description:
      "A computational console: boot sequence, working commands and direct controls over the same portfolio record.",
  },
  {
    id: "lab",
    index: "04",
    title: "THE LAB",
    href: "/lab",
    short: "Specimen bench",
    description:
      "A scientific bench: documented datasets drawn progressively, specimen inspection and explicit unavailable-data states.",
  },
];

export function experienceForPath(pathname: string): Experience | null {
  return (
    experiences.find(
      (experience) =>
        pathname === experience.href || pathname.startsWith(`${experience.href}/`),
    ) ?? null
  );
}

export function isExperienceId(value: string | null): value is ExperienceId {
  return experiences.some((experience) => experience.id === value);
}
