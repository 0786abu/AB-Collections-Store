"use client";
import {
  useId,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { LuChevronDown } from "react-icons/lu";
import { cx } from "../lib/utils";
export const fieldClass =
  "min-h-11 w-full min-w-0 rounded-[12px] border border-[#e8e5df] bg-[#fdfcfb] px-3 py-2 text-[12px]! font-normal! leading-5! text-[#34352f] shadow-[inset_2px_2px_5px_#73664b05,0_2px_5px_#73664b03] placeholder:text-[#96968e] focus:border-[#b38b4d] focus:outline-none! focus:ring-2 focus:ring-[#b38b4d]/15 disabled:opacity-60";
export function Field({
  label,
  hint,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string }) {
  const auto = useId();
  const id = props.id ?? auto;
  return (
    <div className="min-w-0">
      {label && (
        <label
          className="mb-1.5 block text-[12px] font-medium text-[#4a4942]"
          htmlFor={id}
        >
          {label}
          {props.required && <span className="ml-1 text-[#bc775f]">*</span>}
        </label>
      )}
      <input {...props} id={id} className={cx(fieldClass, className)} />
      {hint && <p className="mt-1.5 text-[10px] text-[#89887f]">{hint}</p>}
    </div>
  );
}
export function Select({
  label,
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  const auto = useId();
  const id = props.id ?? auto;
  return (
    <div className="min-w-0">
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-[12px] font-medium text-[#4a4942]"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <select
          {...props}
          id={id}
          className={cx(fieldClass, "appearance-none pr-9", className)}
        >
          {children}
        </select>
        <LuChevronDown
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#77746d]"
          size={14}
        />
      </div>
    </div>
  );
}
export function Textarea({
  label,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  const auto = useId();
  const id = props.id ?? auto;
  return (
    <div className="min-w-0">
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-[12px] font-medium text-[#4a4942]"
        >
          {label}
        </label>
      )}
      <textarea
        {...props}
        id={id}
        className={cx(fieldClass, "min-h-24 resize-y", className)}
      />
    </div>
  );
}
export function Toggle({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <label
      className={cx(
        "inline-flex min-h-9 cursor-pointer items-center gap-2.5 text-[12px] text-[#55534b]",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
      />
      <span className="relative h-[22px] w-10 shrink-0 rounded-full bg-[#d2cfc8] shadow-[inset_1px_1px_3px_#74664c16] transition-colors peer-checked:bg-[#b68a42] peer-focus-visible:ring-2 peer-focus-visible:ring-[#b38b4d] peer-focus-visible:ring-offset-2">
        <span
          className={cx(
            "absolute top-[3px] size-4 rounded-full bg-white shadow-sm transition-transform",
            checked ? "translate-x-[21px]" : "translate-x-[3px]",
          )}
        />
      </span>
      {label}
    </label>
  );
}
