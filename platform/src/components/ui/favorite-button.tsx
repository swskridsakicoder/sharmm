"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  profileId, initialFavorite, signedIn, compact = false,
}: { profileId: string; initialFavorite: boolean; signedIn: boolean; compact?: boolean }) {
  const [favorite, setFavorite] = useState(initialFavorite);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => setReady(true), []);

  async function toggle(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!ready || busy) return;
    if (!signedIn) {
      window.location.href = "/login?next=" + encodeURIComponent(window.location.pathname);
      return;
    }
    setBusy(true);
    const response = await fetch("/api/favorites", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ profileId }),
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok) setFavorite(Boolean(data.favorite));
    setBusy(false);
  }

  return (
    <button
      type="button"
      className={cn("btn btn--light", compact ? "btn--sm btn--icon" : "btn--sm", favorite && "btn--accent")}
      onClick={toggle}
      disabled={!ready || busy}
      aria-pressed={favorite}
      aria-label={favorite ? "Убрать из избранного" : "В избранное"}
      data-testid={`favorite-${profileId}`}
    >
      <Heart size={16} fill={favorite ? "currentColor" : "none"} aria-hidden="true" />
      {!compact && (favorite ? "В избранном" : "В избранное")}
    </button>
  );
}
