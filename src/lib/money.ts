const cop = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

/** 25000 → "$ 25.000" */
export function formatCOP(amount: number): string {
  return cop.format(amount);
}

/**
 * Elige el tamaño de letra según el largo del texto, para que un monto enorme
 * se achique en vez de desbordar o recortar dígitos. `steps` va de mayor a
 * menor: [largo máximo, clase].
 */
export function sizeForLength(
  text: string,
  steps: [maxLength: number, className: string][],
  fallback: string,
): string {
  return steps.find(([max]) => text.length <= max)?.[1] ?? fallback;
}

/** Versión compacta para gráficos y totales: 25000 → "$25k", 3500000 → "$3,5M". */
export function formatCOPShort(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1_000_000) {
    const m = abs / 1_000_000;
    return `${sign}$${m.toLocaleString("es-CO", { maximumFractionDigits: 1 })}M`;
  }
  if (abs >= 1_000) {
    const k = abs / 1_000;
    return `${sign}$${k.toLocaleString("es-CO", { maximumFractionDigits: 1 })}k`;
  }
  return `${sign}$${abs}`;
}

export type RoundDirection = "up" | "down";

/** Paso del redondeo: un viaje de $4.500 se cuenta como $5.000. */
export const ROUND_STEP = 1000;

/** 4500 → 5000 (arriba) o 4000 (abajo). */
export function roundAmount(amount: number, direction: RoundDirection, step = ROUND_STEP): number {
  return (direction === "up" ? Math.ceil(amount / step) : Math.floor(amount / step)) * step;
}

/**
 * Los redondeos que tienen sentido para un monto: ninguno si ya termina en mil,
 * y "abajo" solo si no queda en 0.
 */
export function roundOptions(amount: number, step = ROUND_STEP): { up?: number; down?: number } {
  if (amount % step === 0) return {};
  const down = roundAmount(amount, "down", step);
  return { up: roundAmount(amount, "up", step), ...(down > 0 ? { down } : {}) };
}

/** "25000" → "25.000", para mostrar un monto mientras se escribe. */
export function groupThousands(digits: string): string {
  return digits ? Number(digits).toLocaleString("es-CO") : "";
}
