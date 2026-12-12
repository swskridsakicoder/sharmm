"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AssetPicker } from "./asset-picker";
import type { Project } from "@/types";

type Pair = { label: string; url: string };

export function ProjectForm({
  profileId, project, categories,
}: {
  profileId: string;
  project?: Project;
  categories: { id: string; name: string }[];
}) {
  const [ready, setReady] = useState(false);
  const [title, setTitle] = useState(project?.title ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [kind, setKind] = useState<Project["kind"]>(project?.kind ?? "image");
  const [categoryId, setCategoryId] = useState(project?.category_id ?? "");
  const [body, setBody] = useState(project?.body ?? "");
  const [result, setResult] = useState(project?.result ?? "");
  const [visibility, setVisibility] = useState<"public" | "hidden">(project?.visibility ?? "public");
  const [cover, setCover] = useState<string[]>(project?.cover_asset_id ? [project.cover_asset_id] : []);
  const [media, setMedia] = useState<string[]>(project?.media?.map((item) => item.asset_id) ?? []);
  const [links, setLinks] = useState<Pair[]>(project?.external_links?.length ? project.external_links : [{ label: "", url: "" }]);
  const [artist, setArtist] = useState(String(project?.metadata.artist ?? ""));
  const [album, setAlbum] = useState(String(project?.metadata.album ?? ""));
  const [duration, setDuration] = useState(String(project?.metadata.duration ?? ""));
  const [software, setSoftware] = useState(String(project?.metadata.software ?? ""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => setReady(true), []);

  async function save() {
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    const metadata: Record<string, string> = {};
    if (kind === "audio") {
      if (artist) metadata.artist = artist;
      if (album) metadata.album = album;
      if (duration) metadata.duration = duration;
    }
    if (kind === "3d" && software) metadata.software = software;
    const payload = {
      profileId,
      title,
      description,
      kind,
      categoryId: categoryId || null,
      body,
      result,
      visibility,
      coverAssetId: cover[0] ?? null,
      mediaIds: media,
      externalLinks: links.filter((item) => item.label.trim() && item.url.trim()),
      metadata,
    };
    try {
      const response = await fetch("/api/projects", {
        method: project ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(project ? { ...payload, id: project.id } : payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Не удалось сохранить проект");
      setMessage("Проект сохранён.");
      const id = (data.id as string | undefined) ?? project?.id;
      window.location.assign(`/dashboard/profiles/${profileId}/projects/${id}?${project ? "saved" : "created"}=1`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!ready || busy || !project || !window.confirm("Удалить проект и его материалы из проекта?")) return;
    setBusy(true);
    const response = await fetch(`/api/projects?id=${project.id}`, { method: "DELETE" });
    if (response.ok) {
      window.location.assign("/dashboard");
      return;
    } else {
      const data = await response.json();
      setError(data.error ?? "Не удалось удалить проект");
      setBusy(false);
    }
  }

  return (
    <form className="project-form" onSubmit={(event) => { event.preventDefault(); void save(); }} data-testid="project-form">
      {error && <div className="notice notice--error" role="alert">{error}</div>}
      {message && <div className="notice notice--success" role="status">{message}</div>}
      <div className="form-grid">
        <div className="field">
          <label htmlFor="project-title">Название проекта</label>
          <input id="project-title" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={140} data-testid="project-title" />
        </div>
        <div className="field">
          <label htmlFor="project-kind">Тип материала</label>
          <select id="project-kind" value={kind} onChange={(event) => setKind(event.target.value as Project["kind"])} data-testid="project-kind">
            <option value="image">Изображения и галерея</option>
            <option value="audio">Музыка и аудио</option>
            <option value="3d">3D и рендеры</option>
            <option value="video">Видео</option>
            <option value="case">Кейс и описание</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="project-category">Категория</label>
          <select id="project-category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            <option value="">Без категории</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="project-visibility">Видимость</label>
          <select id="project-visibility" value={visibility} onChange={(event) => setVisibility(event.target.value as "public" | "hidden")}>
            <option value="public">Показывать в профиле</option>
            <option value="hidden">Скрыть</option>
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="project-description">Краткое описание</label>
        <textarea id="project-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} style={{ minHeight: 90 }} />
      </div>
      <div className="field">
        <label htmlFor="project-body">Описание работы</label>
        <textarea id="project-body" value={body} onChange={(event) => setBody(event.target.value)} maxLength={12000} />
      </div>
      <div className="field">
        <label htmlFor="project-result">Результат</label>
        <textarea id="project-result" value={result} onChange={(event) => setResult(event.target.value)} maxLength={4000} style={{ minHeight: 90 }} />
      </div>

      {kind === "audio" && (
        <div className="form-grid">
          <div className="field"><label htmlFor="project-artist">Исполнитель</label><input id="project-artist" value={artist} onChange={(event) => setArtist(event.target.value)} /></div>
          <div className="field"><label htmlFor="project-album">Альбом</label><input id="project-album" value={album} onChange={(event) => setAlbum(event.target.value)} /></div>
          <div className="field"><label htmlFor="project-duration">Длительность</label><input id="project-duration" value={duration} onChange={(event) => setDuration(event.target.value)} placeholder="3:42" /></div>
        </div>
      )}
      {kind === "3d" && (
        <div className="field">
          <label htmlFor="project-software">Инструменты</label>
          <input id="project-software" value={software} onChange={(event) => setSoftware(event.target.value)} placeholder="Blender, Substance 3D" />
        </div>
      )}

      <AssetPicker value={cover} onChange={setCover} kind="cover" label="Обложка проекта" />
      <div style={{ marginTop: 20 }}>
        <AssetPicker value={media} onChange={setMedia} kind="gallery" multiple label="Галерея и материалы" />
      </div>

      <div style={{ marginTop: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong style={{ fontSize: 14 }}>Внешние ссылки</strong>
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => setLinks([...links, { label: "", url: "" }])}>
            <Plus size={14} aria-hidden="true" /> Добавить
          </button>
        </div>
        {links.map((item, index) => (
          <div className="pair-row" key={index}>
            <input aria-label={`Ссылка ${index + 1}: название`} placeholder="Название" value={item.label}
              onChange={(event) => setLinks(links.map((pair, pairIndex) => pairIndex === index ? { ...pair, label: event.target.value } : pair))} />
            <input aria-label={`Ссылка ${index + 1}: адрес`} placeholder="https://…" value={item.url}
              onChange={(event) => setLinks(links.map((pair, pairIndex) => pairIndex === index ? { ...pair, url: event.target.value } : pair))} />
            <button type="button" className="btn btn--sm btn--icon btn--ghost" aria-label="Удалить ссылку"
              onClick={() => setLinks(links.filter((_, pairIndex) => pairIndex !== index))}>
              <Trash2 size={14} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 24 }}>
        <button type="submit" className="btn" disabled={!ready || busy} data-testid="project-save">Сохранить проект</button>
        {project && <button type="button" className="btn btn--danger" disabled={!ready || busy} onClick={remove} data-testid="project-delete">Удалить проект</button>}
      </div>
    </form>
  );
}
