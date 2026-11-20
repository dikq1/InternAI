import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/primitives";
import { LearnView } from "@/components/views/learn-view";

export const metadata: Metadata = { title: "Учебный план" };

export default function LearnPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-5xl" />}>
      <LearnView />
    </Suspense>
  );
}
