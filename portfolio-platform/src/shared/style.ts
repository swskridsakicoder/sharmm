import type { CSSProperties } from 'react';
import type { Device, Section, SectionStyle, Theme } from './types';

const SHADOWS: Record<string, string> = {
  none: 'none',
  sm: '0 8px 24px rgba(0,0,0,.18)',
  md: '0 20px 60px rgba(0,0,0,.28)',
  lg: '0 40px 120px rgba(0,0,0,.42)',
  glow: '0 0 0 1px rgba(255,255,255,.08), 0 24px 80px rgba(124,92,255,.28)',
};

export function resolveStyle(
  section: Section,
  device: Device,
  theme: Theme,
): CSSProperties {
  const merged: SectionStyle = {
    ...section.style,
    ...(section.responsive[device] ?? {}),
  };

  const css: Record<string, string | number> = {
    color: merged.color ?? theme.text,
    fontFamily: merged.fontFamily ?? theme.fontBody,
    textAlign: merged.textAlign ?? 'left',
    padding: `${merged.paddingY ?? 72}px ${merged.paddingX ?? 24}px`,
    marginTop: merged.marginTop ?? 0,
    marginBottom: merged.marginBottom ?? 0,
    minHeight: merged.minHeight ?? 0,
    borderRadius: merged.radius ?? theme.radius,
    borderWidth: merged.borderWidth ?? 0,
    borderStyle: merged.borderWidth ? 'solid' : 'none',
    borderColor: merged.borderColor ?? 'rgba(255,255,255,.12)',
    boxShadow: SHADOWS[merged.shadow ?? 'none'] ?? 'none',
    opacity: merged.opacity ?? 1,
    gap: `${merged.gap ?? 20}px`,
  };

  if (merged.fontSize !== undefined) css.fontSize = `${merged.fontSize}px`;
  if (merged.fontWeight !== undefined) css.fontWeight = merged.fontWeight;
  if (merged.lineHeight !== undefined) css.lineHeight = merged.lineHeight;
  if (merged.letterSpacing !== undefined) css.letterSpacing = `${merged.letterSpacing}px`;
  if (merged.maxWidth !== undefined) css.maxWidth = `${merged.maxWidth}px`;

  const background = merged.background ?? 'transparent';
  if (/^linear-gradient|^radial-gradient|^conic-gradient/i.test(background)) {
    css.backgroundImage = background;
  } else {
    css.backgroundColor = background;
  }
  if (merged.backgroundImage) {
    css.backgroundImage = `linear-gradient(180deg, rgba(0,0,0,.12), rgba(0,0,0,.55)), url("${merged.backgroundImage}")`;
    css.backgroundSize = 'cover';
    css.backgroundPosition = 'center';
  }

  if (device === 'mobile') {
    css.padding = `${Math.min(merged.paddingY ?? 72, 64)}px 18px`;
    if ((merged.minHeight ?? 0) > 420) css.minHeight = 320;
  }

  return css as CSSProperties;
}

export function themeVars(theme: Theme): CSSProperties {
  return {
    '--pf-primary': theme.primary,
    '--pf-accent': theme.accent,
    '--pf-bg': theme.background,
    '--pf-surface': theme.surface,
    '--pf-text': theme.text,
    '--pf-muted': theme.muted,
    '--pf-radius': `${theme.radius}px`,
    '--font-heading': theme.fontHeading,
    '--font-body': theme.fontBody,
  } as CSSProperties;
}

export function propString(section: Section, key: string, fallback = ''): string {
  const value = section.props[key];
  return typeof value === 'string' ? value : fallback;
}

export function propNumber(section: Section, key: string, fallback = 0): number {
  const value = section.props[key];
  return typeof value === 'number' ? value : fallback;
}

export function propBool(section: Section, key: string, fallback = false): boolean {
  const value = section.props[key];
  return typeof value === 'boolean' ? value : fallback;
}

export function propArray<T = string>(section: Section, key: string): T[] {
  const value = section.props[key];
  return Array.isArray(value) ? (value as T[]) : [];
}

export function columnsFor(section: Section, device: Device): number {
  const base = section.style.columns ?? 3;
  const override = section.responsive[device]?.columns;
  if (device === 'mobile') return Math.min(override ?? 1, 2);
  if (device === 'tablet') return Math.min(override ?? Math.max(1, base - 1), 3);
  return override ?? base;
}

export function safeHref(value: unknown): string {
  if (typeof value !== 'string') return '#';
  const trimmed = value.trim();
  if (!trimmed) return '#';
  if (/^(https?:\/\/|mailto:|tel:|#|\/)/i.test(trimmed)) return trimmed;
  return '#';
}
