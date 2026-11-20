import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/primitives";
import { MyLearningView } from "@/components/views/my-learning-view";

export const metadata: Metadata = { title: "Моё обучение" };

export default function MyLearningPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-5xl" />}>
      <MyLearningView />
    </Suspense>
  );
}
