import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/primitives";
import { LessonView } from "@/components/views/lesson-view";

export const metadata: Metadata = { title: "Урок" };

async function Lesson({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  return <LessonView lessonId={decodeURIComponent(lessonId)} />;
}

export default function LessonPage({ params }: PageProps<"/learn/[lessonId]">) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-6xl" />}>
      <Lesson params={params} />
    </Suspense>
  );
}
