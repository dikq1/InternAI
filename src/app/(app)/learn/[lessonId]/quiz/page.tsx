import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/primitives";
import { QuizView } from "@/components/views/quiz-view";

export const metadata: Metadata = { title: "Квиз" };

async function Quiz({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  return <QuizView lessonId={decodeURIComponent(lessonId)} />;
}

export default function QuizPage({ params }: PageProps<"/learn/[lessonId]/quiz">) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-3xl" />}>
      <Quiz params={params} />
    </Suspense>
  );
}
