import { ChevronLeft, ChevronRight } from "lucide-react";

interface PeriodNavProps {
  label: string;
  prevLabel: string;
  nextLabel: string;
  onPrev: () => void;
  onNext: () => void;
  nextDisabled: boolean;
  /** Icon-only buttons (aria-label still names them): for half-width cards where the text wraps. */
  compact?: boolean;
}

const buttonClass =
  "inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:cursor-not-allowed disabled:opacity-50";

/** `< Anterior | label | Siguiente >`; "Siguiente" is disabled on the current period. */
export const PeriodNav = ({
  label,
  prevLabel,
  nextLabel,
  onPrev,
  onNext,
  nextDisabled,
  compact = false,
}: PeriodNavProps) => {
  const textClass = compact ? "hidden" : "hidden lg:inline";
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onPrev}
        aria-label={prevLabel}
        title={compact ? prevLabel : undefined}
        className={buttonClass}
      >
        <ChevronLeft size={16} aria-hidden />
        <span className={textClass}>Anterior</span>
      </button>
      <span
        aria-live="polite"
        className="min-w-32 flex-1 text-center text-sm font-semibold text-slate-900 sm:flex-none"
      >
        {label}
      </span>
      <button
        type="button"
        onClick={onNext}
        disabled={nextDisabled}
        aria-label={nextLabel}
        title={nextDisabled ? "Ya estás en el periodo actual" : compact ? nextLabel : undefined}
        className={buttonClass}
      >
        <span className={textClass}>Siguiente</span>
        <ChevronRight size={16} aria-hidden />
      </button>
    </div>
  );
};
