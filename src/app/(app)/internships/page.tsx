import type { Metadata } from "next";
import { InternshipsView } from "@/components/views/internships-view";

export const metadata: Metadata = { title: "Стажировки" };

export default function InternshipsPage() {
  return <InternshipsView />;
}
