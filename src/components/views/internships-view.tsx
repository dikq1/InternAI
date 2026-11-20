"use client";
import { ChevronLeft, ChevronRight, Search, SearchX, SlidersHorizontal, UserRound } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { InternshipCard } from "@/components/internships/internship-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/interactive";
import { Card, EmptyState, Input, PageHeader, Select, Skeleton } from "@/components/ui/primitives";
import { DEFAULT_FILTERS, filterInternships, paginate, type InternshipFilters } from "@/lib/filters";
import { useI18n } from "@/lib/i18n/provider";
import { CATEGORIES, CITIES, canonicalCity } from "@/lib/reference";
import { useStore } from "@/lib/store/store";
import { cn } from "@/lib/utils";

const PER_PAGE = 9;

export function InternshipsView() {
  const { t, locale } = useI18n();
  const { ready, data, matches, mode } = useStore();
  const [f, setF] = useState<InternshipFilters>(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const set = <K extends keyof InternshipFilters>(k: K, v: InternshipFilters[K]) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setPage(1);
  };

  const filtered = useMemo(() => filterInternships(data.internships, f, matches), [data.internships, f, matches]);
  const { items, pages, page: current, total } = paginate(filtered, page, PER_PAGE);
  const cities = useMemo(() => {
    const present = new Set(data.internships.map((i) => canonicalCity(i.city)).filter(Boolean) as string[]);
    return CITIES.filter((c) => present.has(c)).concat([...present].filter((c) => !CITIES.includes(c)));
  }, [data.internships]);
  const categories = [...CATEGORIES.filter((c) => c.id !== "other").map((c) => ({ id: c.id, label: c.label[locale] })), ...data.customCategories];
  const hasProfileMatches = Object.keys(matches).length > 0;
  const activeFilters = [f.city, f.format, f.paid, f.category].filter(Boolean).length + (f.beginnerOnly ? 1 : 0) + (f.showExpired ? 1 : 0);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={t.internships.title} subtitle={t.internships.subtitle} />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
          <Input className="h-11 pl-9" placeholder={t.internships.search} value={f.q} onChange={(e) => set("q", e.target.value)} aria-label={t.internships.search} data-testid="search-input" />
        </div>
        <div className="flex gap-2">
          <div className="min-w-0 flex-1 sm:w-52 sm:flex-none">
            <Select className="h-11" value={f.sort} onChange={(e) => set("sort", e.target.value as InternshipFilters["sort"])} aria-label={t.internships.sort} data-testid="sort-select">
              <option value="match">{t.internships.sortMatch}</option>
              <option value="newest">{t.internships.sortNewest}</option>
              <option value="deadline">{t.internships.sortDeadline}</option>
            </Select>
          </div>
          <Button variant="secondary" className="h-11 md:hidden" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters} aria-label={t.internships.filters}>
            <SlidersHorizontal />
            {activeFilters ? <span className="rounded-full bg-primary px-1.5 text-[11px] text-primary-foreground">{activeFilters}</span> : null}
          </Button>
        </div>
      </div>

      <Card className={cn("mb-6 grid-cols-1 gap-3 p-3 sm:grid-cols-2 md:grid md:grid-cols-6", showFilters ? "grid" : "hidden")} data-testid="filters">
        <Select value={f.city} onChange={(e) => set("city", e.target.value)} aria-label={t.internships.city} data-testid="filter-city">
          <option value="">
            {t.internships.city}: {t.common.all}
          </option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <Select value={f.format} onChange={(e) => set("format", e.target.value as InternshipFilters["format"])} aria-label={t.internships.format} data-testid="filter-format">
          <option value="">
            {t.internships.format}: {t.common.all}
          </option>
          <option value="onsite">{t.format.onsite}</option>
          <option value="hybrid">{t.format.hybrid}</option>
          <option value="remote">{t.format.remote}</option>
        </Select>
        <Select value={f.paid} onChange={(e) => set("paid", e.target.value as InternshipFilters["paid"])} aria-label={t.internships.paid} data-testid="filter-paid">
          <option value="">
            {t.internships.paid}: {t.common.all}
          </option>
          <option value="paid">{t.paid.paid}</option>
          <option value="unpaid">{t.paid.unpaid}</option>
          <option value="unknown">{t.paid.unknown}</option>
        </Select>
        <Select value={f.category} onChange={(e) => set("category", e.target.value)} aria-label={t.internships.category} data-testid="filter-category">
          <option value="">
            {t.internships.category}: {t.common.all}
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Select>
        <label className="flex h-10 items-center gap-2 rounded-[10px] px-2 text-[13px] text-foreground">
          <Checkbox checked={f.beginnerOnly} onCheckedChange={(v) => set("beginnerOnly", v === true)} data-testid="filter-beginner" />
          {t.internships.beginner}
        </label>
        <label className="flex h-10 items-center gap-2 rounded-[10px] px-2 text-[13px] text-foreground">
          <Checkbox checked={f.showExpired} onCheckedChange={(v) => set("showExpired", v === true)} />
          {t.internships.showExpired}
        </label>
      </Card>

      {ready && !hasProfileMatches && mode !== "public" ? (
        <Card className="mb-6 flex flex-col items-start gap-3 border-primary/20 bg-primary-soft/50 p-4 sm:flex-row sm:items-center">
          <UserRound className="size-5 text-primary" />
          <p className="flex-1 text-sm text-foreground">{t.internships.profileHint}</p>
          <Button size="sm" asChild>
            <Link href="/profile">{t.internships.profileCta}</Link>
          </Button>
        </Card>
      ) : null}

      <div className="mb-3 flex items-center justify-between text-sm text-muted">
        <span data-testid="results-count">{ready ? t.internships.results(total) : t.common.loading}</span>
        {activeFilters || f.q ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setF(DEFAULT_FILTERS);
              setPage(1);
            }}
          >
            {t.common.reset}
          </Button>
        ) : null}
      </div>

      {!ready ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={<SearchX />} title={t.internships.empty} text={t.internships.emptyHint} />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" data-testid="internship-grid">
          {items.map((i) => (
            <InternshipCard key={i.id} internship={i} match={matches[i.id]} />
          ))}
        </div>
      )}

      {pages > 1 ? (
        <nav className="mt-8 flex items-center justify-center gap-3" aria-label="pagination">
          <Button variant="secondary" size="sm" disabled={current <= 1} onClick={() => setPage(current - 1)}>
            <ChevronLeft />
            {t.internships.prev}
          </Button>
          <span className="text-sm text-muted" data-testid="page-indicator">
            {t.internships.page(current, pages)}
          </span>
          <Button variant="secondary" size="sm" disabled={current >= pages} onClick={() => setPage(current + 1)} data-testid="next-page">
            {t.internships.nextPage}
            <ChevronRight />
          </Button>
        </nav>
      ) : null}
    </div>
  );
}
