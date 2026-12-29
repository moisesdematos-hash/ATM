"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  Calculator,
  Check,
  Copy,
  Lock,
  MessageCircle,
  Printer,
  RotateCcw,
} from "lucide-react";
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
import { formatAOA, formatLuandaDateTime } from "@/shared/config/app";

const LuandaMapPicker = dynamic(
  () => import("@/components/luanda-map-picker").then((m) => m.LuandaMapPicker),
  { ssr: false }
);

const ZONE_NAMES = Object.keys(LUANDA_ZONE_PRESETS);
const LAST_BOOKING_STORAGE_KEY = "carga-ao-last-booking-v1";

interface SavedBookingPreset {
  bookingCode: string;
  vehicleCategorySlug: string;
  pickupZone: string;
  destZone: string;
  stopsCount: number;
  waitingMin: number;
  helpersCount: number;
  urgency: "normal" | "express" | "urgent";
  trafficLevel: TrafficLevel;
  demandLevel: DemandLevel;
  includeInsurance: boolean;
  totalPriceAoa: number;
  savedAt: string;
}

function buildReceiptText(
  quote: PricingQuote,
  bookingCode: string,
  pickupZone: string,
  destZone: string
): string {
  const lines = quote.breakdown
    .map((item) => `• ${item.label}: ${formatAOA(item.amountAoa)}`)
    .join("\n");
  return [
    `RECIBO CargaAO — ${bookingCode}`,
    `Data: ${formatLuandaDateTime(quote.calculatedAt)} (Africa/Luanda)`,
    `Rota: ${pickupZone} → ${destZone} (${quote.distanceKm} km • ~${quote.estimatedDurationMin} min)`,
    `Veículo: ${quote.vehicleCategoryName}`,
    "",
    lines,
    "",
    `TOTAL CONFIRMADO (BLOQUEADO): ${formatAOA(quote.totalPriceAoa)}`,
    "Regras transparentes em AOA · CargaAO Angola",
  ].join("\n");
}

function openPrintableReceipt(
  quote: PricingQuote,
  bookingCode: string,
  pickupZone: string,
  destZone: string
) {
  const rows = quote.breakdown
    .map(
      (item) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #e2e8f0;color:#334155;">${item.label}</td><td style="padding:8px 0;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:600;">${formatAOA(item.amountAoa)}</td></tr>`
    )
    .join("");

  const html = `<!doctype html>
<html lang="pt-AO">
<head>
  <meta charset="utf-8" />
  <title>Recibo ${bookingCode} — CargaAO</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; max-width: 680px; margin: 32px auto; padding: 24px; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #ea580c; padding-bottom: 16px; }
    .brand { font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }
    .meta { margin: 20px 0; font-size: 13px; color: #475569; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 12px; }
    .total { display: flex; justify-content: space-between; margin-top: 18px; padding-top: 12px; border-top: 2px solid #0f172a; font-size: 18px; font-weight: 800; }
    .footer { margin-top: 28px; font-size: 11px; color: #64748b; text-align: center; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">Carga<span style="color:#ea580c;">AO</span></div>
    <div style="text-align:right;font-size:12px;"><strong>${bookingCode}</strong><br/>${formatLuandaDateTime(quote.calculatedAt)}</div>
  </div>
  <div class="meta">
    <strong>Rota:</strong> ${pickupZone} → ${destZone} (${quote.distanceKm} km • ~${quote.estimatedDurationMin} min)<br/>
    <strong>Veículo:</strong> ${quote.vehicleCategoryName}<br/>
    <strong>Regras:</strong> ${quote.rulesVersion} · Preço bloqueado após confirmação
  </div>
  <table>${rows}</table>
  <div class="total"><span>Total Confirmado</span><span style="color:#ea580c;">${formatAOA(quote.totalPriceAoa)}</span></div>
  <p class="footer">CargaAO — Transporte de Cargas e Logística Multidestino em Angola (AOA · Africa/Luanda)</p>
  <button class="no-print" onclick="window.print()" style="margin-top:20px;background:#ea580c;color:#fff;border:0;border-radius:8px;padding:10px 18px;font-weight:600;cursor:pointer;">Imprimir / Guardar PDF</button>
</body>
</html>`;

  const w = window.open("", "_blank", "width=760,height=840");
  if (!w) return;
  w.document.open();
  w.document.write(html);
  w.document.close();
}

export function BookingPricingSimulator() {
  const [vehicleCategorySlug, setVehicleCategorySlug] = useState("open-bed-truck");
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
  const [bookingCode, setBookingCode] = useState<string>("");
  const [lastBooking, setLastBooking] = useState<SavedBookingPreset | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LAST_BOOKING_STORAGE_KEY);
      if (raw) {
        setLastBooking(JSON.parse(raw) as SavedBookingPreset);
      }
    } catch {
      // ignora erro de leitura local
    }
  }, []);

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

  function handleConfirmAndLock() {
    const locked = lockQuoteForConfirmation(liveQuote);
    const code = `CAO-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
    setLockedQuote(locked);
    setBookingCode(code);

    const preset: SavedBookingPreset = {
      bookingCode: code,
      vehicleCategorySlug,
      pickupZone,
      destZone,
      stopsCount,
      waitingMin,
      helpersCount,
      urgency,
      trafficLevel,
      demandLevel,
      includeInsurance,
      totalPriceAoa: locked.totalPriceAoa,
      savedAt: new Date().toISOString(),
    };
    setLastBooking(preset);
    try {
      localStorage.setItem(LAST_BOOKING_STORAGE_KEY, JSON.stringify(preset));
    } catch {
      // ignora quota
    }
  }

  function handleRepeatLast() {
    if (!lastBooking) return;
    setVehicleCategorySlug(lastBooking.vehicleCategorySlug);
    setPickupZone(lastBooking.pickupZone);
    setDestZone(lastBooking.destZone);
    setStopsCount(lastBooking.stopsCount);
    setWaitingMin(lastBooking.waitingMin);
    setHelpersCount(lastBooking.helpersCount);
    setUrgency(lastBooking.urgency);
    setTrafficLevel(lastBooking.trafficLevel);
    setDemandLevel(lastBooking.demandLevel);
    setIncludeInsurance(lastBooking.includeInsurance);
    setCustomPickup(null);
    setLockedQuote(null);
    setBookingCode("");
  }

  function handleCopyReceipt() {
    if (!lockedQuote || !bookingCode) return;
    const text = buildReceiptText(lockedQuote, bookingCode, pickupZone, destZone);
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedReceipt(true);
    setTimeout(() => setCopiedReceipt(false), 1800);
  }

  const whatsappReceiptHref =
    lockedQuote && bookingCode
      ? `https://wa.me/?text=${encodeURIComponent(
          buildReceiptText(lockedQuote, bookingCode, pickupZone, destZone)
        )}`
      : "#";

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-orange-800 dark:bg-orange-500/20 dark:text-orange-300">
            <Calculator className="h-3 w-3" />
            Smart Pricing Engine (AOA)
          </span>
          <h2 className="mt-2 font-display text-lg font-bold tracking-tight">
            Simular Pedido e Preço Transparente
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Discriminação auditável antes da confirmação. Após confirmar, o preço é
            bloqueado contra alterações unilaterais.
          </p>
        </div>

        {/* Botão Repetir última entrega em 1 toque */}
        {lastBooking && (
          <button
            type="button"
            onClick={handleRepeatLast}
            className="inline-flex items-center gap-2 rounded-xl border border-orange-300 bg-orange-50 px-3.5 py-2 text-xs font-semibold text-orange-800 transition hover:bg-orange-100 dark:border-orange-500/40 dark:bg-orange-500/10 dark:text-orange-300 dark:hover:bg-orange-500/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Repetir: {lastBooking.pickupZone} → {lastBooking.destZone} (
            {formatAOA(lastBooking.totalPriceAoa)})
          </button>
        )}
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
                setCustomPickup(null);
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

        {/* Resumo discriminado + Recibo imprimível/WhatsApp */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/70">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Discriminação {bookingCode && `• ${bookingCode}`}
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
              onClick={handleConfirmAndLock}
              disabled={Boolean(lockedQuote)}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-orange-500 disabled:bg-emerald-600"
            >
              <Lock className="h-3.5 w-3.5" />
              {lockedQuote ? `Confirmado e bloqueado (${bookingCode})` : "Confirmar e bloquear cotação"}
            </button>

            {lockedQuote && bookingCode && (
              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    openPrintableReceipt(lockedQuote, bookingCode, pickupZone, destZone)
                  }
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Printer className="h-3.5 w-3.5" />
                  PDF
                </button>
                <a
                  href={whatsappReceiptHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-400/60 bg-emerald-50 px-2 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-600/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
                <button
                  type="button"
                  onClick={handleCopyReceipt}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {copiedReceipt ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedReceipt ? "Copiado" : "Copiar"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
