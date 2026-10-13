"use client";
import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { LuX } from "react-icons/lu";
import { cx } from "../lib/utils";
const dialogs: string[] = [];
let bodyWasLocked = false;
export function useDialog(
  open: boolean,
  ref: RefObject<HTMLDivElement | null>,
  close: () => void,
) {
  const id = useId();
  const callback = useRef(close);
  callback.current = close;
  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement as HTMLElement | null;
    if (!dialogs.length) {
      bodyWasLocked = document.body.classList.contains("overflow-hidden");
      document.body.classList.add("overflow-hidden");
    }
    dialogs.push(id);
    const frame = requestAnimationFrame(() =>
      ref.current
        ?.querySelector<HTMLElement>(
          'button, input, select, textarea, a[href], [tabindex="0"]',
        )
        ?.focus(),
    );
    const key = (event: KeyboardEvent) => {
      if (dialogs.at(-1) !== id) return;
      if (event.key === "Escape") {
        event.preventDefault();
        callback.current();
      }
      if (event.key === "Tab") {
        const items = Array.from(
          ref.current?.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]',
          ) ?? [],
        ).filter((el) => el.getClientRects().length);
        const first = items[0],
          last = items.at(-1);
        if (!first) {
          event.preventDefault();
          return;
        }
        if (
          event.shiftKey &&
          (document.activeElement === first ||
            !ref.current?.contains(document.activeElement))
        ) {
          event.preventDefault();
          last?.focus();
        } else if (
          !event.shiftKey &&
          (document.activeElement === last ||
            !ref.current?.contains(document.activeElement))
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", key);
      const i = dialogs.indexOf(id);
      if (i >= 0) dialogs.splice(i, 1);
      if (!dialogs.length && !bodyWasLocked)
        document.body.classList.remove("overflow-hidden");
      trigger?.focus();
    };
  }, [open, id, ref]);
}
export default function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const reduced = useReducedMotion();
  useDialog(open, ref, onClose);
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <m.div
          className="fixed inset-0 z-[160] flex items-center justify-center bg-[#25251e]/25 p-4 backdrop-blur-[3px] print:bg-white print:p-0 print:backdrop-blur-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <m.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onClick={(e) => e.stopPropagation()}
            initial={reduced ? false : { y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: reduced ? 0 : 0.18 }}
            className={cx(
              "max-h-[90dvh] w-full overflow-y-auto rounded-[24px] border border-white bg-white p-5 shadow-2xl sm:p-7 print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:border-0 print:p-0! print:shadow-none",
              wide ? "max-w-4xl" : "max-w-lg",
            )}
          >
            <div className="mb-5 flex items-center justify-between gap-4 print:hidden">
              <h2
                id={titleId}
                className="text-[20px]! font-bold! leading-7! tracking-tight!"
              >
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="grid size-9 shrink-0 place-items-center rounded-full border border-[#ece6dc] bg-[#faf8f4] text-[#7c7366]"
              >
                <LuX size={18} />
              </button>
            </div>
            {children}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
