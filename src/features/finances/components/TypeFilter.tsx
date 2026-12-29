import { MOVEMENT_TYPES } from "../utils/movementTypes";
import type { FinancialMovementType } from "../types";

interface Props {
  value: FinancialMovementType | "";
  onChange: (value: FinancialMovementType | "") => void;
  label: string;
}

const OPTIONS = [
  { value: "" as const, text: "Todos" },
  ...(Object.keys(MOVEMENT_TYPES) as FinancialMovementType[]).map((value) => ({
    value,
    text: MOVEMENT_TYPES[value].plural,
  })),
];

export const TypeFilter = ({ value, onChange, label }: Props) => (
  <div role="group" aria-label={label} className="flex flex-wrap gap-2">
    {OPTIONS.map((o) => (
      <button
        key={o.value}
        type="button"
        aria-pressed={value === o.value}
        onClick={() => onChange(o.value)}
        className={`rounded-md border px-3 py-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
          value === o.value
            ? "border-slate-800 bg-slate-800 text-white"
            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
        }`}
      >
        {o.text}
      </button>
    ))}
  </div>
);
