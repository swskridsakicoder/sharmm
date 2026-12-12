"use client";

import { useEffect, useState } from "react";
import { AssetPicker } from "./asset-picker";
import { Field, FormNotice, LinkRows, type LinkPair } from "./form-kit";
import type { Project } from "@/types";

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
  const [links, setLinks] = useState<LinkPair[]>(project?.external_links?.length ? project.external_links : [{ label: "", url: "" }]);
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
    }
    const data = await response.json();
    setError(data.error ?? "Не удалось удалить проект");
    setBusy(false);
  }

  return (
    <form className="project-form" onSubmit={(event) => { event.preventDefault(); void save(); }} data-testid="project-form">
      <FormNotice error={error} message={message} />
      <div className="form-grid">
        <Field label="Название проекта" htmlFor="project-title">
          <input id="project-title" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={140} data-testid="project-title" />
        </Field>
        <Field label="Тип материала" htmlFor="project-kind">
          <select id="project-kind" value={kind} onChange={(event) => setKind(event.target.value as Project["kind"])} data-testid="project-kind">
            <option value="image">Изображения и галерея</option>
            <option value="audio">Музыка и аудио</option>
            <option value="3d">3D и рендеры</option>
            <option value="video">Видео</option>
            <option value="case">Кейс и описание</option>
          </select>
        </Field>
        <Field label="Категория" htmlFor="project-category">
          <select id="project-category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            <option value="">Без категории</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </Field>
        <Field label="Видимость" htmlFor="project-visibility">
          <select id="project-visibility" value={visibility} onChange={(event) => setVisibility(event.target.value as "public" | "hidden")}>
            <option value="public">Показывать в профиле</option>
            <option value="hidden">Скрыть</option>
          </select>
        </Field>
      </div>
      <Field label="Краткое описание" htmlFor="project-description">
        <textarea id="project-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} style={{ minHeight: 90 }} />
      </Field>
      <Field label="Описание работы" htmlFor="project-body">
        <textarea id="project-body" value={body} onChange={(event) => setBody(event.target.value)} maxLength={12000} />
      </Field>
      <Field label="Результат" htmlFor="project-result">
        <textarea id="project-result" value={result} onChange={(event) => setResult(event.target.value)} maxLength={4000} style={{ minHeight: 90 }} />
      </Field>

      {kind === "audio" && (
        <div className="form-grid">
          <Field label="Исполнитель" htmlFor="project-artist">
            <input id="project-artist" value={artist} onChange={(event) => setArtist(event.target.value)} />
          </Field>
          <Field label="Альбом" htmlFor="project-album">
            <input id="project-album" value={album} onChange={(event) => setAlbum(event.target.value)} />
          </Field>
          <Field label="Длительность" htmlFor="project-duration">
            <input id="project-duration" value={duration} onChange={(event) => setDuration(event.target.value)} placeholder="3:42" />
          </Field>
        </div>
      )}
      {kind === "3d" && (
        <Field label="Инструменты" htmlFor="project-software">
          <input id="project-software" value={software} onChange={(event) => setSoftware(event.target.value)} placeholder="Blender, Substance 3D" />
        </Field>
      )}

      <AssetPicker value={cover} onChange={setCover} kind="cover" label="Обложка проекта" />
      <div style={{ marginTop: 20 }}>
        <AssetPicker value={media} onChange={setMedia} kind="gallery" multiple label="Галерея и материалы" />
      </div>

      <LinkRows title="Внешние ссылки" items={links} onChange={setLinks} />

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 24 }}>
        <button type="submit" className="btn" disabled={!ready || busy} data-testid="project-save">Сохранить проект</button>
        {project && <button type="button" className="btn btn--danger" disabled={!ready || busy} onClick={remove} data-testid="project-delete">Удалить проект</button>}
      </div>
    </form>
  );
}
