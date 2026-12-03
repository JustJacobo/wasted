import Link from "next/link";
import type { ReactNode } from "react";
import { Bone } from "@/components/skeleton";

/** El marco de las tarjetas del tablero (paneles y saldo), para que todas hablen igual. */
export const frame = "rounded-2xl bg-surface ring-1 ring-border";
/** El mismo marco, solo desde lg (en el celular el contenido va suelto). */
export const frameLg = "lg:rounded-2xl lg:bg-surface lg:ring-1 lg:ring-border";

/**
 * Un panel del inicio en el computador (Movimientos, Reportes, Plan): título,
 * enlace a su página y el contenido. En el celular no se usa.
 */
export function Panel({
  id,
  title,
  href,
  linkLabel,
  fromLg = false,
  fill = false,
  children,
}: {
  id: string;
  title: string;
  href: string;
  linkLabel: string;
  /** Marco y encabezado solo desde lg: debajo, el contenido se ve como en el celular. */
  fromLg?: boolean;
  /** Desde lg ocupa el alto que le dan y el contenido baja por dentro (la lista de movimientos). */
  fill?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={`${fromLg ? frameLg : frame} ${fill ? "lg:flex lg:min-h-0 lg:flex-1 lg:flex-col" : ""}`}
    >
      <header className={`${fromLg ? "hidden lg:flex" : "flex"} min-h-12 shrink-0 items-center justify-between gap-3 px-5 pt-3`}>
        <h2 id={id} className="truncate font-semibold tracking-tight">
          {title}
        </h2>
        <Link
          href={href}
          className="group -mr-2 inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-sm text-muted transition-colors duration-150 ease-ui hover:text-foreground"
        >
          {linkLabel}
          <span aria-hidden className="transition-transform duration-150 ease-ui group-hover:translate-x-0.5">
            →
          </span>
        </Link>
      </header>
      <div
        className={`${fromLg ? "lg:px-5 lg:pb-5" : "px-5 pb-5"} ${
          // Al bajar por dentro, el espacio de arriba lo pone el contenido: así lo que se queda fijo arriba
          // (los días de la lista) tapa hasta el borde.
          fill ? "lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-width:thin]" : fromLg ? "lg:pt-2" : "pt-2"
        }`}
      >
        {children}
      </div>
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
