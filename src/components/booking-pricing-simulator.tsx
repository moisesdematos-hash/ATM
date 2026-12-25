"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Calculator, Lock } from "lucide-react";
import { VEHICLE_CATALOG } from "@/modules/vehicles/catalog";
import { LUANDA_ZONE_PRESETS, type GeoPoint } from "@/modules/service-areas/schemas";
import { calculateDistanceKm } from "@/modules/geofencing/engine";
import {
  calculateSmartPrice,
  DEMAND_LABELS,
  DEMAND_LEVELS,
  lockQuoteForConfirmation,
  TRAFFIC_LABELS,
  TRAFFIC_LEVELS,
  type DemandLevel,
  type PricingQuote,
  type TrafficLevel,
} from "@/modules/pricing/engine";
import { formatAOA } from "@/shared/config/app";

const LuandaMapPicker = dynamic(
  () => import("@/components/luanda-map-picker").then((m) => m.LuandaMapPicker),
  { ssr: false }
);

const ZONE_NAMES = Object.keys(LUANDA_ZONE_PRESETS);

export function BookingPricingSimulator() {
  const [vehicleCategorySlug, setVehicleCategorySlug] = useState("general-cargo");
  const [pickupZone, setPickupZone] = useState("Viana");
  const [destZone, setDestZone] = useState("Talatona");
  const [stopsCount, setStopsCount] = useState(1);
  const [waitingMin, setWaitingMin] = useState(30);
  const [helpersCount, setHelpersCount] = useState(0);
  const [urgency, setUrgency] = useState<"normal" | "express" | "urgent">("normal");
  const [trafficLevel, setTrafficLevel] = useState<TrafficLevel>("moderate");
  const [demandLevel, setDemandLevel] = useState<DemandLevel>("normal");
  const [includeInsurance, setIncludeInsurance] = useState(false);
  const [customPickup, setCustomPickup] = useState<GeoPoint | null>(null);
  const [lockedQuote, setLockedQuote] = useState<PricingQuote | null>(null);

  const pickup = customPickup ?? LUANDA_ZONE_PRESETS[pickupZone] ?? LUANDA_ZONE_PRESETS.Viana!;
  const destination = LUANDA_ZONE_PRESETS[destZone] ?? LUANDA_ZONE_PRESETS.Talatona!;
  const estimatedDistanceKm = Math.max(
    2,
    Number((calculateDistanceKm(pickup, destination) * 1.25).toFixed(1))
  );
  const estimatedDurationMin = Math.max(
    15,
    Math.round((estimatedDistanceKm / 26) * 60 + Math.max(0, stopsCount - 1) * 12)
  );

  const liveQuote = calculateSmartPrice({
    vehicleCategorySlug,
    distanceKm: estimatedDistanceKm,
    estimatedDurationMin,
    trafficLevel,
    demandLevel,
    stopsCount,
    estimatedWaitingMin: waitingMin,
    urgency,
    unloadComplexity: helpersCount >= 2 ? "moderate" : "standard",
    extraHelpersCount: helpersCount,
    includeInsuranceAddon: includeInsurance,
    estimatedTollsAoa: 0,
  });

  const activeQuote = lockedQuote ?? liveQuote;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5">
        <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-orange-800 dark:bg-orange-500/20 dark:text-orange-300">
          <Calculator className="h-3 w-3" />
          Smart Pricing Engine (AOA)
        </span>
        <h2 className="mt-2 text-lg font-bold tracking-tight">
          Simular Pedido e Preço Transparente
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Discriminação auditável antes da confirmação. Após confirmar, o preço é
          bloqueado contra alterações unilaterais.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:col-span-2">
          <div>
            <label className="mb-1 block text-xs font-medium">Veículo / Equipamento</label>
            <select
              value={vehicleCategorySlug}
              onChange={(e) => {
                setVehicleCategorySlug(e.target.value);
                setLockedQuote(null);
              }}
              className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
            >
              {VEHICLE_CATALOG.map((cat) => (
                <option key={cat.slug} value={cat.slug} className="text-slate-900">
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Urgência</label>
            <select
              value={urgency}
              onChange={(e) => {
                setUrgency(e.target.value as "normal" | "express" | "urgent");
                setLockedQuote(null);
              }}
              className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
            >
              <option value="normal" className="text-slate-900">Normal</option>
              <option value="express" className="text-slate-900">Expresso (+15%)</option>
              <option value="urgent" className="text-slate-900">Urgente (+30%)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Origem (Luanda)</label>
            <select
              value={pickupZone}
              onChange={(e) => {
                setPickupZone(e.target.value);
                setLockedQuote(null);
              }}
              className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
            >
              {ZONE_NAMES.map((z) => (
                <option key={z} value={z} className="text-slate-900">{z}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Destino principal</label>
            <select
              value={destZone}
              onChange={(e) => {
                setDestZone(e.target.value);
                setLockedQuote(null);
              }}
              className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
            >
              {ZONE_NAMES.map((z) => (
                <option key={z} value={z} className="text-slate-900">{z}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Engarrafamento / Trânsito</label>
            <select
              value={trafficLevel}
              onChange={(e) => {
                setTrafficLevel(e.target.value as TrafficLevel);
                setLockedQuote(null);
              }}
              className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
            >
              {TRAFFIC_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl} className="text-slate-900">
                  {TRAFFIC_LABELS[lvl]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Demanda na zona</label>
            <select
              value={demandLevel}
              onChange={(e) => {
                setDemandLevel(e.target.value as DemandLevel);
                setLockedQuote(null);
              }}
              className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
            >
              {DEMAND_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl} className="text-slate-900">
                  {DEMAND_LABELS[lvl]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Total de paragens</label>
            <input
              type="number"
              min={1}
              max={20}
              value={stopsCount}
              onChange={(e) => {
                setStopsCount(Math.max(1, Number(e.target.value) || 1));
                setLockedQuote(null);
              }}
              className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Espera est. (min)</label>
            <input
              type="number"
              min={0}
              max={600}
              value={waitingMin}
              onChange={(e) => {
                setWaitingMin(Math.max(0, Number(e.target.value) || 0));
                setLockedQuote(null);
              }}
              className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Ajudantes de descarga</label>
            <input
              type="number"
              min={0}
              max={6}
              value={helpersCount}
              onChange={(e) => {
                setHelpersCount(Math.max(0, Number(e.target.value) || 0));
                setLockedQuote(null);
              }}
              className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
            />
          </div>

          <label className="flex items-center gap-2 self-end rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-800">
            <input
              type="checkbox"
              checked={includeInsurance}
              onChange={(e) => {
                setIncludeInsurance(e.target.checked);
                setLockedQuote(null);
              }}
              className="accent-orange-600"
            />
            Seguro adicional de carga (3%)
          </label>

          <div className="sm:col-span-2">
            <LuandaMapPicker
              center={pickup}
              heightClass="h-56"
              onSelectPoint={(pt) => {
                setCustomPickup(pt);
                setLockedQuote(null);
              }}
            />
          </div>
        </div>

        {/* Resumo discriminado */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/70">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Discriminação
              </p>
              <span className="text-[10px] text-slate-400">
                {activeQuote.rulesVersion}
              </span>
            </div>

            <ul className="mt-3 space-y-1.5 text-xs">
              {activeQuote.breakdown.map((item) => (
                <li key={item.code} className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 dark:text-slate-400">{item.label}</span>
                  <span className="font-medium">{formatAOA(item.amountAoa)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold">Total estimado</span>
              <span className="text-lg font-extrabold text-orange-600">
                {formatAOA(activeQuote.totalPriceAoa)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setLockedQuote(lockQuoteForConfirmation(liveQuote))}
              disabled={Boolean(lockedQuote)}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-orange-500 disabled:bg-emerald-600"
            >
              <Lock className="h-3.5 w-3.5" />
              {lockedQuote ? "Preço confirmado e bloqueado" : "Confirmar e bloquear cotação"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
