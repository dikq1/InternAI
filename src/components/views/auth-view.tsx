"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { FlaskConical } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Logo } from "@/components/brand/logo";
import { BackButton } from "@/components/layout/back-button";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { Button } from "@/components/ui/button";
import { Card, Field, Input } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { useStore } from "@/lib/store/store";

const schema = z.object({ email: z.email(), password: z.string().min(8) });
type Values = z.infer<typeof schema>;

export function AuthView({ mode }: { mode: "login" | "register" }) {
  const { t } = useI18n();
  const { actions } = useStore();
  const router = useRouter();
  const [msg, setMsg] = useState<{ tone: "error" | "ok"; text: string } | null>(null);
  const configured = isSupabaseConfigured();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });

  const onSubmit = form.handleSubmit(async ({ email, password }) => {
    setMsg(null);
    const sb = getBrowserSupabase();
    if (!sb) return;
    if (mode === "login") {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) return setMsg({ tone: "error", text: t.auth.invalid });
      await actions.refresh();
      const next = new URLSearchParams(window.location.search).get("next");
      await actions.exitDemo();
      router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
    } else {
      const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding` } });
      if (error) return setMsg({ tone: "error", text: error.message });
      if (data.session) {
        await actions.exitDemo();
        router.push("/onboarding");
      } else setMsg({ tone: "ok", text: t.auth.checkEmail });
    }
  });

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <BackButton />
          <Logo />
        </div>
        <div className="flex items-center gap-1">
          <ThemeSwitcher />
          <LanguageSwitcher />
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pt-10">
        <Card className="w-full max-w-sm p-6">
          <h1 className="mb-5 text-xl font-semibold tracking-tight">{mode === "login" ? t.auth.loginTitle : t.auth.registerTitle}</h1>
          {!configured ? (
            <div className="space-y-4">
              <p className="rounded-xl bg-warning-soft p-3 text-sm text-warning">{t.auth.notConfigured}</p>
              <Button asChild className="w-full">
                <Link href="/demo">
                  <FlaskConical />
                  {t.landing.ctaDemo}
                </Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <Field label={t.auth.email} htmlFor="email" error={form.formState.errors.email ? t.common.required : undefined}>
                <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
              </Field>
              <Field label={t.auth.password} htmlFor="password" hint={t.auth.passwordHint} error={form.formState.errors.password ? t.auth.passwordHint : undefined}>
                <Input id="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} {...form.register("password")} />
              </Field>
              {msg ? <p className={msg.tone === "error" ? "text-sm text-danger" : "text-sm text-success"}>{msg.text}</p> : null}
              <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                {mode === "login" ? t.auth.login : t.auth.register}
              </Button>
              <p className="text-center text-sm text-muted">
                {mode === "login" ? t.auth.noAccount : t.auth.haveAccount}{" "}
                <Link className="font-medium text-primary hover:underline" href={mode === "login" ? "/register" : "/login"}>
                  {mode === "login" ? t.auth.register : t.auth.login}
                </Link>
              </p>
              <div className="flex items-center gap-3 text-xs text-subtle">
                <span className="h-px flex-1 bg-border" />
                {t.auth.or}
                <span className="h-px flex-1 bg-border" />
              </div>
              <Button asChild variant="secondary" className="w-full">
                <Link href="/demo">{t.landing.ctaDemo}</Link>
              </Button>
            </form>
          )}
        </Card>
      </main>
    </div>
  );
}
