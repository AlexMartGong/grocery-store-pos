import { useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { CardError } from "../../../shared/components/ui/CardError";
import { formatDayShort } from "../../../shared/utils/dates";
import { formatMoney } from "../../sales/utils/format";
import { deleteMovement } from "../api/financesApi";
import type { Movements } from "../hooks/useMovements";
import { mapFinancesError } from "../utils/errorMessages";
import type { FinancialMovementResponse } from "../types";
import { MovementActions } from "./MovementActions";
import { TypeBadge } from "./TypeBadge";
import { TypeFilter } from "./TypeFilter";

interface Props {
  history: Movements;
  onEdit: (movement: FinancialMovementResponse) => void;
  onChanged: () => void;
}

const pageButton =
  "rounded-md border border-slate-300 bg-white px-4 py-2.5 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:cursor-not-allowed disabled:opacity-50";

export const MovementsHistory = ({ history, onEdit, onChanged }: Props) => {
  const { movements, loading, error, page, totalPages, setPage } = history;
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const rows = loading || error ? [] : movements;

  const remove = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteMovement(id);
      toast.success("Movimiento eliminado");
    } catch (err) {
      toast.error(mapFinancesError(err));
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
      // Also after a failure: the row's `editable` flag may be stale.
      onChanged();
    }
  };

  const actions = (m: FinancialMovementResponse) => (
    <MovementActions
      movement={m}
      confirming={confirmDeleteId === m.id}
      deleting={deletingId === m.id}
      onEdit={() => onEdit(m)}
      onAskDelete={() => setConfirmDeleteId(m.id)}
      onConfirmDelete={() => void remove(m.id)}
      onAbortDelete={() => setConfirmDeleteId(null)}
    />
  );
  const cashNote = (m: FinancialMovementResponse) =>
    m.affectsCashShift ? "Efectivo de caja" : "Fuera de caja";

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:p-8">
      <h2 className="text-base font-semibold text-slate-900">Historial de movimientos</h2>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-48 flex-1">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={history.searchInput}
            onChange={(e) => history.setSearchInput(e.target.value)}
            placeholder="Buscar por concepto o notas..."
            aria-label="Buscar por concepto o notas"
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-500/30"
          />
        </div>
        <TypeFilter value={history.type} onChange={history.setType} label="Filtrar historial por tipo" />
      </div>

      {error ? (
        <CardError message={error} />
      ) : loading ? (
        <p role="status" className="py-8 text-center text-sm text-slate-400">
          Cargando...
        </p>
      ) : rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-400">Sin movimientos registrados.</p>
      ) : (
        <>
          <ul className="space-y-3 md:hidden">
            {rows.map((m) => (
              <li key={m.id} className="space-y-2 rounded-lg border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-2 text-sm">
                  <span className="min-w-0 break-words font-medium text-slate-900">{m.concept}</span>
                  <span className="shrink-0 font-semibold tabular-nums text-slate-900">
                    {formatMoney(m.amount)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <TypeBadge type={m.type} />
                  <span>{formatDayShort(m.movementDate)}</span>
                  <span>{cashNote(m)}</span>
                </div>
                {actions(m)}
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-medium">Fecha</th>
                  <th className="py-2 pr-3 font-medium">Concepto</th>
                  <th className="py-2 pr-3 font-medium">Tipo</th>
                  <th className="py-2 pr-3 text-right font-medium">Monto</th>
                  <th className="py-2 text-right font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {rows.map((m) => (
                  <tr key={m.id}>
                    <td className="whitespace-nowrap py-2.5 pr-3 tabular-nums">
                      {formatDayShort(m.movementDate)}
                    </td>
                    <td className="py-2.5 pr-3">
                      <p className="break-words font-medium text-slate-900">{m.concept}</p>
                      <p className="text-xs text-slate-500">
                        {cashNote(m)}
                        {m.notes ? ` · ${m.notes}` : ""}
                      </p>
                    </td>
                    <td className="py-2.5 pr-3">
                      <TypeBadge type={m.type} />
                    </td>
                    <td className="py-2.5 pr-3 text-right font-semibold tabular-nums text-slate-900">
                      {formatMoney(m.amount)}
                    </td>
                    <td className="py-2.5">{actions(m)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="flex items-center justify-between text-sm text-slate-600">
        <span>
          Página {totalPages === 0 ? 0 : page + 1} de {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Go to previous page"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0 || loading}
            className={pageButton}
          >
            Anterior
          </button>
          <button
            type="button"
            aria-label="Go to next page"
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= totalPages - 1 || loading}
            className={pageButton}
          >
            Siguiente
          </button>
        </div>
      </div>
    </section>
  );
};
