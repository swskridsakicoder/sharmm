import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'wouter';
import { ArrowRight, Music2, Play } from 'lucide-react';

import { storageUrl } from '@/lib/format';
import { cn } from '@/lib/utils';

import { Reveal, cssVars } from './motion';

export function useDocumentTitle(title?: string) {
  useEffect(() => {
    if (title) document.title = title;
  }, [title]);
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Что-то пошло не так. Попробуйте ещё раз.';
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Загрузка"
      className={cn(
        'inline-block h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-primary',
        className,
      )}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'skeleton-shimmer rounded-sm',
        className,
      )}
    />
  );
}

interface CoverProps {
  src?: string | null;
  alt: string;
  className?: string;
  iconSize?: number;
}

export function Cover({ src, alt, className, iconSize = 22 }: CoverProps) {
  const [failed, setFailed] = useState(false);
  const resolved = storageUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!resolved || failed) {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-[#24262a] text-muted-foreground',
          className,
        )}
        aria-label={alt}
        role="img"
      >
        <Music2 size={iconSize} strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn('cover-image', className)}
    />
  );
}

interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
}: SectionHeaderProps) {
  return (
    <Reveal className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2 className="mt-2 text-2xl font-semibold sm:text-[28px]">{title}</h2>
        {description ? (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </Reveal>
  );
}

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  children?: ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  children,
}: EmptyStateProps) {
  return (
    <Reveal className="panel flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-border text-muted-foreground">
        <Music2 size={18} strokeWidth={1.5} />
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      {description ? (
        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
      {actionLabel && actionHref ? (
        <Link href={actionHref} className="secondary-button mt-2">
          {actionLabel}
          <ArrowRight size={14} />
        </Link>
      ) : null}
      {children}
    </Reveal>
  );
}

export function ErrorState({
  title,
  level = 2,
  message,
  onRetry,
}: {
  title?: string;
  level?: 1 | 2;
  message: string;
  onRetry?: () => void;
}) {
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <div className="panel reveal flex flex-col items-start gap-3 px-6 py-10" role="alert">
      {title ? (
        <Heading className="text-lg font-semibold tracking-tight">{title}</Heading>
      ) : null}
      <p className="text-sm leading-relaxed text-muted-foreground">{message}</p>
      {onRetry ? (
        <button type="button" className="secondary-button" onClick={onRetry}>
          Повторить
        </button>
      ) : null}
    </div>
  );
}

interface StatProps {
  label: string;
  value: string | number;
  hint?: string;
}

export function Stat({ label, value, hint }: StatProps) {
  return (
    <div className="panel hover-lift px-4 py-4">
      <p className="eyebrow">{label}</p>
      <p className="mt-2 font-display text-2xl font-semibold tracking-tight">
        {value}
      </p>
      {hint ? (
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function PlayAllButton({
  disabled,
  onClick,
  label = 'Слушать',
}: {
  disabled?: boolean;
  onClick: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      className="primary-button"
      onClick={onClick}
      disabled={disabled}
    >
      <Play size={14} fill="currentColor" />
      {label}
    </button>
  );
}

export function PageSection({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  /** Delay in milliseconds before the section fades in. */
  delay?: number;
}) {
  return (
    <section
      className={cn('reveal', className)}
      style={cssVars({ '--reveal-delay': `${delay}ms` })}
    >
      {children}
    </section>
  );
}
