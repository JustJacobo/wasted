"use client";

import { useEffect, useRef, useState } from "react";
import { CategoryIcon } from "@/components/category-icon";
import { addDays, formatShortDay, todayIn } from "@/lib/dates";
import { formatCOP } from "@/lib/money";
import type { Category, TxType } from "@/lib/types";

export function CategoryStep({
  type,
  amount,
  categories,
  date,
  onDate,
  note,
  onNote,
  selectedId,
  onSelect,
  onBack,
  onSubmit,
  pending,
  error,
  payToggle,
  paying,
}: {
  type: TxType;
  amount: number;
  categories: Category[];
  date: string;
  onDate: (date: string) => void;
  note: string;
  onNote: (note: string) => void;
  selectedId: string | null;
  onSelect: (categoryId: string) => void;
  onBack: () => void;
  onSubmit: () => void;
  pending: boolean;
  error: string | null;
  /** "Es el pago de Arriendo", si hay un recurrente que coincide. */
  payToggle?: React.ReactNode;
  /** El nombre del recurrente que se marca pagado al guardar. */
  paying?: string | null;
}) {
  const today = todayIn();
  const yesterday = addDays(today, -1);
  const isOther = date !== today && date !== yesterday;
  const [showNote, setShowNote] = useState(note !== "");
  const datePicker = useRef<HTMLInputElement>(null);
  const selected = categories.find((c) => c.id === selectedId);

  // En computador: 1–9 eligen la categoría (en el orden de la cuadrícula) y
  // Backspace vuelve al monto, salvo mientras se escribe la nota.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const pick = /^[1-9]$/.test(event.key) ? categories[Number(event.key) - 1] : undefined;
      if (pick) onSelect(pick.id);
      else if (event.key === "Backspace") onBack();
      else return;
      event.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [categories, onSelect, onBack]);

  function openPicker() {
    const input = datePicker.current;
    if (!input) return;
    try {
      input.showPicker();
    } catch {
      input.focus();
    }
  }

  const segment = (active: boolean) =>
    `flex h-11 min-w-0 items-center justify-center gap-1 rounded-xl px-2 text-sm font-medium transition-[background-color,color,transform] duration-150 ease-ui active:scale-[0.97] ${
      active ? "bg-foreground text-background" : "text-foreground"
    }`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Volver al monto"
          className="grid size-10 shrink-0 place-items-center rounded-xl text-xl active:scale-[0.97]"
        >
          ←
        </button>
        <p className="tabular min-w-0 flex-1 truncate text-2xl font-bold tracking-tight">
          <span className={type === "income" ? "text-accent-ink" : ""}>
            {type === "income" ? "+" : "-"}
            {formatCOP(amount)}
          </span>
        </p>
      </div>

      {payToggle}

      <fieldset>
        <legend className="mb-2 px-1 text-sm text-muted">Fecha</legend>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-background p-1 ring-1 ring-border">
          <button
            type="button"
            onClick={() => onDate(today)}
            aria-pressed={date === today}
            className={segment(date === today)}
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={() => onDate(yesterday)}
            aria-pressed={date === yesterday}
            className={segment(date === yesterday)}
          >
            Ayer
          </button>
          <button
            type="button"
            onClick={openPicker}
            aria-pressed={isOther}
            className={`relative ${segment(isOther)}`}
          >
            <span aria-hidden>📅</span>
            <span className="truncate">{isOther ? formatShortDay(date) : "Otra"}</span>
            <input
              ref={datePicker}
              type="date"
              max={today}
              value={date}
              onChange={(e) => e.target.value && onDate(e.target.value)}
              tabIndex={-1}
              aria-label="Elegir otra fecha"
              className="pointer-events-none absolute inset-0 opacity-0"
            />
          </button>
        </div>
      </fieldset>

      {showNote ? (
        <input
          autoFocus
          value={note}
          onChange={(e) => onNote(e.target.value)}
          maxLength={200}
          placeholder="Nota (opcional)"
          aria-label="Nota"
          enterKeyHint="done"
          className="h-12 rounded-xl border border-border bg-background px-4 outline-none placeholder:text-muted focus:border-foreground"
        />
      ) : (
        <button
          type="button"
          onClick={() => setShowNote(true)}
          className="self-start rounded-lg px-1 text-sm text-muted active:scale-[0.97]"
        >
          + Nota (opcional)
        </button>
      )}

      <fieldset>
        <legend className="mb-2 px-1 text-sm text-muted">Categoría</legend>
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-4">
          {categories.map((c, index) => {
            const active = c.id === selectedId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelect(c.id)}
                aria-pressed={active}
                aria-keyshortcuts={index < 9 ? String(index + 1) : undefined}
                className={`relative flex h-20 flex-col items-center justify-center gap-1 rounded-xl px-1 transition-[background-color,color,transform,box-shadow] duration-150 ease-ui active:scale-[0.97] ${
                  active
                    ? "bg-foreground text-background ring-2 ring-foreground"
                    : "bg-background ring-1 ring-border"
                }`}
              >
                {index < 9 && (
                  <kbd aria-hidden className="absolute top-1.5 left-2 hidden font-mono text-[11px] opacity-60 desk:block">
                    {index + 1}
                  </kbd>
                )}
                <CategoryIcon category={c} className="size-6 text-2xl" />
                <span className="w-full truncate text-center text-xs">{c.name}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={onSubmit}
        disabled={!selected || pending}
        className={`tabular sticky bottom-0 h-14 truncate rounded-xl px-4 text-lg font-semibold transition-[transform,opacity] duration-150 ease-ui active:scale-[0.98] disabled:opacity-30 ${
          type === "income" ? "bg-accent text-on-accent" : "bg-foreground text-background"
        }`}
      >
        {pending
          ? "Guardando…"
          : !selected
            ? "Elige una categoría"
            : paying
              ? `Marcar pagado · ${paying}`
              : `Agregar ${type === "income" ? "ingreso" : "gasto"} · ${selected.name}`}
      </button>
    </div>
  );
}
