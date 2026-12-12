"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileUp, Trash2 } from "lucide-react";
import { formatBytes, formatDate } from "@/lib/utils";
import type { MediaAsset } from "@/types";

const kinds = [
  ["image", "Изображение", "image/png,image/jpeg,image/webp,image/gif"],
  ["audio", "Аудио", "audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/flac"],
  ["video", "Видео", "video/mp4,video/webm,video/quicktime"],
  ["model", "3D-модель", ".glb,model/gltf-binary"],
  ["file", "Документ", ".pdf,.zip,.txt,.json"],
] as const;

export function MediaLibrary({ initialAssets }: { initialAssets: MediaAsset[] }) {
  const router = useRouter();
  const [assets, setAssets] = useState(initialAssets);
  const [kind, setKind] = useState<string>("image");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError("");
    const form = new FormData();
    form.set("file", file);
    form.set("kind", kind);
    const response = await fetch("/api/upload", { method: "POST", body: form });
    const data = await response.json();
    if (response.ok) setAssets((current) => [data.asset as MediaAsset, ...current]);
    else setError(data.error ?? "Ошибка загрузки");
    setBusy(false);
    event.target.value = "";
    router.refresh();
  }

  async function remove(asset: MediaAsset) {
    if (!window.confirm(`Удалить файл «${asset.original_name}»?`)) return;
    const response = await fetch(`/api/media?id=${asset.id}`, { method: "DELETE" });
    if (response.ok) setAssets((current) => current.filter((item) => item.id !== asset.id));
    else setError("Не удалось удалить файл");
    router.refresh();
  }

  return (
    <>
      <div className="panel" style={{ marginBottom: 24 }}>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="library-kind">Тип загрузки</label>
            <select id="library-kind" value={kind} onChange={(event) => setKind(event.target.value)}>
              {kinds.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        </div>
        <label className="btn btn--light" style={{ cursor: "pointer" }}>
          <FileUp size={16} aria-hidden="true" /> Загрузить файл
          <input type="file" hidden accept={kinds.find(([value]) => value === kind)?.[2]} onChange={upload} disabled={busy} data-testid="material-upload" />
        </label>
        {busy && <span className="eyebrow" style={{ marginLeft: 12 }}>Загрузка…</span>}
        {error && <div className="notice notice--error" role="alert" style={{ marginTop: 14 }}>{error}</div>}
      </div>

      <div className="material-list" data-testid="material-list">
        {assets.map((asset) => (
          <article className="material-row" key={asset.id} data-testid="material-item">
            <div className="material-row__preview">
              {asset.kind === "image" ? <img src={`/api/media/${asset.id}`} alt="" /> : <span className="eyebrow">{asset.kind.toUpperCase()}</span>}
            </div>
            <div style={{ minWidth: 0 }}>
              <strong style={{ overflowWrap: "anywhere" }}>{asset.original_name}</strong>
              <div className="eyebrow" style={{ marginTop: 4 }}>
                {formatBytes(asset.size)} · {formatDate(asset.created_at)}{asset.width ? ` · ${asset.width}×${asset.height}` : ""}
              </div>
            </div>
            <button type="button" className="btn btn--sm btn--danger" onClick={() => remove(asset)} data-testid={`material-delete-${asset.id}`}>
              <Trash2 size={14} aria-hidden="true" /> Удалить
            </button>
          </article>
        ))}
        {!assets.length && <div className="empty">Библиотека пуста. Загрузите изображения, аудио, видео или документы.</div>}
      </div>
    </>
  );
}
