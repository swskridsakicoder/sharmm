import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';

import { cn } from '@/lib/utils';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Tracks the user's motion preference. Used by the JS-driven animations so
 * they can jump straight to their final state instead of animating.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(REDUCED_MOTION_QUERY).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    setReduced(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

/** Type-safe helper for CSS custom properties. */
export function cssVars(vars: Record<string, string | number>): CSSProperties {
  return vars as CSSProperties;
}

/**
 * True once the app has painted its first frame.
 *
 * The very first paint stays static on purpose: a page-wide fade makes text
 * temporarily low-contrast (and looks like a flash of invisible content on a
 * cold load). Route changes and everything mounted later still animate.
 */
let booted = false;

export function markAppBooted(): void {
  booted = true;
}

interface RevealProps {
  children: ReactNode;
  /** Delay in milliseconds before the element slides in. */
  delay?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * Lifts its children in on mount. The animation lives in CSS (`index.css`),
 * so `prefers-reduced-motion` is handled by the media query. It only moves the
 * element, never fades it, so text stays readable throughout.
 */
export function Reveal({ children, delay = 0, className, style }: RevealProps) {
  return (
    <div
      className={cn('reveal', className)}
      style={{ ...style, ...cssVars({ '--reveal-delay': `${delay}ms` }) }}
    >
      {children}
    </div>
  );
}

interface StaggerProps {
  children: ReactNode;
  className?: string;
  /** Delay added per item, in milliseconds. */
  step?: number;
  style?: CSSProperties;
}

/**
 * Container for staggered lists. Pass the item index to `StaggerItem` (or let
 * the CSS fall back to 0). Only sets a custom property — no layout at all.
 */
export function Stagger({ children, className, step = 28, style }: StaggerProps) {
  return (
    <div
      className={cn('stagger', className)}
      style={{ ...style, ...cssVars({ '--stagger-step': `${step}ms` }) }}
    >
      {children}
    </div>
  );
}

interface StaggerItemProps {
  children: ReactNode;
  /** Position in the list. Capped so long lists never feel slow. */
  index?: number;
  className?: string;
  style?: CSSProperties;
}

export function StaggerItem({
  children,
  index = 0,
  className,
  style,
}: StaggerItemProps) {
  const safeIndex = Math.min(Math.max(Math.trunc(index), 0), 14);
  return (
    <div
      className={cn('stagger-item', className)}
      style={{ ...style, ...cssVars({ '--stagger-index': safeIndex }) }}
    >
      {children}
    </div>
  );
}

interface PageTransitionProps {
  children: ReactNode;
  /**
   * Changing this value remounts the wrapper, replaying the enter animation.
   * Pass the current location.
   */
  routeKey?: string;
  className?: string;
}

export function PageTransition({
  children,
  routeKey,
  className,
}: PageTransitionProps) {
  return (
    <div
      key={routeKey}
      className={cn(booted && 'page-transition', className)}
    >
      {children}
    </div>
  );
}

function defaultFormat(value: number): string {
  return new Intl.NumberFormat('ru-RU').format(Math.round(value));
}

interface AnimatedNumberProps {
  value: number;
  format?: (value: number) => string;
  /** Duration in milliseconds. */
  duration?: number;
  className?: string;
}

/**
 * Count-up for metrics. Uses requestAnimationFrame and respects
 * `prefers-reduced-motion` by rendering the final value immediately.
 */
export function AnimatedNumber({
  value,
  format = defaultFormat,
  duration = 900,
  className,
}: AnimatedNumberProps) {
  const reduced = usePrefersReducedMotion();
  const [display, setDisplay] = useState(() => (reduced ? value : 0));
  const displayRef = useRef(reduced ? value : 0);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    if (reduced || !Number.isFinite(value)) {
      displayRef.current = value;
      setDisplay(value);
      return;
    }

    const from = displayRef.current;
    const delta = value - from;

    if (Math.abs(delta) < 0.5) {
      displayRef.current = value;
      setDisplay(value);
      return;
    }

    const startedAt = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + delta * eased;
      displayRef.current = next;
      setDisplay(next);
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick);
      }
    };

    frameRef.current = requestAnimationFrame(tick);

    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    };
  }, [value, duration, reduced]);

  return <span className={cn('tabular-nums', className)}>{format(display)}</span>;
}
