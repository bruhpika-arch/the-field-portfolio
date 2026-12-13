import type { MetadataRoute } from "next";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    { path: "/", priority: 1.0 },
    { path: "/field", priority: 0.95 },
    { path: "/editorial", priority: 0.9 },
    { path: "/terminal", priority: 0.85 },
    { path: "/lab", priority: 0.85 },
    { path: "/research", priority: 0.9 },
    { path: "/research/parallm-pybamm", priority: 0.8 },
    { path: "/research/cheme-llm", priority: 0.8 },
    { path: "/research/battery-thermal", priority: 0.8 },
    { path: "/profile", priority: 0.7 },
    { path: "/contact", priority: 0.6 },
  ];

  return routes.map(({ path, priority }) => ({
    url: `${siteUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority,
  }));
}
