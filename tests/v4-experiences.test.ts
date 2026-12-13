import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { experiences, experienceForPath, isExperienceId } from "@/data/experiences";
import { capabilities, education, experience } from "@/data/profile";

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), "utf8");

describe("V4 routing and experience registry", () => {
  it("registers the four experiences with their decided hrefs", () => {
    expect(experiences.map((item) => item.id)).toEqual([
      "field",
      "editorial",
      "terminal",
      "lab",
    ]);
    expect(experiences.map((item) => item.href)).toEqual([
      "/field",
      "/editorial",
      "/terminal",
      "/lab",
    ]);
  });

  it("resolves experience paths and rejects non-experiences", () => {
    expect(experienceForPath("/editorial")?.id).toBe("editorial");
    expect(experienceForPath("/lab")?.id).toBe("lab");
    expect(experienceForPath("/research")).toBeNull();
    expect(experienceForPath("/")).toBeNull();
    expect(isExperienceId("terminal")).toBe(true);
    expect(isExperienceId("nope")).toBe(false);
  });

  it("keeps a page module for every decided route", () => {
    for (const path of [
      "src/app/page.tsx",
      "src/app/field/page.tsx",
      "src/app/editorial/page.tsx",
      "src/app/terminal/page.tsx",
      "src/app/lab/page.tsx",
      "src/app/research/page.tsx",
      "src/app/research/[slug]/page.tsx",
      "src/app/profile/page.tsx",
      "src/app/contact/page.tsx",
      "src/app/motion-lab/page.tsx",
    ]) {
      expect(existsSync(join(root, path)), path).toBe(true);
    }
  });
});

describe("shared content layer (single source of truth)", () => {
  it("holds the profile facts once, in the data layer", () => {
    expect(education.degree).toBe("B.Tech Chemical Engineering");
    expect(capabilities.length).toBe(4);
    expect(experience.map((entry) => entry.organisation)).toEqual([
      "RINL — Rashtriya Ispat Nigam Limited",
      "MNIT Jaipur",
    ]);
  });

  it("is consumed — not re-typed — by profile presentation components", () => {
    const webCv = read("src/components/profile/WebCV.tsx");
    const profileDoc = read("src/components/profile/ProfileDocument.tsx");
    expect(webCv).toContain("@/data/profile");
    expect(profileDoc).toContain("@/data/profile");
    expect(webCv).not.toContain("NIT Warangal");
    expect(profileDoc).not.toContain("B.Tech Chemical Engineering");
  });
});
