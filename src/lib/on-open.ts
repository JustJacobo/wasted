import "server-only";

import { generateDue } from "@/lib/recurring-run";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyRecurringDue } from "@/lib/telegram/notify";

/**
 * Lo que se hace al abrir la app, dentro de `after()` para no frenar la carga:
 * los recurrentes vencidos (respaldo del cron diario).
 *
 * El correo lo pide la pantalla aparte (`syncMailIfDue`), para mostrar lo nuevo
 * apenas termina.
 */
export async function onAppOpen(userId: string, today: string): Promise<void> {
  try {
    const admin = createAdminClient();
    await notifyRecurringDue(admin, userId, await generateDue(admin, userId, today), today);
  } catch (error) {
    console.error("recurrentes: fallo la generación al abrir", error);
  }
}
