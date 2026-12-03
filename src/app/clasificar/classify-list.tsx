"use client";

import { useState, useTransition } from "react";
import { CategoryIcon } from "@/components/category-icon";
import type { ToClassify } from "@/lib/classify";
import { formatDay, formatTime } from "@/lib/dates";
import { formatCOP } from "@/lib/money";
import type { Category, TxType } from "@/lib/types";
import { classify } from "./actions";

/** Cuántas categorías se ven de entrada (las más usadas); el resto con "Más". */
const VISIBLE = 6;

/** Las transferencias por clasificar; cada una desaparece al elegir su categoría. */
export function ClassifyList({
  items,
  options,
  today,
}: {
  items: ToClassify[];
  options: Record<TxType, Category[]>;
  today: string;
}) {
  // Se ocultan apenas se guardan, sin esperar a que la página se vuelva a pintar.
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  const left = items.filter((item) => !done.has(item.id));

  if (left.length === 0) {
    return (
      <p className="rounded-xl bg-surface px-5 py-10 text-center text-sm text-muted ring-1 ring-border">
        Nada por clasificar. Cuando hagas una transferencia a alguien que Wasted no reconoce, aparece aquí.
      </p>
    );
  }

  return (
    <>
      <p className="px-1 text-sm text-muted">
        Ya cuentan en lo que te queda. Elige qué fue y la próxima transferencia a esa persona se clasifica sola.
      </p>
      <ul className="space-y-3">
        {left.map((item) => (
          <ClassifyCard
            key={item.id}
            item={item}
            options={options[item.type]}
            today={today}
            onDone={() => setDone((prev) => new Set(prev).add(item.id))}
          />
        ))}
      </ul>
    </>
  );
}

function ClassifyCard({
  item,
  options,
  today,
  onDone,
}: {
  item: ToClassify;
  options: Category[];
  today: string;
  onDone: () => void;
}) {
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [pending, start] = useTransition();

  const shown = expanded ? options : options.slice(0, VISIBLE);
  const more = options.length - shown.length;
  const when = [formatDay(item.occurred_on, today), item.occurred_at && formatTime(item.occurred_at)]
    .filter(Boolean)
    .join(" · ");

  const choose = (categoryId: string) => {
    setSaving(categoryId);
    setError(null);
    start(async () => {
      try {
        const result = await classify(item.id, categoryId);
        if (!result.error) return onDone();
        setError(result.error);
      } catch {
        setError("No pude guardarlo. Intenta de nuevo.");
      }
      setSaving(null);
    });
  };

  return (
    <li className="space-y-3 rounded-xl bg-surface px-4 py-4 ring-1 ring-border">
      <div className="flex items-start gap-3">
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 break-words">{item.merchant}</span>
          <span className="block truncate text-xs text-muted">{when}</span>
        </span>
        <span className={`tabular shrink-0 font-medium ${item.type === "income" ? "text-accent-ink" : ""}`}>
          {item.type === "income" ? "+" : "-"}
          {formatCOP(item.amount)}
        </span>
      </div>

      <div role="group" aria-label={`¿Qué fue lo de ${item.merchant}?`} className="flex flex-wrap gap-2">
        {shown.map((c) => {
          const chosen = saving === c.id;
          return (
            <button
              key={c.id}
              type="button"
              disabled={pending}
              onClick={() => choose(c.id)}
              aria-label={`Fue ${c.name}`}
              className={`inline-flex h-11 max-w-full items-center gap-1.5 rounded-full px-3.5 text-sm transition-[background-color,color,opacity,transform] duration-150 ease-ui active:scale-[0.97] ${
                chosen ? "bg-foreground text-background" : "bg-background ring-1 ring-border"
              } ${saving && !chosen ? "opacity-50" : ""}`}
            >
              <CategoryIcon category={c} className="size-4 shrink-0 text-base" />
              <span className="truncate">{c.name}</span>
            </button>
          );
        })}
        {more > 0 && (
          <button
            type="button"
            disabled={pending}
            onClick={() => setExpanded(true)}
            className="h-11 rounded-full px-3.5 text-sm text-muted transition-transform duration-150 ease-ui active:scale-[0.97]"
          >
            Más ({more})
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </li>
  );
}
