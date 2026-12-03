import { Bone, BoneRows, PageSkeleton } from "@/components/skeleton";

// Misma forma que la página: en lg, controles a la izquierda y lista a la derecha.
export default function Loading() {
  return (
    <PageSkeleton
      title="Movimientos"
      className="space-y-4 pb-32 lg:grid lg:max-w-5xl lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-x-8 lg:space-y-0 xl:gap-x-12 lg:px-8 lg:pt-4 lg:pb-16 lg:[&>header]:col-span-2"
    >
      <div className="space-y-4 lg:sticky lg:top-4 lg:self-start">
        <div className="flex items-center justify-between">
          <Bone className="size-10" />
          <Bone className="h-5 w-32 rounded-md" />
          <Bone className="size-10" />
        </div>
        <Bone className="h-12" />
        <div className="space-y-2">
          <Bone className="h-12" />
          <Bone className="h-12" />
        </div>
        <Bone className="mx-1 h-4 w-40 rounded-md" />
      </div>
      <div className="mt-6 lg:mt-0 lg:pt-6">
        <BoneRows count={8} />
      </div>
    </PageSkeleton>
  );
}
