"use client";

import { ArrowCounterClockwise, ArrowDown, ArrowUp, PencilSimple, Trash } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { deleteTransaction, roundTransaction, unroundTransaction } from "@/app/actions";
import { SHEET_HANDLE, sheetPanel } from "@/components/sheet";
import { formatCOP, roundOptions } from "@/lib/money";
import type { TxType } from "@/lib/types";

/** Lo que la hoja necesita de una fila. */
export interface RowTx {
  id: string;
  title: string;
  type: TxType;
  amount: number;
  roundedFrom: number | null;
  /** El detalle para editarlo. */
  href: string;
}

/** Lo que tarda en abrirse la hoja al mantener presionado (como en Android). */
const LONG_PRESS_MS = 450;
/** Si el dedo se mueve más que esto, es un scroll, no una pulsación larga. */
const MOVE_TOLERANCE_PX = 10;

const OpenOptions = createContext<(tx: RowTx) => void>(() => {});

/**
 * Una lista de movimientos con la hoja de opciones (redondear, editar,
 * eliminar) que sale al mantener presionada una fila.
 */
export function TransactionActions({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [tx, setTx] = useState<RowTx | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const inHistory = useRef(false);
  const first = useRef<HTMLButtonElement>(null);

  const show = useCallback((next: RowTx) => {
    setTx(next);
    setError(null);
    setOpen(true);
  }, []);

  // Una entrada en el historial: Atrás cierra la hoja en vez de salir de la página.
  useEffect(() => {
    if (!open) return;
    if (!inHistory.current) {
      window.history.pushState({ ...window.history.state, wastedSheet: true }, "");
      inHistory.current = true;
    }
    first.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    function onPopState() {
      if (!inHistory.current) return;
      inHistory.current = false;
      setOpen(false);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const close = useCallback(() => {
    if (inHistory.current) window.history.back();
    else setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  function run(kind: string, action: () => Promise<{ error?: string } | void>) {
    if (busy) return;
    setBusy(kind);
    setError(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (result?.error) setError(result.error);
        else close();
      } catch {
        setError("No pude guardarlo. Intenta de nuevo.");
      } finally {
        setBusy(null);
      }
    });
  }

  function edit() {
    if (!tx) return;
    // Reemplaza la entrada de la hoja: Atrás desde el detalle vuelve a la lista.
    inHistory.current = false;
    setOpen(false);
    router.replace(tx.href);
  }

  function remove() {
    if (!tx || !confirm("¿Eliminar este movimiento?")) return;
    run("delete", () => deleteTransaction(tx.id));
  }

  const { up, down } = tx ? roundOptions(tx.amount) : {};
  const option =
    "flex min-h-13 w-full items-center gap-3 px-4 text-left transition-colors active:bg-border/40 disabled:opacity-60";
  const icon = (node: ReactNode, kind?: string) => (
    <span aria-hidden className={`flex w-6 shrink-0 justify-center text-muted ${kind && busy === kind ? "animate-pulse" : ""}`}>
      {node}
    </span>
  );

  return (
    <OpenOptions value={show}>
      {children}
      <div className={`fixed inset-0 z-40 ${open ? "" : "pointer-events-none"}`} inert={!open}>
        <div
          aria-hidden
          onClick={close}
          className={`absolute inset-0 bg-black/40 transition-opacity duration-200 ease-ui ${open ? "opacity-100" : "opacity-0"}`}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={tx?.title ?? "Opciones"}
          className={sheetPanel(open)}
        >
          <div className={SHEET_HANDLE} aria-hidden />
          {tx && (
            <>
              <div className="mb-3 flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <h2 className="line-clamp-2 text-lg font-semibold break-words">{tx.title}</h2>
                  <p className="truncate font-mono text-[15px] tracking-tight text-muted">
                    {tx.type === "income" ? "+" : "-"}
                    {formatCOP(tx.amount)}
                    {tx.roundedFrom ? ` · antes ${formatCOP(tx.roundedFrom)}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Cerrar"
                  className="grid size-10 shrink-0 place-items-center rounded-xl text-xl text-muted active:scale-[0.97]"
                >
                  ✕
                </button>
              </div>
              <div className="divide-y divide-border overflow-hidden rounded-xl bg-surface ring-1 ring-border">
                {up !== undefined && (
                  <button ref={first} type="button" disabled={!!busy} onClick={() => run("up", () => roundTransaction(tx.id, "up"))} className={option}>
                    {icon(<ArrowUp className="size-5" />, "up")}
                    <span className="py-3">Redondear a {formatCOP(up)}</span>
                  </button>
                )}
                {down !== undefined && (
                  <button type="button" disabled={!!busy} onClick={() => run("down", () => roundTransaction(tx.id, "down"))} className={option}>
                    {icon(<ArrowDown className="size-5" />, "down")}
                    <span className="py-3">Redondear a {formatCOP(down)}</span>
                  </button>
                )}
                {tx.roundedFrom !== null && (
                  <button
                    ref={up === undefined ? first : undefined}
                    type="button"
                    disabled={!!busy}
                    onClick={() => run("unround", () => unroundTransaction(tx.id))}
                    className={option}
                  >
                    {icon(<ArrowCounterClockwise className="size-5" />, "unround")}
                    <span className="py-3">Volver a {formatCOP(tx.roundedFrom)}</span>
                  </button>
                )}
                <button
                  ref={up === undefined && tx.roundedFrom === null ? first : undefined}
                  type="button"
                  disabled={!!busy}
                  onClick={edit}
                  className={option}
                >
                  {icon(<PencilSimple className="size-5" />)}
                  <span className="py-3">Editar</span>
                </button>
                <button type="button" disabled={!!busy} onClick={remove} className={`${option} text-danger`}>
                  {icon(<Trash className="size-5" />, "delete")}
                  <span className="py-3">Eliminar</span>
                </button>
              </div>
              {error && (
                <p className="mt-3 px-1 text-sm text-danger" aria-live="polite">
                  {error}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </OpenOptions>
  );
}

/**
 * Una fila: tocar abre el detalle; mantener presionado (o clic derecho) abre la
 * hoja de opciones sin navegar.
 */
export function PressableRow({ tx, className, children }: { tx: RowTx; className: string; children: ReactNode }) {
  const open = useContext(OpenOptions);
  const timer = useRef<number | undefined>(undefined);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);

  const cancel = useCallback(() => {
    window.clearTimeout(timer.current);
    origin.current = null;
  }, []);
  useEffect(() => cancel, [cancel]);

  function trigger() {
    cancel();
    fired.current = true;
    navigator.vibrate?.(10);
    open(tx);
  }

  return (
    <Link
      href={tx.href}
      draggable={false}
      // Sin selección de texto ni el menú del navegador para enlaces: la pulsación larga es nuestra.
      className={`${className} select-none [-webkit-touch-callout:none]`}
      onPointerDown={(event) => {
        fired.current = false;
        if (event.pointerType === "mouse") return;
        origin.current = { x: event.clientX, y: event.clientY };
        timer.current = window.setTimeout(trigger, LONG_PRESS_MS);
      }}
      onPointerMove={(event) => {
        const from = origin.current;
        if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) > MOVE_TOLERANCE_PX) cancel();
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onPointerLeave={cancel}
      onContextMenu={(event) => {
        event.preventDefault();
        if (!fired.current) trigger();
      }}
      onClick={(event) => {
        if (!fired.current) return;
        event.preventDefault();
        fired.current = false;
      }}
    >
      {children}
    </Link>
  );
}
