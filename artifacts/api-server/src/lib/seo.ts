import { db, artistsTable, playlistsTable, tracksTable } from "@workspace/db";
import { and, desc, eq } from "drizzle-orm";

import { appConfig } from "../env";

export interface PageMeta {
  title: string;
  description: string;
  url: string;
  image?: string;
  type?: "website" | "music.song" | "profile" | "article";
  noindex?: boolean;
  notFound?: boolean;
  jsonLd?: Record<string, unknown>;
}

const SITE_NAME = "тише.";
const DEFAULT_DESCRIPTION =
  "тише. — платформа независимой музыки: слушайте новые релизы, оставляйте реакции с привязкой ко времени и смотрите честную аналитику в студии артиста.";

export function publicMediaUrl(value?: string | null): string | undefined {
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  return `${appConfig.publicUrl}/api/storage${value.startsWith("/") ? value : `/${value}`}`;
}

function absolute(pathname: string): string {
  return `${appConfig.publicUrl}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}

function isoDuration(seconds?: number | null): string | undefined {
  if (!seconds || seconds <= 0) return undefined;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `PT${minutes ? `${minutes}M` : ""}${rest}S`;
}

/** decodeURIComponent throws on malformed escapes; treat those as no match. */
function decodeSegment(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return "";
  }
}

export async function metaForPath(rawPathname: string): Promise<PageMeta> {
  const pathname = rawPathname.split("?")[0] ?? "/";
  const url = absolute(pathname);

  const trackMatch = /^\/tracks\/([^/]+)\/?$/.exec(pathname);
  if (trackMatch?.[1]) {
    const id = decodeSegment(trackMatch[1]);
    const [row] = await db
      .select({
        id: tracksTable.id,
        title: tracksTable.title,
        genre: tracksTable.genre,
        lyrics: tracksTable.lyrics,
        coverPath: tracksTable.coverPath,
        audioPath: tracksTable.audioPath,
        durationSeconds: tracksTable.durationSeconds,
        publishedAt: tracksTable.publishedAt,
        artistName: artistsTable.name,
        artistSlug: artistsTable.slug,
      })
      .from(tracksTable)
      .innerJoin(artistsTable, eq(tracksTable.artistId, artistsTable.id))
      .where(eq(tracksTable.id, id))
      .limit(1);

    if (row) {
      const description = [
        `${row.title} — ${row.artistName}.`,
        row.genre ? `Жанр: ${row.genre}.` : "",
        "Слушайте на тише. и оставьте реакцию с привязкой ко времени.",
      ]
        .filter(Boolean)
        .join(" ");

      return {
        title: `${row.title} — ${row.artistName} | тише.`,
        description,
        url,
        image: publicMediaUrl(row.coverPath),
        type: "music.song",
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "MusicRecording",
          name: row.title,
          url,
          genre: row.genre ?? undefined,
          duration: isoDuration(row.durationSeconds),
          datePublished: row.publishedAt.toISOString(),
          byArtist: {
            "@type": "MusicGroup",
            name: row.artistName,
            url: absolute(`/artists/${row.artistSlug}`),
          },
          ...(row.coverPath ? { image: publicMediaUrl(row.coverPath) } : {}),
          ...(row.audioPath
            ? { audio: { "@type": "AudioObject", contentUrl: publicMediaUrl(row.audioPath) } }
            : {}),
        },
      };
    }

    return {
      title: "Трек не найден | тише.",
      description: DEFAULT_DESCRIPTION,
      url,
      noindex: true,
      notFound: true,
    };
  }

  const artistMatch = /^\/artists\/([^/]+)\/?$/.exec(pathname);
  if (artistMatch?.[1]) {
    const slug = decodeSegment(artistMatch[1]);
    const [row] = await db
      .select()
      .from(artistsTable)
      .where(eq(artistsTable.slug, slug))
      .limit(1);

    if (row) {
      return {
        title: `${row.name} — независимый артист | тише.`,
        description:
          row.bio?.slice(0, 300) ??
          `${row.name} на тише.: релизы, реакции слушателей и прямая связь с аудиторией.`,
        url,
        image: publicMediaUrl(row.bannerPath ?? row.avatarPath),
        type: "profile",
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "MusicGroup",
          name: row.name,
          url,
          description: row.bio ?? undefined,
          ...(row.avatarPath ? { image: publicMediaUrl(row.avatarPath) } : {}),
        },
      };
    }

    return {
      title: "Артист не найден | тише.",
      description: DEFAULT_DESCRIPTION,
      url,
      noindex: true,
      notFound: true,
    };
  }

  const playlistMatch = /^\/playlists\/([^/]+)\/?$/.exec(pathname);
  if (playlistMatch?.[1]) {
    const id = decodeSegment(playlistMatch[1]);
    const [row] = await db
      .select({
        id: playlistsTable.id,
        name: playlistsTable.name,
        description: playlistsTable.description,
      })
      .from(playlistsTable)
      .where(
        and(eq(playlistsTable.id, id), eq(playlistsTable.isPublic, true)),
      )
      .limit(1);

    if (row) {
      return {
        title: `${row.name} — плейлист | тише.`,
        description:
          row.description?.slice(0, 300) ??
          `Плейлист «${row.name}» на тише.: подборка независимой музыки с реакциями слушателей.`,
        url,
        type: "website",
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "MusicPlaylist",
          name: row.name,
          url,
          description: row.description ?? undefined,
        },
      };
    }

    return {
      title: "Плейлист не найден | тише.",
      description: DEFAULT_DESCRIPTION,
      url,
      noindex: true,
      notFound: true,
    };
  }

  if (pathname === "/") {
    return {
      title: "тише. — независимая музыка, которую слышно",
      description: DEFAULT_DESCRIPTION,
      url: `${appConfig.publicUrl}/`,
      image: `${appConfig.publicUrl}/og-default.svg`,
      type: "website",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE_NAME,
        url: `${appConfig.publicUrl}/`,
        description: DEFAULT_DESCRIPTION,
        potentialAction: {
          "@type": "SearchAction",
          target: `${appConfig.publicUrl}/search?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    };
  }

  if (pathname === "/artists" || pathname === "/artists/") {
    return {
      title: "Артисты — независимая сцена | тише.",
      description:
        "Каталог независимых артистов на тише.: слушайте релизы, подписывайтесь на новые работы и поддерживайте авторов напрямую.",
      url: absolute("/artists"),
      image: `${appConfig.publicUrl}/og-default.svg`,
      type: "website",
    };
  }

  const privateRoutes = ["/search", "/library", "/studio", "/profile"];
  const isPrivateRoute = privateRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  return {
    title: isPrivateRoute
      ? "тише. — независимая музыка, которую слышно"
      : "Страница не найдена | тише.",
    description: DEFAULT_DESCRIPTION,
    url,
    image: `${appConfig.publicUrl}/og-default.svg`,
    type: "website",
    noindex: true,
    notFound: !isPrivateRoute,
  };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderHtml(
  template: string,
  meta: PageMeta,
  nonce?: string,
): string {
  const scriptNonce = nonce ? ` nonce="${escapeHtml(nonce)}"` : "";
  const tags = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<link rel="canonical" href="${escapeHtml(meta.url)}" />`,
    `<meta name="robots" content="${meta.noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large"}" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:locale" content="ru_RU" />`,
    `<meta property="og:type" content="${meta.type ?? "website"}" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.url)}" />`,
    meta.image
      ? `<meta property="og:image" content="${escapeHtml(meta.image)}" />`
      : "",
    `<meta name="twitter:card" content="${meta.image ? "summary_large_image" : "summary"}" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    meta.image
      ? `<meta name="twitter:image" content="${escapeHtml(meta.image)}" />`
      : "",
    meta.jsonLd
      ? `<script type="application/ld+json"${scriptNonce}>${JSON.stringify(meta.jsonLd).replaceAll("<", "\\u003c")}</script>`
      : "",
  ]
    .filter(Boolean)
    .join("\n    ");

  return template.replace(
    /<!--app-head-start-->[\s\S]*?<!--app-head-end-->/,
    `<!--app-head-start-->\n    ${tags}\n    <!--app-head-end-->`,
  );
}

export async function sitemapXml(): Promise<string> {
  const [tracks, artists, playlists] = await Promise.all([
    db
      .select({ id: tracksTable.id, updatedAt: tracksTable.updatedAt })
      .from(tracksTable)
      .orderBy(desc(tracksTable.publishedAt))
      .limit(5000),
    db
      .select({ slug: artistsTable.slug, updatedAt: artistsTable.updatedAt })
      .from(artistsTable)
      .orderBy(desc(artistsTable.createdAt))
      .limit(2000),
    db
      .select({ id: playlistsTable.id, updatedAt: playlistsTable.updatedAt })
      .from(playlistsTable)
      .where(eq(playlistsTable.isPublic, true))
      .orderBy(desc(playlistsTable.updatedAt))
      .limit(2000),
  ]);

  const entries = [
    { loc: `${appConfig.publicUrl}/`, lastmod: new Date(), priority: "1.0" },
    {
      loc: `${appConfig.publicUrl}/artists`,
      lastmod: new Date(),
      priority: "0.8",
    },
    ...tracks.map((track) => ({
      loc: `${appConfig.publicUrl}/tracks/${track.id}`,
      lastmod: track.updatedAt,
      priority: "0.7",
    })),
    ...artists.map((artist) => ({
      loc: `${appConfig.publicUrl}/artists/${artist.slug}`,
      lastmod: artist.updatedAt,
      priority: "0.6",
    })),
    ...playlists.map((playlist) => ({
      loc: `${appConfig.publicUrl}/playlists/${playlist.id}`,
      lastmod: playlist.updatedAt,
      priority: "0.4",
    })),
  ];

  const urls = entries
    .map(
      (entry) =>
        `  <url><loc>${escapeXml(entry.loc)}</loc><lastmod>${entry.lastmod.toISOString()}</lastmod><priority>${entry.priority}</priority></url>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function robotsTxt(): string {
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /library",
    "Disallow: /studio",
    "Disallow: /profile",
    "Disallow: /search",
    "",
    `Sitemap: ${appConfig.publicUrl}/sitemap.xml`,
    "",
  ].join("\n");
}
