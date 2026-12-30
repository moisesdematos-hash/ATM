"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  CheckCircle2,
  MapPin,
  Plus,
  Power,
  ShieldCheck,
  Wallet,
  WifiOff,
  XCircle,
} from "lucide-react";
import { LUANDA_ZONE_PRESETS } from "@/modules/service-areas/schemas";
import { calculateHybridCommission } from "@/modules/payments/engine";
import { evaluatePenaltyProtection } from "@/modules/penalty-protection/engine";
import {
  canAcceptWithBalance,
  TOPUP_PRESETS_AOA,
  useDriverWallet,
} from "@/modules/wallet/store";
import { HAZARD_TYPES, type HazardType } from "@/modules/map-hazards/catalog";
import {
  LUANDA_DEMAND_HEATMAP,
  LUANDA_DRIVER_POIS,
  LUANDA_HEAVY_RESTRICTIONS,
} from "@/modules/map-hazards/layers";
import { useRoadHazards } from "@/modules/map-hazards/store";
import { RoadHazardsBar } from "@/components/road-hazards-bar";
import { formatAOA } from "@/shared/config/app";

const LuandaRideMap = dynamic(
  () => import("@/components/luanda-ride-map").then((m) => m.LuandaRideMap),
  { ssr: false }
);

interface OfferItem {
  code: string;
  pickupZone: string;
  destZone: string;
  distanceKm: number;
  durationMin: number;
  grossAoa: number;
  inDeclaredArea: boolean;
}

const OFFERS: readonly OfferItem[] = [
  {
    code: "CAO-2026-0512",
    pickupZone: "Viana",
    destZone: "Kilamba",
    distanceKm: 19.4,
    durationMin: 42,
    grossAoa: 105000,
    inDeclaredArea: true,
  },
  {
    code: "CAO-2026-0518",
    pickupZone: "Viana",
    destZone: "Benfica",
    distanceKm: 31.2,
    durationMin: 64,
    grossAoa: 148000,
    inDeclaredArea: false,
  },
];

const TRIP_STEPS = [
  "A caminho da recolha",
  "Cheguei à recolha",
  "Carga recolhida",
  "Cheguei ao destino",
  "Concluir entrega (POD)",
] as const;

export function DriverQuickMode() {
  const { wallet, topUp, debitCommission } = useDriverWallet();
  const { hazards, addHazard, voteHazard, realtimeActive } = useRoadHazards();
  const [activeHazardTypes, setActiveHazardTypes] = useState<HazardType[]>([...HAZARD_TYPES]);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showPois, setShowPois] = useState(true);
  const [showRestrictions, setShowRestrictions] = useState(true);
  const [showMapTools, setShowMapTools] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  const visibleHazards = hazards.filter((h) => activeHazardTypes.includes(h.type));

  function toggleHazardType(type: HazardType) {
    setActiveHazardTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  }

  function handleReportHazard(input: { type: HazardType; zone: string; note: string }) {
    const created = addHazard({ ...input, reportedBy: "motorista" });
    if (!activeHazardTypes.includes(input.type)) {
      setActiveHazardTypes((prev) => [...prev, input.type]);
    }
    setFeedback(`Alerta publicado para clientes e motoristas: ${created.title} (${created.zone}).`);
  }
  const [offerIdx, setOfferIdx] = useState(0);
  const [tripStep, setTripStep] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [todayEarningsAoa, setTodayEarningsAoa] = useState(184000);
  const [showTopUp, setShowTopUp] = useState(false);
  const [topUpMethod, setTopUpMethod] = useState("Multicaixa Express");
  const [dataSaver, setDataSaver] = useState(false);
  const [showCancelTrip, setShowCancelTrip] = useState(false);
  const [cancelTripReason, setCancelTripReason] = useState<
    "technical_failure" | "safety_concern" | "unavailable_schedule" | "other_justified"
  >("technical_failure");

  useEffect(() => {
    try {
      setDataSaver(window.localStorage.getItem("carga-ao:driver-data-saver-v1") === "1");
    } catch {
      // ignore
    }
  }, []);

  function toggleDataSaver() {
    setDataSaver((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("carga-ao:driver-data-saver-v1", next ? "1" : "0");
      } catch {
        // ignore
      }
      setFeedback(
        next
          ? "Economia de Dados activada: mapa pesado desligado e GPS reduzido para poupar internet."
          : "Economia de Dados desactivada: mapa completo reactivado."
      );
      return next;
    });
  }

  const offer = OFFERS[offerIdx % OFFERS.length]!;
  const commission = calculateHybridCommission({
    grossAmountAoa: offer.grossAoa,
    subscriptionPlanCode: "transporter_pro",
  });
  const hasBalanceForTrip = canAcceptWithBalance(
    wallet.balanceAoa,
    commission.commissionAmountAoa,
    wallet.minRequiredBalanceAoa
  );

  const pickupPoint = LUANDA_ZONE_PRESETS[offer.pickupZone] ?? LUANDA_ZONE_PRESETS.Viana!;
  const destPoint = LUANDA_ZONE_PRESETS[offer.destZone] ?? LUANDA_ZONE_PRESETS.Kilamba!;

  const [routeCoords, setRouteCoords] = useState<[number, number][] | undefined>(undefined);
  const [altRoutes, setAltRoutes] = useState<[number, number][][]>([]);
  const [liveKm, setLiveKm] = useState<number | null>(null);
  const [liveMin, setLiveMin] = useState<number | null>(null);

  useEffect(() => {
    if (!isOnline || dataSaver) {
      setRouteCoords(undefined);
      setAltRoutes([]);
      setLiveKm(null);
      setLiveMin(null);
      return;
    }
    let cancelled = false;
    const url = `https://router.project-osrm.org/route/v1/driving/${pickupPoint.lng},${pickupPoint.lat};${destPoint.lng},${destPoint.lat}?overview=full&geometries=geojson&alternatives=true`;
    fetch(url)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("OSRM unavailable"))))
      .then(
        (data: {
          routes?: Array<{
            distance: number;
            duration: number;
            geometry: { coordinates: [number, number][] };
          }>;
        }) => {
          if (cancelled) return;
          const list = data.routes ?? [];
          if (!list[0]) return;
          setRouteCoords(list[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]));
          setAltRoutes(
            list.slice(1, 3).map((r) => r.geometry.coordinates.map(([lng, lat]) => [lat, lng]))
          );
          setLiveKm(Math.max(0.5, Number((list[0].distance / 1000).toFixed(1))));
          setLiveMin(Math.max(5, Math.round(list[0].duration / 60)));
        }
      )
      .catch(() => {
        if (cancelled) return;
        setRouteCoords(undefined);
        setAltRoutes([]);
        setLiveKm(null);
        setLiveMin(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isOnline, dataSaver, pickupPoint.lat, pickupPoint.lng, destPoint.lat, destPoint.lng]);

  const displayedKm = liveKm ?? offer.distanceKm;
  const displayedMin = liveMin ?? offer.durationMin;

  function handleAccept() {
    if (!hasBalanceForTrip) {
      setShowTopUp(true);
      setFeedback(
        `Saldo insuficiente (${formatAOA(wallet.balanceAoa)}). Esta viagem requer pelo menos ${formatAOA(Math.max(wallet.minRequiredBalanceAoa, commission.commissionAmountAoa))} de saldo para a comissão.`
      );
      return;
    }
    setTripStep(0);
    setFeedback(`Viagem ${offer.code} aceite! Ganho líquido garantido: ${formatAOA(commission.netTransporterAmountAoa)}.`);
  }

  function handleRefuse() {
    const decision = evaluatePenaltyProtection({
      transporterId: "driver-demo",
      bookingId: offer.code,
      eventType: "refusal",
      offerWasCompatible: offer.inDeclaredArea,
      isVoluntaryExtensionOffer: !offer.inDeclaredArea,
      reasonCode: offer.inDeclaredArea ? "unavailable_schedule" : "out_of_service_area",
    });
    setFeedback(`${decision.status === "protected_exempt" ? "0 penalização:" : "Registado:"} ${decision.decisionExplanation}`);
    setOfferIdx((i) => i + 1);
  }

  function handleCancelTrip() {
    const decision = evaluatePenaltyProtection({
      transporterId: "driver-demo",
      bookingId: offer.code,
      eventType: "refusal",
      offerWasCompatible: offer.inDeclaredArea,
      isVoluntaryExtensionOffer: !offer.inDeclaredArea,
      reasonCode: cancelTripReason,
    });
    setTripStep(null);
    setShowCancelTrip(false);
    setOfferIdx((i) => i + 1);
    setFeedback(
      `Viagem ${offer.code} cancelada. ${
        decision.status === "protected_exempt" ? "0 penalização:" : "Registado:"
      } ${decision.decisionExplanation}`
    );
  }

  function handleAdvanceStep() {
    if (tripStep === null) return;
    if (tripStep < TRIP_STEPS.length - 1) {
      setTripStep(tripStep + 1);
    } else {
      setTodayEarningsAoa((prev) => prev + commission.netTransporterAmountAoa);
      debitCommission(commission.commissionAmountAoa, offer.code);
      setTripStep(null);
      setOfferIdx((i) => i + 1);
      setFeedback(
        `Entrega concluída! Líquido: +${formatAOA(commission.netTransporterAmountAoa)} • Comissão descontada do saldo: −${formatAOA(commission.commissionAmountAoa)}.`
      );
    }
  }

  return (
    <div className="space-y-4">
      {/* Barra superior: Ganhos + Saldo de Comissões + Ficar Online / Offline */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Ganhos líquidos hoje
              </p>
              <p className="font-display text-2xl font-extrabold text-emerald-600">
                {formatAOA(todayEarningsAoa)}
              </p>
            </div>
            <div className="border-l border-slate-200 pl-6 dark:border-slate-700">
              <p className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <Wallet className="h-3.5 w-3.5 text-orange-500" />
                Saldo de comissões
              </p>
              <div className="flex items-center gap-2">
                <p
                  className={`font-display text-2xl font-extrabold ${
                    wallet.balanceAoa >= wallet.minRequiredBalanceAoa
                      ? "text-slate-900 dark:text-white"
                      : "text-red-600"
                  }`}
                >
                  {formatAOA(wallet.balanceAoa)}
                </p>
                <button
                  type="button"
                  onClick={() => setShowTopUp((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full bg-orange-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-orange-500"
                >
                  <Plus className="h-3 w-3" />
                  Carregar
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleDataSaver}
              aria-pressed={dataSaver}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2.5 text-xs font-bold transition ${
                dataSaver
                  ? "border-sky-500 bg-sky-600 text-white shadow-sm"
                  : "border-slate-300 bg-slate-50 text-slate-700 hover:border-sky-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              }`}
            >
              <WifiOff className="h-3.5 w-3.5" />
              {dataSaver ? "Economia: ON" : "Economia de Dados"}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsOnline((v) => !v);
                setFeedback(null);
              }}
              className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow-lg transition ${
                isOnline
                  ? "bg-emerald-600 shadow-emerald-600/25 hover:bg-emerald-500"
                  : "bg-slate-700 hover:bg-slate-600"
              }`}
            >
              <Power className="h-4 w-4" />
              {isOnline ? "ONLINE (a receber)" : "FICAR ONLINE"}
            </button>
          </div>
        </div>

        {showTopUp && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={topUpMethod}
                onChange={(e) => setTopUpMethod(e.target.value)}
                className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="Multicaixa Express">Multicaixa Express</option>
                <option value="Referência Bancária">Referência Bancária</option>
                <option value="Transferência IBAN">Transferência IBAN</option>
              </select>
              {TOPUP_PRESETS_AOA.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    topUp(amt, topUpMethod);
                    setShowTopUp(false);
                    setFeedback(`Saldo carregado: +${formatAOA(amt)} via ${topUpMethod}.`);
                  }}
                  className="rounded-lg border border-orange-400/50 bg-orange-50 px-2.5 py-1 font-mono font-bold text-orange-700 hover:bg-orange-100 dark:bg-orange-500/15 dark:text-orange-300"
                >
                  +{amt / 1000}k
                </button>
              ))}
            </div>
            <span className="text-[10px] text-slate-500">
              Mínimo para receber pedidos: {formatAOA(wallet.minRequiredBalanceAoa)}
            </span>
          </div>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Mapa com a área declarada (ou resumo leve em modo Economia de Dados) */}
        <div className="space-y-3 lg:col-span-7">
          {dataSaver ? (
            <div className="flex h-[280px] flex-col justify-between rounded-2xl border border-sky-500/40 bg-sky-50/70 p-6 dark:bg-sky-950/30 sm:h-[360px] lg:h-[420px]">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-3 py-1 text-[11px] font-bold text-white">
                  <WifiOff className="h-3.5 w-3.5" />
                  Modo Economia de Dados activo
                </span>
                <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {offer.pickupZone} → {offer.destZone}
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Os tiles do mapa estão desligados para poupar internet móvel (3G/4G). O GPS
                  envia posição apenas a cada <strong>60 segundos</strong> quando parado.{" "}
                  <strong>{visibleHazards.length} alertas viários</strong> activos em Luanda.
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-sky-200 bg-white/85 p-4 text-xs dark:border-sky-800/60 dark:bg-slate-900/80 sm:grid-cols-4">
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-slate-500">Distância</dt>
                  <dd className="mt-0.5 font-mono font-bold">{offer.distanceKm} km</dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-slate-500">Tempo est.</dt>
                  <dd className="mt-0.5 font-mono font-bold">~{offer.durationMin} min</dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-slate-500">Alertas</dt>
                  <dd className="mt-0.5 font-mono font-bold text-amber-600">{visibleHazards.length} activos</dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-slate-500">Cobertura</dt>
                  <dd className={`mt-0.5 font-bold ${offer.inDeclaredArea ? "text-emerald-600" : "text-amber-600"}`}>
                    {offer.inDeclaredArea ? "Compatível" : "Extensão"}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={toggleDataSaver}
                className="w-fit rounded-lg border border-sky-500/50 bg-white px-3.5 py-2 text-xs font-bold text-sky-700 hover:bg-sky-50 dark:bg-slate-900 dark:text-sky-300"
              >
                Mostrar mapa completo
              </button>
            </div>
          ) : (
            <div className="relative">
              <LuandaRideMap
                pickup={pickupPoint}
                destination={isOnline ? destPoint : undefined}
                routeCoords={isOnline ? routeCoords : undefined}
                altRoutes={isOnline ? altRoutes : []}
                hazards={visibleHazards}
                restrictions={showRestrictions ? LUANDA_HEAVY_RESTRICTIONS : []}
                pois={showPois ? LUANDA_DRIVER_POIS : []}
                heatmapZones={showHeatmap ? LUANDA_DEMAND_HEATMAP : []}
                serviceCenter={LUANDA_ZONE_PRESETS.Viana}
                serviceRadiusKm={18}
                heightClass="h-[280px] sm:h-[360px] lg:h-[420px]"
              />
              <div className="pointer-events-none absolute right-3 top-3 z-[400] inline-flex items-center gap-1.5 rounded-full bg-slate-950/85 px-3 py-1 text-[11px] font-semibold text-white shadow backdrop-blur">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                {visibleHazards.length} alertas na via
              </div>
              {isOnline && (
                <div className="pointer-events-none absolute bottom-3 left-3 z-[400] inline-flex items-center gap-2 rounded-full bg-slate-950/90 px-3.5 py-1.5 text-[11px] font-bold text-white shadow-lg backdrop-blur">
                  <span className="h-2 w-2 rounded-full bg-orange-500" />
                  <span>
                    {offer.pickupZone} → {offer.destZone}
                  </span>
                  <span className="font-mono text-amber-300">
                    {displayedKm} km
                  </span>
                  <span className="text-slate-300">~{displayedMin} min</span>
                </div>
              )}
            </div>
          )}

          {/* Barra mínima — alertas/camadas ficam recolhidos para não poluir */}
          <button
            type="button"
            onClick={() => setShowMapTools((v) => !v)}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <span>
              Alertas e camadas do mapa ({visibleHazards.length} activos)
            </span>
            <span className="font-mono text-[10px] text-orange-600">
              {showMapTools ? "Ocultar" : "Abrir"}
            </span>
          </button>

          {showMapTools && (
            <RoadHazardsBar
              hazards={hazards}
              activeTypes={activeHazardTypes}
              onToggleType={toggleHazardType}
              onReport={handleReportHazard}
              onVote={voteHazard}
              realtimeActive={realtimeActive}
              showRestrictions={showRestrictions}
              onToggleRestrictions={() => setShowRestrictions((v) => !v)}
              showPois={showPois}
              onTogglePois={() => setShowPois((v) => !v)}
              showHeatmap={showHeatmap}
              onToggleHeatmap={() => setShowHeatmap((v) => !v)}
              title="Alertas em tempo real (partilhados com clientes)"
            />
          )}
        </div>

        {/* Cartão de oferta / viagem passo a passo */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          {!isOnline ? (
            <div className="my-auto py-8 text-center">
              <p className="font-display text-lg font-bold">Está Offline</p>
              <p className="mt-1 text-xs text-slate-500">
                Toque em <strong>FICAR ONLINE</strong> para receber ofertas dentro da
                sua área declarada (Viana · 18 km).
              </p>
            </div>
          ) : tripStep !== null ? (
            <div className="space-y-4">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                Viagem activa · {offer.code}
              </span>
              <div>
                <p className="font-display text-xl font-bold">
                  {offer.pickupZone} → {offer.destZone}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Etapa {tripStep + 1}/{TRIP_STEPS.length} • Líquido garantido:{" "}
                  <strong>{formatAOA(commission.netTransporterAmountAoa)}</strong>
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] dark:border-slate-700 dark:bg-slate-950">
                <div>
                  <dt className="text-[9px] uppercase tracking-wider text-slate-500">Motorista</dt>
                  <dd className="font-bold">Mateus Domingos</dd>
                </div>
                <div>
                  <dt className="text-[9px] uppercase tracking-wider text-slate-500">Matrícula</dt>
                  <dd className="font-mono font-bold">LD-48-21-BG</dd>
                </div>
                <div>
                  <dt className="text-[9px] uppercase tracking-wider text-slate-500">Marca</dt>
                  <dd className="font-semibold">Mercedes-Benz</dd>
                </div>
                <div>
                  <dt className="text-[9px] uppercase tracking-wider text-slate-500">Modelo</dt>
                  <dd className="font-semibold">Camião de caixa aberta</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[9px] uppercase tracking-wider text-slate-500">Tonelagem</dt>
                  <dd className="font-mono font-semibold">3 t (carga útil)</dd>
                </div>
              </dl>
              <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all"
                  style={{ width: `${((tripStep + 1) / TRIP_STEPS.length) * 100}%` }}
                />
              </div>
              <button
                type="button"
                onClick={handleAdvanceStep}
                className="w-full rounded-xl bg-emerald-600 px-5 py-4 text-sm font-bold text-white shadow-lg transition hover:bg-emerald-500"
              >
                {TRIP_STEPS[tripStep]}
              </button>

              {!showCancelTrip ? (
                <button
                  type="button"
                  onClick={() => setShowCancelTrip(true)}
                  className="w-full rounded-xl border border-red-300 px-4 py-2.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  Cancelar viagem
                </button>
              ) : (
                <div className="space-y-2 rounded-xl border border-red-300/70 bg-red-50/40 p-3 dark:border-red-800/70 dark:bg-red-950/20">
                  <select
                    value={cancelTripReason}
                    onChange={(e) =>
                      setCancelTripReason(
                        e.target.value as
                          | "technical_failure"
                          | "safety_concern"
                          | "unavailable_schedule"
                          | "other_justified"
                      )
                    }
                    aria-label="Motivo do cancelamento da viagem"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="technical_failure">Avaria / problema técnico / GPS</option>
                    <option value="safety_concern">Incidente ou perigo na via</option>
                    <option value="unavailable_schedule">Impossibilidade imprevista</option>
                    <option value="other_justified">Outro motivo justificado</option>
                  </select>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCancelTrip(false)}
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-900"
                    >
                      Continuar
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelTrip}
                      className="flex-1 rounded-lg bg-red-600 px-2 py-1.5 text-[11px] font-bold text-white hover:bg-red-500"
                    >
                      Confirmar
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs text-slate-500">{offer.code}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    offer.inDeclaredArea
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                      : "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300"
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {offer.inDeclaredArea
                    ? "Dentro da sua área"
                    : "Extensão voluntária (0 penalização)"}
                </span>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Ganho líquido (comissão já descontada)
                </p>
                <p className="mt-1 font-display text-3xl font-extrabold text-emerald-600">
                  {formatAOA(commission.netTransporterAmountAoa)}
                </p>
                <p className="text-[11px] text-slate-500">
                  Bruto {formatAOA(commission.grossAmountAoa)} · Comissão{" "}
                  {(commission.commissionRate * 100).toFixed(0)}% (
                  {formatAOA(commission.commissionAmountAoa)})
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
                <p className="flex items-center gap-1.5 font-semibold">
                  <MapPin className="h-3.5 w-3.5 text-orange-600" />
                  {offer.pickupZone} → {offer.destZone}
                </p>
                <p className="mt-1 text-slate-500">
                  {offer.distanceKm} km · ~{offer.durationMin} min com trânsito
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleRefuse}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 py-3.5 text-sm font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <XCircle className="h-4 w-4 text-red-500" />
                  RECUSAR
                </button>
                <button
                  type="button"
                  onClick={handleAccept}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  ACEITAR
                </button>
              </div>
            </div>
          )}

          {feedback && (
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
              {feedback}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
