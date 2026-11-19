import { Suspense } from "react";
import { Skeleton } from "@/components/ui/primitives";
import { AdminEditView } from "@/components/views/admin-edit-view";

async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminEditView id={decodeURIComponent(id)} />;
}

export default function AdminEditPage({ params }: PageProps<"/admin/internships/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-4xl" />}>
      <Edit params={params} />
    </Suspense>
  );
}
