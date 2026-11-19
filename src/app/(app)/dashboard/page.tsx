import type { Metadata } from "next";
import { DashboardView } from "@/components/views/dashboard-view";

export const metadata: Metadata = { title: "Дашборд" };

export default function DashboardPage() {
  return <DashboardView />;
}
