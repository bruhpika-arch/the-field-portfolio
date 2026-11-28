import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SectionSync } from "@/components/section-sync";
import { SpatialInspector } from "@/components/inspector/SpatialInspector";
import { getProject, isProjectSlug, projectSlugs } from "@/data/projects";

interface ProjectRouteProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return projectSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: ProjectRouteProps): Promise<Metadata> {
  const { slug } = await params;
  if (!isProjectSlug(slug)) return {};
  const project = getProject(slug);
  return {
    title: project.title,
    description: project.subtitle,
    alternates: { canonical: `/research/${slug}` },
  };
}

export default async function ProjectPage({ params }: ProjectRouteProps) {
  const { slug } = await params;
  if (!isProjectSlug(slug)) notFound();
  const project = getProject(slug);

  return (
    <>
      <SectionSync section="research" projectSlug={slug} />
      <SpatialInspector project={project} />
    </>
  );
}
