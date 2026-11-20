"use client";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/interactive";
import { useI18n } from "@/lib/i18n/provider";
import { THEME_OPTIONS, useTheme, type ThemePreference } from "@/lib/theme";
import { cn } from "@/lib/utils";

const ICONS: Record<ThemePreference, typeof Sun> = { light: Sun, dark: Moon, system: Monitor };

export function ThemeSwitcher({ className }: { className?: string }) {
  const { t } = useI18n();
  const { preference, setTheme } = useTheme();
  const Current = ICONS[preference];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${t.nav.theme}: ${t.nav.themes[preference]}`}
        title={t.nav.theme}
        data-testid="theme-switcher"
        className={cn("inline-flex size-9 items-center justify-center rounded-[10px] text-muted transition-colors hover:bg-surface-2 hover:text-foreground", className)}
      >
        <Current className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {THEME_OPTIONS.map((p) => {
          const Icon = ICONS[p];
          return (
            <DropdownMenuItem key={p} onSelect={() => setTheme(p)} data-testid={`theme-${p}`}>
              <Icon />
              {t.nav.themes[p]}
              {p === preference ? <Check className="ml-auto !text-primary" /> : null}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
