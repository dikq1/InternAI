"use client";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { I18nProvider } from "@/lib/i18n/provider";
import { StoreProvider } from "@/lib/store/store";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <I18nProvider>
      <StoreProvider>
        {children}
        <Toaster position="bottom-right" toastOptions={{ style: { borderRadius: 12, border: "1px solid var(--border)", fontSize: 14 } }} />
      </StoreProvider>
    </I18nProvider>
  );
}
