"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { syncMailIfDue } from "./bandeja/actions";

/** Una vez por visita: la revisión del correo no se repite al volver al inicio. */
let checkedThisVisit = false;

/**
 * Al abrir el inicio revisa el correo si pasaron más de `AUTO_SYNC_MINUTES`
 * (lo decide el servidor) y, si llegó algo, vuelve a pedir la página para
 * mostrarlo sin recargar a mano. No pinta nada.
 */
export function MailCheck({ refreshAfterSync = false }: { refreshAfterSync?: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (checkedThisVisit) return;
    checkedThisVisit = true;
    syncMailIfDue()
      .then(({ changed, synced }) => (changed || (refreshAfterSync && synced)) && router.refresh())
      .catch(() => {});
  }, [router, refreshAfterSync]);
  return null;
}
