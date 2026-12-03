import { Handshake, PiggyBank, Plus } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import type { PlanData } from "@/lib/data";
import { formatMonth } from "@/lib/dates";
import { formatCOP } from "@/lib/money";
import type { Category } from "@/lib/types";
import { ScheduleRows, ScheduleTotalsBlock } from "../plan/schedule-list";
import { Panel } from "./panel";

/** Las fechas por pagar que caben en el panel; el resto, en el Plan. */
const VISIBLE = 5;

/**
 * Panel del Plan en el inicio: cuánto falta pagar este mes, lo próximo por
 * pagar (un toque abre el registro listo) y los préstamos y metas abiertos.
 */
export async function PlanPanel({
  plan: pending,
  categories,
  today,
}: {
  plan: Promise<PlanData>;
  categories: Category[];
  today: string;
}) {
  const plan = await pending;
  const { items, expense, income } = plan.schedule;
  const due = items.filter((c) => c.status !== "paid" && c.status !== "skipped");
  const hidden = due.length - VISIBLE;
  const { owedToMe, iOwe } = plan.loans;
  const loans = [owedToMe > 0 && `Te deben ${formatCOP(owedToMe)}`, iOwe > 0 && `Debes ${formatCOP(iOwe)}`].filter(Boolean);
  const money = loans.length > 0 || plan.goals.total > 0;

  return (
    <Panel id="panel-plan" title={`Plan · ${formatMonth(plan.from)}`} href="/plan" linkLabel="Ver plan">
      <div className="space-y-5">
        {items.length === 0 ? (
          <div className="space-y-3 py-2 text-center">
            <p className="text-sm text-muted">Agrega el arriendo o tus suscripciones para ver aquí qué falta por pagar este mes.</p>
            <Link
              href="/recurrentes?nuevo=1"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition-transform duration-150 ease-ui active:scale-[0.97]"
            >
              <Plus aria-hidden weight="bold" className="size-4" />
              Nuevo recurrente
            </Link>
          </div>
        ) : (
          <>
            {expense.total > 0 && <ScheduleTotalsBlock expense={expense} income={income} />}
            {due.length === 0 ? (
              <p className="text-sm text-muted">Todo lo de este mes está pagado.</p>
            ) : (
              <div>
                <h3 className="mb-1 text-xs font-medium text-muted uppercase">Por pagar</h3>
                <ul className="-mx-4 divide-y divide-border border-y border-border">
                  <ScheduleRows items={due.slice(0, VISIBLE)} categories={categories} today={today} inPlace />
                </ul>
                {hidden > 0 && (
                  <Link href="/plan" className="block pt-2.5 text-xs text-muted hover:text-foreground">
                    y {hidden} más este mes ›
                  </Link>
                )}
              </div>
            )}
          </>
        )}

        {money && (
          <ul className="-mx-4 divide-y divide-border border-y border-border text-sm">
            {loans.length > 0 && (
              <li>
                <MoneyLink href="/prestamos" icon={<Handshake aria-hidden className="size-4" />} text={loans.join(" · ")} />
              </li>
            )}
            {plan.goals.total > 0 && (
              <li>
                <MoneyLink
                  href="/metas"
                  icon={<PiggyBank aria-hidden className="size-4" />}
                  text={`Apartado en metas ${formatCOP(plan.goals.total)}`}
                />
              </li>
            )}
          </ul>
        )}
      </div>
    </Panel>
  );
}

function MoneyLink({ href, icon, text }: { href: string; icon: React.ReactNode; text: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 px-4 py-3 transition-colors duration-150 ease-ui hover:bg-border/25 active:bg-border/40"
    >
      <span className="shrink-0 text-muted">{icon}</span>
      <span className="tabular min-w-0 flex-1 truncate">{text}</span>
      <span aria-hidden className="text-muted">
        ›
      </span>
    </Link>
  );
}
