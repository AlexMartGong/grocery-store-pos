import { useMemo, useState, type SyntheticEvent } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { todayInStoreZone } from "../../../shared/utils/dates";
import type { ApiErrorResponse } from "../../auth/types";
import { createMovement, getConcepts, updateMovement } from "../api/financesApi";
import { mapFinancesError } from "../utils/errorMessages";
import type { FinancialMovementResponse, FinancialMovementType } from "../types";

const STALE_CODES = ["shift_already_closed", "financial_movement_not_found"];

export interface MovementFormOptions {
  open: boolean;
  /** `null` creates. The caller keeps it while closing so the exit animation doesn't change. */
  movement: FinancialMovementResponse | null;
  onClose: () => void;
  /** The data changed (saved, or found stale): reload it. */
  onChanged: () => void;
}

export const useMovementForm = ({ open, movement, onClose, onChanged }: MovementFormOptions) => {
  const [type, setType] = useState<FinancialMovementType>("RESTOCK");
  const [concept, setConcept] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [fromDrawer, setFromDrawer] = useState(true);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Seed the form each time it opens — adjusted during render, not in an effect.
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setType(movement?.type ?? "RESTOCK");
      setConcept(movement?.concept ?? "");
      setAmount(movement ? Number(movement.amount).toFixed(2) : "");
      setDate(movement?.movementDate ?? todayInStoreZone());
      setFromDrawer(movement?.affectsCashShift ?? true);
      setNotes(movement?.notes ?? "");
      setSubmitting(false);
      setError(null);
      setFieldErrors({});
    }
  }

  // A failed load only loses the suggestions, so its error is not shown.
  const fetchConcepts = useMemo(() => (open ? () => getConcepts() : null), [open]);
  const concepts = useAsyncData(fetchConcepts, mapFinancesError).data ?? [];

  const today = todayInStoreZone();
  // The drawer only takes today's money, except a movement already in it whose date is unchanged
  // (a shift that spans midnight).
  const canAffect =
    date === today || (!!movement?.affectsCashShift && date === movement.movementDate);
  const affectsCashShift = canAffect && fromDrawer;

  const safeClose = () => {
    if (!submitting) onClose();
  };

  const onSubmit = async (e: SyntheticEvent<HTMLFormElement, SubmitEvent>) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    const data = {
      type,
      concept: concept.trim(),
      amount: Number(amount).toFixed(2),
      movementDate: date,
      affectsCashShift,
      notes: notes.trim() || null,
    };
    try {
      if (movement) await updateMovement(movement.id, data);
      else await createMovement(data);
      toast.success(movement ? "Movimiento actualizado" : "Movimiento registrado");
      onChanged();
      onClose();
    } catch (err) {
      if (axios.isAxiosError<ApiErrorResponse>(err) && err.response?.data?.fields) {
        setFieldErrors(err.response.data.fields);
      }
      setError(mapFinancesError(err));
      // The row behind the modal is stale: refresh it, keeping the modal and its error.
      if (axios.isAxiosError<ApiErrorResponse>(err) && STALE_CODES.includes(err.response?.data?.error ?? "")) {
        onChanged();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return {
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
  };
};
