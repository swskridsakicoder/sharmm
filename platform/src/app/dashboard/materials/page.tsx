import type { Metadata } from "next";
import { MediaLibrary } from "@/components/dashboard/media-library";
import { requirePageUser } from "@/lib/page-auth";
import { getMediaAssets } from "@/lib/data/account";

export const metadata: Metadata = { title: "Мои материалы", robots: { index: false, follow: false } };

export default async function MaterialsPage() {
  const user = await requirePageUser("/dashboard/materials");
  const assets = await getMediaAssets(user.id);
  return (
    <>
      <div className="eyebrow">Хранилище</div>
      <h1 style={{ fontSize: "clamp(36px, 5vw, 64px)", marginBottom: 10 }}>Мои материалы</h1>
      <p style={{ color: "var(--muted)", maxWidth: "60ch", marginBottom: 28 }}>
        Загруженные файлы можно использовать в профилях и проектах. Тип и содержимое файла проверяются сервером.
      </p>
      <MediaLibrary initialAssets={assets} />
    </>
  );
}
