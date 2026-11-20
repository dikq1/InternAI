import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/primitives";
import { ApplicationsView } from "@/components/views/applications-view";

export const metadata: Metadata = { title: "Мои отклики" };

export default function ApplicationsPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-4xl" />}>
      <ApplicationsView />
    </Suspense>
  );
}
