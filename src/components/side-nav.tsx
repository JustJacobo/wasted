"use client";

import { CalendarCheck, ChartBar, GearSix, House, ListBullets, Plus, Tray } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { requestAdd } from "@/app/add/add-event";
import { Logo } from "./logo";

/** Páginas sin barra lateral: no son de la app con sesión. */
const BARE = ["/login", "/privacidad", "/auth"];

const MAIN = [
  { href: "/", label: "Inicio", Icon: House, match: ["/"] },
  { href: "/movimientos", label: "Movimientos", Icon: ListBullets, match: ["/movimientos"] },
  { href: "/plan", label: "Plan", Icon: CalendarCheck, match: ["/plan", "/recurrentes"] },
  { href: "/reportes", label: "Reportes", Icon: ChartBar, match: ["/reportes"] },
  { href: "/bandeja", label: "Bandeja", Icon: Tray, match: ["/bandeja"] },
] as const;

const SETTINGS = { href: "/ajustes", label: "Ajustes", Icon: GearSix, match: ["/ajustes"] } as const;

const under = (pathname: string, base: string) =>
  base === "/" ? pathname === "/" : pathname === base || pathname.startsWith(`${base}/`);

/** Hay una ventana abierta (registro, opciones): las teclas son de ella. */
function modalOpen() {
  return [...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].some((el) => !el.closest("[inert]"));
}

function typing(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")
  );
}

/**
 * En pantallas anchas (lg), las pestañas pasan a esta barra a la izquierda,
 * con "Registrar" arriba. En el celular no se ve: sigue la barra de abajo.
 * Atajos en cualquier página: N registra un gasto y / busca en Movimientos.
 * El cuerpo deja su espacio con `lg:has-[[data-side-nav]]:pl-60` (layout).
 */
export function SideNav() {
  const pathname = usePathname();
  const router = useRouter();
  const bare = BARE.some((base) => under(pathname, base));

  useEffect(() => {
    if (bare) return;
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (typing(event.target) || modalOpen()) return;
      if (event.key === "n" || event.key === "N") {
        event.preventDefault();
        if (pathname === "/") requestAdd("expense");
        else router.push("/?nuevo=gasto");
      } else if (event.key === "/") {
        event.preventDefault();
        const search = document.getElementById("history-search");
        if (search) search.focus();
        else router.push("/movimientos#buscar");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [bare, pathname, router]);

  if (bare) return null;

  const item = ({ href, label, Icon, match }: (typeof MAIN)[number] | typeof SETTINGS) => {
    const on = match.some((base) => under(pathname, base));
    return (
      <li key={href}>
        <Link
          href={href}
          aria-current={on ? "page" : undefined}
          className={`flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors duration-150 ease-ui ${
            on ? "bg-surface font-semibold text-foreground ring-1 ring-border" : "font-medium text-muted hover:bg-border/40 hover:text-foreground"
          }`}
        >
          <Icon aria-hidden weight={on ? "fill" : "regular"} className="size-5 shrink-0" />
          {label}
        </Link>
      </li>
    );
  };

  const add =
    "flex h-11 w-full items-center gap-2 rounded-xl bg-foreground px-3 text-sm font-semibold text-background transition-transform duration-150 ease-ui active:scale-[0.97]";
  const addContent = (
    <>
      <Plus aria-hidden weight="bold" className="size-4" />
      <span className="flex-1 text-left">Registrar</span>
      <kbd className="rounded-md bg-background/15 px-1.5 font-mono text-xs font-medium">N</kbd>
    </>
  );

  return (
    <nav
      aria-label="Principal"
      data-side-nav
      className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-border bg-background px-3 pt-5 pb-4 lg:flex"
    >
      <Link href="/" className="mb-6 flex items-center gap-2.5 px-3" aria-label="Wasted, inicio">
        <Logo className="h-5 w-auto" title={null} />
        <span className="text-lg font-semibold tracking-tight">Wasted</span>
      </Link>
      {pathname === "/" ? (
        <button type="button" onClick={() => requestAdd("expense")} aria-keyshortcuts="N" className={add}>
          {addContent}
        </button>
      ) : (
        <Link href="/?nuevo=gasto" aria-keyshortcuts="N" className={add}>
          {addContent}
        </Link>
      )}
      <ul className="mt-6 space-y-0.5">{MAIN.map(item)}</ul>
      <ul className="mt-auto border-t border-border pt-3">{item(SETTINGS)}</ul>
    </nav>
  );
}
