import { CheckCircle } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import { categoryColorVar } from "@/lib/category-colors";
import { formatCOP } from "@/lib/money";
import { scheduleLabel, type ScheduledCharge, type ScheduleTotals } from "@/lib/recurring-schedule";
import type { Category } from "@/lib/types";
import type { UpcomingCharge } from "@/lib/week-plan";
import { PayButton } from "../add/pay-button";

// Los pagos fijos del mes: los usan la página Plan y su panel en el inicio (computador).

/** A dónde lleva tocar una fecha: pagarla (la ventana de registro lista), ver el pago o el recurrente. */
export function hrefFor(c: ScheduledCharge): string {
  if (c.payable) {
    const params = new URLSearchParams({
      nuevo: c.type === "income" ? "ingreso" : "gasto",
      recurrente: c.ruleId,
      ocurrencia: c.occurrence,
      dia: c.day,
      monto: String(c.amount),
      nombre: c.description,
      ...(c.categoryId ? { categoria: c.categoryId } : {}),
      ...(c.txId ? { tx: c.txId } : {}),
    });
    return `/?${params}`;
  }
  return c.status === "paid" && c.txId ? `/movimientos/${c.txId}` : "/recurrentes";
}

/** Lo que necesita la ventana de registro para marcar pagada esa fecha sin salir de la página. */
function asCharge(c: ScheduledCharge): UpcomingCharge {
  return {
    ruleId: c.ruleId,
    occurrence: c.occurrence,
    day: c.day,
    type: c.type,
    amount: c.amount,
    description: c.description,
    categoryId: c.categoryId,
    pending: c.txId !== null,
    txId: c.txId,
  };
}

export function Progress({ value, label }: { value: number; label: string }) {
  const clamped = Math.min(1, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped * 100)}
      className="h-1.5 overflow-hidden rounded-full bg-border"
    >
      <div className="h-full rounded-full bg-[var(--viz)]" style={{ width: `${clamped * 100}%` }} />
    </div>
  );
}

/** "Falta pagar" (o "Todo pagado") con la barra de lo pagado del mes. */
export function ScheduleTotalsBlock({ expense, income }: { expense: ScheduleTotals; income: ScheduleTotals }) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="shrink-0 text-sm text-muted">{expense.left > 0 ? "Falta pagar" : "Todo pagado"}</span>
        <span className="tabular truncate text-2xl font-bold tracking-tight">
          {formatCOP(expense.left > 0 ? expense.left : expense.paid)}
        </span>
      </div>
      <Progress value={expense.paid / expense.total} label={`Pagado ${formatCOP(expense.paid)} de ${formatCOP(expense.total)}`} />
      <p className="tabular text-[13px] text-muted">
        Pagado {formatCOP(expense.paid)} de {formatCOP(expense.total)}
        {income.total > 0 && ` · Ingresos fijos ${formatCOP(income.paid)} de ${formatCOP(income.total)}`}
      </p>
    </div>
  );
}

/**
 * Las filas de los pagos fijos, sin la lista que las envuelve. Con `inPlace`
 * (el inicio, donde vive la ventana de registro) las fechas que se pueden pagar
 * abren la ventana ahí mismo en vez de navegar.
 */
export function ScheduleRows({
  items,
  categories,
  today,
  inPlace = false,
}: {
  items: ScheduledCharge[];
  categories: Category[];
  today: string;
  inPlace?: boolean;
}) {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const row =
    "flex min-h-15 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors duration-150 ease-ui hover:bg-border/25 active:bg-border/40";

  return items.map((c) => {
    const category = c.categoryId ? byId.get(c.categoryId) : undefined;
    const done = c.status === "paid" || c.status === "skipped";
    const urgent = c.status === "pending" || c.status === "overdue";
    const name = c.description || category?.name || "Recurrente";
    const label = `${name}, ${scheduleLabel(c, today)}, ${formatCOP(c.amount)}${c.payable ? ", marcar pagado" : ""}`;
    const content = (
      <>
        {c.status === "paid" ? (
          <CheckCircle aria-hidden weight="fill" className="size-6 shrink-0 text-muted" />
        ) : (
          <span className="flex shrink-0" style={{ color: categoryColorVar(category?.color) }}>
            <CategoryIcon category={category} className="size-6 text-2xl" />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className={`block truncate ${done ? "text-muted" : ""}`}>{name}</span>
          <span className={`block truncate text-[13px] ${urgent ? "font-medium" : "text-muted"}`}>
            {scheduleLabel(c, today)}
            {c.more > 0 && ` · y ${c.more} más este mes`}
          </span>
        </span>
        <span
          className={`shrink-0 font-mono text-[15px] tracking-tight ${done ? "text-muted" : c.type === "income" ? "text-accent-ink" : ""} ${c.status === "skipped" ? "line-through" : ""}`}
        >
          {c.type === "income" ? "+" : "-"}
          {formatCOP(c.amount)}
        </span>
      </>
    );
    return (
      <li key={`${c.ruleId}:${c.occurrence}:${c.txId ?? ""}`}>
        {inPlace && c.payable ? (
          <PayButton ruleId={c.ruleId} occurrence={c.occurrence} charge={asCharge(c)} label={label} className={row}>
            {content}
          </PayButton>
        ) : (
          <Link href={hrefFor(c)} aria-label={label} className={row}>
            {content}
          </Link>
        )}
      </li>
    );
  });
}
