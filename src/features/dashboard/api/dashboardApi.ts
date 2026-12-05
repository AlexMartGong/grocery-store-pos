import { apiClient } from "../../../shared/api/api";
import type { PageResponse } from "../../../shared/types";
import type {
  AuditLogResponse,
  ProductToRestockResponse,
  SalesMonthlyResponse,
  SalesTodayResponse,
  SalesWeeklyResponse,
} from "../types";

export const getAuditLogs = (page = 0, size = 20) =>
  apiClient
    .get<PageResponse<AuditLogResponse>>("/audit-logs", { params: { page, size } })
    .then((res) => res.data);

export const getSalesToday = () =>
  apiClient.get<SalesTodayResponse>("/dashboard/sales-today").then((res) => res.data);

export const getProductsToRestock = (page = 0, size = 5) =>
  apiClient
    .get<PageResponse<ProductToRestockResponse>>("/dashboard/products-to-restock", {
      params: { page, size },
    })
    .then((res) => res.data);

/** `date` is any day of the wanted week (LocalDate "YYYY-MM-DD"); the backend snaps it to Monday. */
export const getSalesWeekly = (date: string) =>
  apiClient
    .get<SalesWeeklyResponse>("/dashboard/sales-weekly", { params: { date } })
    .then((res) => res.data);

export const getSalesMonthly = (year: number, month: number) =>
  apiClient
    .get<SalesMonthlyResponse>("/dashboard/sales-monthly", { params: { year, month } })
    .then((res) => res.data);
