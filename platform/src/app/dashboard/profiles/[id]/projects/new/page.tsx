import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProjectForm } from "@/components/dashboard/project-form";
import { getCurrentUser } from "@/lib/auth/session";
import { getOwnedProfile, getProjectCategories } from "@/lib/data/profiles";

export const metadata: Metadata = { title: "Новый проект", robots: { index: false, follow: false } };

export default async function NewProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  const [owned, categories] = await Promise.all([getOwnedProfile(id), getProjectCategories()]);
  if (!owned || !user) notFound();
  return (
    <>
      <div className="eyebrow">Новый проект</div>
      <h1 style={{ fontSize: "clamp(34px, 5vw, 60px)", marginBottom: 10 }}>Добавить работу</h1>
      <p style={{ color: "var(--muted)", marginBottom: 28 }}>Проект появится в профиле «{owned.profile.name}» после сохранения.</p>
      <div className="panel"><ProjectForm profileId={id} categories={categories} /></div>
    </>
  );
}
