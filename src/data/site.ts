/**
 * Canonical production origin for metadata, sitemap and robots.
 * `NEXT_PUBLIC_SITE_URL` overrides it; the Vercel preview hostname
 * (`VERCEL_URL`) must never be used as the canonical host (audit A-F1).
 */
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://the-field-portfolio.vercel.app";

/** Public identity and links. All values are sourced from the owner's CV / repositories. */
export const site = {
  system: "FIELD SYSTEM / HBK",
  name: "THE FIELD",
  owner: "Harshith Bhardwaz Kenkari",
  discipline: "Chemical Engineering / Computational Modelling / Applied AI",
  introduction:
    "Building computational tools and exploring complex engineering systems.",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "harshithkenkary@gmail.com",
  github: "https://github.com/bruhpika",
  linkedin:
    "https://www.linkedin.com/in/harshith-bhardwaz-kenkari-3a13a0328/",
  nav: [
    { label: "FIELD", href: "/field", section: "field" },
    { label: "RESEARCH", href: "/research", section: "research" },
    { label: "PROFILE", href: "/profile", section: "profile" },
    { label: "SIGNAL", href: "/contact", section: "contact" },
  ] as const,
} as const;
