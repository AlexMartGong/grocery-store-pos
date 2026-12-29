import axios from "axios";
import type { ApiErrorResponse } from "../../auth/types";

export const FINANCES_ERROR_MESSAGES: Record<string, string> = {
  financial_movement_not_found: "El movimiento ya no existe.",
  open_shift_not_found: "No hay una caja abierta. Abre la caja o desactiva el efectivo de caja.",
  future_movement_date: "La fecha no puede ser futura.",
  past_date_cannot_affect_shift: "Un movimiento de una fecha pasada no puede afectar el corte actual.",
  shift_already_closed: "El movimiento pertenece a un corte ya cerrado.",
  invalid_date_range: "El periodo seleccionado no es válido.",
  validation_failed: "Revisa los datos capturados.",
  forbidden: "No tienes permiso para ver las finanzas.",
};

const NETWORK_ERROR = "Error de red. Verifica tu conexión e inténtalo de nuevo.";
const GENERIC_ERROR = "No se pudo completar la operación. Inténtalo de nuevo.";

export function mapFinancesError(err: unknown): string {
  if (axios.isAxiosError<ApiErrorResponse>(err)) {
    if (!err.response) return NETWORK_ERROR;
    const code = err.response.data?.error;
    if (code && FINANCES_ERROR_MESSAGES[code]) return FINANCES_ERROR_MESSAGES[code];
    if (err.response.data?.message) return err.response.data.message;
  }
  return GENERIC_ERROR;
}
