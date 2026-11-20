"use client";
/**
 * Searchable single-value combobox (WAI-ARIA combobox + listbox pattern).
 * No dependencies: filtering, grouping and keyboard handling are local.
 *
 * - Type to filter (case-, ё/е- and punctuation-insensitive, every word must match).
 * - ↑/↓ move, Enter selects, Esc closes, Home/End jump.
 * - `allowCustom` adds a "Use «…»" option so values outside the list are possible.
 */
import { Check, ChevronDown, Plus, Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, normalizeSearch } from "@/lib/utils";

export interface ComboOption {
  value: string;
  label: string;
  /** Secondary line (city, abbreviation…). */
  hint?: string;
  group?: string;
  /** Extra text to search in (aliases, other languages). */
  keywords?: string;
}

interface Props {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: ComboOption[];
  placeholder?: string;
  /** Allow free text that is not in the list. */
  allowCustom?: boolean;
  customLabel?: (query: string) => ReactNode;
  emptyText?: ReactNode;
  clearLabel?: string;
  /** Text shown for a stored value that is not one of the options. */
  displayValue?: (value: string) => string;
  maxResults?: number;
  invalid?: boolean;
  testId?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  /** Clear the input after a pick (for "add to list" usage). */
  resetOnSelect?: boolean;
  leadingIcon?: boolean;
  className?: string;
}

type Row = { kind: "option"; option: ComboOption } | { kind: "custom"; value: string };

export function Combobox({
  id,
  value,
  onChange,
  options,
  placeholder,
  allowCustom = false,
  customLabel = (q) => <>«{q}»</>,
  emptyText = "—",
  clearLabel = "Clear",
  displayValue,
  maxResults = 60,
  invalid,
  testId,
  ariaLabel,
  ariaDescribedBy,
  resetOnSelect = false,
  leadingIcon = true,
  className,
}: Props) {
  const autoId = useId();
  const inputId = id ?? `${autoId}-input`;
  const listId = `${autoId}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState<string | null>(null); // null = not typing, show the value
  const [active, setActive] = useState(0);

  const selected = options.find((o) => o.value === value);
  const shown = query ?? (selected?.label ?? (value ? (displayValue ? displayValue(value) : value) : ""));

  const index = useMemo(() => options.map((o) => normalizeSearch(`${o.label} ${o.hint ?? ""} ${o.keywords ?? ""}`)), [options]);

  const rows: Row[] = useMemo(() => {
    const q = normalizeSearch(query ?? "");
    const words = q ? q.split(" ") : [];
    const scored: { o: ComboOption; s: number }[] = [];
    options.forEach((o, i) => {
      if (words.length && !words.every((w) => index[i].includes(w))) return;
      const label = normalizeSearch(o.label);
      // label prefix > a word of hint/aliases starts with the query (curated
      // abbreviations, old names) > label contains it > anything else
      const extra = normalizeSearch(`${o.hint ?? ""} ${o.keywords ?? ""}`);
      const s = !q ? 0 : label.startsWith(q) ? 0 : ` ${extra}`.includes(` ${q}`) ? 1 : label.includes(q) ? 2 : 3;
      scored.push({ o, s });
    });
    if (q) scored.sort((a, b) => a.s - b.s);
    const out: Row[] = scored.slice(0, maxResults).map(({ o }) => ({ kind: "option", option: o }));
    const raw = (query ?? "").trim();
    if (allowCustom && raw && !options.some((o) => normalizeSearch(o.label) === q)) out.push({ kind: "custom", value: raw });
    return out;
  }, [query, options, index, allowCustom, maxResults]);

  // keep the active row in view
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const commit = (row: Row | undefined) => {
    if (!row) return;
    onChange(row.kind === "option" ? row.option.value : row.value);
    setQuery(null);
    setOpen(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) setOpen(true);
        else setActive((a) => Math.min(a + 1, rows.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((a) => Math.max(a - 1, 0));
        break;
      case "Home":
        if (open) {
          e.preventDefault();
          setActive(0);
        }
        break;
      case "End":
        if (open) {
          e.preventDefault();
          setActive(rows.length - 1);
        }
        break;
      case "Enter":
        if (open && rows[active]) {
          e.preventDefault();
          commit(rows[active]);
        }
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          setOpen(false);
          setQuery(null);
        }
        break;
      case "Tab":
        setOpen(false);
        setQuery(null);
        break;
    }
  };

  let lastGroup: string | undefined;
  const activeId = open && rows[active] ? `${autoId}-opt-${active}` : undefined;

  return (
    <div className={cn("relative", className)}>
      <div className="relative">
        {leadingIcon ? <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" /> : null}
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          aria-invalid={invalid || undefined}
          aria-label={ariaLabel}
          aria-describedby={ariaDescribedBy}
          autoComplete="off"
          spellCheck={false}
          data-testid={testId}
          placeholder={placeholder}
          value={shown}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={() => {
            // let option clicks (mousedown) run first
            setTimeout(() => {
              setOpen(false);
              setQuery(null);
            }, 120);
          }}
          onKeyDown={onKeyDown}
          className={cn(
            "h-10 w-full rounded-[10px] border border-border bg-background pr-16 text-sm text-foreground shadow-card outline-none transition-[border-color,box-shadow] placeholder:text-subtle focus:border-primary focus:ring-4 focus:ring-ring aria-[invalid=true]:border-danger",
            leadingIcon ? "pl-9" : "pl-3",
          )}
        />
        <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center">
          {value && !resetOnSelect ? (
            <button
              type="button"
              aria-label={clearLabel}
              className="grid size-7 place-items-center rounded-md text-subtle hover:bg-surface-2 hover:text-foreground"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onChange("");
                setQuery(null);
                inputRef.current?.focus();
              }}
            >
              <X className="size-3.5" />
            </button>
          ) : null}
          <ChevronDown aria-hidden className={cn("mr-1.5 size-4 text-subtle transition-transform", open && "rotate-180")} />
        </div>
      </div>

      {open ? (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute z-40 mt-1.5 max-h-72 w-full overflow-auto overscroll-contain rounded-xl border border-border bg-background p-1 shadow-lift"
        >
          {rows.length === 0 ? <li className="px-3 py-2.5 text-sm text-muted">{emptyText}</li> : null}
          {rows.map((row, i) => {
            const header = row.kind === "option" && row.option.group && row.option.group !== lastGroup ? row.option.group : null;
            if (row.kind === "option") lastGroup = row.option.group;
            const isSel = row.kind === "option" && row.option.value === value;
            return (
              <li key={row.kind === "option" ? `o-${row.option.value}` : "custom"} role="presentation">
                {header && !query ? <div className="px-3 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-wider text-subtle">{header}</div> : null}
                <div
                  id={`${autoId}-opt-${i}`}
                  role="option"
                  aria-selected={isSel}
                  data-index={i}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseMove={() => setActive(i)}
                  onClick={() => commit(row)}
                  className={cn(
                    "flex cursor-pointer items-start gap-2 rounded-lg px-3 py-2 text-sm",
                    i === active ? "bg-surface-2 text-foreground" : "text-foreground",
                    row.kind === "custom" && "border-t border-border text-primary",
                  )}
                >
                  {row.kind === "option" ? (
                    <>
                      <span className="min-w-0 flex-1">
                        <span className="block leading-snug">{row.option.label}</span>
                        {row.option.hint ? <span className="block text-xs text-muted">{row.option.hint}</span> : null}
                      </span>
                      {isSel ? <Check className="mt-0.5 size-4 shrink-0 text-primary" /> : null}
                    </>
                  ) : (
                    <>
                      <Plus className="mt-0.5 size-4 shrink-0" />
                      <span className="min-w-0 flex-1 break-words">{customLabel(row.value)}</span>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
