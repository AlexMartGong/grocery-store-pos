// Wire format is camelCase (like dashboard). Money fields arrive as JSON numbers despite `string`.
export type FinancialMovementType = "RESTOCK" | "EXPENSE" | "CAPITAL_INJECTION";

export interface FinancialMovementRequest {
  type: FinancialMovementType;
  concept: string;
  amount: string;
  movementDate?: string;
  affectsCashShift?: boolean;
  /** Required on purpose: PUT replaces notes, so omitting it would erase them. */
  notes: string | null;
}

export interface FinancialMovementResponse {
  id: string;
  type: FinancialMovementType;
  concept: string;
  amount: string;
  movementDate: string;
  affectsCashShift: boolean;
  shiftId: string | null;
  notes: string | null;
  editable: boolean;
  /** `null` in the POST response (DB-owned). */
  createdAt: string | null;
}

export interface ConceptTotal {
  type: FinancialMovementType;
  concept: string;
  totalAmount: string;
  count: number;
}

export interface FinanceSummaryResponse {
  startDate: string;
  endDate: string;
  salesCollected: string;
  creditPaymentsCollected: string;
  totalOperatingIncome: string;
  totalRestocks: string;
  totalExpenses: string;
  totalCapitalInjections: string;
  operatingBalance: string;
  netBalance: string;
  byConcept: ConceptTotal[];
}
