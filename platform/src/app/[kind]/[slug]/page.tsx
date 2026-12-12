import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProfileView } from "@/components/profiles/profile-view";
import { getCurrentUser } from "@/lib/auth/session";
import { getFavoriteIds } from "@/lib/data/account";
import { getComments } from "@/lib/data/comments";
import { getProfileBySlug } from "@/lib/data/profiles";

export const dynamic = "force-dynamic";

type Params = { kind: string; slug: string };

const load = cache(async (kind: string, slug: string) => {
  const [data, user] = await Promise.all([getProfileBySlug(kind, slug), getCurrentUser()]);
  if (!data) return null;
  const [comments, favorites] = await Promise.all([
    getComments(data.profile.id, user?.id, user?.role),
    user ? getFavoriteIds(user.id) : Promise.resolve([] as string[]),
  ]);
  return {
    ...data,
    comments,
    viewer: user ? { id: user.id, displayName: user.display_name, role: user.role } : null,
    favorite: favorites.includes(data.profile.id),
    signedIn: Boolean(user),
  };
});

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { kind, slug } = await params;
  const data = await load(kind, slug);
  if (!data) return { title: "Профиль не найден", robots: { index: false, follow: false } };
  const description = data.profile.tagline || data.profile.description.slice(0, 180);
  const path = `/${kind}/${slug}`;
  const image = data.profile.cover_asset_id ? `/api/media/${data.profile.cover_asset_id}` : undefined;
  return {
    title: data.profile.name,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "profile",
      title: data.profile.name,
      description,
      url: path,
      images: image ? [{ url: image }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: data.profile.name,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ProfilePage({ params }: { params: Promise<Params> }) {
  const { kind, slug } = await params;
  const data = await load(kind, slug);
  if (!data) notFound();
  return <ProfileView {...data} />;
}
