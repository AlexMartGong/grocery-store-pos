import { Pencil, Trash2 } from "lucide-react";
import type { FinancialMovementResponse } from "../types";

interface Props {
  movement: FinancialMovementResponse;
  confirming: boolean;
  deleting: boolean;
  onEdit: () => void;
  onAskDelete: () => void;
  onConfirmDelete: () => void;
  onAbortDelete: () => void;
}

const LOCKED = "Pertenece a un corte ya cerrado";
const base =
  "inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50";
const neutral = `${base} border-slate-200 bg-white text-slate-700 hover:bg-slate-100 focus-visible:ring-slate-400`;
const danger = `${base} border-rose-200 bg-white text-rose-700 hover:bg-rose-50 focus-visible:ring-rose-400`;

export const MovementActions = ({
  movement,
  confirming,
  deleting,
  onEdit,
  onAskDelete,
  onConfirmDelete,
  onAbortDelete,
}: Props) => {
  if (confirming && movement.editable) {
    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span role="alert" className="text-sm text-rose-700">
          ¿Eliminar?
        </span>
        <button
          type="button"
          onClick={onConfirmDelete}
          disabled={deleting}
          className={`${base} border-rose-600 bg-rose-600 text-white hover:bg-rose-700 focus-visible:ring-rose-500`}
        >
          {deleting ? "Eliminando…" : "Confirmar"}
        </button>
        <button type="button" onClick={onAbortDelete} disabled={deleting} className={neutral}>
          Cancelar
        </button>
      </div>
    );
  }
  const locked = !movement.editable;
  return (
    <div className="flex justify-end gap-2" title={locked ? LOCKED : undefined}>
      {locked && <span className="sr-only">{LOCKED}</span>}
      <button
        type="button"
        onClick={onEdit}
        disabled={locked}
        aria-label={`Editar ${movement.concept}`}
        className={neutral}
      >
        <Pencil size={14} aria-hidden /> Editar
      </button>
      <button
        type="button"
        onClick={onAskDelete}
        disabled={locked}
        aria-label={`Eliminar ${movement.concept}`}
        className={danger}
      >
        <Trash2 size={14} aria-hidden /> Eliminar
      </button>
    </div>
  );
};
