"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import {
  CheckCircle2,
  Clock,
  Crosshair,
  MapPin,
  Plus,
  Truck,
} from "lucide-react";
import {
  VEHICLE_CATALOG,
  VEHICLE_GROUP_IMAGES,
} from "@/modules/vehicles/catalog";
import { LUANDA_ZONE_PRESETS, type GeoPoint } from "@/modules/service-areas/schemas";
import { calculateDistanceKm } from "@/modules/geofencing/engine";
import { calculateSmartPrice } from "@/modules/pricing/engine";
import { formatAOA } from "@/shared/config/app";
import type { NearbyVehiclePin } from "@/components/luanda-ride-map";

const LuandaRideMap = dynamic(
  () => import("@/components/luanda-ride-map").then((m) => m.LuandaRideMap),
  { ssr: false }
);

const ZONE_NAMES = Object.keys(LUANDA_ZONE_PRESETS);

const QUICK_SLUGS = [
  "light-cargo",
  "van",
  "open-bed-truck",
  "munck",
  "container-20ft",
  "container-40ft",
  "lowbed",
] as const;

const NEARBY_VEHICLES: NearbyVehiclePin[] = [
  { id: "nv-1", label: "Carrinha · 2 min (Viana)", point: { lat: -8.896, lng: 13.368 }, color: "#ea580c" },
  { id: "nv-2", label: "Furgão · 4 min (Talatona)", point: { lat: -8.912, lng: 13.196 }, color: "#0ea5e9" },
  { id: "nv-3", label: "Carga geral · 6 min (Kilamba)", point: { lat: -8.992, lng: 13.285 }, color: "#10b981" },
  { id: "nv-4", label: "MUNCK · 9 min (Porto)", point: { lat: -8.842, lng: 13.296 }, color: "#8b5cf6" },
  { id: "nv-5", label: "Contentor 40 pés · Cacuaco", point: { lat: -8.785, lng: 13.362 }, color: "#ea580c" },
];

interface ClientQuickRideProps {
  onOpenMultiStop: () => void;
}

export function ClientQuickRide({ onOpenMultiStop }: ClientQuickRideProps) {
  const [pickupZone, setPickupZone] = useState("Viana");
  const [pickupAddress, setPickupAddress] = useState("");
  const [destZone, setDestZone] = useState("Talatona");
  const [destAddress, setDestAddress] = useState("");
  const [customPickup, setCustomPickup] = useState<GeoPoint | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string>("van");
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);

  const basePickup = customPickup ?? LUANDA_ZONE_PRESETS[pickupZone] ?? LUANDA_ZONE_PRESETS.Viana!;
  const baseDestination = LUANDA_ZONE_PRESETS[destZone] ?? LUANDA_ZONE_PRESETS.Talatona!;

  const pickupLabel = pickupAddress.trim()
    ? `${customPickup ? "GPS" : pickupZone} — ${pickupAddress.trim()}`
    : basePickup.label ?? pickupZone;
  const destLabel = destAddress.trim()
    ? `${destZone} — ${destAddress.trim()}`
    : baseDestination.label ?? destZone;

  const pickup: GeoPoint = { ...basePickup, label: pickupLabel };
  const destination: GeoPoint = { ...baseDestination, label: destLabel };
  const distanceKm = Math.max(
    2,
    Number((calculateDistanceKm(pickup, destination) * 1.25).toFixed(1))
  );
  const durationMin = Math.max(15, Math.round((distanceKm / 26) * 60));

  const quickVehicles = VEHICLE_CATALOG.filter((c) =>
    (QUICK_SLUGS as readonly string[]).includes(c.slug)
  );

  const quotes = quickVehicles.map((cat) => ({
    cat,
    quote: calculateSmartPrice({
      vehicleCategorySlug: cat.slug,
      distanceKm,
      estimatedDurationMin: durationMin,
      trafficLevel: "moderate",
      demandLevel: "normal",
      stopsCount: 1,
      estimatedWaitingMin: 0,
      urgency: "normal",
      unloadComplexity: "standard",
      extraHelpersCount: 0,
      includeInsuranceAddon: false,
      estimatedTollsAoa: 0,
    }),
  }));

  const selectedEntry = quotes.find((q) => q.cat.slug === selectedSlug) ?? quotes[0]!;

  function handleUseGps() {
    if (!navigator.geolocation) {
      setGpsStatus("GPS não disponível neste dispositivo.");
      return;
    }
    setGpsStatus("A localizar…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomPickup({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: "A minha localização GPS",
        });
        setGpsStatus("GPS definido!");
      },
      () => setGpsStatus("Permissão de GPS recusada.")
    );
  }

  function handleRequestNow() {
    setConfirmedCode(`CAO-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`);
  }

  return (
    <div className="grid w-full max-w-full min-w-0 gap-5 lg:grid-cols-12">
      {/* Mapa grande no topo (mobile) / esquerda (desktop) */}
      <div className="min-w-0 space-y-3 lg:col-span-7">
        <div className="relative w-full min-w-0 overflow-hidden rounded-2xl">
          <LuandaRideMap
            pickup={pickup}
            destination={destination}
            nearbyVehicles={NEARBY_VEHICLES}
            heightClass="h-[290px] sm:h-[380px] lg:h-[480px]"
          />
          <div className="pointer-events-none absolute right-3 top-3 z-[400] inline-flex items-center gap-1.5 rounded-full bg-slate-950/85 px-3 py-1 text-[11px] font-semibold text-white shadow backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            {NEARBY_VEHICLES.length} veículos disponíveis perto
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Rota estimada: <strong>{distanceKm} km</strong> • ~
            <strong>{durationMin} min</strong> (trânsito moderado)
          </span>
          <span>Preço recalculado por distância, tempo, trânsito e demanda</span>
        </div>
      </div>

      {/* Painel estilo mobilidade urbana (direita no desktop, logo abaixo no telefone) */}
      <div className="flex min-w-0 max-w-full flex-col gap-4 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5 lg:col-span-5">
        {/* Localização actual & Ir para (zona + endereço minucioso) */}
        <div className="space-y-2.5">
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-950">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Localização actual (origem)
                </p>
                <select
                  value={pickupZone}
                  onChange={(e) => {
                    setPickupZone(e.target.value);
                    setCustomPickup(null);
                    setConfirmedCode(null);
                  }}
                  className="w-full bg-transparent text-sm font-semibold focus:outline-none"
                >
                  {ZONE_NAMES.map((z) => (
                    <option key={z} value={z} className="text-slate-900">
                      {z}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={handleUseGps}
                title="Usar minha localização GPS"
                className="rounded-lg border border-slate-300 p-1.5 text-slate-600 hover:border-orange-500 hover:text-orange-600 dark:border-slate-700 dark:text-slate-300"
              >
                <Crosshair className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              value={pickupAddress}
              onChange={(e) => {
                setPickupAddress(e.target.value);
                setConfirmedCode(null);
              }}
              placeholder="Rua, bairro, armazém, n.º ou referência…"
              aria-label="Endereço minucioso de origem"
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none sm:text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="space-y-2 rounded-xl border border-orange-500/40 bg-orange-50/40 px-3 py-2.5 dark:bg-orange-500/10">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-orange-600" />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-orange-700 dark:text-orange-300">
                  Ir para… (destino)
                </p>
                <select
                  value={destZone}
                  onChange={(e) => {
                    setDestZone(e.target.value);
                    setConfirmedCode(null);
                  }}
                  className="w-full bg-transparent text-sm font-semibold focus:outline-none"
                >
                  {ZONE_NAMES.map((z) => (
                    <option key={z} value={z} className="text-slate-900">
                      {z}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={onOpenMultiStop}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Paragem
              </button>
            </div>
            <input
              type="text"
              value={destAddress}
              onChange={(e) => {
                setDestAddress(e.target.value);
                setConfirmedCode(null);
              }}
              placeholder="Rua, condomínio, porta, piso ou referência…"
              aria-label="Endereço minucioso de destino"
              className="w-full rounded-lg border border-orange-200/80 bg-white px-2.5 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none sm:text-xs dark:border-orange-500/30 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          {gpsStatus && (
            <p className="text-[11px] text-slate-500">{gpsStatus}</p>
          )}
        </div>

        {/* Modelos de transporte (horizontal no mobile, lista compacta no desktop) */}
        <div className="min-w-0 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Escolha o transporte
          </p>
          <div className="flex w-full min-w-0 max-w-full gap-2.5 overflow-x-auto pb-2 lg:max-h-[250px] lg:flex-col lg:overflow-y-auto lg:overflow-x-visible">
            {quotes.map(({ cat, quote }) => {
              const isSelected = cat.slug === selectedEntry.cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => {
                    setSelectedSlug(cat.slug);
                    setConfirmedCode(null);
                  }}
                  className={`flex shrink-0 items-center gap-3 rounded-xl border p-2.5 text-left transition lg:w-full ${
                    isSelected
                      ? "border-orange-500 bg-orange-50/70 ring-1 ring-orange-500 dark:bg-orange-500/10"
                      : "border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={VEHICLE_GROUP_IMAGES[cat.group]}
                    alt={cat.name}
                    className="h-12 w-16 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-[125px] flex-1">
                    <p className="truncate text-xs font-bold">{cat.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-500">
                      <Clock className="h-3 w-3" />~{durationMin} min ·{" "}
                      {cat.capacityLabel ?? `${(cat.maxCapacityKg / 1000).toFixed(0)} t`}
                    </p>
                  </div>
                  <p className="shrink-0 font-mono text-xs font-extrabold text-orange-600">
                    {formatAOA(quote.totalPriceAoa)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Botão único de acção */}
        <button
          type="button"
          onClick={handleRequestNow}
          className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-600/20 transition hover:bg-orange-500"
        >
          <Truck className="h-4 w-4" />
          Pedir {selectedEntry.cat.name} — {formatAOA(selectedEntry.quote.totalPriceAoa)}
        </button>

        {confirmedCode && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-400/50 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-600/40 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              <p className="font-bold">Pedido solicitado ({confirmedCode})</p>
              <p className="mt-0.5 opacity-90">
                Preço bloqueado: {formatAOA(selectedEntry.quote.totalPriceAoa)}. A
                procurar transportador compatível na rota:
              </p>
              <p className="mt-1 opacity-90">
                <strong>Origem:</strong> {pickupLabel}
                <br />
                <strong>Destino:</strong> {destLabel}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
