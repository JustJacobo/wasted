// "Registrar" de la barra lateral y la tecla N abren la ventana de registro del
// inicio sin recargar la página (en las demás páginas se navega a /?nuevo=gasto).

import type { TxType } from "@/lib/types";

const ADD_EVENT = "wasted:registrar";

export function requestAdd(type: TxType) {
  window.dispatchEvent(new CustomEvent<TxType>(ADD_EVENT, { detail: type }));
}

export function onAddRequest(listener: (type: TxType) => void): () => void {
  const handler = (event: Event) => listener((event as CustomEvent<TxType>).detail);
  window.addEventListener(ADD_EVENT, handler);
  return () => window.removeEventListener(ADD_EVENT, handler);
}
