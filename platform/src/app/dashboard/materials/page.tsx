import { redirect } from "next/navigation";
import { MediaLibrary } from "@/components/dashboard/media-library";
import { getMediaAssets } from "@/lib/data/account";
import { getCurrentUser } from "@/lib/auth/session";

export default async function DashboardMaterialsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/materials");
  const assets = await getMediaAssets(user.id);
  return (
    <div>
      <div className="eyebrow" style={{ marginBottom: 12 }}>Материалы</div>
      <h1 className="section__title" style={{ marginBottom: 28 }}>Файлы вашего аккаунта</h1>
      <p className="section__note" style={{ marginBottom: 24 }}>Это все загруженные вами файлы. Можно загрузить новый файл или удалить лишний.</p>
      <MediaLibrary initialAssets={assets} />
    </div>
  );
}