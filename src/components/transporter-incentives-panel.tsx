"use client";

import { useState } from "react";
import { Award, CheckCircle2, Copy, Gift } from "lucide-react";
import { INITIAL_INCENTIVE_CAMPAIGNS } from "@/modules/incentives/engine";
import { formatAOA } from "@/shared/config/app";

const PROGRESS_DEMO: Record<string, number> = {
  launch_10_trips: 7,
  weekly_streak_10: 6,
  voluntary_extension_bonus: 1,
  referral_fleet: 2,
};

export function TransporterIncentivesPanel() {
  const [copied, setCopied] = useState(false);
  const referralCode = "CARGA-VIANA-244";
  const campaigns = INITIAL_INCENTIVE_CAMPAIGNS.filter(
    (c) => c.audience === "transporter"
  );

  function copyReferral() {
    navigator.clipboard?.writeText(referralCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-300/60 bg-amber-50/70 p-5 dark:border-amber-500/30 dark:bg-amber-500/10">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
            <Gift className="h-4 w-4" />
            Programa de Indicação (Referral)
          </p>
          <p className="mt-1 text-sm font-semibold">
            Convide outro transportador e ganhem {formatAOA(20000)} cada após 5 viagens verificadas.
          </p>
        </div>
        <button
          type="button"
          onClick={copyReferral}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-500"
        >
          {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Código copiado!" : referralCode}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {campaigns.map((camp) => {
          const done = PROGRESS_DEMO[camp.code] ?? 0;
          const pct = Math.min(100, Math.round((done / camp.targetCount) * 100));
          return (
            <article
              key={camp.code}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-emerald-600" />
                  <h3 className="font-display text-sm font-semibold">{camp.title}</h3>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                  {camp.rewardType === "fixed_aoa"
                    ? formatAOA(camp.rewardValue)
                    : `Comissão ${(camp.rewardValue * 100).toFixed(0)}%`}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                {camp.description}
              </p>
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-[11px] text-slate-500">
                  <span>Progresso</span>
                  <span className="font-mono font-semibold">
                    {done}/{camp.targetCount} ({pct}%)
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
              <p className="mt-3 text-[11px] text-slate-400">
                Libertado apenas após viagem finalizada, POD válido e pagamento reconciliado.
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
