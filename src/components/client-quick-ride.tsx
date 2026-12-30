"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Crosshair,
  MapPin,
  Plus,
  Truck,
} from "lucide-react";
import {
  HAZARD_META,
  HAZARD_TYPES,
  LUANDA_SEED_HAZARDS,
  type HazardType,
  type RoadHazard,
} from "@/modules/map-hazards/catalog";
import {
  getCategoryImage,
  VEHICLE_GROUPS,
  VEHICLE_GROUP_LABELS,
  type VehicleGroup,
} from "@/modules/vehicles/catalog";
import { useManagedCatalog } from "@/modules/vehicles/store";
import { LUANDA_ZONE_PRESETS, type GeoPoint } from "@/modules/service-areas/schemas";
import { calculateDistanceKm } from "@/modules/geofencing/engine";
import { calculateSmartPrice } from "@/modules/pricing/engine";
import { formatAOA } from "@/shared/config/app";
import type { NearbyVehiclePin } from "@/components/luanda-ride-map";

const LuandaRideMap = dynamic(
  () => import("@/components/luanda-ride-map").then((m) => m.LuandaRideMap),
  { ssr: false }
);

const GROUP_LETTERS: Record<VehicleGroup, string> = {
  commercial_transport: "A",
  container_transport: "B",
  specialized_transport: "C",
  lifting_equipment: "D",
};

const DRIVER_PROFILES_BY_GROUP: Record<
  VehicleGroup,
  { driver: string; rating: string; plate: string; brand: string; phone: string }
> = {
  commercial_transport: {
    driver: "Mateus Domingos",
    rating: "4.9",
    plate: "LD-48-21-BG",
    brand: "Mercedes-Benz",
    phone: "+244 923 410 220",
  },
  container_transport: {
    driver: "António Sebastião",
    rating: "4.8",
    plate: "LD-72-14-CA",
    brand: "Volvo FH",
    phone: "+244 924 881 510",
  },
  specialized_transport: {
    driver: "José Kiala",
    rating: "4.9",
    plate: "LD-31-90-EF",
    brand: "Scania",
    phone: "+244 923 704 118",
  },
  lifting_equipment: {
    driver: "Carlos Nogueira",
    rating: "5.0",
    plate: "LD-15-63-AD",
    brand: "Toyota",
    phone: "+244 926 112 904",
  },
};

const ZONE_NAMES = Object.keys(LUANDA_ZONE_PRESETS);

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
  const { activeCatalog } = useManagedCatalog();
  const [pickupZone, setPickupZone] = useState("Viana");
  const [pickupAddress, setPickupAddress] = useState("");
  const [destZone, setDestZone] = useState("Talatona");
  const [destAddress, setDestAddress] = useState("");
  const [customPickup, setCustomPickup] = useState<GeoPoint | null>(null);
  const [customDestination, setCustomDestination] = useState<GeoPoint | null>(null);
  const [pickMode, setPickMode] = useState<"none" | "pickup" | "destination">("none");
  const [routeCoords, setRouteCoords] = useState<[number, number][] | undefined>(undefined);
  const [routeDistanceKm, setRouteDistanceKm] = useState<number | null>(null);
  const [routeDurationMin, setRouteDurationMin] = useState<number | null>(null);
  const [routeSource, setRouteSource] = useState<"osrm" | "estimated">("estimated");
  const [selectedSlug, setSelectedSlug] = useState<string>("open-bed-truck");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [activeGroup, setActiveGroup] = useState<VehicleGroup>("commercial_transport");

  function getQty(slug: string): number {
    return quantities[slug] ?? 1;
  }

  function changeQty(slug: string, delta: number) {
    setSelectedSlug(slug);
    setConfirmedCode(null);
    setQuantities((prev) => {
      const current = prev[slug] ?? 1;
      const next = Math.min(200, Math.max(1, current + delta));
      return { ...prev, [slug]: next };
    });
  }

  function setQtyValue(slug: string, raw: string) {
    setSelectedSlug(slug);
    setConfirmedCode(null);
    const parsed = Math.floor(Number(raw));
    const next = Number.isFinite(parsed) ? Math.min(200, Math.max(1, parsed)) : 1;
    setQuantities((prev) => ({ ...prev, [slug]: next }));
  }
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);
  const [hazards, setHazards] = useState<RoadHazard[]>(LUANDA_SEED_HAZARDS);
  const [activeHazardTypes, setActiveHazardTypes] = useState<HazardType[]>([...HAZARD_TYPES]);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportType, setReportType] = useState<HazardType>("traffic_jam");
  const [reportZone, setReportZone] = useState("Viana");
  const [reportNote, setReportNote] = useState("");

  const visibleHazards = hazards.filter((h) => activeHazardTypes.includes(h.type));

  function toggleHazardType(type: HazardType) {
    setActiveHazardTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  }

  function handleAddHazard(e: React.FormEvent) {
    e.preventDefault();
    const zonePt = LUANDA_ZONE_PRESETS[reportZone] ?? LUANDA_ZONE_PRESETS.Viana!;
    const offsetLat = (Math.random() - 0.5) * 0.012;
    const offsetLng = (Math.random() - 0.5) * 0.012;
    const meta = HAZARD_META[reportType];
    const newHazard: RoadHazard = {
      id: `hz-${Date.now()}`,
      type: reportType,
      title: meta.label,
      description: reportNote.trim() || `${meta.label} reportado pela comunidade.`,
      zone: reportZone,
      point: { lat: zonePt.lat + offsetLat, lng: zonePt.lng + offsetLng },
      reportedAt: "agora mesmo",
    };
    setHazards((prev) => [newHazard, ...prev]);
    if (!activeHazardTypes.includes(reportType)) {
      setActiveHazardTypes((prev) => [...prev, reportType]);
    }
    setReportNote("");
    setShowReportForm(false);
  }

  const basePickup = customPickup ?? LUANDA_ZONE_PRESETS[pickupZone] ?? LUANDA_ZONE_PRESETS.Viana!;
  const baseDestination =
    customDestination ?? LUANDA_ZONE_PRESETS[destZone] ?? LUANDA_ZONE_PRESETS.Talatona!;

  const pickupLabel = pickupAddress.trim()
    ? `${customPickup ? "Pino mapa/GPS" : pickupZone} — ${pickupAddress.trim()}`
    : basePickup.label ?? pickupZone;
  const destLabel = destAddress.trim()
    ? `${customDestination ? "Pino mapa" : destZone} — ${destAddress.trim()}`
    : baseDestination.label ?? destZone;

  const pickup: GeoPoint = { ...basePickup, label: pickupLabel };
  const destination: GeoPoint = { ...baseDestination, label: destLabel };

  // Calcula a rota rodoviária mais curta real via OSRM (fallback automático offline)
  useEffect(() => {
    let cancelled = false;
    const url = `https://router.project-osrm.org/route/v1/driving/${pickup.lng},${pickup.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson&alternatives=false`;
    fetch(url)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("OSRM unavailable"))))
      .then((data: { routes?: Array<{ distance: number; duration: number; geometry: { coordinates: [number, number][] } }> }) => {
        if (cancelled) return;
        const route = data.routes?.[0];
        if (!route) return;
        setRouteCoords(route.geometry.coordinates.map(([lng, lat]) => [lat, lng]));
        setRouteDistanceKm(Math.max(0.5, Number((route.distance / 1000).toFixed(1))));
        setRouteDurationMin(Math.max(5, Math.round(route.duration / 60)));
        setRouteSource("osrm");
      })
      .catch(() => {
        if (cancelled) return;
        setRouteCoords(undefined);
        setRouteDistanceKm(null);
        setRouteDurationMin(null);
        setRouteSource("estimated");
      });
    return () => {
      cancelled = true;
    };
  }, [pickup.lat, pickup.lng, destination.lat, destination.lng]);

  function handleMapPick(pt: GeoPoint) {
    if (pickMode === "pickup") {
      setCustomPickup({ ...pt, label: `Origem (${pt.lat}, ${pt.lng})` });
      setGpsStatus(`Origem marcada no mapa: ${pt.lat}, ${pt.lng}`);
      setConfirmedCode(null);
      setPickMode("none");
      return;
    }
    if (pickMode === "destination") {
      setCustomDestination({ ...pt, label: `Destino (${pt.lat}, ${pt.lng})` });
      setGpsStatus(`Destino marcado no mapa: ${pt.lat}, ${pt.lng}`);
      setConfirmedCode(null);
      setPickMode("none");
    }
  }

  const fallbackDistanceKm = Math.max(
    2,
    Number((calculateDistanceKm(pickup, destination) * 1.25).toFixed(1))
  );
  const distanceKm = routeDistanceKm ?? fallbackDistanceKm;
  const durationMin = routeDurationMin ?? Math.max(15, Math.round((distanceKm / 26) * 60));

  const quotes = activeCatalog.map((cat) => {
    try {
      const q = calculateSmartPrice({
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
      });
      // Reflecte imediatamente edições de tarifa feitas no Painel Admin
      const distancePart = Math.round(distanceKm * cat.pricePerKmAoa);
      const durationPart = q.durationPriceAoa;
      const trafficPart = Math.round((cat.basePriceAoa + distancePart + durationPart) * 0.1);
      return {
        cat,
        quote: {
          ...q,
          basePriceAoa: cat.basePriceAoa,
          distancePriceAoa: distancePart,
          trafficAdjustmentAoa: trafficPart,
          totalPriceAoa: cat.basePriceAoa + distancePart + durationPart + trafficPart,
        },
      };
    } catch {
      const distancePart = Math.round(distanceKm * cat.pricePerKmAoa);
      const durationPart = durationMin * 200;
      const trafficPart = Math.round((cat.basePriceAoa + distancePart + durationPart) * 0.1);
      return {
        cat,
        quote: {
          totalPriceAoa: cat.basePriceAoa + distancePart + durationPart + trafficPart,
          basePriceAoa: cat.basePriceAoa,
          distancePriceAoa: distancePart,
          durationPriceAoa: durationPart,
          trafficAdjustmentAoa: trafficPart,
        },
      };
    }
  });

  const groupedQuotes = VEHICLE_GROUPS.map((group) => ({
    group,
    label: VEHICLE_GROUP_LABELS[group],
    items: quotes.filter((q) => q.cat.group === group),
  }));

  const activeSection =
    groupedQuotes.find((g) => g.group === activeGroup) ?? groupedQuotes[0]!;

  const selectedEntry = quotes.find((q) => q.cat.slug === selectedSlug) ?? quotes[0]!;
  const selectedQty = getQty(selectedEntry.cat.slug);
  const selectedTotalAoa = selectedEntry.quote.totalPriceAoa * selectedQty;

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
            routeCoords={routeCoords}
            nearbyVehicles={NEARBY_VEHICLES}
            hazards={visibleHazards}
            pickMode={pickMode}
            onMapPick={handleMapPick}
            heightClass="h-[290px] sm:h-[380px] lg:h-[480px]"
          />
          <div className="pointer-events-none absolute right-3 top-3 z-[400] inline-flex items-center gap-1.5 rounded-full bg-slate-950/85 px-3 py-1 text-[11px] font-semibold text-white shadow backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            {NEARBY_VEHICLES.length} veículos perto · {visibleHazards.length} alertas
          </div>
          {pickMode !== "none" && (
            <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded-full bg-orange-600 px-3 py-1 text-[11px] font-bold text-white shadow-lg">
              Toque no mapa para marcar {pickMode === "pickup" ? "a ORIGEM" : "o DESTINO"}
            </div>
          )}
        </div>

        {/* Controlos rápidos para marcar origem/destino no mapa */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPickMode((m) => (m === "pickup" ? "none" : "pickup"))}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
              pickMode === "pickup"
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            {pickMode === "pickup" ? "A escolher origem…" : "Marcar origem no mapa"}
          </button>
          <button
            type="button"
            onClick={() => setPickMode((m) => (m === "destination" ? "none" : "destination"))}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
              pickMode === "destination"
                ? "border-orange-600 bg-orange-600 text-white"
                : "border-orange-500/40 bg-orange-500/10 text-orange-700 hover:bg-orange-500/20 dark:text-orange-300"
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            {pickMode === "destination" ? "A escolher destino…" : "Marcar destino no mapa"}
          </button>
          <span className="ml-auto text-[11px] text-slate-500 dark:text-slate-400">
            Rota mais curta:{" "}
            <strong className="text-slate-800 dark:text-slate-200">{distanceKm} km</strong> · ~
            <strong className="text-slate-800 dark:text-slate-200">{durationMin} min</strong>{" "}
            ({routeSource === "osrm" ? "real via estrada" : "estimada"})
          </span>
        </div>

        {/* Camadas de alertas viários (trânsito, radar, buraco, luz, op. stop, escola, perigo) */}
        <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
              Alertas na via (Luanda)
            </p>
            <button
              type="button"
              onClick={() => setShowReportForm((v) => !v)}
              className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-slate-700 dark:bg-orange-600 dark:hover:bg-orange-500"
            >
              {showReportForm ? "Fechar" : "+ Reportar alerta"}
            </button>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {HAZARD_TYPES.map((type) => {
              const meta = HAZARD_META[type];
              const active = activeHazardTypes.includes(type);
              const count = hazards.filter((h) => h.type === type).length;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => toggleHazardType(type)}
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

          {showReportForm && (
            <form
              onSubmit={handleAddHazard}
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
                    setCustomDestination(null);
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

        {/* Botões de grupo A / B / C / D — mostra apenas o grupo seleccionado */}
        <div className="min-w-0 space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Escolha o grupo (A, B, C ou D)
          </p>
          <div className="grid grid-cols-2 gap-2">
            {groupedQuotes.map((section) => {
              const letter = GROUP_LETTERS[section.group];
              const isGroupActive = section.group === activeGroup;
              return (
                <button
                  key={section.group}
                  type="button"
                  onClick={() => {
                    setActiveGroup(section.group);
                    const firstInGroup = section.items[0];
                    if (
                      firstInGroup &&
                      !section.items.some((item) => item.cat.slug === selectedSlug)
                    ) {
                      setSelectedSlug(firstInGroup.cat.slug);
                    }
                    setConfirmedCode(null);
                  }}
                  aria-pressed={isGroupActive}
                  className={`flex min-w-0 items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                    isGroupActive
                      ? "border-orange-500 bg-orange-600 text-white shadow-sm"
                      : "border-slate-200 bg-slate-50 text-slate-800 hover:border-orange-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-extrabold ${
                      isGroupActive
                        ? "bg-white text-orange-600"
                        : "bg-slate-900 text-white dark:bg-slate-800"
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] font-bold leading-tight">
                      {section.label}
                    </span>
                    <span
                      className={`block text-[9px] ${
                        isGroupActive ? "text-orange-100" : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {section.items.length} modelos
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Caixinha vertical com scroll mostrando APENAS o grupo escolhido */}
          <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
              <span className="truncate text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                Grupo {GROUP_LETTERS[activeSection.group]} — {activeSection.label}
              </span>
              <span className="shrink-0 rounded-full bg-orange-100 px-2 py-0.5 font-mono text-[10px] font-bold text-orange-700 dark:bg-orange-500/20 dark:text-orange-300">
                {activeSection.items.length} modelos
              </span>
            </div>
            <div className="max-h-[260px] space-y-2 overflow-y-auto p-2">
              {activeSection.items.map(({ cat, quote }) => {
                const isSelected = cat.slug === selectedEntry.cat.slug;
                const qty = getQty(cat.slug);
                const lineTotal = quote.totalPriceAoa * qty;
                return (
                  <div
                    key={cat.slug}
                    onClick={() => {
                      setSelectedSlug(cat.slug);
                      setConfirmedCode(null);
                    }}
                    className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl border bg-white p-2 text-left transition dark:bg-slate-900 ${
                      isSelected
                        ? "border-orange-500 ring-1 ring-orange-500 dark:bg-orange-500/10"
                        : "border-slate-200/80 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getCategoryImage(cat)}
                      alt={cat.name}
                      className="h-12 w-20 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold leading-tight">
                        {cat.name}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-500">
                        <Clock className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          {cat.capacityLabel ?? `${(cat.maxCapacityKg / 1000).toFixed(0)} t`}
                        </span>
                      </p>
                      {/* Selector de unidades */}
                      <div
                        className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-950"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          aria-label={`Diminuir unidades de ${cat.name}`}
                          onClick={() => changeQty(cat.slug, -1)}
                          className="flex h-5 w-5 items-center justify-center rounded bg-white text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-100"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={200}
                          value={qty}
                          onChange={(e) => setQtyValue(cat.slug, e.target.value)}
                          aria-label={`Quantidade de unidades de ${cat.name} (1 a 200)`}
                          className="h-5 w-10 rounded bg-white text-center font-mono text-[11px] font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-orange-500 dark:bg-slate-800 dark:text-white"
                        />
                        <button
                          type="button"
                          aria-label={`Aumentar unidades de ${cat.name}`}
                          onClick={() => changeQty(cat.slug, 1)}
                          className="flex h-5 w-5 items-center justify-center rounded bg-white text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-100"
                        >
                          +
                        </button>
                        <span className="pr-1 text-[9px] font-medium text-slate-500">
                          {qty === 1 ? "unid." : "unids."}
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-xs font-extrabold text-orange-600">
                        {formatAOA(lineTotal)}
                      </p>
                      {qty > 1 && (
                        <p className="font-mono text-[9px] text-slate-500">
                          {qty}× {formatAOA(quote.totalPriceAoa)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Botão único de acção */}
        <button
          type="button"
          onClick={handleRequestNow}
          className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-600/20 transition hover:bg-orange-500"
        >
          <Truck className="h-4 w-4" />
          Pedir {selectedQty > 1 ? `${selectedQty}× ` : ""}
          {selectedEntry.cat.name} — {formatAOA(selectedTotalAoa)}
        </button>

        {confirmedCode && (() => {
          const assigned = DRIVER_PROFILES_BY_GROUP[selectedEntry.cat.group];
          const tonnage =
            selectedEntry.cat.capacityLabel ??
            `${(selectedEntry.cat.minCapacityKg / 1000).toFixed(1)}–${(selectedEntry.cat.maxCapacityKg / 1000).toFixed(0)} t`;
          return (
            <div className="space-y-3 rounded-xl border border-emerald-400/60 bg-emerald-50 p-3.5 text-xs text-emerald-950 dark:border-emerald-600/40 dark:bg-emerald-950/40 dark:text-emerald-100">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-bold">Pedido aceite ({confirmedCode})</p>
                  <p className="text-[11px] opacity-85">
                    Preço bloqueado: <strong>{formatAOA(selectedTotalAoa)}</strong>{" "}
                    ({selectedQty} {selectedQty === 1 ? "unidade" : "unidades"})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-white p-2.5 dark:border-emerald-800/60 dark:bg-slate-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getCategoryImage(selectedEntry.cat)}
                  alt={selectedEntry.cat.name}
                  className="h-12 w-20 shrink-0 rounded-md object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-slate-900 dark:text-white">
                    {selectedEntry.cat.name}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Motorista: <strong>{assigned.driver}</strong> · ★ {assigned.rating}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-2 rounded-lg border border-emerald-200/80 bg-white/80 p-2.5 text-[11px] dark:border-emerald-800/50 dark:bg-slate-900/70">
                <div>
                  <dt className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                    Matrícula
                  </dt>
                  <dd className="font-mono font-bold text-slate-900 dark:text-white">
                    {assigned.plate}
                  </dd>
                </div>
                <div>
                  <dt className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                    Marca
                  </dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">
                    {assigned.brand}
                  </dd>
                </div>
                <div>
                  <dt className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                    Tonelagem
                  </dt>
                  <dd className="font-mono font-semibold text-slate-900 dark:text-white">
                    {tonnage}
                  </dd>
                </div>
                <div>
                  <dt className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                    Contacto
                  </dt>
                  <dd className="font-mono text-slate-900 dark:text-white">
                    {assigned.phone}
                  </dd>
                </div>
              </dl>

              <p className="text-[11px] leading-relaxed opacity-90">
                <strong>Origem:</strong> {pickupLabel}
                <br />
                <strong>Destino:</strong> {destLabel}
              </p>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
