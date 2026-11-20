import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/primitives";
import { InterviewView } from "@/components/views/interview-view";

export const metadata: Metadata = { title: "Пробное собеседование" };

export default function InterviewPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-4xl" />}>
      <InterviewView />
    </Suspense>
  );
}
