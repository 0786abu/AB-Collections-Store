'use client';
import { LuMinus, LuPlus } from 'react-icons/lu';
export default function Quantity({
  value,
  onChange,
  max = 20,
  label = 'Quantity',
  disabled = false,
}: {
  value: number;
  onChange: (n: number) => void;
  max?: number;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <div className="quantity" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= 1}
        aria-label={`Decrease ${label}`}
      >
        <LuMinus size={14} />
      </button>
      <span aria-live="polite">{value}</span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max}
        aria-label={`Increase ${label}`}
      >
        <LuPlus size={14} />
      </button>
    </div>
  );
}
