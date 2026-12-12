import type { Metadata } from "next";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { getProfileCategories, getProfileTypes } from "@/lib/data/profiles";

export const metadata: Metadata = { title: "Создать профиль", robots: { index: false, follow: false } };

export default async function NewProfilePage() {
  const [types, categories] = await Promise.all([getProfileTypes(), getProfileCategories()]);
  return (
    <>
      <div className="eyebrow">Новый профиль</div>
      <h1 style={{ fontSize: "clamp(36px, 5vw, 64px)", marginBottom: 12 }}>Что вы хотите показать?</h1>
      <p style={{ color: "var(--muted)", maxWidth: "60ch", marginBottom: 32 }}>
        Выберите тип профиля — платформа сама соберёт структуру страницы. Вам останется заполнить 내용 и выбрать аватарку с обложкой.
      </p>
      <ProfileForm types={types} categories={categories} />
    </>
  );
}
