export interface AuditLogResponse {
  id: string;
  userId: string | null;
  userName: string;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, unknown>; // backend Map<String,Object>; `any` banned by CLAUDE.md
  createdAt: string; // ISO-8601 offset
}

// GET /dashboard/sales-today — backend camelCase; BigDecimal as string (CLAUDE.md).
export interface SalesTodayResponse {
  tickets: number;
  dayTotal: string;
  dayCollected: string;
  dayOnCredit: string;
}

// GET /dashboard/products-to-restock — only products at/below minimum are returned.
export interface ProductToRestockResponse {
  productId: string;
  name: string;
  currentStock: string;
  minimumStock: string;
}

// GET /dashboard/sales-weekly — Monday–Sunday; `days` always holds 7 entries in that order, zero-filled.
export interface SalesWeeklyDay {
  date: string; // LocalDate "YYYY-MM-DD"
  collected: string;
  onCredit: string;
  tickets: number;
}

export interface SalesWeeklyResponse {
  startDate: string;
  endDate: string;
  totalCollected: string;
  totalOnCredit: string;
  totalTickets: number;
  days: SalesWeeklyDay[];
}

// GET /dashboard/sales-monthly
export interface SalesMonthlyResponse {
  year: number;
  month: number; // 1–12
  startDate: string;
  endDate: string;
  totalCollected: string;
  totalOnCredit: string;
  totalTickets: number;
}
