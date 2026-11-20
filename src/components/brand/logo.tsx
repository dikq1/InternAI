import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * InternAI KZ mark: a rising "first step" path inside a rounded tile,
 * ending in an AI spark. Original artwork.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden="true">
      <rect width="32" height="32" rx="9" style={{ fill: "var(--logo-tile)" }} />
      <path d="M8 22.5h5.2v-5.3h5.3V12" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="22.6" cy="9.6" r="3.1" fill="#2563FF" />
      <path d="M22.6 4.9v1.5M22.6 12.8v1.5M27.3 9.6h-1.5M19.4 9.6h-1.5" stroke="#9DB6FF" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 rounded-lg", className)} aria-label="InternAI KZ">
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-tight text-foreground">
        InternAI<span className="ml-1 rounded-md bg-primary-soft px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-primary align-middle">KZ</span>
      </span>
    </Link>
  );
}
