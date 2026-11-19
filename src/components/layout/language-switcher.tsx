"use client";
import { Check, Globe } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/interactive";
import { LOCALES, useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  const current = LOCALES.find((l) => l.id === locale)!;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t.nav.language}
        data-testid="lang-switcher"
        className={cn("inline-flex h-9 items-center gap-1.5 rounded-[10px] px-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground", className)}
      >
        <Globe className="size-4" />
        {current.short}
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {LOCALES.map((l) => (
          <DropdownMenuItem key={l.id} onSelect={() => setLocale(l.id)} data-testid={`lang-${l.id}`}>
            <span className="w-6 text-xs font-semibold text-subtle">{l.short}</span>
            {l.label}
            {l.id === locale ? <Check className="ml-auto !text-primary" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
