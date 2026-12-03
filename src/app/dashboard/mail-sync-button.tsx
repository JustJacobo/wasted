"use client";

import { ArrowsClockwise } from "@phosphor-icons/react/dist/ssr";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { syncMailNow } from "../bandeja/actions";

/** "Revisar correo ahora" del panel: revisa, dice qué llegó y vuelve a pedir el inicio. */
export function MailSyncButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setMessage(null);
            const result = await syncMailNow();
            setMessage(result.error ?? result.message);
            // También sin novedades: "Revisado hace…" pasa a "hace un momento".
            router.refresh();
          })
        }
        className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-background text-sm font-medium ring-1 ring-border transition-[background-color,scale] duration-150 ease-ui hover:bg-border/25 active:scale-[0.98] disabled:opacity-60"
      >
        <ArrowsClockwise aria-hidden className={`size-4 ${pending ? "motion-safe:animate-spin" : ""}`} />
        {pending ? "Revisando el correo…" : "Revisar correo ahora"}
      </button>
      <p className="min-h-5 px-1 text-center text-xs text-muted" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
