import type { MetadataRoute } from "next";
import { query } from "@/lib/db";
import { appUrl } from "@/lib/app-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl();
  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/catalog`, changeFrequency: "daily", priority: 0.9 },
  ];

  try {
    const profiles = await query<{ type_slug: string; slug: string; updated_at: string }>(
      `select t.slug as type_slug, p.slug, p.updated_at
       from public_profiles p join profile_types t on t.id = p.type_id
       where p.status = 'public'
       order by p.updated_at desc limit 5000`,
    );
    const profileEntries: MetadataRoute.Sitemap = profiles.map((p) => ({
      url: `${base}/${p.type_slug}/${p.slug}`,
      lastModified: new Date(p.updated_at),
      changeFrequency: "weekly",
      priority: 0.7,
    }));
    return [...staticEntries, ...profileEntries];
  } catch {
    return staticEntries;
  }
}
