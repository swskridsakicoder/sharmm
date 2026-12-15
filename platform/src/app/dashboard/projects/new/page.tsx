import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getAllProjectsForUser } from "@/lib/data/projects";
import { getProjectCategories, getUserProfiles } from "@/lib/data/profiles";
import { ProjectForm } from "@/components/dashboard/project-form";

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ profile?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/projects/new");
  const params = await searchParams;
  const profiles = await getUserProfiles(user.id);
  if (profiles.length === 0) redirect("/dashboard/profiles/new?next=/dashboard/projects/new");
  const selected = profiles.find((profile) => profile.id === params.profile) ?? profiles[0];
  const [categories, projects] = await Promise.all([getProjectCategories(selected.type_slug), getAllProjectsForUser(user.id, selected.id)]);
  return (
    <div>
      <div className="eyebrow" style={{ marginBottom: 12 }}>Новый проект</div>
      <h1 className="section__title" style={{ marginBottom: 28 }}>Добавить работу</h1>
      <ProjectForm mode="create" profileId={selected.id} typeSlug={selected.type_slug} categories={categories} profiles={profiles.map((profile) => ({ id: profile.id, name: profile.name, typeSlug: profile.type_slug }))} existingProjects={projects.map((project) => ({ id: project.id, title: project.title, cover_url: project.cover_url }))} redirectBase={`/dashboard/profiles/${selected.id}`} />
    </div>
  );
}