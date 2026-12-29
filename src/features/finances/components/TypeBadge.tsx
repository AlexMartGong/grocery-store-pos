import { MOVEMENT_TYPES } from "../utils/movementTypes";
import type { FinancialMovementType } from "../types";

export const TypeBadge = ({ type }: { type: FinancialMovementType }) => {
  const { label, badge, Icon } = MOVEMENT_TYPES[type];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${badge}`}
    >
      <Icon size={12} aria-hidden />
      {label}
    </span>
  );
};
