import type { Metadata } from "next";
import { ResumeView } from "@/components/views/resume-view";

export const metadata: Metadata = { title: "Анализ резюме" };

export default function ResumePage() {
  return <ResumeView />;
}
