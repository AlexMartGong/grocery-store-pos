import { useState } from "react";
import { toast } from "sonner";
import { printWeeklyReport } from "../../../shared/api/agentApi";
import type { SalesWeeklyResponse } from "../types";
import { toWeeklyReportDTO } from "../utils/weeklyReport";

export const usePrintWeeklyReport = () => {
  const [printing, setPrinting] = useState(false);

  const print = async (week: SalesWeeklyResponse) => {
    setPrinting(true);
    try {
      const res = await printWeeklyReport(toWeeklyReportDTO(week));
      if (res.success) toast.success("Resumen semanal impreso");
      else toast.error(`Error de impresión: ${res.error ?? "desconocido"}`);
    } catch {
      toast.error("No se pudo conectar al agente local. Configura la caja en Ajustes › Agente.");
    } finally {
      setPrinting(false);
    }
  };

  return { printing, print };
};
