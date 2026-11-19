import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/primitives";
import { RoadmapView } from "@/components/views/roadmap-view";

export const metadata: Metadata = { title: "План обучения" };

export default function RoadmapPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-5xl" />}>
      <RoadmapView />
    </Suspense>
  );
}
