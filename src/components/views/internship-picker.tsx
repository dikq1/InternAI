"use client";
import { Select } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store/store";

/** Internship selector ordered by compatibility (falls back to all visible listings). */
export function InternshipPicker({ value, onChange, testId }: { value: string; onChange: (id: string) => void; testId?: string }) {
  const { t } = useI18n();
  const { recommendations, data, matches } = useStore();
  const byId = new Map(data.internships.map((i) => [i.id, i]));
  const ids = recommendations.length ? recommendations.map((m) => m.internshipId) : data.internships.map((i) => i.id);
  if (value && !ids.includes(value) && byId.has(value)) ids.unshift(value);
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} aria-label={t.skillGap.select} data-testid={testId}>
      <option value="" disabled>
        {t.skillGap.select}
      </option>
      {ids.map((id) => {
        const i = byId.get(id);
        if (!i) return null;
        const m = matches[id];
        return (
          <option key={id} value={id}>
            {m ? `${m.score}% · ` : ""}
            {i.position} — {i.companyName}
          </option>
        );
      })}
    </Select>
  );
}
