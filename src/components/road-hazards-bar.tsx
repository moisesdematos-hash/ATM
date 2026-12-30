"use client";

import { useState } from "react";
import { AlertTriangle, Check, ThumbsUp, X } from "lucide-react";
import {
  HAZARD_META,
  HAZARD_TYPES,
  type HazardType,
  type RoadHazard,
} from "@/modules/map-hazards/catalog";
import { LUANDA_ZONE_PRESETS } from "@/modules/service-areas/schemas";

const ZONE_NAMES = Object.keys(LUANDA_ZONE_PRESETS);

interface RoadHazardsBarProps {
  hazards: RoadHazard[];
  activeTypes: HazardType[];
  onToggleType: (type: HazardType) => void;
  onReport: (input: { type: HazardType; zone: string; note: string }) => void;
  onVote?: (id: string, kind: "confirm" | "gone") => void;
  realtimeActive?: boolean;
  showRestrictions?: boolean;
  onToggleRestrictions?: () => void;
  showPois?: boolean;
  onTogglePois?: () => void;
  showHeatmap?: boolean;
  onToggleHeatmap?: () => void;
  title?: string;
}

export function RoadHazardsBar({
  hazards,
  activeTypes,
  onToggleType,
  onReport,
  onVote,
  realtimeActive = false,
  showRestrictions,
  onToggleRestrictions,
  showPois,
  onTogglePois,
  showHeatmap,
  onToggleHeatmap,
  title = "Alertas na via (Luanda)",
}: RoadHazardsBarProps) {
  const [showForm, setShowForm] = useState(false);
  const [showVotes, setShowVotes] = useState(false);
  const [reportType, setReportType] = useState<HazardType>("traffic_jam");
  const [reportZone, setReportZone] = useState("Viana");
  const [reportNote, setReportNote] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onReport({ type: reportType, zone: reportZone, note: reportNote });
    setReportNote("");
    setShowForm(false);
  }

  return (
    <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
          {title}
          <span
            className={`rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold ${
              realtimeActive
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
            }`}
          >
            {realtimeActive ? "LIVE" : "LOCAL"}
          </span>
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          {onVote && (
            <button
              type="button"
              onClick={() => setShowVotes((v) => !v)}
              className="rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {showVotes ? "Ocultar lista" : `Validar (${hazards.length})`}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-slate-700 dark:bg-orange-600 dark:hover:bg-orange-500"
          >
            {showForm ? "Fechar" : "+ Reportar alerta"}
          </button>
        </div>
      </div>

      {/* Camadas extras do mapa (Restrições pesados, Pontos úteis, Mapa de Calor) */}
      {(onToggleRestrictions || onTogglePois || onToggleHeatmap) && (
        <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-2 dark:border-slate-800">
          {onToggleRestrictions && (
            <button
              type="button"
              onClick={onToggleRestrictions}
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition ${
                showRestrictions
                  ? "border-red-500/50 bg-red-500/15 text-red-700 dark:text-red-300"
                  : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-950"
              }`}
            >
              ⛔ Restrições pesados
            </button>
          )}
          {onTogglePois && (
            <button
              type="button"
              onClick={onTogglePois}
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition ${
                showPois
                  ? "border-sky-500/50 bg-sky-500/15 text-sky-700 dark:text-sky-300"
                  : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-950"
              }`}
            >
              ⛽ Postos / Oficinas / Balanças
            </button>
          )}
          {onToggleHeatmap && (
            <button
              type="button"
              onClick={onToggleHeatmap}
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition ${
                showHeatmap
                  ? "border-orange-500/50 bg-orange-500/15 text-orange-700 dark:text-orange-300"
                  : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-950"
              }`}
            >
              🔥 Mapa de calor (procura)
            </button>
          )}
        </div>
      )}

      {/* Filtros de alertas */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {HAZARD_TYPES.map((type) => {
          const meta = HAZARD_META[type];
          const active = activeTypes.includes(type);
          const count = hazards.filter((h) => h.type === type).length;
          return (
            <button
              key={type}
              type="button"
              onClick={() => onToggleType(type)}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                active
                  ? `${meta.bgClass} ${meta.textClass} ${meta.borderClass}`
                  : "border-slate-200 bg-slate-50 text-slate-400 opacity-70 dark:border-slate-700 dark:bg-slate-950"
              }`}
            >
              <span>{meta.symbol}</span>
              <span>{meta.shortLabel}</span>
              <span className="font-mono text-[10px] opacity-80">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Lista rápida para validar "Ainda lá / Já passou" */}
      {showVotes && onVote && (
        <ul className="max-h-[160px] divide-y divide-slate-100 overflow-y-auto border-t border-slate-100 pt-1 text-[11px] dark:divide-slate-800 dark:border-slate-800">
          {hazards.slice(0, 8).map((hz) => {
            const meta = HAZARD_META[hz.type];
            return (
              <li key={hz.id} className="flex items-center justify-between gap-2 py-1.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {meta.symbol} {meta.label} · <span className="text-slate-500">{hz.zone}</span>
                  </p>
                  <p className="truncate text-[10px] text-slate-500">{hz.description}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onVote(hz.id, "confirm")}
                    className="inline-flex items-center gap-0.5 rounded border border-emerald-400/50 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300"
                    title="Confirmar que ainda lá está"
                  >
                    <ThumbsUp className="h-2.5 w-2.5" />
                    {hz.confirmCount ?? 1}
                  </button>
                  <button
                    type="button"
                    onClick={() => onVote(hz.id, "gone")}
                    className="inline-flex items-center gap-0.5 rounded border border-slate-300 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                    title="Já passou (3 votos removem)"
                  >
                    <X className="h-2.5 w-2.5" />
                    Passou
                  </button>
                </div>
              </li>
            );
          })}
          {hazards.length === 0 && (
            <li className="py-2 text-center text-slate-500">
              <Check className="mr-1 inline h-3 w-3 text-emerald-500" />
              Sem alertas activos neste momento.
            </li>
          )}
        </ul>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="grid gap-2 border-t border-slate-100 pt-2.5 sm:grid-cols-12 dark:border-slate-800"
        >
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value as HazardType)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs sm:col-span-4 dark:border-slate-700 dark:bg-slate-950"
          >
            {HAZARD_TYPES.map((type) => (
              <option key={type} value={type}>
                {HAZARD_META[type].symbol} {HAZARD_META[type].label}
              </option>
            ))}
          </select>
          <select
            value={reportZone}
            onChange={(e) => setReportZone(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs sm:col-span-3 dark:border-slate-700 dark:bg-slate-950"
          >
            {ZONE_NAMES.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={reportNote}
            onChange={(e) => setReportNote(e.target.value)}
            placeholder="Breve descrição / referência…"
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs sm:col-span-3 dark:border-slate-700 dark:bg-slate-950"
          />
          <button
            type="submit"
            className="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-500 sm:col-span-2"
          >
            Publicar
          </button>
        </form>
      )}
    </div>
  );
}
