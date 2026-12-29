import { TrendingUp } from "lucide-react";
import type { SalesTodayResponse } from "../types";
import { CardError } from "../../../shared/components/ui/CardError";
import { FiguresPanel } from "./SalesFigures";

interface SalesTodayCardProps {
  data: SalesTodayResponse | undefined;
  loading: boolean;
  error: string | null;
}

export const SalesTodayCard = ({ data, loading, error }: SalesTodayCardProps) => (
  <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:p-8">
    <header className="mb-6 flex min-h-11 items-center gap-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
        <TrendingUp size={16} aria-hidden />
      </span>
      <h2 className="text-base font-semibold text-slate-900">Ventas de hoy</h2>
    </header>
    {error ? (
      <CardError message={error} />
    ) : (
      <FiguresPanel
        figures={
          data && { collected: data.dayCollected, onCredit: data.dayOnCredit, tickets: data.tickets }
        }
        loading={loading}
        loadingLabel="Cargando ventas de hoy"
      />
    )}
  </article>
);
