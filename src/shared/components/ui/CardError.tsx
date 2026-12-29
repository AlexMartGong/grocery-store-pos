import { AlertCircle } from "lucide-react";

export const CardError = ({ message }: { message: string }) => (
  <div
    role="alert"
    className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
  >
    <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />
    <span>{message}</span>
  </div>
);
