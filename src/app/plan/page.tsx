import { Handshake, PiggyBank, Plus } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { ListRow, ListSection } from "@/components/list";
import { ScreenHeader } from "@/components/screen-header";
import { TabBar } from "@/components/tab-bar";
import { getCategories, getPlan } from "@/lib/data";
import { formatMonth, todayIn } from "@/lib/dates";
import { formatCOP } from "@/lib/money";
import { Progress, ScheduleRows, ScheduleTotalsBlock } from "./schedule-list";

/**
 * Plan: lo que se repite y lo que está aparte del día a día. Los pagos fijos
 * del mes (qué falta y qué ya se pagó), los préstamos abiertos y las metas.
 */
export default async function PlanPage() {
  const today = todayIn();
  const [plan, categories] = await Promise.all([getPlan(today), getCategories()]);
  const { items, expense, income } = plan.schedule;
  const { owedToMe, iOwe, open } = plan.loans;
  const loansSummary = [owedToMe > 0 && `Te deben ${formatCOP(owedToMe)}`, iOwe > 0 && `Debes ${formatCOP(iOwe)}`].filter(Boolean).join(" · ");

  return (
    <>
      <main className="mx-auto max-w-lg space-y-7 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-32 lg:max-w-5xl lg:px-8 lg:pt-4 lg:pb-16">
        <ScreenHeader title="Plan" />

        {/* En pantallas anchas, los pagos fijos a la izquierda y préstamos y metas a la derecha. */}
        <div className="space-y-7 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-x-10 lg:space-y-0">
          <section className="space-y-3">
            <div className="flex min-h-6 items-center justify-between gap-3 px-1">
              <h2 className="text-sm font-medium text-muted">Pagos fijos · {formatMonth(plan.from)}</h2>
              {(plan.active > 0 || plan.paused > 0) && (
                <Link href="/recurrentes" className="text-sm font-medium text-muted active:opacity-70">
                  Administrar
                </Link>
              )}
            </div>

            {items.length === 0 ? (
              <div className="space-y-3 rounded-xl bg-surface px-5 py-6 text-center ring-1 ring-border">
                <p className="text-sm text-muted">
                  Agrega el arriendo, tus suscripciones o la cuota semanal: aquí verás qué falta por pagar este mes y lo
                  marcas pagado con un toque.
                </p>
                <Link
                  href="/recurrentes?nuevo=1"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-foreground px-4 text-sm font-semibold text-background active:scale-[0.97]"
                >
                  <Plus aria-hidden weight="bold" className="size-4" />
                  Nuevo recurrente
                </Link>
              </div>
            ) : (
              <>
                {expense.total > 0 && (
                  <div className="rounded-xl bg-surface p-4 ring-1 ring-border">
                    <ScheduleTotalsBlock expense={expense} income={income} />
                  </div>
                )}

                <ul className="divide-y divide-border overflow-hidden rounded-xl bg-surface ring-1 ring-border">
                  <ScheduleRows items={items} categories={categories} today={today} />
                  <li>
                    <ListRow href="/recurrentes?nuevo=1" icon={<Plus aria-hidden className="size-5" />} title="Nuevo recurrente" trailing={<span />} />
                  </li>
                </ul>
              </>
            )}
          </section>

          <div className="space-y-7">
            <ListSection
              title="Préstamos"
              note={open.length === 0 ? "Anota lo que prestas o te prestan: no cuenta como gasto, pero sí en lo que te queda." : undefined}
            >
              {open.length === 0 ? (
                <ListRow href="/prestamos" icon={<Handshake aria-hidden className="size-5" />} title="Anotar un préstamo" />
              ) : (
                <>
                  <ListRow href="/prestamos" icon={<Handshake aria-hidden className="size-5" />} title={loansSummary} />
                  {open.slice(0, 3).map((l) => (
                    <ListRow
                      key={l.id}
                      href="/prestamos"
                      title={l.person}
                      subtitle={l.direction === "lent" ? "Te debe" : "Le debes"}
                      value={formatCOP(l.outstanding)}
                    />
                  ))}
                </>
              )}
            </ListSection>

            {plan.goals.items.length === 0 ? (
              <ListSection title="Metas" note="Aparta plata para algo (un viaje, un colchón): sale de lo que te queda sin contar como gasto.">
                <ListRow href="/metas" icon={<PiggyBank aria-hidden className="size-5" />} title="Crear una meta" />
              </ListSection>
            ) : (
              <ListSection title={`Metas · ${formatCOP(plan.goals.total)} apartados`}>
                {plan.goals.items.map((g) => (
                  <Link key={g.id} href="/metas" className="block space-y-2 px-4 py-3.5 transition-colors active:bg-border/40">
                    <span className="flex items-baseline gap-3">
                      <span className="line-clamp-2 min-w-0 flex-1">{g.name}</span>
                      <span className="tabular shrink-0 text-sm text-muted">
                        {formatCOP(g.saved)}
                        {g.target ? ` de ${formatCOP(g.target)}` : ""}
                      </span>
                    </span>
                    {g.progress !== null && <Progress value={g.progress} label={`${g.name}: ${Math.round(g.progress * 100)} %`} />}
                  </Link>
                ))}
              </ListSection>
            )}

            {plan.paused > 0 && (
              <p className="px-1 text-xs text-muted">
                {plan.paused === 1 ? "1 recurrente en pausa." : `${plan.paused} recurrentes en pausa.`} Se reanudan en Administrar.
              </p>
            )}
          </div>
        </div>
      </main>
      <TabBar />
    </>
  );
}
