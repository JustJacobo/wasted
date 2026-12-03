import { GearSix, Tray } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { after, userAgent } from "next/server";
import { Suspense } from "react";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import {
  active,
  getCategories,
  getMailOverview,
  getMoneyOverview,
  getPendingCount,
  getPlan,
  getRecentTransactions,
  getReport,
  getRules,
  getSummary,
  getToClassifyCount,
  getUpcoming,
} from "@/lib/data";
import { todayIn } from "@/lib/dates";
import { onAppOpen } from "@/lib/on-open";
import { payableForRule } from "@/lib/recurring-suggest";
import { ACCENT_COOKIE, MODE_COOKIE, parseAccent, parseMode } from "@/lib/theme";
import type { UpcomingCharge } from "@/lib/week-plan";
import { ScreenHeader } from "@/components/screen-header";
import { AppearanceSync } from "./appearance-sync";
import { AddLauncher } from "./add/add-launcher";
import { ClassifyRow } from "./classify-row";
import { Panel, PanelSkeleton } from "./dashboard/panel";
import { MailPanel } from "./dashboard/mail-panel";
import { PlanPanel } from "./dashboard/plan-panel";
import { ReportPanel } from "./dashboard/report-panel";
import { MailCheck } from "./mail-check";
import { MoneyRows } from "./money-rows";
import { dashboardHref } from "./reportes/period-nav";
import { SummaryCard } from "./summary-card";
import { TransactionList } from "./transaction-list";
import { UpcomingCharges } from "./upcoming-charges";

/** La fecha bajo el saludo, en el computador: "jueves, 3 de diciembre". */
const longDay = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** Una columna del tablero que baja sola si no cabe en la pantalla (en lg, la de la derecha). */
const column = "lg:-mx-1 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:px-1 lg:pt-5 lg:pb-6 lg:[scrollbar-width:thin]";
/** Lo mismo para cada columna en xl, cuando el contenedor de la derecha se reparte (`contents`). */
const columnXl = "xl:-mx-1 xl:min-h-0 xl:self-stretch xl:overflow-y-auto xl:overscroll-contain xl:px-1 xl:pt-5 xl:pb-6 xl:[scrollbar-width:thin]";

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

/**
 * El recurrente que se paga al abrir (?recurrente=<regla>&ocurrencia=<fecha>, desde el Plan):
 * la fecha de "Próximos" si está; si no (más adelante en el mes), la que describen los parámetros.
 */
function chargeFromParams(params: Record<string, string | string[] | undefined>, upcoming: UpcomingCharge[]): UpcomingCharge | null {
  const ruleId = z.uuid().safeParse(params.recurrente).data;
  if (!ruleId) return null;
  const occurrence = z.iso.date().safeParse(params.ocurrencia).data;
  const exact = occurrence && upcoming.find((c) => c.ruleId === ruleId && c.occurrence === occurrence);
  if (exact) return exact;
  const amount = Number(one(params.monto));
  if (occurrence && Number.isInteger(amount) && amount > 0) {
    const tx = z.uuid().safeParse(params.tx).data ?? null;
    return {
      ruleId,
      occurrence,
      day: z.iso.date().safeParse(params.dia).data ?? occurrence,
      type: params.nuevo === "ingreso" ? "income" : "expense",
      amount,
      description: (one(params.nombre) ?? "").slice(0, 200),
      categoryId: z.uuid().safeParse(params.categoria).data ?? null,
      pending: tx !== null,
      txId: tx,
    };
  }
  return payableForRule(upcoming, ruleId);
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const today = todayIn();

  // El Dashboard ahora es la pestaña Reportes; los enlaces viejos (correos, accesos) siguen sirviendo.
  if (params.vista === "dashboard") {
    redirect(dashboardHref(params.periodo === "mes" ? "mes" : "semana", z.iso.date().safeParse(params.fecha).data ?? today));
  }

  // En el computador (o una tableta) el inicio es un tablero: también la semana de Reportes, el
  // Plan del mes y el correo. En el celular no se piden, así el inicio sigue igual de liviano.
  const desk = userAgent({ headers: await headers() }).device.type !== "mobile";
  // Arrancan junto con lo demás; cada panel las espera dentro de <Suspense>, sin frenar el saldo.
  const report = desk ? getReport("semana", today, today) : null;
  const plan = desk ? getPlan(today) : null;
  const mail = desk ? getMailOverview(today) : null;
  // Si la página falla antes de pintar los paneles, su error no queda sin manejar.
  report?.catch(() => {});
  plan?.catch(() => {});
  mail?.catch(() => {});

  const [{ name, userId, supabase }, summary, categories, rules, transactions, pendingCount, upcoming, money, toClassify] =
    await Promise.all([
      requireUser(),
      getSummary(today),
      getCategories(),
      getRules(),
      getRecentTransactions(),
      getPendingCount(),
      getUpcoming(today),
      getMoneyOverview(),
      getToClassifyCount(today),
    ]);

  // Después de responder, sin frenar la carga: recurrentes vencidos. El correo lo pide `MailCheck`.
  after(() => onAppOpen(userId, today));

  // Dispositivo nuevo: sin cookies de apariencia, se trae lo guardado en la cuenta.
  const jar = await cookies();
  const needsSync = !jar.has(ACCENT_COOKIE) || !jar.has(MODE_COOKIE);
  const saved = needsSync
    ? (await supabase.from("user_settings").select("accent, color_mode").maybeSingle()).data
    : null;

  // La lista y "Ver historial completo": en el tablero, dentro del panel que baja por dentro.
  const recentList = (inPanel: boolean) => (
    <>
      <TransactionList
        transactions={transactions}
        categories={categories}
        today={today}
        className={inPanel ? "mt-6 space-y-6 lg:mt-0 lg:space-y-5" : undefined}
      />
      {transactions.length > 0 && (
        <Link
          href="/movimientos"
          className="mt-4 block rounded-xl py-3 text-center text-sm font-medium text-muted transition-colors duration-150 ease-ui hover:text-foreground active:scale-[0.98] lg:mt-2 lg:pb-0"
        >
          Ver historial completo →
        </Link>
      )}
    </>
  );

  return (
    <>
      {/* En el tablero, también sin novedades: el panel del correo muestra cuándo se revisó. */}
      <MailCheck refreshAfterSync={desk} />
      {needsSync && (
        <AppearanceSync accent={parseAccent(saved?.accent)} mode={parseMode(saved?.color_mode)} />
      )}
      {/* Computador: un tablero del alto de la pantalla, en tres columnas (dos entre 1024 y 1279 px).
          El saldo y los movimientos, cuya lista baja por dentro; la semana de Reportes; la bandeja,
          el Plan del mes y el correo. Cada columna baja sola si no cabe. El celular sigue en una columna. */}
      <main
        className={`mx-auto max-w-lg px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-44 ${
          desk
            ? "lg:grid lg:h-dvh lg:max-w-7xl lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:grid-rows-[auto_auto_minmax(0,1fr)] lg:gap-x-8 lg:px-8 lg:pt-4 lg:pb-0 xl:grid-cols-3 xl:gap-x-6"
            : ""
        }`}
      >
        <div className="lg:col-span-full">
          <ScreenHeader
            title={`Hola, ${name.split(" ")[0]}`}
            action={
              <Link href="/ajustes" aria-label="Ajustes" className="-mr-2 grid size-11 place-items-center rounded-xl text-muted active:scale-[0.97] lg:hidden">
                <GearSix aria-hidden className="size-6" />
              </Link>
            }
          />
          {desk && (
            <p className="-mt-1 hidden text-sm text-muted first-letter:uppercase lg:block">
              {longDay.format(new Date(`${today}T12:00:00Z`))}
            </p>
          )}
        </div>
        <div className={desk ? "lg:col-start-1 lg:row-start-2 lg:pt-5" : undefined}>
          <SummaryCard summary={summary} upcoming={upcoming} today={today} card={desk} />
        </div>
        {/* A la derecha en lg (Reportes arriba del Plan); en xl, `contents` reparte cada uno en su columna.
            `-mx-1 px-1`: el borde de las tarjetas no se corta en el contenedor que baja. */}
        <div className={desk ? `lg:col-start-2 lg:row-span-2 lg:row-start-2 lg:space-y-6 ${column} xl:contents xl:space-y-0` : undefined}>
          {report && (
            <div className={`hidden lg:block xl:col-start-2 xl:row-span-2 xl:row-start-2 ${columnXl}`}>
              <Suspense fallback={<PanelSkeleton rows={7} />}>
                <ReportPanel report={report} today={today} />
              </Suspense>
            </div>
          )}
          {/* En el tablero, las filas y los paneles van separados por igual. */}
          <div className={desk ? `lg:space-y-3 lg:*:mt-0 xl:col-start-3 xl:row-span-2 xl:row-start-2 ${columnXl}` : undefined}>
            {pendingCount > 0 && (
              <Link
                href="/bandeja"
                className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-surface px-4 py-3 text-sm ring-1 ring-border transition-colors duration-150 ease-ui hover:bg-border/25 active:scale-[0.99]"
              >
                <span>
                  <Tray aria-hidden className="mr-2 inline size-4 align-[-2px] text-muted" />
                  {pendingCount === 1 ? "1 movimiento por revisar" : `${pendingCount} movimientos por revisar`}
                </span>
                <span aria-hidden className="text-muted">
                  ›
                </span>
              </Link>
            )}
            <ClassifyRow count={toClassify} />
            {/* En el tablero, el panel del Plan ya muestra préstamos, metas y lo que viene. */}
            <div className={desk ? "lg:hidden" : undefined}>
              <MoneyRows {...money} />
              <UpcomingCharges upcoming={upcoming} categories={categories} today={today} />
            </div>
            {plan && (
              <div className="hidden lg:block">
                <Suspense fallback={<PanelSkeleton rows={5} />}>
                  <PlanPanel plan={plan} categories={categories} today={today} />
                </Suspense>
              </div>
            )}
            {mail && (
              <div className="hidden lg:block">
                {/* Sin esqueleto: quien no tiene el correo conectado no ve nada aquí. */}
                <Suspense fallback={null}>
                  <MailPanel mail={mail} categories={categories} today={today} />
                </Suspense>
              </div>
            )}
          </div>
        </div>
        {/* Columna 1, debajo del saldo: la lista ocupa lo que queda de alto y baja por dentro.
            Va al final para que en el celular siga después de la bandeja y lo que viene. */}
        {desk ? (
          <div className="lg:col-start-1 lg:row-start-3 lg:flex lg:min-h-0 lg:flex-col lg:pt-6 lg:pb-6">
            <Panel id="panel-movimientos" title="Últimos movimientos" href="/movimientos" linkLabel="Ver todos" fromLg fill>
              {/* Los días quedan arriba mientras la lista baja. */}
              <div className="lg:pt-2 lg:[&_section>h2]:sticky lg:[&_section>h2]:top-0 lg:[&_section>h2]:z-10 lg:[&_section>h2]:bg-surface lg:[&_section>h2]:py-1">
                {recentList(true)}
              </div>
            </Panel>
          </div>
        ) : (
          <div>{recentList(false)}</div>
        )}
      </main>
      <AddLauncher
        categories={active(categories)}
        rules={rules}
        usage={transactions}
        upcoming={upcoming}
        initialType={params.nuevo === "ingreso" ? "income" : "expense"}
        initialCharge={chargeFromParams(params, upcoming)}
        requested={params.nuevo === "gasto" || params.nuevo === "ingreso"}
      />
    </>
  );
}
