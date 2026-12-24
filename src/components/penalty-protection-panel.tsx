"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Scale, ShieldCheck } from "lucide-react";
import {
  evaluatePenaltyProtection,
  REJECTION_CATEGORIES,
  REJECTION_CATEGORY_LABELS,
  submitPenaltyAppeal,
  type PenaltyAppealRecord,
  type RejectionCategory,
} from "@/modules/penalty-protection/engine";

export function PenaltyProtectionPanel() {
  const [eventType, setEventType] = useState<"refusal" | "no_response">("refusal");
  const [offerCompatible, setOfferCompatible] = useState(false);
  const [isVoluntary, setIsVoluntary] = useState(false);
  const [reasonCode, setReasonCode] = useState<RejectionCategory>("out_of_service_area");
  const [appealText, setAppealText] = useState("");
  const [appealError, setAppealError] = useState<string | null>(null);
  const [appealRecord, setAppealRecord] = useState<PenaltyAppealRecord | null>(null);

  const decision = evaluatePenaltyProtection({
    transporterId: "demo-transporter",
    bookingId: "booking-demo-001",
    eventType,
    offerWasCompatible: offerCompatible,
    isVoluntaryExtensionOffer: isVoluntary,
    reasonCode,
  });

  function handleAppeal(e: React.FormEvent) {
    e.preventDefault();
    setAppealError(null);
    try {
      const record = submitPenaltyAppeal({
        penaltyId: "pen-demo-001",
        transporterId: "demo-transporter",
        justification: appealText,
      });
      setAppealRecord(record);
      setAppealText("");
    } catch (err) {
      setAppealError(
        err instanceof Error ? err.message : "Erro ao submeter contestação."
      );
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5">
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
          <ShieldCheck className="h-3 w-3" />
          Penalty Protection Engine
        </span>
        <h2 className="mt-2 text-lg font-bold tracking-tight">
          Protecção contra Penalizações e Contestações
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Nenhuma recusa fora da cobertura declarada, falha técnica ou extensão
          voluntária reduz a sua classificação. Todas as decisões são auditadas.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select
          value={eventType}
          onChange={(e) => {
            setEventType(e.target.value as "refusal" | "no_response");
            setAppealRecord(null);
          }}
          className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
        >
          <option value="refusal" className="text-slate-900">
            Evento: Recusa
          </option>
          <option value="no_response" className="text-slate-900">
            Evento: Ausência de resposta
          </option>
        </select>

        <select
          value={reasonCode}
          onChange={(e) => {
            setReasonCode(e.target.value as RejectionCategory);
            setAppealRecord(null);
          }}
          className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
        >
          {REJECTION_CATEGORIES.map((code) => (
            <option key={code} value={code} className="text-slate-900">
              {REJECTION_CATEGORY_LABELS[code]}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-800">
          <input
            type="checkbox"
            checked={offerCompatible}
            onChange={(e) => {
              setOfferCompatible(e.target.checked);
              setAppealRecord(null);
            }}
            className="accent-emerald-600"
          />
          Oferta compatível com área
        </label>

        <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-800">
          <input
            type="checkbox"
            checked={isVoluntary}
            onChange={(e) => {
              setIsVoluntary(e.target.checked);
              setAppealRecord(null);
            }}
            className="accent-emerald-600"
          />
          Extensão voluntária
        </label>
      </div>

      <div
        className={`mt-4 rounded-xl border p-4 text-xs ${
          decision.status === "protected_exempt"
            ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200"
            : "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
        }`}
      >
        <div className="flex items-start gap-2">
          {decision.status === "protected_exempt" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          )}
          <div className="space-y-1">
            <p className="font-semibold">
              {decision.status === "protected_exempt"
                ? "ISENTO — 0 pontos • Classificação protegida"
                : "EM REVISÃO ADMINISTRATIVA — Sem penalização automática cega"}
            </p>
            <p>{decision.decisionExplanation}</p>
            <p className="text-[11px] opacity-80">
              Auditoria: <code>{decision.auditEntry.action}</code> •{" "}
              <code>{decision.auditEntry.decisionStatus}</code>
            </p>
          </div>
        </div>
      </div>

      {decision.canAppeal && (
        <form onSubmit={handleAppeal} className="mt-4 space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Scale className="h-4 w-4 text-orange-600" />
            Contestar Decisão / Abrir Processo de Revisão
          </div>
          <textarea
            value={appealText}
            onChange={(e) => setAppealText(e.target.value)}
            rows={2}
            placeholder="Descreva o motivo e evidências (mínimo 10 caracteres)..."
            className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
          />
          {appealError && (
            <p className="text-xs text-red-600 dark:text-red-400">{appealError}</p>
          )}
          {appealRecord && (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              Contestação registada ({appealRecord.id}) — estado:{" "}
              <strong>{appealRecord.status}</strong>.
            </p>
          )}
          <button
            type="submit"
            className="rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-500"
          >
            Submeter contestação
          </button>
        </form>
      )}
    </section>
  );
}
