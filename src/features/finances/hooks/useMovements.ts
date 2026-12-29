import { useCallback, useState } from "react";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { getMovements } from "../api/financesApi";
import { mapFinancesError } from "../utils/errorMessages";
import type { FinancialMovementResponse, FinancialMovementType } from "../types";

const PAGE_SIZE = 20;
const NO_MOVEMENTS: FinancialMovementResponse[] = [];

/** `shiftId` is the open shift: closing it freezes rows, so the list must be read again. */
export const useMovements = (startDate: string, endDate: string, shiftId: string | undefined) => {
  const [type, setType] = useState<FinancialMovementType | "">("");
  const [searchInput, setSearchInput] = useState("");
  const search = useDebounce(searchInput.trim(), 400);
  const [page, setPage] = useState(0);

  // Any filter change goes back to page 0 — adjusted during render, not in an effect.
  const filterKey = [startDate, endDate, type, search].join("|");
  const [pageFilterKey, setPageFilterKey] = useState(filterKey);
  if (pageFilterKey !== filterKey) {
    setPageFilterKey(filterKey);
    setPage(0);
  }

  const fetchMovements = useCallback(() => {
    void shiftId; // not a request param: a new shift id only forces a refetch
    return getMovements({
      startDate,
      endDate,
      type: type || undefined,
      search: search || undefined,
      page,
      size: PAGE_SIZE,
    });
  }, [startDate, endDate, type, search, page, shiftId]);
  const { data, loading, error, reload } = useAsyncData(fetchMovements, mapFinancesError);
  const totalPages = data?.totalPages ?? 0;

  // A delete (or an edit that moved the date) can leave the last page empty: step back.
  if (!loading && !error && data && page > 0 && page >= totalPages) {
    setPage(Math.max(0, totalPages - 1));
  }

  return {
    movements: data?.content ?? NO_MOVEMENTS,
    totalPages,
    loading,
    error,
    reload,
    page,
    setPage,
    type,
    setType,
    searchInput,
    setSearchInput,
  };
};

export type Movements = ReturnType<typeof useMovements>;
