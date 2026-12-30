"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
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
  title?: string;
}

export function RoadHazardsBar({
  hazards,
  activeTypes,
  onToggleType,
  onReport,
  title = "Alertas na via (Luanda)",
}: RoadHazardsBarProps) {
  const [showForm, setShowForm] = useState(false);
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
        </p>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-slate-700 dark:bg-orange-600 dark:hover:bg-orange-500"
        >
          {showForm ? "Fechar" : "+ Reportar alerta"}
        </button>
      </div>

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
