/**
 * El panel de una ventana (registro, opciones de un movimiento). En el celular
 * es una hoja que sube desde abajo; en pantallas anchas (lg), una ventana
 * centrada que aparece con un leve zoom, más corto al cerrar que al abrir.
 * Tailwind 4 mueve con `translate` y `scale`, no con `transform`: por eso la
 * transición nombra esas propiedades.
 */
export function sheetPanel(open: boolean, extra = ""): string {
  return [
    "absolute inset-x-0 bottom-0 mx-auto max-w-lg rounded-t-3xl bg-surface px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl",
    "transition-[translate,scale,opacity] ease-drawer motion-reduce:translate-y-0",
    "lg:top-[10vh] lg:bottom-auto lg:max-w-md lg:translate-y-0 lg:rounded-2xl lg:px-5 lg:pt-4 lg:pb-5 lg:ease-ui",
    open
      ? "translate-y-0 duration-[280ms] lg:scale-100 lg:opacity-100 lg:duration-200"
      : "translate-y-full duration-200 motion-reduce:opacity-0 lg:scale-[0.97] lg:opacity-0 lg:duration-150",
    extra,
  ].join(" ");
}

/** La rayita de arrastre de la hoja: en la ventana centrada no va. */
export const SHEET_HANDLE = "mx-auto mb-2 h-1.5 w-10 rounded-full bg-border lg:hidden";
