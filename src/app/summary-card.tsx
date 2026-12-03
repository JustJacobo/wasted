import { cookies } from "next/headers";
import { available, balance, budgetStatus } from "@/lib/budget";
import { startOfWeek } from "@/lib/dates";
import { formatCOP, sizeForLength } from "@/lib/money";
import { REFILL_COOKIE } from "@/lib/theme";
import type { Summary, WeekBudget } from "@/lib/types";
import { weekPlan, weekPlanMessage, type UpcomingCharge } from "@/lib/week-plan";
import Link from "next/link";
import { BudgetMeter } from "./budget-meter";
import { frameLg } from "./dashboard/panel";

const monthName = new Intl.DateTimeFormat("es-CO", { month: "long", timeZone: "UTC" });

export async function SummaryCard({
  summary,
  upcoming,
  today,
  card = false,
}: {
  summary: Summary;
  upcoming: UpcomingCharge[];
  today: string;
  /** En el tablero del computador: tarjeta como los paneles, con el mes de pie. */
  card?: boolean;
}) {
  const { month, carry } = summary;
  const week: WeekBudget = { ...summary.week, carry };
  // El saldo no se reinicia cada lunes: lo que sobró o faltó pasa a esta semana.
  const hasBudget = budgetStatus(week).level !== "none";
  const left = balance(week);
  const plan = weekPlan(week, today, upcoming);
  const planMessage = weekPlanMessage(plan, today);
  const month_ = monthName.format(new Date(`${today}T12:00:00Z`));
  const hero = formatCOP(hasBudget ? left : week.expense);
  const monday = startOfWeek(today);
  const refill = available(week) > 0 && (await cookies()).get(REFILL_COOKIE)?.value !== monday;

  return (
    <section className={card ? `mt-6 lg:mt-0 lg:px-5 lg:pt-5 ${frameLg}` : "mt-6"}>
      <p className="text-sm text-muted">{hasBudget ? "Te quedan" : "Gastaste esta semana"}</p>
      <p
        className={`tabular mt-1 font-semibold tracking-[-0.045em] ${sizeForLength(
          hero,
          [
            [11, "text-6xl"],
            [14, "text-5xl"],
            [16, "text-4xl"],
          ],
          "text-3xl",
        )} ${hasBudget && left < 0 ? "text-danger" : ""}`}
      >
        {hero}
      </p>
      {planMessage && (
        <p className="tabular mt-1 text-sm text-pretty">
          {planMessage}
          {plan.committed > 0 && plan.free > 0 && (
            <span className="text-muted"> · {formatCOP(plan.committed)} reservados para cobros</span>
          )}
        </p>
      )}
      <p className="tabular mt-2 text-sm text-muted">
        Esta semana entró <span className="text-foreground">{formatCOP(week.income)}</span> · salió{" "}
        <span className="text-foreground">{formatCOP(week.expense)}</span>
      </p>
      {week.moved !== 0 && (
        <p className="tabular mt-0.5 text-sm text-muted">
          Préstamos y metas{" "}
          <span className="text-foreground">
            {week.moved < 0 ? "-" : "+"}
            {formatCOP(Math.abs(week.moved))}
          </span>
        </p>
      )}
      {carry !== 0 && (
        <p className="tabular mt-0.5 text-sm text-muted">
          Saldo anterior <span className="text-foreground">{formatCOP(carry)}</span>
        </p>
      )}
      <BudgetMeter week={week} refillWeek={refill ? monday : undefined} />

      <Link
        href="/reportes?periodo=mes"
        className={`tabular mt-6 flex w-full items-center justify-between gap-2 border-y border-border py-3 text-sm active:opacity-70 ${
          card ? "lg:-mx-5 lg:mt-5 lg:w-auto lg:rounded-b-2xl lg:border-b-0 lg:px-5 lg:py-3.5 lg:transition-colors lg:duration-150 lg:ease-ui lg:hover:bg-border/25" : ""
        }`}
      >
        <span className="text-muted capitalize">{month_}</span>
        <span className="flex items-center gap-2">
          <span>
            <span>+{formatCOP(month.income)}</span>
            <span className="text-muted"> · </span>
            <span>-{formatCOP(month.expense)}</span>
          </span>
          <span aria-hidden className="text-muted">
            ›
          </span>
          <span className="sr-only">Ver reportes del mes</span>
        </span>
      </Link>
    </section>
  );
}
