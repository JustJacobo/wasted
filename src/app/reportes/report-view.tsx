import type { PeriodKind, Report } from "@/lib/report";
import { CategoryBars } from "./category-bars";
import { CategoryDonut } from "./category-donut";
import { DailyChart } from "./daily-chart";
import { PeriodNav } from "./period-nav";
import { SendReportButton } from "./send-report-button";
import { StatTiles } from "./stat-tiles";

// En computador (`lg`) los gráficos van de a dos por fila. En el celular estos
// contenedores no pintan nada: queda la misma columna con `space-y-4`.
const pair = "space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-12 lg:space-y-0";

/** Contenido del dashboard: navegación de periodo, cifras y gráficos. */
export function ReportView({
  kind,
  report,
  today,
}: {
  kind: PeriodKind;
  report: Report;
  today: string;
}) {
  const periodName = kind === "semana" ? "la semana anterior" : "el mes anterior";
  const empty = report.expense === 0 && report.income === 0;

  return (
    <div className="space-y-4 lg:space-y-8">
      <PeriodNav kind={kind} range={report.range} today={today} />

      {empty ? (
        <p className="rounded-xl bg-surface px-5 py-10 text-center text-sm text-muted ring-1 ring-border">
          No hay movimientos en este periodo.
        </p>
      ) : (
        <>
          <div className={pair}>
            {/* Las cifras no traen la línea de arriba que sí traen los gráficos: en la
                cuadrícula se la pone el contenedor para que las dos columnas empiecen
                igual (pt-3 más el pt-2 de las cifras da el pt-5 de los gráficos). */}
            <div className="lg:border-t lg:border-border lg:pt-3">
              <StatTiles report={report} periodName={periodName} />
            </div>
            <DailyChart
              key={`${kind}-${report.range.start}`}
              kind={kind}
              days={report.days}
              dailyAverage={report.dailyAverage}
              today={today}
            />
          </div>
          {report.byCategory.length > 0 && (
            <div className={pair}>
              {report.byCategory.length > 1 && (
                // La dona acompaña la lista de categorías mientras se recorre.
                <div className="lg:sticky lg:top-6">
                  <CategoryDonut key={`dona-${kind}-${report.range.start}`} slices={report.byCategory} />
                </div>
              )}
              <CategoryBars
                slices={report.byCategory}
                periodName={periodName}
                month={report.range.start.slice(0, 7)}
              />
            </div>
          )}
          {/* En computador el botón ocupa el ancho de una columna, no el de la página. */}
          <div className="lg:grid lg:grid-cols-2 lg:gap-x-12">
            <SendReportButton
              key={`enviar-${kind}-${report.range.start}`}
              kind={kind}
              anchor={report.range.start}
            />
          </div>
        </>
      )}
    </div>
  );
}
