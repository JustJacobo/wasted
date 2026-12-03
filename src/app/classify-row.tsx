import { Tag } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

/** En el inicio, solo si hay alguna: transferencias a personas que esperan categoría. */
export function ClassifyRow({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <Link
      href="/clasificar"
      className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-surface px-4 py-3 text-sm ring-1 ring-border active:scale-[0.99]"
    >
      <span>
        <Tag aria-hidden className="mr-2 inline size-4 align-[-2px] text-muted" />
        {count === 1 ? "1 transferencia por clasificar" : `${count} transferencias por clasificar`}
      </span>
      <span aria-hidden className="text-muted">
        ›
      </span>
    </Link>
  );
}
