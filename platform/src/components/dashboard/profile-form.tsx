"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AssetPicker } from "./asset-picker";
import { slugify } from "@/lib/utils";
import type { ProfileCard, ProfileCategory, ProfileMember, ProfileStatus, ProfileType } from "@/types";

type Pair = { label: string; url: string };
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
  const [socials, setSocials] = useState<Pair[]>(profile?.socials?.length ? profile.socials : [{ label: "", url: "" }]);
  const [links, setLinks] = useState<Pair[]>(profile?.links?.length ? profile.links : [{ label: "", url: "" }]);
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

  function updatePair(list: Pair[], setList: (value: Pair[]) => void, index: number, key: keyof Pair, value: string) {
    setList(list.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item));
  }

  function cleanPairs(list: Pair[]) {
    return list.filter((item) => item.label.trim() && item.url.trim());
  }

  async function save(forcedStatus?: Status) {
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    const finalStatus = forcedStatus ?? status;
    const cleanSlug = slugify(slug || name || "profile");
    const payload = {
      typeId,
      categoryId: categoryId || null,
      slug: cleanSlug,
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
      socials: cleanPairs(socials),
      links: cleanPairs(links),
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
      {error && <div className="notice notice--error" role="alert" data-testid="profile-error">{error}</div>}
      {message && <div className="notice notice--success" role="status">{message}</div>}

      <section className="panel form-section">
        <div className="form-section__head">
          <div>
            <div className="eyebrow">01 / Основа</div>
            <h2 className="panel__title">О профиле</h2>
            <p style={{ color: "var(--muted)", fontSize: 14 }}>Тип задаёт структуру публичной страницы. Визуальные настройки доступны только для аватарки и обложки.</p>
          </div>
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="profile-type">Тип профиля</label>
            <select id="profile-type" value={typeId} onChange={(event) => changeType(event.target.value)} data-testid="profile-type" required>
              {types.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="profile-category">Категория</label>
            <select id="profile-category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)} data-testid="profile-category">
              <option value="">Без категории</option>
              {availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            <span className="field__hint">Список категорий зависит от типа профиля.</span>
          </div>
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="profile-name">Название или имя</label>
            <input id="profile-name" value={name} onChange={(event) => { setName(event.target.value); if (!slug) setSlug(slugify(event.target.value)); }}
              required maxLength={100} data-testid="profile-name" />
          </div>
          <div className="field">
            <label htmlFor="profile-slug">Адрес профиля</label>
            <input id="profile-slug" value={slug} onChange={(event) => setSlug(slugify(event.target.value))}
              readOnly={isEditing} aria-readonly={isEditing}
              style={isEditing ? { opacity: 0.65, cursor: "not-allowed" } : undefined}
              required pattern="[a-z0-9][a-z0-9-]{1,48}" data-testid="profile-slug" />
            <span className="field__hint">
              {isEditing
                ? "Адрес фиксируется при создании профиля и не меняется."
                : `/${selectedType?.slug ?? "type"}/${slug || "ваш-адрес"}`}
            </span>
          </div>
        </div>
        <div className="field">
          <label htmlFor="profile-tagline">Краткое описание</label>
          <input id="profile-tagline" value={tagline} onChange={(event) => setTagline(event.target.value)} maxLength={180} data-testid="profile-tagline" />
        </div>
        <div className="field">
          <label htmlFor="profile-description">Полное описание</label>
          <textarea id="profile-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={8000} data-testid="profile-description" />
        </div>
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
            <div className="field">
              <label htmlFor="profile-genre">Музыкальное направление</label>
              <input id="profile-genre" value={genre} onChange={(event) => setGenre(event.target.value)} maxLength={120} />
            </div>
          ) : (
            <div className="field">
              <label htmlFor="profile-specialization">Специализация</label>
              <input id="profile-specialization" value={specialization} onChange={(event) => setSpecialization(event.target.value)} maxLength={180} />
            </div>
          )}
        </div>
        {(layout === "3d" || layout === "developer" || layout === "visual" || layout === "creative") && (
          <div className="field">
            <label htmlFor="profile-tools">Инструменты</label>
            <input id="profile-tools" value={tools} onChange={(event) => setTools(event.target.value)} placeholder="Blender, Cinema 4D, Substance" />
            <span className="field__hint">Перечислите через запятую.</span>
          </div>
        )}
        {(layout === "company" || layout === "creative") && (
          <>
            <div className="field">
              <label htmlFor="profile-services">Услуги и направления</label>
              <input id="profile-services" value={services} onChange={(event) => setServices(event.target.value)} placeholder="Брендинг, предметный дизайн" />
            </div>
            <div className="field">
              <label htmlFor="profile-clients">Клиенты и партнёры</label>
              <input id="profile-clients" value={clients} onChange={(event) => setClients(event.target.value)} />
              <span className="field__hint">Указывайте только информацию, которую можно публиковать.</span>
            </div>
          </>
        )}
      </section>

      <section className="panel form-section">
        <div className="eyebrow">04 / Связь</div>
        <h2 className="panel__title">Контакты и ссылки</h2>
        <div className="form-grid">
          <div className="field"><label htmlFor="profile-email">Email</label><input id="profile-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></div>
          <div className="field"><label htmlFor="profile-phone">Телефон</label><input id="profile-phone" value={phone} onChange={(event) => setPhone(event.target.value)} /></div>
          <div className="field"><label htmlFor="profile-city">Город</label><input id="profile-city" value={city} onChange={(event) => setCity(event.target.value)} /></div>
        </div>
        {[
          { title: "Социальные сети", items: socials, set: setSocials, key: "socials" },
          { title: "Внешние ссылки", items: links, set: setLinks, key: "links" },
        ].map((group) => (
          <div key={group.key} style={{ marginTop: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: 14 }}>{group.title}</strong>
              <button type="button" className="btn btn--sm btn--ghost" onClick={() => group.set([...group.items, { label: "", url: "" }])}>
                <Plus size={14} aria-hidden="true" /> Добавить
              </button>
            </div>
            {group.items.map((item, index) => (
              <div className="pair-row" key={index}>
                <input aria-label={`${group.title}: название ${index + 1}`} placeholder="Название" value={item.label}
                  onChange={(event) => updatePair(group.items, group.set, index, "label", event.target.value)} />
                <input aria-label={`${group.title}: ссылка ${index + 1}`} placeholder="https://…" value={item.url}
                  onChange={(event) => updatePair(group.items, group.set, index, "url", event.target.value)} />
                <button type="button" className="btn btn--sm btn--icon btn--ghost" aria-label="Удалить ссылку"
                  onClick={() => group.set(group.items.filter((_, itemIndex) => itemIndex !== index))}>
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        ))}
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
            <div className="field"><label htmlFor="member-name">Имя участника</label><input id="member-name" value={memberName} onChange={(event) => setMemberName(event.target.value)} /></div>
            <div className="field"><label htmlFor="member-position">Роль в команде</label><input id="member-position" value={memberPosition} onChange={(event) => setMemberPosition(event.target.value)} /></div>
            <div className="field"><label htmlFor="member-username">Имя пользователя платформы</label><input id="member-username" value={memberUsername} onChange={(event) => setMemberUsername(event.target.value)} placeholder="необязательно" /></div>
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
