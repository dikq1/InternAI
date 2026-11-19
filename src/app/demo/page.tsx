import type { Metadata } from "next";
import { DemoView } from "@/components/views/demo-view";

export const metadata: Metadata = { title: "Демо-режим" };

export default function DemoPage() {
  return <DemoView />;
}
