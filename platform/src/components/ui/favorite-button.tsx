"use client";
import { useState } from "react";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";

export function FavoriteButton({ profileId, initialFavorite, signedIn, compact = false }: { profileId: string; initialFavorite: boolean; signedIn: boolean; compact?: boolean }) {
  const [fav, setFav] = useState(initialFavorite);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function toggle() {
    if (!signedIn) { router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`); return; }
    setBusy(true);
    const res = await fetch("/api/favorites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ profileId }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) setFav(Boolean(data.favorite));
  }
  return (
    <button type="button" className={`fav-btn${compact ? " fav-btn--compact" : ""}${fav ? " is-active" : ""}`} aria-pressed={fav} aria-label={fav ? "Убрать из избранного" : "В избранное"} onClick={toggle} disabled={busy}>
      <Heart size={compact ? 16 : 18} fill={fav ? "currentColor" : "none"} aria-hidden="true" />
      {!compact && <span>{fav ? "В избранном" : "В избранное"}</span>}
    </button>
  );
}