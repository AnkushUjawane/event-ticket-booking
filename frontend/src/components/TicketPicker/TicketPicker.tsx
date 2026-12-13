import { clampTickets } from '../../lib/tickets';

interface Props {
  value: number;
  max: number;
  onChange: (value: number) => void;
}

const stepButton =
  'h-11 w-11 text-xl font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40';

export function TicketPicker({ value, max, onChange }: Props) {
  return (
    <div className="inline-flex items-center overflow-hidden rounded-xl border border-slate-300 bg-white">
      <button
        type="button"
        aria-label="Decrease tickets"
        className={stepButton}
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <input
        aria-label="Number of tickets"
        type="number"
        inputMode="numeric"
        min={1}
        max={max}
        value={value}
        onChange={(e) => onChange(clampTickets(Number(e.target.value), max))}
        className="h-11 w-16 border-x border-slate-200 text-center text-base font-semibold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button
        type="button"
        aria-label="Increase tickets"
        className={stepButton}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
