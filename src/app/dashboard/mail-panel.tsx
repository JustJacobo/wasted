import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import { categoryColorVar } from "@/lib/category-colors";
import type { MailOverview } from "@/lib/data";
import { formatAgo, formatDay } from "@/lib/dates";
import { formatCOP } from "@/lib/money";
import type { Category } from "@/lib/types";
import { MailSyncButton } from "./mail-sync-button";
import { Panel } from "./panel";

/**
 * Panel del correo en el inicio: cuándo se revisó, qué llegó esta semana, lo
 * último que entró y "Revisar correo ahora". Solo para quien tiene el buzón conectado.
 */
export async function MailPanel({
  mail: pending,
  categories,
  today,
}: {
  mail: Promise<MailOverview | null>;
  categories: Category[];
  today: string;
}) {
  const mail = await pending;
  if (!mail) return null;
  const byId = new Map(categories.map((c) => [c.id, c]));
  const { recorded, pending: toReview } = mail.week;
  const week = [
    recorded > 0 && `${recorded} ${recorded === 1 ? "registrado" : "registrados"}`,
    toReview > 0 && `${toReview} por revisar`,
  ].filter(Boolean);

  return (
    <Panel id="panel-correo" title="Correo" href="/bandeja" linkLabel="Bandeja">
      <div className="space-y-4">
        <div className="space-y-1 text-sm">
          <p className="flex items-center gap-2">
            <span aria-hidden className={`size-2 shrink-0 rounded-full ${mail.enabled ? "bg-accent" : "bg-muted"}`} />
            {!mail.enabled
              ? "En pausa (se activa en Ajustes › Conexiones)"
              : mail.lastSyncedAt
                ? `Revisado ${formatAgo(mail.lastSyncedAt)}`
                : "Todavía no se ha revisado"}
          </p>
          <p className="tabular text-muted">
            {week.length > 0 ? `Esta semana: ${week.join(" · ")}` : "Esta semana no ha llegado nada del correo."}
          </p>
        </div>

        {mail.recent.length > 0 && (
          <div>
            <h3 className="mb-1 text-xs font-medium text-muted uppercase">Lo último</h3>
            <ul className="divide-y divide-border border-y border-border">
              {mail.recent.map((tx) => {
                const category = tx.category_id ? byId.get(tx.category_id) : undefined;
                const waiting = tx.status === "pending";
                return (
                  <li key={tx.id}>
                    <Link
                      href={waiting ? "/bandeja" : `/movimientos/${tx.id}`}
                      className="-mx-1 flex items-center gap-3 rounded-lg px-1 py-2.5 transition-colors duration-150 ease-ui hover:bg-border/25"
                    >
                      <span className="flex shrink-0" style={{ color: categoryColorVar(category?.color) }}>
                        <CategoryIcon category={category} className="size-5 text-xl" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{tx.description || tx.merchant || category?.name || "Sin categoría"}</span>
                        <span className="block truncate text-xs text-muted">
                          {formatDay(tx.occurred_on, today)}
                          {waiting && <span className="text-foreground"> · Por revisar</span>}
                        </span>
                      </span>
                      <span className={`shrink-0 font-mono text-sm tracking-tight ${tx.type === "income" ? "text-accent-ink" : ""}`}>
                        {tx.type === "income" ? "+" : "-"}
                        {formatCOP(Number(tx.amount))}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {mail.enabled && <MailSyncButton />}
      </div>
    </Panel>
  );
}
