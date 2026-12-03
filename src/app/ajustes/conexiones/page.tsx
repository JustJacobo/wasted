import Link from "next/link";
import { ScreenHeader } from "@/components/screen-header";
import { getSettings } from "@/lib/data";
import { SyncButton } from "../../bandeja/sync-button";
import { MailToggle } from "../mail-toggle";
import { ShortcutsKey } from "../shortcuts-key";
import { TelegramConnect } from "../telegram-connect";
import { lastSync } from "../time";

/** Lo que conecta Wasted con lo de afuera: correo, Telegram y atajos (antes en Ajustes). */
export default async function ConnectionsPage() {
  const { email, mail, telegram, mailSync, apiToken } = await getSettings();

  return (
    <main className="mx-auto max-w-lg space-y-8 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <ScreenHeader title="Conexiones" back="/ajustes" />

      {mail && (
        <section className="space-y-2">
          <h2 className="px-1 text-sm font-medium text-muted">Correo</h2>
          <div className="overflow-hidden rounded-xl bg-surface ring-1 ring-border">
            <MailToggle enabled={mailSync?.enabled ?? true} />
          </div>
          <p className="px-1 text-xs text-muted">
            Lee {email}: avisos de Nequi, viajes de Uber y DiDi, pedidos de Rappi y facturas. Lo claro se registra solo y
            lo dudoso queda en{" "}
            <Link href="/bandeja" className="underline">
              Por revisar
            </Link>
            . {mailSync?.last_synced_at ? `Última revisión: ${lastSync(mailSync.last_synced_at)}.` : "Aún no se ha revisado."}
          </p>
          <SyncButton />
        </section>
      )}

      <section className="space-y-2">
        <h2 className="px-1 text-sm font-medium text-muted">Telegram</h2>
        <TelegramConnect linked={Boolean(telegram)} username={telegram?.username ?? null} />
        <p className="px-1 text-xs text-muted">
          Escríbele al bot “25k almuerzo” para registrar sin abrir la app, y usa /semana o /mes para ver cómo vas. Los
          reportes y avisos de presupuesto también llegan ahí.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="px-1 text-sm font-medium text-muted">Atajos y widgets</h2>
        <ShortcutsKey active={Boolean(apiToken)} lastUsed={apiToken?.last_used_at ? lastSync(apiToken.last_used_at) : null} />
        <p className="px-1 text-xs text-muted">
          Registra desde la pantalla de inicio sin abrir la app: un botón que pide “25k almuerzo”, botones fijos para lo
          de siempre y un widget con lo que te queda. Funciona con Atajos en iPhone y HTTP Shortcuts en Android.
        </p>
      </section>
    </main>
  );
}
