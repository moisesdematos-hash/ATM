"use client";

import { useState } from "react";
import { Brain, CheckCircle2, Sparkles } from "lucide-react";
import { predictZoneDemand } from "@/modules/ai-gateway/engine";
import { LUANDA_ZONE_PRESETS } from "@/modules/service-areas/schemas";

const ZONES = Object.keys(LUANDA_ZONE_PRESETS);

export function TransporterIntelligencePanel() {
  const [zone, setZone] = useState("Viana");
  const [hour, setHour] = useState(8);

  const forecast = predictZoneDemand({
    zone,
    hourLuanda: hour,
    isWeekday: true,
  });

  const sampleOfferReasons = [
    `Rota 100% coberta pela sua área declarada ("${zone}").`,
    "Categoria de veículo e capacidade (12 000 kg) compatíveis.",
    "Proximidade à recolha: 3.4 km.",
    "Documentação verificada e apto para entregas multidestino.",
  ];

  return (
    <section className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold">
            <Brain className="h-4 w-4 text-sky-600" />
            Previsão de Procura (AI Logistics Gateway)
          </div>
          <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-sky-800 dark:bg-sky-500/20 dark:text-sky-300">
            {forecast.demandLevel}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <select
            value={zone}
            onChange={(e) => setZone(e.target.value)}
            className="rounded-lg border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-slate-700"
          >
            {ZONES.map((z) => (
              <option key={z} value={z} className="text-slate-900">
                Zona: {z}
              </option>
            ))}
          </select>
          <select
            value={hour}
            onChange={(e) => setHour(Number(e.target.value))}
            className="rounded-lg border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-slate-700"
          >
            {[6, 8, 11, 14, 17, 20].map((h) => (
              <option key={h} value={h} className="text-slate-900">
                Hora (Luanda): {String(h).padStart(2, "0")}:00
              </option>
            ))}
          </select>
        </div>

        <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
          {forecast.recommendedFleetAction}
        </p>
        <p className="mt-2 text-[11px] text-slate-400">
          Apenas recomendação — não obriga deslocação nem altera áreas declaradas.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 font-semibold">
          <Sparkles className="h-4 w-4 text-emerald-600" />
          Transparência de Atribuição de Ofertas
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Exemplo de explicação apresentada antes de aceitar qualquer viagem:
        </p>
        <ul className="mt-3 space-y-1.5 text-xs">
          {sampleOfferReasons.map((reason) => (
            <li key={reason} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
