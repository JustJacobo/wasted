import Link from "next/link";
import type { ReactNode } from "react";
import { Bone } from "@/components/skeleton";

const frame = "rounded-2xl bg-surface ring-1 ring-border";

/**
 * Un panel del inicio en el computador (Reportes, Plan): título, enlace a su
 * página y el contenido. En el celular no se usa.
 */
export function Panel({
  id,
  title,
  href,
  linkLabel,
  children,
}: {
  id: string;
  title: string;
  href: string;
  linkLabel: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={frame}>
      <header className="flex min-h-12 items-center justify-between gap-3 px-5 pt-3">
        <h2 id={id} className="truncate font-semibold">
          {title}
        </h2>
        <Link
          href={href}
          className="-mr-2 shrink-0 rounded-lg px-2 py-1 text-sm text-muted transition-colors duration-150 ease-ui hover:text-foreground"
        >
          {linkLabel} →
        </Link>
      </header>
      <div className="px-5 pt-2 pb-5">{children}</div>
    </section>
  );
}

/** Mientras llegan los datos del panel: el mismo marco, para que nada salte. */
export function PanelSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-hidden className={`${frame} space-y-4 px-5 py-4`}>
      <Bone className="h-5 w-32 rounded-md" />
      <Bone className="h-9 w-40" />
      {Array.from({ length: rows }, (_, i) => (
        <Bone key={i} className="h-4 w-full rounded-md" />
      ))}
    </div>
  );
}
