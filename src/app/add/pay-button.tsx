"use client";

import type { UpcomingCharge } from "@/lib/week-plan";
import { openPayment } from "./pay-event";

/**
 * Una fila de "Próximos movimientos" o del panel del Plan: abre la ventana de
 * registro para marcar ese recurrente pagado. `charge` la describe entera
 * cuando la fecha queda fuera de los próximos 7 días.
 */
export function PayButton({
  ruleId,
  occurrence,
  charge,
  label,
  className,
  children,
}: {
  ruleId: string;
  occurrence: string;
  charge?: UpcomingCharge;
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button type="button" aria-label={label} onClick={() => openPayment({ ruleId, occurrence, charge })} className={className}>
      {children}
    </button>
  );
}
