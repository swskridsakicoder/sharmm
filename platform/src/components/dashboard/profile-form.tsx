"use client";

import { useEffect, useMemo, useState } from "react";
import { AssetPicker } from "./asset-picker";
import { Field, FormNotice, LinkRows, type LinkPair } from "./form-kit";
import { slugify } from "@/lib/utils";
import type { ProfileCard, ProfileCategory, ProfileMember, ProfileStatus, ProfileType } from "@/types";

type Status = ProfileStatus;

function parseList(value: string): string[] {
  return value.split(/[\n,;]+/).map((item) => item.trim()).filter(Boolean);
}

export function ProfileForm({
  types, categories, profile, members = [],
}: {
  types: ProfileType[];
  categories: ProfileCategory[];
  profile?: ProfileCard;
  members?: ProfileMember[];
}) {
  const [ready, setReady] = useState(false);
  const [typeId, setTypeId] = useState(profile?.type_id ?? types[0]?.id ?? "");
  const [categoryId, setCategoryId] = useState(profile?.category_id ?? "");
  const [name, setName] = useState(profile?.name ?? "");
  const [slug, setSlug] = useState(profile?.slug ?? "");
  const [tagline, setTagline] = useState(profile?.tagline ?? "");
  const [description, setDescription] = useState(profile?.description ?? "");
  const [status, setStatus] = useState<Status>(profile?.status ?? "draft");
  const [avatar, setAvatar] = useState<string[]>(profile?.avatar_asset_id ? [profile.avatar_asset_id] : []);
  const [cover, setCover] = useState<string[]>(profile?.cover_asset_id ? [profile.cover_asset_id] : []);
  const [specialization, setSpecialization] = useState(profile?.details.specialization ?? "");
  const [genre, setGenre] = useState(profile?.details.genre ?? "");
  const [tools, setTools] = useState((profile?.details.tools ?? []).join(", "));
  const [services, setServices] = useState((profile?.details.services ?? []).join(", "));
  const [clients, setClients] = useState((profile?.details.clients ?? []).join(", "));
  const [email, setEmail] = useState(profile?.contacts.email ?? "");
  const [phone, setPhone] = useState(profile?.contacts.phone ?? "");
  const [city, setCity] = useState(profile?.contacts.city ?? "");
  const [socials, setSocials] = useState<LinkPair[]>(profile?.socials?.length ? profile.socials : [{ label: "", url: "" }]);
  const [links, setLinks] = useState<LinkPair[]>(profile?.links?.length ? profile.links : [{ label: "", url: "" }]);
  const [memberList, setMemberList] = useState(members);
  const [memberName, setMemberName] = useState("");
  const [memberPosition, setMemberPosition] = useState("");
  const [memberUsername, setMemberUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => setReady(true), []);

  const selectedType = useMemo(() => types.find((type) => type.id === typeId), [types, typeId]);
  const layout = selectedType?.layout_key ?? "creative";
  const availableCategories = useMemo(
    () => categories.filter((category) => category.type_id === typeId),
    [categories, typeId],
  );
  const isEditing = Boolean(profile);

  function changeType(nextTypeId: string) {
    setTypeId(nextTypeId);
    const stillValid = categories.some(
      (category) => category.id === categoryId && category.type_id === nextTypeId,
    );
    if (!stillValid) setCategoryId("");
  }

  async function save(forcedStatus?: Status) {
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    const finalStatus = forcedStatus ?? status;
    const payload = {
      typeId,
      categoryId: categoryId || null,
      slug: slugify(slug || name || "profile"),
      name,
      tagline,
      description,
      details: {
        specialization: layout === "musician" ? "" : specialization,
        genre: layout === "musician" ? genre : "",
        tools: parseList(tools),
        services: parseList(services),
        clients: parseList(clients),
      },
      avatarAssetId: avatar[0] ?? null,
      coverAssetId: cover[0] ?? null,
      contacts: { email, phone, city },
      socials: socials.filter((item) => item.label.trim() && item.url.trim()),
      links: links.filter((item) => item.label.trim() && item.url.trim()),
      status: finalStatus,
    };

    try {
      const response = await fetch("/api/profile", {
        method: profile ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(profile ? { ...payload, id: profile.id } : payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Не удалось сохранить профиль");
      setStatus(finalStatus);
      setMessage(finalStatus === "public" ? "Профиль опубликован." : "Изменения сохранены.");
      const destination = profile
        ? `${window.location.pathname}?saved=1`
        : `/dashboard/profiles/${data.id}?created=1`;
      window.location.assign(destination);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }

  async function addMember() {
    if (!profile) return;
    setBusy(true);
    setError("");
    const response = await fetch("/api/profile/members", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        profileId: profile.id,
        displayName: memberName,
        position: memberPosition,
        username: memberUsername || undefined,
      }),
    });
    const data = await response.json();
    if (response.ok) {
      const list = await fetch(`/api/profile/members?profileId=${profile.id}`).then((res) => res.json());
      setMemberList(list.members as ProfileMember[]);
      setMemberName("");
      setMemberPosition("");
      setMemberUsername("");
    } else setError(data.error ?? "Не удалось добавить участника");
    setBusy(false);
  }

  async function removeMember(memberId: string) {
    if (!profile) return;
    const response = await fetch("/api/profile/members", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ profileId: profile.id, memberId }),
    });
    if (response.ok) setMemberList((current) => current.filter((member) => member.id !== memberId));
  }

  return (
    <form onSubmit={(event) => { event.preventDefault(); void save(); }} className="profile-form" data-testid="profile-form">
      <FormNotice error={error} message={message} errorTestId="profile-error" />

      <section className="panel form-section">
        <div className="form-section__head">
          <div>
            <div className="eyebrow">01 / Основа</div>
            <h2 className="panel__title">О профиле</h2>
            <p style={{ color: "var(--muted)", fontSize: 14 }}>Тип задаёт структуру публичной страницы. Визуальные настройки доступны только для аватарки и обложки.</p>
          </div>
        </div>
        <div className="form-grid">
          <Field label="Тип профиля" htmlFor="profile-type">
            <select id="profile-type" value={typeId} onChange={(event) => changeType(event.target.value)} data-testid="profile-type" required>
              {types.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
            </select>
          </Field>
          <Field label="Категория" htmlFor="profile-category" hint="Список категорий зависит от типа профиля.">
            <select id="profile-category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)} data-testid="profile-category">
              <option value="">Без категории</option>
              {availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </Field>
        </div>
        <div className="form-grid">
          <Field label="Название или имя" htmlFor="profile-name">
            <input id="profile-name" value={name} onChange={(event) => { setName(event.target.value); if (!slug) setSlug(slugify(event.target.value)); }}
              required maxLength={100} data-testid="profile-name" />
          </Field>
          <Field
            label="Адрес профиля"
            htmlFor="profile-slug"
            hint={isEditing
              ? "Адрес фиксируется при создании профиля и не меняется."
              : `/${selectedType?.slug ?? "type"}/${slug || "ваш-адрес"}`}
          >
            <input id="profile-slug" value={slug} onChange={(event) => setSlug(slugify(event.target.value))}
              readOnly={isEditing} aria-readonly={isEditing}
              style={isEditing ? { opacity: 0.65, cursor: "not-allowed" } : undefined}
              required pattern="[a-z0-9][a-z0-9-]{1,48}" data-testid="profile-slug" />
          </Field>
        </div>
        <Field label="Краткое описание" htmlFor="profile-tagline">
          <input id="profile-tagline" value={tagline} onChange={(event) => setTagline(event.target.value)} maxLength={180} data-testid="profile-tagline" />
        </Field>
        <Field label="Полное описание" htmlFor="profile-description">
          <textarea id="profile-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={8000} data-testid="profile-description" />
        </Field>
      </section>

      <section className="panel form-section">
        <div className="eyebrow">02 / Оформление</div>
        <h2 className="panel__title">Аватарка и обложка</h2>
        <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 20 }}>Выберите готовый вариант из библиотеки платформы или загрузите собственный файл. Других визуальных настроек нет.</p>
        <div className="grid-2">
          <AssetPicker value={avatar} onChange={setAvatar} kind="avatar" label="Аватарка или логотип" />
          <AssetPicker value={cover} onChange={setCover} kind="cover" label="Обложка профиля" />
        </div>
      </section>

      <section className="panel form-section">
        <div className="eyebrow">03 / Сведения</div>
        <h2 className="panel__title">Информация по категории</h2>
        <div className="form-grid">
          {layout === "musician" ? (
            <Field label="Музыкальное направление" htmlFor="profile-genre">
              <input id="profile-genre" value={genre} onChange={(event) => setGenre(event.target.value)} maxLength={120} />
            </Field>
          ) : (
            <Field label="Специализация" htmlFor="profile-specialization">
              <input id="profile-specialization" value={specialization} onChange={(event) => setSpecialization(event.target.value)} maxLength={180} />
            </Field>
          )}
        </div>
        {(layout === "3d" || layout === "developer" || layout === "visual" || layout === "creative") && (
          <Field label="Инструменты" htmlFor="profile-tools" hint="Перечислите через запятую.">
            <input id="profile-tools" value={tools} onChange={(event) => setTools(event.target.value)} placeholder="Blender, Cinema 4D, Substance" />
          </Field>
        )}
        {(layout === "company" || layout === "creative") && (
          <>
            <Field label="Услуги и направления" htmlFor="profile-services">
              <input id="profile-services" value={services} onChange={(event) => setServices(event.target.value)} placeholder="Брендинг, предметный дизайн" />
            </Field>
            <Field label="Клиенты и партнёры" htmlFor="profile-clients" hint="Указывайте только информацию, которую можно публиковать.">
              <input id="profile-clients" value={clients} onChange={(event) => setClients(event.target.value)} />
            </Field>
          </>
        )}
      </section>

      <section className="panel form-section">
        <div className="eyebrow">04 / Связь</div>
        <h2 className="panel__title">Контакты и ссылки</h2>
        <div className="form-grid">
          <Field label="Email" htmlFor="profile-email">
            <input id="profile-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </Field>
          <Field label="Телефон" htmlFor="profile-phone">
            <input id="profile-phone" value={phone} onChange={(event) => setPhone(event.target.value)} />
          </Field>
          <Field label="Город" htmlFor="profile-city">
            <input id="profile-city" value={city} onChange={(event) => setCity(event.target.value)} />
          </Field>
        </div>
        <LinkRows title="Социальные сети" items={socials} onChange={setSocials} />
        <LinkRows title="Внешние ссылки" items={links} onChange={setLinks} />
      </section>

      {profile && (
        <section className="panel form-section">
          <div className="eyebrow">05 / Команда</div>
          <h2 className="panel__title">Участники профиля</h2>
          <div className="member-list">
            {memberList.map((member) => (
              <div className="member-row" key={member.id}>
                <strong>{member.display_name}</strong>
                <span>{member.position || "—"}</span>
                <span className="tag">{member.role === "owner" ? "Владелец" : "Редактор"}</span>
                {member.role !== "owner" && (
                  <button type="button" className="btn btn--sm btn--danger" onClick={() => removeMember(member.id)}>Убрать</button>
                )}
              </div>
            ))}
          </div>
          <div className="form-grid" style={{ marginTop: 16 }}>
            <Field label="Имя участника" htmlFor="member-name">
              <input id="member-name" value={memberName} onChange={(event) => setMemberName(event.target.value)} />
            </Field>
            <Field label="Роль в команде" htmlFor="member-position">
              <input id="member-position" value={memberPosition} onChange={(event) => setMemberPosition(event.target.value)} />
            </Field>
            <Field label="Имя пользователя платформы" htmlFor="member-username">
              <input id="member-username" value={memberUsername} onChange={(event) => setMemberUsername(event.target.value)} placeholder="необязательно" />
            </Field>
          </div>
          <button type="button" className="btn btn--sm btn--light" onClick={addMember} disabled={busy || !memberName.trim()}>Добавить редактора</button>
        </section>
      )}

      <section className="panel panel--ink form-section">
        <div className="eyebrow" style={{ color: "#adb2c0" }}>06 / Публикация</div>
        <h2 className="panel__title">Статус профиля</h2>
        <p style={{ color: "#c7c9d0", marginBottom: 20 }}>
          Черновик виден только вам. Опубликованный профиль появляется в каталоге и получает страницу с комментариями.
        </p>
        <div className="field" style={{ maxWidth: 320 }}>
          <label htmlFor="profile-status">Статус</label>
          <select id="profile-status" value={status} onChange={(event) => setStatus(event.target.value as Status)} data-testid="profile-status">
            <option value="draft">Черновик</option>
            <option value="public">Опубликован</option>
            <option value="hidden">Скрыт</option>
          </select>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 18 }}>
          <button type="submit" className="btn btn--light" disabled={!ready || busy} data-testid="profile-save">Сохранить</button>
          <button type="button" className="btn btn--accent" disabled={!ready || busy} onClick={() => save("public")} data-testid="profile-publish">Опубликовать профиль</button>
        </div>
      </section>
    </form>
  );
}
