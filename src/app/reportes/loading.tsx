import { Bone, PageSkeleton } from "@/components/skeleton";

// Misma forma que `report-view.tsx`: en el celular una columna; en computador
// cifras y gráfico diario lado a lado, y debajo la dona y las barras.
const pair = "space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-12 lg:space-y-0";

export default function Loading() {
  return (
    <PageSkeleton
      title="Reportes"
      className="space-y-4 pb-32 lg:max-w-5xl lg:space-y-8 lg:px-8 lg:pt-4 lg:pb-16"
    >
      <Bone className="h-12" />
      <Bone className="mx-auto h-10 w-48 rounded-md" />
      <div className={pair}>
        <div className="space-y-4">
          <Bone className="h-4 w-24 rounded-md" />
          <Bone className="h-14 w-60" />
          <div className="hidden grid-cols-2 gap-x-4 gap-y-5 pt-2 lg:grid">
            <Bone className="h-14" />
            <Bone className="h-14" />
            <Bone className="col-span-2 h-14" />
          </div>
        </div>
        <Bone className="h-40" />
      </div>
      <div className={`hidden ${pair}`}>
        <div className="flex items-center gap-5">
          <Bone className="size-36 shrink-0 rounded-full" />
          <div className="flex-1 space-y-3">
            <Bone className="h-4 w-3/4 rounded-md" />
            <Bone className="h-4 w-1/2 rounded-md" />
            <Bone className="h-4 w-2/3 rounded-md" />
          </div>
        </div>
        <div className="space-y-5">
          <Bone className="h-10" />
          <Bone className="h-10" />
          <Bone className="h-10" />
        </div>
      </div>
    </PageSkeleton>
  );
}
