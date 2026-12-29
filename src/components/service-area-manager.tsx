"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { VEHICLE_CATALOG } from "@/modules/vehicles/catalog";
import {
  LUANDA_CORRIDORS,
  LUANDA_ZONE_PRESETS,
  type GeoPoint,
  type ServiceArea,
} from "@/modules/service-areas/schemas";
import {
  buildVoluntaryExtensionOffer,
  evaluateRouteCompatibility,
} from "@/modules/geofencing/engine";
import { saveServiceAreaToSupabase } from "@/shared/supabase/repository";
import { formatAOA } from "@/shared/config/app";

const LuandaMapPicker = dynamic(
  () => import("@/components/luanda-map-picker").then((m) => m.LuandaMapPicker),
  { ssr: false }
);

const ZONE_NAMES = Object.keys(LUANDA_ZONE_PRESETS);

const INITIAL_AREAS: ServiceArea[] = [
  {
    id: "sa-luanda-viana",
    transporterId: "demo-transporter",
    name: "Zona Industrial de Viana",
    province: "Luanda",
    municipalities: ["Viana", "Cazenga"],
    center: LUANDA_ZONE_PRESETS.Viana!,
    maxRadiusKm: 18,
    vehicleCategorySlugs: ["open-bed-truck", "van", "light-cargo"],
    acceptedCorridors: ["Porto de Luanda ↔ Viana", "Viana ↔ Kilamba"],
    schedules: [{ dayOfWeek: 1, startTime: "07:00", endTime: "19:00", isActive: true }],
    isTemporarilySuspended: false,
    isActive: true,
  },
];

export function ServiceAreaManager() {
  const [areas, setAreas] = useState<ServiceArea[]>(INITIAL_AREAS);
  const [areaName, setAreaName] = useState("");
  const [centerZone, setCenterZone] = useState("Talatona");
  const [radiusKm, setRadiusKm] = useState("15");
  const [selectedCategory, setSelectedCategory] = useState("van");
  const [selectedCorridor, setSelectedCorridor] = useState<string>(LUANDA_CORRIDORS[0]);
  const [customCenter, setCustomCenter] = useState<GeoPoint | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Simulador de pedido para testar compatibilidade geográfica
  const [simPickup, setSimPickup] = useState("Viana");
  const [simDestination, setSimDestination] = useState("Kilamba");
  const [simCategory, setSimCategory] = useState("open-bed-truck");
  const [voluntaryAccepted, setVoluntaryAccepted] = useState(false);

  async function handleAddArea(e: React.FormEvent) {
    e.preventDefault();
    const center = customCenter ?? LUANDA_ZONE_PRESETS[centerZone] ?? LUANDA_ZONE_PRESETS.Luanda!;
    const newArea: ServiceArea = {
      id: `sa-${Date.now()}`,
      transporterId: "demo-transporter",
      name: areaName.trim() || `Cobertura ${centerZone}`,
      province: "Luanda",
      municipalities: [centerZone],
      center,
      maxRadiusKm: Math.max(1, Number(radiusKm) || 15),
      vehicleCategorySlugs: [selectedCategory],
      acceptedCorridors: [selectedCorridor],
      schedules: [],
      isTemporarilySuspended: false,
      isActive: true,
    };
    setAreas((prev) => [newArea, ...prev]);
    setAreaName("");
    const result = await saveServiceAreaToSupabase(newArea);
    setSyncNotice(
      result.synced
        ? "Área guardada com sucesso no Supabase (PostGIS)."
        : result.reason ?? "Guardada localmente nesta sessão."
    );
  }

  function toggleSuspend(id: string) {
    setAreas((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, isTemporarilySuspended: !a.isTemporarilySuspended }
          : a
      )
    );
  }

  function removeArea(id: string) {
    setAreas((prev) => prev.filter((a) => a.id !== id));
  }

  const pickupPoint = LUANDA_ZONE_PRESETS[simPickup] ?? LUANDA_ZONE_PRESETS.Viana!;
  const destPoint = LUANDA_ZONE_PRESETS[simDestination] ?? LUANDA_ZONE_PRESETS.Kilamba!;

  const evaluation = evaluateRouteCompatibility(areas, {
    pickup: pickupPoint,
    destination: destPoint,
    vehicleCategorySlug: simCategory,
  });

  const extensionOffer = !evaluation.eligible
    ? buildVoluntaryExtensionOffer({
        currentAreas: areas,
        pickup: pickupPoint,
        destination: destPoint,
        offeredPriceAoa: 95000,
      })
    : null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-orange-800 dark:bg-orange-500/20 dark:text-orange-300">
            <MapPin className="h-3 w-3" />
            Configuração Obrigatória
          </span>
          <h2 className="mt-2 text-lg font-bold tracking-tight">
            AS MINHAS ÁREAS DE SERVIÇO
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Defina províncias, municípios, raios, categorias e corredores. Pedidos fora
            desta cobertura são filtrados e nunca geram penalizações por recusa.
          </p>
        </div>
      </div>

      {/* Lista de áreas configuradas */}
      <div className="space-y-3">
        {areas.map((area) => (
          <div
            key={area.id}
            className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
              area.isTemporarilySuspended
                ? "border-amber-300 bg-amber-50/50 dark:border-amber-500/40 dark:bg-amber-500/5"
                : "border-slate-200 dark:border-slate-800"
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">{area.name}</p>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  Raio: {area.maxRadiusKm} km
                </span>
                {area.isTemporarilySuspended && (
                  <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                    Suspensa temporariamente
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {area.province} • Municípios: {area.municipalities.join(", ")} •
                Categorias: {area.vehicleCategorySlugs.join(", ")}
              </p>
              {area.acceptedCorridors.length > 0 && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Corredores: {area.acceptedCorridors.join(" | ")}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleSuspend(area.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                {area.isTemporarilySuspended ? (
                  <>
                    <PlayCircle className="h-3.5 w-3.5 text-emerald-600" />
                    Reactivar
                  </>
                ) : (
                  <>
                    <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
                    Suspender
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => removeArea(area.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remover
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Adicionar nova zona */}
      <form
        onSubmit={handleAddArea}
        className="mt-6 grid gap-3 rounded-xl border border-dashed border-slate-300 p-4 dark:border-slate-700 sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          value={areaName}
          onChange={(e) => setAreaName(e.target.value)}
          placeholder="Nome da zona (ex.: Talatona Sul)"
          className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
        />
        <select
          value={centerZone}
          onChange={(e) => setCenterZone(e.target.value)}
          className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
        >
          {ZONE_NAMES.map((z) => (
            <option key={z} value={z} className="text-slate-900">
              Centro: {z}
            </option>
          ))}
        </select>
        <input
          type="number"
          min="1"
          max="1500"
          value={radiusKm}
          onChange={(e) => setRadiusKm(e.target.value)}
          placeholder="Raio (km)"
          className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
        />
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
        >
          {VEHICLE_CATALOG.map((cat) => (
            <option key={cat.slug} value={cat.slug} className="text-slate-900">
              {cat.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-500"
        >
          <Plus className="h-3.5 w-3.5" />
          Adicionar área
        </button>
        <div className="sm:col-span-2 lg:col-span-5">
          <select
            value={selectedCorridor}
            onChange={(e) => setSelectedCorridor(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
          >
            {LUANDA_CORRIDORS.map((cor) => (
              <option key={cor} value={cor} className="text-slate-900">
                Corredor autorizado: {cor}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2 lg:col-span-5">
          <LuandaMapPicker
            center={customCenter ?? LUANDA_ZONE_PRESETS[centerZone] ?? LUANDA_ZONE_PRESETS.Luanda!}
            radiusKm={Math.max(1, Number(radiusKm) || 15)}
            onSelectPoint={(pt) => setCustomCenter(pt)}
          />
          {syncNotice && (
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
              {syncNotice}
            </p>
          )}
        </div>
      </form>

      {/* Simulador de compatibilidade geográfica */}
      <div className="mt-6 rounded-xl bg-slate-50 p-4 dark:bg-slate-950/70">
        <h3 className="text-sm font-semibold">
          Simulador de Validação Geográfica e Extensão Voluntária
        </h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <select
            value={simPickup}
            onChange={(e) => {
              setSimPickup(e.target.value);
              setVoluntaryAccepted(false);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            {ZONE_NAMES.map((z) => (
              <option key={z} value={z}>
                Recolha: {z}
              </option>
            ))}
          </select>
          <select
            value={simDestination}
            onChange={(e) => {
              setSimDestination(e.target.value);
              setVoluntaryAccepted(false);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            {ZONE_NAMES.map((z) => (
              <option key={z} value={z}>
                Destino: {z}
              </option>
            ))}
          </select>
          <select
            value={simCategory}
            onChange={(e) => {
              setSimCategory(e.target.value);
              setVoluntaryAccepted(false);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            {VEHICLE_CATALOG.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                Veículo: {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div
          className={`mt-4 rounded-xl border p-3.5 text-xs ${
            evaluation.eligible
              ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200"
              : "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
          }`}
        >
          <div className="flex items-start gap-2">
            {evaluation.eligible ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            )}
            <div className="space-y-1">
              <p className="font-semibold">
                {evaluation.eligible
                  ? "Pedido compatível — oferta elegível para envio normal"
                  : "Fora da área declarada — protegido contra penalização"}
              </p>
              <p>{evaluation.explanation}</p>
            </div>
          </div>

          {extensionOffer && (
            <div className="mt-3 rounded-lg border border-amber-300/70 bg-white/80 p-3 text-slate-800 dark:border-amber-500/30 dark:bg-slate-900/70 dark:text-slate-200">
              <p className="font-semibold">Extensão Voluntária Pontual Disponível</p>
              <p className="mt-1">
                {extensionOffer.pickupLabel} → {extensionOffer.destinationLabel} •{" "}
                {extensionOffer.totalDistanceKm} km • ~
                {extensionOffer.estimatedDurationMin} min • Preço:{" "}
                <strong>{formatAOA(extensionOffer.offeredPriceAoa)}</strong> • Custo
                deslocação est.:{" "}
                <strong>{formatAOA(extensionOffer.estimatedRelocationCostAoa)}</strong>
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Aceitar esta viagem não altera automaticamente as suas áreas permanentes.
              </p>
              <button
                type="button"
                onClick={() => setVoluntaryAccepted(true)}
                disabled={voluntaryAccepted}
                className="mt-2 rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-amber-500 disabled:bg-emerald-600"
              >
                {voluntaryAccepted
                  ? "Extensão pontual aceite explicitamente"
                  : "Aceitar extensão voluntariamente"}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
