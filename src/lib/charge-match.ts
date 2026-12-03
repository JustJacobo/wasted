// ¿Un cobro que llega solo (correo o notificación) ya está registrado? Puro:
// decide con tipo, monto, fecha, canal y nombres, sin consultar la base.

import { daysBetween } from "@/lib/dates";
import { roundAmount } from "@/lib/money";
import { words } from "@/lib/recurring-match";
import { IMPORTED_SOURCES, type TxType } from "@/lib/types";

export interface ChargeLike {
  type: TxType;
  amount: number;
  occurred_on: string;
  source: string;
  provider: string | null;
  /** Comercio y descripción juntos. */
  text: string;
  category_id: string | null;
  /** Hora exacta del aviso (ISO), si se conoce. */
  occurred_at?: string | null;
  /** Plata enviada a una persona: el aviso no dice qué se compró. */
  transfer?: boolean;
  /** Monto antes de redondearlo a mano (un viaje de $4.500 contado como $5.000). */
  rounded_from?: number | null;
}

export type ChargeMatch = "same" | "maybe";

/** Diferencia de monto con lo registrado a mano ("uber 8k" contra $7.901). */
const HAND_TOLERANCE = 0.1;
/** Hasta dónde un redondeo al mil sigue siendo el mismo cobro: $4.500 → $5.000 sí, $1.100 → $2.000 no. */
const ROUND_TOLERANCE = 0.25;

/** Correo o notificación, y de qué app: dos avisos del mismo canal no se unen solos. */
export const channel = (c: Pick<ChargeLike, "source" | "provider">) =>
  `${c.source === "notification" ? "notification" : "email"}:${c.provider ?? ""}`;

/** Apps de viajes: su aviso trae el valor, pero el pago suele ser una transferencia al conductor. */
export const RIDE_PROVIDERS = new Set(["didi", "uber", "yango"]);

/** Cuánto pueden separarse el aviso del viaje y la transferencia al conductor. */
export const RIDE_TRANSFER_WINDOW_MIN = 60;

/** El monto actual y, si se redondeó, el original: el aviso de otro canal trae el original. */
const amountsOf = (c: ChargeLike) => [Number(c.amount), ...(c.rounded_from ? [Number(c.rounded_from)] : [])];

const sameAmount = (a: ChargeLike, b: ChargeLike) => amountsOf(a).some((x) => amountsOf(b).includes(x));

/** El aviso (notificación) o el recibo por correo de un viaje. */
const isRide = (c: ChargeLike) =>
  (c.source === "notification" || c.source === "email_other") && RIDE_PROVIDERS.has(c.provider ?? "");

/** El aviso de un viaje y la transferencia al conductor: mismo monto y pocos minutos entre uno y otro. */
export function rideAndTransfer(a: ChargeLike, b: ChargeLike): boolean {
  const pair = (isRide(a) && b.transfer) || (isRide(b) && a.transfer);
  if (!pair || channel(a) === channel(b) || !sameAmount(a, b)) return false;
  if (!a.occurred_at || !b.occurred_at) return false;
  const minutes = Math.abs(Date.parse(a.occurred_at) - Date.parse(b.occurred_at)) / 60_000;
  return minutes <= RIDE_TRANSFER_WINDOW_MIN;
}

const sharesName = (a: ChargeLike, b: ChargeLike) => {
  const theirs = words(b.text);
  return [...words(a.text)].some((w) => theirs.has(w));
};

/**
 * - Con algo que también llegó solo: monto exacto y ±1 día. Si viene de otro
 *   canal u otra app y comparten un nombre ("UBER *TRIP" y "Uber") es el mismo
 *   cobro sin preguntar; si no, se pregunta (dos viajes con el mismo precio).
 * - Con lo registrado a mano: nunca se une solo. Se pregunta si el monto es
 *   exacto, o si difiere hasta 10% o es el mismo redondeado al mil ($4.500 y
 *   $5.000), y comparten nombre o categoría.
 * - Un movimiento redondeado se reconoce también por su monto original.
 * - Con un recurrente pendiente: se pregunta si el monto es exacto (el enlace
 *   con recurrentes decide aparte).
 * - El aviso de un viaje (DiDi, Uber, Yango) y una transferencia a una persona
 *   con el mismo monto y a menos de una hora son el mismo cobro: se le pagó al
 *   conductor. No comparten nombre ("DiDi" y "Juan Pérez").
 */
export function sameCharge(incoming: ChargeLike, existing: ChargeLike): ChargeMatch | null {
  if (incoming.type !== existing.type) return null;
  if (Math.abs(daysBetween(incoming.occurred_on, existing.occurred_on)) > 1) return null;
  const exact = sameAmount(incoming, existing);

  if (IMPORTED_SOURCES.includes(existing.source)) {
    if (!exact) return null;
    if (rideAndTransfer(incoming, existing)) return "same";
    return channel(incoming) !== channel(existing) && sharesName(incoming, existing) ? "same" : "maybe";
  }
  if (existing.source === "recurring") return exact ? "maybe" : null;

  if (exact) return "maybe";
  const hand = Number(existing.amount);
  const gap = Math.abs(Number(incoming.amount) - hand);
  const close = gap <= hand * HAND_TOLERANCE;
  const rounded =
    (roundAmount(Number(incoming.amount), "up") === hand || roundAmount(Number(incoming.amount), "down") === hand) &&
    gap <= hand * ROUND_TOLERANCE;
  const sameCategory = Boolean(incoming.category_id) && incoming.category_id === existing.category_id;
  return (close || rounded) && (sameCategory || sharesName(incoming, existing)) ? "maybe" : null;
}

/** El mejor candidato: "same" primero, luego el monto más cercano y la fecha más cercana. */
export function pickMatch<T extends ChargeLike>(
  incoming: ChargeLike,
  candidates: T[],
): { item: T; strength: ChargeMatch } | null {
  const scored = candidates
    .map((item) => ({ item, strength: sameCharge(incoming, item) }))
    .filter((c): c is { item: T; strength: ChargeMatch } => c.strength !== null);
  const distance = (c: T) =>
    Math.min(...amountsOf(c).map((a) => Math.abs(a - Number(incoming.amount)))) * 10 +
    Math.abs(daysBetween(incoming.occurred_on, c.occurred_on));
  scored.sort((a, b) =>
    a.strength === b.strength ? distance(a.item) - distance(b.item) : a.strength === "same" ? -1 : 1,
  );
  return scored[0] ?? null;
}
