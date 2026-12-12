"use client";

import { useEffect, useState } from "react";
import { FileUp, Image as ImageIcon, Loader2, Music, Video, Box, FileText } from "lucide-react";
import type { MediaAsset } from "@/types";

type Preset = { id: string; label: string; kind: string; path: string; url: string };
type Props = {
  value: string[];
  onChange: (ids: string[]) => void;
  kind: "avatar" | "cover" | "gallery";
  multiple?: boolean;
  label?: string;
};

const uploadKinds = {
  avatar: ["image"],
  cover: ["image"],
  gallery: ["image", "audio", "video", "model", "file"],
} as const;

function kindIcon(asset: MediaAsset) {
  if (asset.kind === "audio") return <Music size={18} aria-hidden="true" />;
  if (asset.kind === "video") return <Video size={18} aria-hidden="true" />;
  if (asset.kind === "model") return <Box size={18} aria-hidden="true" />;
  if (asset.kind === "file") return <FileText size={18} aria-hidden="true" />;
  return <ImageIcon size={18} aria-hidden="true" />;
}

export function AssetPicker({ value, onChange, kind, multiple = false, label = "Материал" }: Props) {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [tab, setTab] = useState<"presets" | "library" | "upload">("presets");
  const [uploadKind, setUploadKind] = useState<string>(uploadKinds[kind][0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/media").then((response) => response.json()).catch(() => ({ assets: [] })),
      fetch(`/api/presets?kind=${kind === "avatar" ? "avatar" : "cover"}`).then((response) => response.json()).catch(() => ({ presets: [] })),
    ]).then(([media, presetData]) => {
      if (!active) return;
      const imageAssets = (media.assets as MediaAsset[]).filter((asset) =>
        kind === "gallery" ? true : asset.kind === "image");
      setAssets(imageAssets);
      setPresets(presetData.presets as Preset[]);
    });
    return () => { active = false; };
  }, [kind]);

  function select(id: string) {
    if (multiple) {
      onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
      return;
    }
    onChange(value[0] === id ? [] : [id]);
  }

  async function claimPreset(preset: Preset) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/presets/claim", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ presetId: preset.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Не удалось добавить шаблон");
      const asset = data.asset as MediaAsset;
      setAssets((current) => [asset, ...current]);
      select(asset.id);
      setTab("library");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError("");
    const form = new FormData();
    form.set("file", file);
    form.set("kind", uploadKind);
    try {
      const response = await fetch("/api/upload", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Ошибка загрузки");
      const asset = data.asset as MediaAsset;
      setAssets((current) => [asset, ...current]);
      select(asset.id);
      setTab("library");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Ошибка загрузки");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  const accept: Record<string, string> = {
    image: "image/png,image/jpeg,image/webp,image/gif",
    audio: "audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/flac",
    video: "video/mp4,video/webm,video/quicktime",
    model: ".glb,model/gltf-binary",
    file: ".pdf,.zip,.txt,.json",
  };

  return (
    <div className="asset-picker-field" data-testid={kind === "avatar" ? "avatar-picker" : kind === "cover" ? "cover-picker" : "gallery-picker"}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>{label}</span>
        <span className="eyebrow">Выбрано: {value.length}</span>
      </div>
      <div className="chip-row" style={{ paddingBlock: 10 }}>
        <button type="button" className="chip" data-active={tab === "presets"} onClick={() => setTab("presets")}>Библиотека платформы</button>
        <button type="button" className="chip" data-active={tab === "library"} onClick={() => setTab("library")}>Мои файлы</button>
        <button type="button" className="chip" data-active={tab === "upload"} onClick={() => setTab("upload")}>Загрузить</button>
      </div>

      {busy && <div className="notice"><Loader2 size={16} className="spin" aria-hidden="true" /> Загрузка…</div>}
      {error && <div className="notice notice--error" role="alert">{error}</div>}

      {tab === "presets" && (
        <div className="asset-picker">
          {presets.map((preset) => (
            <button type="button" key={preset.id} className="asset-picker__item" onClick={() => claimPreset(preset)} disabled={busy}
              title={`Выбрать шаблон «${preset.label}»`} data-testid={preset.id}>
              <img src={preset.url} alt={preset.label} />
              <span>{preset.label}</span>
            </button>
          ))}
        </div>
      )}

      {tab === "library" && (
        assets.length ? (
          <div className="asset-picker">
            {assets.map((asset) => (
              <button type="button" key={asset.id} className="asset-picker__item" data-selected={value.includes(asset.id)}
                onClick={() => select(asset.id)} aria-pressed={value.includes(asset.id)} title={asset.original_name}>
                {asset.kind === "image" ? <img src={`/api/media/${asset.id}`} alt={asset.original_name} /> : (
                  <span className="asset-picker__icon">{kindIcon(asset)}</span>
                )}
                <span>{asset.original_name}</span>
              </button>
            ))}
          </div>
        ) : <div className="empty">В вашей библиотеке пока нет файлов. Загрузите их или выберите шаблон.</div>
      )}

      {tab === "upload" && (
        <div className="panel">
          {kind === "gallery" && (
            <div className="field">
              <label htmlFor={`upload-kind-${kind}`}>Тип материала</label>
              <select id={`upload-kind-${kind}`} value={uploadKind} onChange={(event) => setUploadKind(event.target.value)}>
                {uploadKinds.gallery.map((item) => <option key={item} value={item}>{{
                  image: "Изображение", audio: "Аудио", video: "Видео", model: "3D-модель", file: "Документ",
                }[item]}</option>)}
              </select>
            </div>
          )}
          <label className="btn btn--light" style={{ cursor: "pointer" }}>
            <FileUp size={16} aria-hidden="true" /> Выбрать файл
            <input type="file" hidden accept={accept[uploadKind]} onChange={upload} disabled={busy} data-testid={`upload-${kind}`} />
          </label>
          <p className="field__hint" style={{ marginTop: 12 }}>Проверяется тип файла и его содержимое. Лимит задаётся переменной MAX_UPLOAD_MB.</p>
        </div>
      )}

      {value.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
          {value.map((id) => {
            const asset = assets.find((item) => item.id === id);
            return (
              <button type="button" key={id} className="tag" onClick={() => select(id)} title="Убрать выбор">
                {asset?.original_name ?? id.slice(0, 8)} ✕
              </button>
            );
          })}
        </div>
      )}
      <input type="hidden" value={value.join(",")} data-testid={`${kind}-selection`} />
    </div>
  );
}
