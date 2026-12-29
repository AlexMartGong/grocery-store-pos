import { useId } from "react";
import { Loader2 } from "lucide-react";
import { Modal } from "../../../shared/components/ui/Modal";
import { useMovementForm, type MovementFormOptions } from "../hooks/useMovementForm";
import { MOVEMENT_TYPES } from "../utils/movementTypes";
import type { FinancialMovementType } from "../types";

const inputClass = (hasError: boolean) =>
  `mt-1 block w-full rounded-lg border bg-white px-3 py-2.5 text-base text-slate-900 shadow-sm focus:outline-none focus:ring-2 ${
    hasError
      ? "border-rose-500 focus:border-rose-500 focus:ring-rose-300/40"
      : "border-slate-300 focus:border-slate-700 focus:ring-slate-500/30"
  }`;
const labelClass = "block text-sm font-medium text-slate-700";

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="mt-1 text-sm text-rose-500">{message}</p> : null;

export const MovementModal = (props: MovementFormOptions) => {
  const { open, movement } = props;
  const id = useId();
  const {
    type,
    setType,
    concept,
    setConcept,
    concepts,
    amount,
    setAmount,
    date,
    setDate,
    today,
    canAffect,
    affectsCashShift,
    setFromDrawer,
    notes,
    setNotes,
    submitting,
    error,
    fieldErrors,
    safeClose,
    onSubmit,
  } = useMovementForm(props);

  return (
    <Modal
      isOpen={open}
      onClose={safeClose}
      title={movement ? "Editar movimiento" : "Registrar movimiento"}
    >
      <form onSubmit={onSubmit} className="-mx-1 max-h-[70dvh] space-y-4 overflow-y-auto px-1 pb-1">
        <div>
          <label htmlFor={`${id}-type`} className={labelClass}>Tipo</label>
          <select
            id={`${id}-type`}
            value={type}
            onChange={(e) => setType(e.target.value as FinancialMovementType)}
            className={inputClass(!!fieldErrors.type)}
          >
            {Object.entries(MOVEMENT_TYPES).map(([value, { label }]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <FieldError message={fieldErrors.type} />
        </div>

        <div>
          <label htmlFor={`${id}-concept`} className={labelClass}>Concepto</label>
          <input
            id={`${id}-concept`}
            list={`${id}-concepts`}
            value={concept}
            onChange={(e) => setConcept(e.target.value)}
            required
            maxLength={120}
            autoComplete="off"
            className={inputClass(!!fieldErrors.concept)}
          />
          <datalist id={`${id}-concepts`}>
            {concepts.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <FieldError message={fieldErrors.concept} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-amount`} className={labelClass}>Monto (MXN)</label>
            <input
              id={`${id}-amount`}
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              max="99999999.99"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={`${inputClass(!!fieldErrors.amount)} tabular-nums`}
            />
            <FieldError message={fieldErrors.amount} />
          </div>
          <div>
            <label htmlFor={`${id}-date`} className={labelClass}>Fecha</label>
            <input
              id={`${id}-date`}
              type="date"
              required
              max={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputClass(!!fieldErrors.movementDate)}
            />
            <FieldError message={fieldErrors.movementDate} />
          </div>
        </div>

        <div>
          <label className="flex min-h-11 items-center justify-between gap-3 text-sm font-medium text-slate-700">
            ¿Entró/salió efectivo de la caja?
            <input
              type="checkbox"
              role="switch"
              checked={affectsCashShift}
              disabled={!canAffect}
              onChange={(e) => setFromDrawer(e.target.checked)}
              aria-describedby={canAffect ? undefined : `${id}-drawer-note`}
              className="relative h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-slate-300 transition-colors before:absolute before:left-0.5 before:top-0.5 before:h-5 before:w-5 before:rounded-full before:bg-white before:shadow before:transition-transform checked:bg-emerald-600 checked:before:translate-x-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </label>
          {!canAffect && (
            <p id={`${id}-drawer-note`} className="text-xs text-slate-500">
              Los movimientos de fechas pasadas no afectan el corte actual.
            </p>
          )}
        </div>

        <div>
          <label htmlFor={`${id}-notes`} className={labelClass}>
            Notas <span className="text-slate-400">(opcional)</span>
          </label>
          <textarea
            id={`${id}-notes`}
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={inputClass(!!fieldErrors.notes)}
          />
          <FieldError message={fieldErrors.notes} />
        </div>

        {error && (
          <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={safeClose}
            disabled={submitting}
            className="flex-1 rounded-lg border border-slate-300 bg-white py-3 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting || !concept.trim()}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-800 py-3 text-sm font-semibold text-white hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}
            {submitting ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
