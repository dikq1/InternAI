"use client";
import { FlaskConical, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";
import { EmptyState, Skeleton } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store/store";

/**
 * UI-level gate only. Real authorization happens server-side (route
 * handlers check the DB role; RLS restricts writes to admins). In demo
 * mode, admin actions only modify the visitor's own browser storage.
 */
export function AdminGuard({ children }: { children: ReactNode }) {
  const { ready, isAdmin, mode } = useStore();
  const { t } = useI18n();
  if (!ready) return <Skeleton className="h-96" />;
  if (!isAdmin) return <EmptyState icon={<ShieldAlert />} title={t.admin.noAccess} className="mx-auto max-w-xl" />;
  return (
    <>
      {mode === "demo" ? (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-violet/20 bg-violet-soft/50 px-4 py-2.5 text-sm text-violet">
          <FlaskConical className="size-4 shrink-0" />
          {t.admin.demoNotice}
        </div>
      ) : null}
      {children}
    </>
  );
}
