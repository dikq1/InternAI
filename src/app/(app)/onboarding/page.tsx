import type { Metadata } from "next";
import { OnboardingView } from "@/components/views/onboarding-view";

export const metadata: Metadata = { title: "Создание профиля" };

export default function OnboardingPage() {
  return <OnboardingView />;
}
