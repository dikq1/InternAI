"use client";
import { Suspense, type ReactNode } from "react";
import { Toaster } from "sonner";
import { I18nProvider } from "@/lib/i18n/provider";
import { LearningProvider } from "@/lib/learning/store";
import { StoreProvider } from "@/lib/store/store";
import { ThemeSync, useTheme } from "@/lib/theme";
import { NavigationTracker } from "./layout/back-button";

function ThemedToaster() {
  const { resolved } = useTheme();
  return <Toaster theme={resolved} position="bottom-right" toastOptions={{ style: { borderRadius: 12, border: "1px solid var(--border)", fontSize: 14 } }} />;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <I18nProvider>
      <ThemeSync />
      <Suspense fallback={null}>
        <NavigationTracker />
      </Suspense>
      <StoreProvider>
        <LearningProvider>{children}</LearningProvider>
        <ThemedToaster />
      </StoreProvider>
    </I18nProvider>
  );
}
