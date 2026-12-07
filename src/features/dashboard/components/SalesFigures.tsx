import { AlertCircle, HandCoins, ReceiptText, Wallet } from "lucide-react";
import { formatMoney } from "../../sales/utils/format";

export interface Figures {
  collected: string;
  onCredit: string;
  tickets: number;
}

interface FiguresPanelProps {
  figures: Figures | undefined;
  loading: boolean;
  collectedLabel?: string;
  loadingLabel: string;
}

/**
 * Cobrado is the headline figure; Fiados sits in its own amber block so credit is never read as
 * money taken in. First load shows a same-height skeleton; a refetch dims the previous figures.
 * Errors are rendered by the caller (it must hide stale figures, which `useAsyncData` keeps).
 */
export const FiguresPanel = ({
  figures,
  loading,
  collectedLabel = "Cobrado",
  loadingLabel,
}: FiguresPanelProps) => {
  if (!figures) return <FiguresSkeleton label={loadingLabel} />;
  return (
    <div
      aria-busy={loading}
      className={`flex flex-col gap-4 transition-opacity ${loading ? "opacity-60" : ""}`}
    >
      <div>
        <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-emerald-700">
          <Wallet size={14} aria-hidden />
          {collectedLabel}
        </p>
        <p className="mt-1 text-3xl font-bold tabular-nums text-slate-900 md:text-4xl">
          {formatMoney(figures.collected)}
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
          <ReceiptText size={12} aria-hidden />
          {figures.tickets} {figures.tickets === 1 ? "ticket" : "tickets"}
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-lg bg-amber-50 px-4 py-3 ring-1 ring-inset ring-amber-200">
        <span className="flex items-center gap-2 text-sm font-medium text-amber-800">
          <HandCoins size={16} aria-hidden />
          Fiados
          <span className="font-normal text-amber-700">(por cobrar)</span>
        </span>
        <span className="font-semibold tabular-nums text-amber-900">
          {formatMoney(figures.onCredit)}
        </span>
      </div>
    </div>
  );
};

const FiguresSkeleton = ({ label }: { label: string }) => (
  <div role="status" aria-label={label} className="flex animate-pulse flex-col gap-4">
    <div>
      <div className="h-4 w-20 rounded bg-slate-200/70" />
      <div className="mt-1 h-9 w-48 rounded bg-slate-200/70 md:h-10" />
      <div className="mt-1 h-4 w-16 rounded bg-slate-200/70" />
    </div>
    <div className="h-12 rounded-lg bg-amber-50 ring-1 ring-inset ring-amber-100" />
  </div>
);

export const CardError = ({ message }: { message: string }) => (
  <div
    role="alert"
    className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
  >
    <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />
    <span>{message}</span>
  </div>
);
