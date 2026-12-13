import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { FieldProvider } from "@/components/field-provider";
import {
  ExperienceTransition,
  Header,
  LowerRail,
  NavigationIndex,
} from "@/components/shell";
import { ScrollProbe } from "@/components/scroll-probe";
import { Reticle, SkipLink } from "@/components/ui";
import { site } from "@/data/site";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${site.name} — ${site.owner}`,
    template: `%s — ${site.name}`,
  },
  description:
    "THE FIELD is an immersive computational research instrument: evidence-grounded battery parameterisation, domain AI and thermal modelling by Harshith Bhardwaz Kenkari.",
  applicationName: site.name,
  authors: [{ name: site.owner }],
  keywords: [
    "Harshith Bhardwaz Kenkari",
    "computational modelling",
    "battery ageing",
    "PyBaMM",
    "chemical engineering",
    "research portfolio",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: site.name,
    title: `${site.name} — ${site.owner}`,
    description: site.introduction,
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — ${site.owner}`,
    description: site.introduction,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0A1013",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <FieldProvider>
          {/* One passive, DOM-free scroll reader for every route. */}
          <ScrollProbe />
          <SkipLink />
          <Header />
          <main id="main-content" tabIndex={-1}>{children}</main>
          <LowerRail />
          <NavigationIndex />
          <ExperienceTransition />
          <Reticle />
        </FieldProvider>
      </body>
    </html>
  );
}
