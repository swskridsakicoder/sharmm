import Link from "next/link";
import { ArrowUpRight, MessageSquare, FolderOpen } from "lucide-react";
import { AssetImage } from "@/components/ui/asset-image";
import { FavoriteButton } from "@/components/ui/favorite-button";
import { cn, formatCount } from "@/lib/utils";
import type { ProfileCard as ProfileCardType } from "@/types";

type Props = {
  profile: ProfileCardType;
  variant?: "standard" | "wide" | "masonry" | "compact";
  favorite?: boolean;
  signedIn?: boolean;
};

export function ProfileCard({ profile, variant = "standard", favorite = false, signedIn = false }: Props) {
  const href = `/${profile.type_slug}/${profile.slug}`;
  const specialty = profile.details.specialization || profile.details.genre || "";
  return (
    <article className={cn("profile-card", variant !== "standard" && `profile-card--${variant}`)} data-testid="profile-card">
      <Link href={href} className="profile-card__media" tabIndex={-1} aria-hidden="true">
        <AssetImage assetId={profile.cover_asset_id} alt="" fallback={profile.name} />
      </Link>

      <div className="profile-card__fav">
        <FavoriteButton profileId={profile.id} initialFavorite={favorite} signedIn={signedIn} compact />
      </div>
      <Link href={href} className="profile-card__body" data-testid="profile-card-link">
        <div className="profile-card__top">
          <AssetImage assetId={profile.avatar_asset_id} alt={`Аватар ${profile.name}`} className="profile-card__avatar" fallback={profile.name} />
          <div>
            <span className="eyebrow">{profile.type_name}{profile.category_name ? ` / ${profile.category_name}` : ""}</span>
            <h3 className="profile-card__name">{profile.name}</h3>
            {specialty && <span className="profile-card__specialty">{specialty}</span>}
          </div>
        </div>
        <p className="profile-card__text">{profile.tagline || profile.description}</p>
        <div className="profile-card__meta">
          <span style={{ display: "inline-flex", gap: 5, alignItems: "center" }}><FolderOpen size={13} aria-hidden="true" />{profile.project_count}</span>
          <span style={{ display: "inline-flex", gap: 5, alignItems: "center" }}><MessageSquare size={13} aria-hidden="true" />{formatCount(profile.comment_count)}</span>
          <span style={{ marginLeft: "auto", display: "inline-flex", gap: 4, alignItems: "center" }}>Открыть <ArrowUpRight size={13} aria-hidden="true" /></span>
        </div>
      </Link>
    </article>
  );
}
