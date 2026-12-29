import { apiClient } from "../../../shared/api/api";
import type { PageResponse } from "../../../shared/types";
import type {
  FinanceSummaryResponse,
  FinancialMovementRequest,
  FinancialMovementResponse,
  FinancialMovementType,
} from "../types";

export const createMovement = (data: FinancialMovementRequest) =>
  apiClient
    .post<FinancialMovementResponse>("/finances/movements", data)
    .then((res) => res.data);

export const updateMovement = (id: string, data: FinancialMovementRequest) =>
  apiClient
    .put<FinancialMovementResponse>(`/finances/movements/${id}`, data)
    .then((res) => res.data);

export const deleteMovement = (id: string) =>
  apiClient.delete<void>(`/finances/movements/${id}`).then(() => undefined);

export const getMovements = (params: {
  startDate: string;
  endDate: string;
  type?: FinancialMovementType;
  search?: string;
  page: number;
  size: number;
}) =>
  apiClient
    .get<PageResponse<FinancialMovementResponse>>("/finances/movements", { params })
    .then((res) => res.data);

export const getConcepts = () =>
  apiClient.get<string[]>("/finances/concepts").then((res) => res.data);

export const getFinanceSummary = (startDate: string, endDate: string) =>
  apiClient
    .get<FinanceSummaryResponse>("/finances/summary", { params: { startDate, endDate } })
    .then((res) => res.data);
