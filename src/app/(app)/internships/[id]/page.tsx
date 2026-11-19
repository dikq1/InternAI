import { Suspense } from "react";
import { Skeleton } from "@/components/ui/primitives";
import { InternshipDetail } from "@/components/views/internship-detail";

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InternshipDetail id={decodeURIComponent(id)} />;
}

export default function InternshipPage({ params }: PageProps<"/internships/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-5xl" />}>
      <Detail params={params} />
    </Suspense>
  );
}
