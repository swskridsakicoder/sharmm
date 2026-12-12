"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Action = { href: string; label: string };

export function ThankYouOverlay({
  open,
  title = "Спасибо!",
  description,
  primary,
  secondary,
  note,
}: {
  open: boolean;
  title?: string;
  description: string;
  primary: Action;
  secondary?: Action;
  note?: string;
}) {
  const [visible, setVisible] = useState(open);
  const reduced = useReducedMotion();
  const router = useRouter();
  const pathname = usePathname();
  const plateRef = useRef<HTMLDivElement>(null);

  useEffect(() => setVisible(open), [open]);

  useEffect(() => {
    if (!visible) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.querySelector<HTMLElement>("[data-thankyou-close]")?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Tab") {
        const focusable = plateRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
        return;
      }
      if (event.key !== "Escape") return;
      setVisible(false);
      router.replace(pathname, { scroll: false });
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = original;
      window.removeEventListener("keydown", onKey);
    };
  }, [visible, pathname, router]);

  function dismiss() {
    setVisible(false);
    router.replace(pathname, { scroll: false });
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="thankyou"
          role="dialog"
          aria-modal="true"
          aria-labelledby="thankyou-title"
          aria-describedby="thankyou-text"
          data-testid="thank-you"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.24, ease: [0.2, 0.7, 0.2, 1] }}
        >
          <div className="thankyou__backdrop" aria-hidden="true" />
          <motion.div
            ref={plateRef}
            className="thankyou__plate"
            initial={reduced ? false : { opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: 16, scale: 0.99 }}
            transition={{ duration: reduced ? 0 : 0.36, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <button
              type="button"
              className="thankyou__close"
              onClick={dismiss}
              aria-label="Закрыть сообщение"
              data-thankyou-close
              data-testid="thank-you-close"
            >
              <X size={20} aria-hidden="true" />
            </button>
            <div className="thankyou__mark" aria-hidden="true">
              <Check size={30} strokeWidth={2.4} />
            </div>
            <div className="thankyou__eyebrow">Готово</div>
            <h2 className="thankyou__title" id="thankyou-title">{title}</h2>
            <p className="thankyou__text" id="thankyou-text">{description}</p>
            {note && <div className="thankyou__note">{note}</div>}
            <div className="thankyou__actions">
              <Link className="btn" href={primary.href} data-testid="thank-you-primary">{primary.label}</Link>
              {secondary && <Link className="btn btn--light" href={secondary.href}>{secondary.label}</Link>}
            </div>
            <div className="thankyou__foot">{"{sharm}"} · архив работ</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
