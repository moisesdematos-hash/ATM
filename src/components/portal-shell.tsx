import Link from "next/link";
import { ArrowLeft, ShieldCheck, Truck } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

interface PortalShellProps {
  title: string;
  subtitle: string;
  badge: string;
  accentClass: string;
  children: React.ReactNode;
}

export function PortalShell({
  title,
  subtitle,
  badge,
  accentClass,
  children,
}: PortalShellProps) {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Início</span>
            </Link>
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-600 text-white">
                <Truck className="h-4 w-4" />
              </div>
              <span className="truncate font-display font-bold tracking-tight">CargaAO</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <span
              className={`inline-flex max-w-[132px] items-center gap-1 truncate rounded-full px-2.5 py-1 text-[11px] font-semibold sm:max-w-none sm:text-xs ${accentClass}`}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{badge}</span>
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3 py-3 sm:px-6 sm:py-8">
        <div className="mb-3 hidden sm:mb-8 sm:block">
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 sm:text-base">
            {subtitle}
          </p>
        </div>
        {children}
      </main>
    </div>
  );
}
