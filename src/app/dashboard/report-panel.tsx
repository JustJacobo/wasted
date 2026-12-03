import { formatCOP, sizeForLength } from "@/lib/money";
import type { Report } from "@/lib/report";
import { CategoryBars } from "../reportes/category-bars";
import { DailyChart } from "../reportes/daily-chart";
import { Delta } from "../reportes/delta";
import { Panel } from "./panel";

const PERIOD = "la semana anterior";
/** Las categorías que caben en el panel; el resto, en Reportes. */
const TOP_CATEGORIES = 5;

/** Panel "Esta semana" del inicio: lo gastado, cómo va contra la semana anterior y en qué. */
export async function ReportPanel({ report: pending, today }: { report: Promise<Report>; today: string }) {
  const report = await pending;
  const empty = report.expense === 0 && report.income === 0;
  const balance = report.income - report.expense;
  const spent = formatCOP(report.expense);

  return (
    <Panel id="panel-semana" title="Esta semana" href="/reportes" linkLabel="Ver reportes">
      {empty ? (
        <p className="py-6 text-center text-sm text-muted">Todavía no hay movimientos esta semana.</p>
      ) : (
        <div className="space-y-5">
          <div>
            <p className="text-sm text-muted">Gastaste</p>
            <p
              className={`tabular mt-0.5 font-semibold tracking-[-0.04em] ${sizeForLength(
                spent,
                [
                  [11, "text-4xl"],
                  [14, "text-3xl"],
                  [17, "text-2xl"],
                ],
                "text-xl",
              )}`}
            >
              {spent}
            </p>
            <p className="mt-1">
              <Delta current={report.expense} previous={report.previousExpense} upIsGood={false} periodName={PERIOD} />
            </p>
          </div>

          <dl className="divide-y divide-border border-y border-border text-sm">
            <Stat label="Ingresos" value={formatCOP(report.income)} />
            <Stat label="Balance" value={`${balance < 0 ? "-" : "+"}${formatCOP(Math.abs(balance))}`} />
            <Stat label="Promedio diario" value={formatCOP(report.dailyAverage)} />
          </dl>

          <DailyChart kind="semana" days={report.days} dailyAverage={report.dailyAverage} today={today} />

          {report.byCategory.length > 0 && (
            <CategoryBars
              slices={report.byCategory.slice(0, TOP_CATEGORIES)}
              periodName={PERIOD}
              month={report.range.start.slice(0, 7)}
            />
          )}
        </div>
      )}
    </Panel>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="tabular min-w-0 truncate font-medium">{value}</dd>
    </div>
  );
}
