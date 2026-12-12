import { cn } from "@/lib/utils";

type Props = {
  assetId: string | null | undefined;
  alt: string;
  className?: string;
  fallback?: string;
};

export function AssetImage({ assetId, alt, className, fallback }: Props) {
  if (!assetId) {
    return (
      <div className={cn("asset-placeholder", className)} role="img" aria-label={alt}>
        <span>{fallback ?? alt.slice(0, 2).toUpperCase()}</span>
      </div>
    );
  }
  return <img src={`/api/media/${assetId}`} alt={alt} className={className} loading="lazy" decoding="async" />;
}
