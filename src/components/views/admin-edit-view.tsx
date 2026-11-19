"use client";
import { ArrowLeft, Save, Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AdminGuard } from "@/components/admin/admin-guard";
import { InternshipEditor } from "@/components/admin/internship-editor";
import { StatusBadge } from "@/components/internships/bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, EmptyState, PageHeader } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { internshipInputSchema, type InternshipInput } from "@/lib/schemas";
import { useStore } from "@/lib/store/store";
import type { Internship } from "@/lib/types";

function toInput(i: Internship): InternshipInput {
  return {
    companyName: i.companyName,
    position: i.position,
    description: i.description,
    city: i.city,
    workFormat: i.workFormat,
    paidStatus: i.paidStatus,
    salary: i.salary,
    category: i.category,
    requiredSkills: i.requiredSkills,
    preferredSkills: i.preferredSkills,
    responsibilities: i.responsibilities,
    requirements: i.requirements,
    eligibility: i.eligibility,
    beginnerFriendly: i.beginnerFriendly,
    deadline: i.deadline,
    applicationUrl: i.applicationUrl,
    sourceUrl: i.sourceUrl,
    publishedAt: i.publishedAt,
  };
}

function Editor({ internship }: { internship: Internship }) {
  const { t } = useI18n();
  const { actions, data } = useStore();
  const [value, setValue] = useState<InternshipInput>(() => toInput(internship));
  const save = async (publish: boolean) => {
    const parsed = internshipInputSchema.safeParse(value);
    if (!parsed.success) return toast.error(t.import.validation);
    try {
      await actions.updateInternship(internship.id, parsed.data);
      if (publish) await actions.setInternshipStatus(internship.id, "active");
      toast.success(publish ? t.import.published : t.common.saved);
    } catch {
      toast.error(t.common.error);
    }
  };
  return (
    <Card>
      <CardContent className="space-y-6 pt-5">
        <InternshipEditor value={value} onChange={setValue} customCategories={data.customCategories} />
        <div className="flex justify-end gap-2 border-t border-border pt-5">
          <Button variant="secondary" onClick={() => save(false)} data-testid="save-edit">
            <Save />
            {t.common.save}
          </Button>
          {internship.status === "draft" || internship.status === "unverified" ? (
            <Button onClick={() => save(true)}>
              <Send />
              {t.import.publish}
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

export function AdminEditView({ id }: { id: string }) {
  const { t } = useI18n();
  const { data } = useStore();
  const internship = data.internships.find((i) => i.id === id);
  return (
    <AdminGuard>
      <div className="mx-auto max-w-4xl">
        <Link href="/admin" className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
          <ArrowLeft className="size-4" />
          {t.admin.title}
        </Link>
        {!internship ? (
          <EmptyState title={t.detail.notFound} />
        ) : (
          <>
            <PageHeader title={internship.position} subtitle={internship.companyName} actions={<StatusBadge status={internship.status} />} />
            <Editor key={internship.id} internship={internship} />
          </>
        )}
      </div>
    </AdminGuard>
  );
}
