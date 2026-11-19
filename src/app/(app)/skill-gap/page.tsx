import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/primitives";
import { SkillGapView } from "@/components/views/skill-gap-view";

export const metadata: Metadata = { title: "Анализ навыков" };

export default function SkillGapPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-5xl" />}>
      <SkillGapView />
    </Suspense>
  );
}
