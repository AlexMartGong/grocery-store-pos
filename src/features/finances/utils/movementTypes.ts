import { HandCoins, Receipt, Truck, type LucideIcon } from "lucide-react";
import type { FinancialMovementType } from "../types";

export const MOVEMENT_TYPES: Record<
  FinancialMovementType,
  { label: string; plural: string; badge: string; Icon: LucideIcon }
> = {
  RESTOCK: {
    label: "Surtida",
    plural: "Surtidas",
    badge: "bg-sky-100 text-sky-700 ring-sky-200",
    Icon: Truck,
  },
  EXPENSE: {
    label: "Gasto",
    plural: "Gastos",
    badge: "bg-rose-100 text-rose-700 ring-rose-200",
    Icon: Receipt,
  },
  CAPITAL_INJECTION: {
    label: "Inyección de capital",
    plural: "Inyecciones",
    badge: "bg-emerald-100 text-emerald-700 ring-emerald-200",
    Icon: HandCoins,
  },
};
