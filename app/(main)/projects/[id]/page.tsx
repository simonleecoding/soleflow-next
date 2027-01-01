import { ProjectsPage } from '@/features/projects/components/ProjectsPage';
import { IS_STATIC_DEMO } from '@/lib/static-demo';

interface ProjectDetailPageProps {
  params: Promise<{ id: string }>;
}

// `output: 'export'` needs every dynamic route enumerated at build time, but project ids
// only exist in the browser. The static demo ships this one placeholder and deep-links
// through `projectHref()` instead; the real app keeps rendering this route on demand.
export const generateStaticParams = IS_STATIC_DEMO ? () => [{ id: '_' }] : undefined;

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  const { id } = await params;
  return <ProjectsPage initialProjectId={id} />;
}
