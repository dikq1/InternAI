"use client";
import { Plus, X } from "lucide-react";
import { useId, useState } from "react";
import { normalizeSkills } from "@/lib/skills/taxonomy";
import { cn } from "@/lib/utils";

/** Tag input with suggestions; values are canonicalised (e.g. "js" → "JavaScript"). */
export function SkillInput({
  value,
  onChange,
  suggestions,
  placeholder,
  canonicalize = true,
  testId,
  ariaLabel,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
  canonicalize?: boolean;
  testId?: string;
  ariaLabel?: string;
}) {
  const [draft, setDraft] = useState("");
  const listId = useId();

  const add = (raw: string) => {
    const parts = raw.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    onChange(canonicalize ? normalizeSkills([...value, ...parts]) : [...new Set([...value, ...parts])]);
    setDraft("");
  };

  const lower = new Set(value.map((v) => v.toLowerCase()));
  const quick = (suggestions ?? []).filter((s) => !lower.has(s.toLowerCase())).slice(0, 8);

  return (
    <div className="space-y-2">
      <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-[10px] border border-border bg-background p-1.5 shadow-card focus-within:border-primary focus-within:ring-4 focus-within:ring-ring">
        {value.map((s) => (
          <span key={s} className="inline-flex items-center gap-1 rounded-md bg-primary-soft py-0.5 pl-2 pr-1 text-[13px] font-medium text-primary">
            {s}
            <button type="button" aria-label={`× ${s}`} className="rounded p-0.5 hover:bg-primary/10" onClick={() => onChange(value.filter((x) => x !== s))}>
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          className="h-7 min-w-32 flex-1 bg-transparent px-1.5 text-sm outline-none placeholder:text-subtle"
          value={draft}
          list={suggestions ? listId : undefined}
          placeholder={placeholder}
          aria-label={ariaLabel ?? placeholder}
          data-testid={testId}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add(draft);
            } else if (e.key === "Backspace" && !draft && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
          onBlur={() => add(draft)}
        />
        {suggestions ? (
          <datalist id={listId}>
            {suggestions.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        ) : null}
      </div>
      {quick.length ? (
        <div className="flex flex-wrap gap-1.5">
          {quick.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add(s)}
              className={cn("inline-flex items-center gap-1 rounded-md border border-dashed border-border-strong px-2 py-0.5 text-xs text-muted transition-colors hover:border-primary hover:text-primary")}
            >
              <Plus className="size-3" />
              {s}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
