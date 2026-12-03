import { Bone, BoneRows, PageSkeleton } from "@/components/skeleton";

// En el computador, como la página: pagos fijos a la izquierda; préstamos y metas a la derecha.
export default function Loading() {
  return (
    <PageSkeleton title="Plan" className="space-y-4 pb-32 lg:max-w-5xl lg:px-8 lg:pt-4">
      <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-x-10 lg:space-y-0">
        <div className="space-y-4">
          <Bone className="mx-1 h-4 w-44 rounded-md" />
          <Bone className="h-28" />
          <BoneRows count={5} />
        </div>
        <div className="space-y-4">
          <Bone className="mx-1 h-4 w-24 rounded-md" />
          <Bone className="h-14" />
        </div>
      </div>
    </PageSkeleton>
  );
}
