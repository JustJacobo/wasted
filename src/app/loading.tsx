import { Bone, BoneRows } from "@/components/skeleton";
import { frameLg, PanelSkeleton } from "./dashboard/panel";

// Inicio mientras carga: el mismo marco que la página (título grande y la barra de abajo aparte).
// En el computador, las columnas del tablero.
export default function Loading() {
  return (
    <main
      aria-busy
      className="mx-auto max-w-lg px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-44 lg:grid lg:max-w-7xl lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-x-8 lg:px-8 lg:pt-4 xl:grid-cols-3 xl:gap-x-6"
    >
      <p role="status" className="sr-only">
        Cargando…
      </p>
      <div className="flex min-h-12 items-center justify-between py-2 lg:col-span-full">
        <Bone className="h-8 w-40 rounded-md" />
        <Bone className="size-6 rounded-full lg:hidden" />
      </div>
      <div className="lg:space-y-6 lg:pt-5">
        <section className={`mt-6 space-y-2 lg:mt-0 lg:p-5 ${frameLg}`}>
          <Bone className="h-4 w-24 rounded-md" />
          <Bone className="h-12 w-56" />
          <Bone className="h-4 w-48 rounded-md" />
        </section>
        <div className={`mt-6 space-y-2 lg:mt-0 lg:p-5 ${frameLg}`}>
          <Bone className="mx-1 h-3 w-12 rounded-md" />
          <BoneRows />
        </div>
      </div>
      <div className="hidden pt-5 lg:block">
        <PanelSkeleton rows={7} />
      </div>
      <div className="hidden pt-5 xl:block">
        <PanelSkeleton rows={5} />
      </div>
    </main>
  );
}
