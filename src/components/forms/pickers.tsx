"use client";
/**
 * Reference-data pickers used by the profile form: university, study
 * programme, languages with proficiency and grouped career interests.
 */
import { ChevronDown, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Combobox, type ComboOption } from "@/components/ui/combobox";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/primitives";
import { FIELD_GROUPS, MAJORS, fieldGroupLabel, findMajor } from "@/lib/data/fields";
import { LANGUAGES, PROFICIENCY_LEVELS, PROFICIENCY_TO_CEFR, findLanguage, proficiencyOf, type Proficiency } from "@/lib/data/languages";
import { UNIVERSITIES, findUniversity, universityName } from "@/lib/data/universities";
import { useI18n } from "@/lib/i18n/provider";
import { CATEGORIES } from "@/lib/reference";
import type { LanguageSkill } from "@/lib/types";
import { cn, normalizeSearch } from "@/lib/utils";
import { SkillInput } from "./skill-input";

/* ---------------- University ---------------- */

export function UniversityField({ id, value, onChange, describedBy }: { id: string; value: string; onChange: (v: string) => void; describedBy?: string }) {
  const { t, locale } = useI18n();
  const options = useMemo<ComboOption[]>(
    () =>
      UNIVERSITIES.map((u) => {
        const name = universityName(u, locale);
        const other = locale === "en" ? u.ru : u.en;
        return { value: name, label: name, hint: [u.short, u.city].filter(Boolean).join(" · "), keywords: [other, ...(u.aliases ?? [])].join(" ") };
      }).sort((a, b) => a.label.localeCompare(b.label, locale)),
    [locale],
  );
  // a value saved in another interface language is shown in the current one
  const known = findUniversity(value);
  const current = known ? universityName(known, locale) : value;
  return (
    <Combobox
      id={id}
      value={current}
      onChange={onChange}
      options={options}
      allowCustom
      placeholder={t.profile.universitySearch}
      customLabel={t.profile.universityUseCustom}
      emptyText={t.profile.notFound}
      clearLabel={t.profile.clear}
      ariaDescribedBy={describedBy}
      testId="field-university"
    />
  );
}

/* ---------------- Study programme ---------------- */

export function MajorField({ id, value, onChange, describedBy }: { id: string; value: string; onChange: (v: string) => void; describedBy?: string }) {
  const { t, locale } = useI18n();
  const options = useMemo<ComboOption[]>(
    () =>
      FIELD_GROUPS.flatMap((g) =>
        MAJORS.filter((m) => m.group === g.id).map((m) => ({
          value: m.label[locale],
          label: m.label[locale],
          group: g.label[locale],
          keywords: `${Object.values(m.label).join(" ")} ${g.label[locale]}`,
        })),
      ),
    [locale],
  );
  const known = findMajor(value);
  const current = known ? known.label[locale] : value;
  return (
    <Combobox
      id={id}
      value={current}
      onChange={onChange}
      options={options}
      allowCustom
      maxResults={200}
      placeholder={t.profile.majorPlaceholder}
      customLabel={t.profile.useCustom}
      emptyText={t.profile.notFound}
      clearLabel={t.profile.clear}
      ariaDescribedBy={describedBy}
      testId="field-major"
    />
  );
}

/* ---------------- Languages ---------------- */

export function LanguagesField({ value, onChange, labelId }: { value: LanguageSkill[]; onChange: (v: LanguageSkill[]) => void; labelId?: string }) {
  const { t, locale } = useI18n();
  const taken = new Set(value.map((l) => (findLanguage(l.language)?.id ?? l.language).toLowerCase()));
  const options: ComboOption[] = LANGUAGES.filter((l) => !taken.has(l.id.toLowerCase())).map((l) => ({ value: l.id, label: l.label[locale], keywords: Object.values(l.label).join(" ") }));
  const label = (raw: string) => findLanguage(raw)?.label[locale] ?? raw;
  const full = value.length >= 10;

  return (
    <div className="space-y-2" role="group" aria-labelledby={labelId}>
      {value.length === 0 ? <p className="rounded-[10px] border border-dashed border-border-strong px-3 py-2.5 text-sm text-subtle">{t.profile.noLanguages}</p> : null}
      <ul className="space-y-2">
        {value.map((l, idx) => {
          const name = label(l.language);
          const selectId = `lang-level-${idx}`;
          return (
            <li key={`${l.language}-${idx}`} className="flex flex-col gap-2 rounded-[10px] border border-border bg-surface p-2 sm:flex-row sm:items-center" data-testid="language-row">
              <span className="min-w-0 flex-1 truncate px-1 text-sm font-medium" id={`${selectId}-name`}>
                {name}
              </span>
              <div className="flex items-center gap-2">
                <div className="flex-1 sm:w-52 sm:flex-none">
                  <Select
                    id={selectId}
                    aria-label={`${t.profile.level}: ${name}`}
                    value={proficiencyOf(l.level)}
                    onChange={(e) => {
                      const p = e.target.value as Proficiency;
                      onChange(value.map((x, i) => (i === idx ? { ...x, level: PROFICIENCY_TO_CEFR[p] } : x)));
                    }}
                  >
                    {PROFICIENCY_LEVELS.map((p) => (
                      <option key={p} value={p}>
                        {t.profile.proficiency[p]}
                      </option>
                    ))}
                  </Select>
                </div>
                <Button type="button" variant="ghost" size="icon" aria-label={t.profile.removeLanguage(name)} onClick={() => onChange(value.filter((_, i) => i !== idx))}>
                  <Trash2 />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {!full ? (
        <Combobox
          value=""
          onChange={(id) => id && onChange([...value, { language: id, level: PROFICIENCY_TO_CEFR.intermediate }])}
          options={options}
          resetOnSelect
          placeholder={t.profile.languagePick}
          emptyText={t.profile.notFound}
          ariaLabel={t.profile.addLanguage}
          testId="language-picker"
        />
      ) : null}
    </div>
  );
}

/* ---------------- Career interests ---------------- */

function Chip({ active, onClick, children, testId }: { active: boolean; onClick: () => void; children: React.ReactNode; testId?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      data-testid={testId}
      className={cn(
        "rounded-[10px] border px-3 py-1.5 text-left text-[13px] font-medium transition-colors",
        active ? "border-primary bg-primary-soft text-primary" : "border-border bg-background text-muted hover:border-border-strong hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

/** Groups visible before "show all" — the rest are one click away (or found by search). */
const INITIAL_GROUPS = 4;

export function CategoryPicker({
  value,
  onChange,
  custom,
  onCustomChange,
  customCategories = [],
}: {
  value: string[];
  onChange: (v: string[]) => void;
  custom: string[];
  onCustomChange: (v: string[]) => void;
  customCategories?: { id: string; label: string }[];
}) {
  const { t, locale } = useI18n();
  const [q, setQ] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [otherOpen, setOtherOpen] = useState(false);
  const showOther = otherOpen || custom.length > 0;

  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);

  const groups = useMemo(() => {
    const nq = normalizeSearch(q);
    const match = (label: string, extra = "") => !nq || nq.split(" ").every((w) => normalizeSearch(`${label} ${extra}`).includes(w));
    const list = FIELD_GROUPS.filter((g) => g.id !== "other")
      .map((g) => ({
        id: g.id,
        label: g.label[locale],
        items: CATEGORIES.filter((c) => c.group === g.id && match(c.label[locale], `${Object.values(c.label).join(" ")} ${g.label[locale]}`)).map((c) => ({ id: c.id, label: c.label[locale] })),
      }))
      .filter((g) => g.items.length > 0);
    const extra = customCategories.filter((c) => match(c.label));
    if (extra.length) list.push({ id: "other", label: fieldGroupLabel("other", locale), items: extra });
    return list;
  }, [q, locale, customCategories]);

  // groups that hold a selection are always shown, so nothing chosen is hidden
  const visible = q || expanded ? groups : groups.filter((g, i) => i < INITIAL_GROUPS || g.items.some((c) => value.includes(c.id)));
  const hiddenCount = groups.length - visible.length;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.profile.categoriesSearch} aria-label={t.profile.categoriesSearch} className="pl-9" type="search" data-testid="category-search" />
        </div>
        <span className="text-xs text-muted sm:shrink-0" aria-live="polite">
          {t.profile.categoriesSelected(value.length)}
        </span>
      </div>

      {groups.length === 0 ? <p className="text-sm text-muted">{t.profile.notFound}</p> : null}

      <div className="space-y-3">
        {visible.map((g) => (
          <fieldset key={g.id} className="space-y-1.5">
            <legend className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-subtle">{g.label}</legend>
            <div className="flex flex-wrap gap-2">
              {g.items.map((c) => (
                <Chip key={c.id} testId={`cat-${c.id}`} active={value.includes(c.id)} onClick={() => toggle(c.id)}>
                  {c.label}
                </Chip>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!q && (hiddenCount > 0 || expanded) ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => setExpanded((e) => !e)} aria-expanded={expanded}>
            <ChevronDown className={cn("transition-transform", expanded && "rotate-180")} />
            {expanded ? t.profile.collapseGroups : `${t.profile.showAllGroups} (+${hiddenCount})`}
          </Button>
        ) : null}
        <Chip testId="cat-other" active={showOther} onClick={() => setOtherOpen((o) => (custom.length > 0 ? true : !o))}>
          <Plus className="mr-1 inline size-3.5 align-[-2px]" />
          {t.profile.otherDirection}
        </Chip>
      </div>

      {showOther ? (
        <div className="space-y-1.5">
          <p className="text-[13px] font-medium">{t.profile.otherDirectionLabel}</p>
          <SkillInput value={custom} onChange={onCustomChange} canonicalize={false} placeholder={t.profile.otherDirectionPlaceholder} ariaLabel={t.profile.otherDirectionLabel} testId="other-direction-input" />
        </div>
      ) : null}
    </div>
  );
}
