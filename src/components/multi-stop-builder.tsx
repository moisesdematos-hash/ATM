"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  Route,
  Sparkles,
  Trash2,
} from "lucide-react";
import { LUANDA_ZONE_PRESETS } from "@/modules/service-areas/schemas";
import {
  addDeliveryStop,
  canFinalizeMultiStopOrder,
  recordStopDeliveryProgress,
  removeDeliveryStop,
  reorderDeliveryStops,
  type DeliveryStop,
} from "@/modules/multi-stop/engine";
import { createProofOfDelivery } from "@/modules/pod/engine";
import { optimizeMultiStopRoute } from "@/modules/route-optimizer/engine";
import { assessDelayRisk } from "@/modules/ai-gateway/engine";

const ZONE_NAMES = Object.keys(LUANDA_ZONE_PRESETS);

const INITIAL_STOPS: DeliveryStop[] = [
  {
    id: "stop-talatona",
    sequenceOrder: 1,
    recipientName: "Loja Talatona Sul",
    recipientPhone: "+244 923 111 101",
    address: "Via S8, Talatona",
    zoneLabel: "Talatona",
    location: LUANDA_ZONE_PRESETS.Talatona!,
    status: "pending",
    items: [
      { id: "item-1", description: "Paletes de bebidas", quantity: 10, deliveredQuantity: 0, unit: "pal" },
    ],
  },
  {
    id: "stop-benfica",
    sequenceOrder: 2,
    recipientName: "Armazém Benfica",
    recipientPhone: "+244 923 222 202",
    address: "Estrada da Samba, Benfica",
    zoneLabel: "Benfica",
    location: LUANDA_ZONE_PRESETS.Benfica!,
    status: "pending",
    items: [
      { id: "item-2", description: "Caixas de consumíveis", quantity: 20, deliveredQuantity: 0, unit: "cx" },
    ],
  },
  {
    id: "stop-kilamba",
    sequenceOrder: 3,
    recipientName: "Supermercado Kilamba",
    recipientPhone: "+244 923 333 303",
    address: "Centralidade do Kilamba, Bloco A",
    zoneLabel: "Kilamba",
    location: LUANDA_ZONE_PRESETS.Kilamba!,
    status: "pending",
    items: [
      { id: "item-3", description: "Sacos de arroz 25kg", quantity: 30, deliveredQuantity: 0, unit: "sc" },
    ],
  },
  {
    id: "stop-cacuaco",
    sequenceOrder: 4,
    recipientName: "Depósito Cacuaco",
    recipientPhone: "+244 923 444 404",
    address: "Estrada de Cacuaco, Km 12",
    zoneLabel: "Cacuaco",
    location: LUANDA_ZONE_PRESETS.Cacuaco!,
    status: "pending",
    items: [
      { id: "item-4", description: "Material de construção", quantity: 15, deliveredQuantity: 0, unit: "un" },
    ],
  },
];

export function MultiStopBuilder() {
  const [stops, setStops] = useState<DeliveryStop[]>(INITIAL_STOPS);
  const [newZone, setNewZone] = useState("Cazenga");
  const [newRecipient, setNewRecipient] = useState("");
  const [newItemDesc, setNewItemDesc] = useState("");
  const [newItemQty, setNewItemQty] = useState("5");
  const [feedback, setFeedback] = useState<string | null>(null);

  const finalization = canFinalizeMultiStopOrder(stops);
  const routePlan = optimizeMultiStopRoute({
    origin: LUANDA_ZONE_PRESETS.Viana!,
    stops: stops.map((s) => ({
      id: s.id,
      label: s.zoneLabel,
      location: s.location,
    })),
  });
  const delayRisk = assessDelayRisk({
    distanceKm: routePlan.originalDistanceKm,
    stopsCount: stops.length,
    hourLuanda: 17,
    hasHeavyEquipment: false,
  });
  const hasOptimizationGain = routePlan.distanceSavedKm > 0.2;

  function applySuggestedOrder() {
    const byId = new Map(stops.map((s) => [s.id, s]));
    const reordered = routePlan.suggestedStopIds
      .map((id) => byId.get(id))
      .filter((s): s is DeliveryStop => Boolean(s))
      .map((s, idx) => ({ ...s, sequenceOrder: idx + 1 }));
    setStops(reordered);
    setFeedback(
      `Sequência optimizada aprovada pelo cliente (${routePlan.distanceSavedKm.toFixed(1)} km poupados).`
    );
  }

  function handleAddStop(e: React.FormEvent) {
    e.preventDefault();
    const loc = LUANDA_ZONE_PRESETS[newZone] ?? LUANDA_ZONE_PRESETS.Luanda!;
    const updated = addDeliveryStop(stops, {
      id: `stop-${Date.now()}`,
      recipientName: newRecipient.trim() || `Destinatário ${newZone}`,
      recipientPhone: "+244 923 000 000",
      address: `Zona ${newZone}, Luanda`,
      zoneLabel: newZone,
      location: loc,
      items: [
        {
          id: `item-${Date.now()}`,
          description: newItemDesc.trim() || "Mercadoria geral",
          quantity: Math.max(1, Number(newItemQty) || 1),
          deliveredQuantity: 0,
          unit: "un",
        },
      ],
    });
    setStops(updated);
    setNewRecipient("");
    setNewItemDesc("");
    setFeedback(`Paragem em ${newZone} adicionada.`);
  }

  function handleRemove(stopId: string) {
    try {
      setStops(removeDeliveryStop(stops, stopId));
      setFeedback("Paragem removida e sequência actualizada.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Erro ao remover.");
    }
  }

  function handleMove(index: number, delta: -1 | 1) {
    setStops(reorderDeliveryStops(stops, index, index + delta));
  }

  function handleCompleteWithPod(stop: DeliveryStop, partial: boolean) {
    const item = stop.items[0];
    if (!item) return;
    const deliveredQty = partial ? Math.max(1, Math.floor(item.quantity / 2)) : item.quantity;
    const { updatedStop } = recordStopDeliveryProgress(stop, item.id, deliveredQty);
    const pod = createProofOfDelivery({
      bookingStopId: stop.id,
      receivedByName: stop.recipientName,
      otpVerified: true,
      hasSignature: true,
      photoCount: 1,
      location: stop.location,
      isPartial: partial,
      notes: partial ? "Entrega parcial registada na aplicação." : "Entrega concluída.",
    });

    setStops((prev) =>
      prev.map((s) => (s.id === stop.id ? { ...updatedStop, podId: pod.id } : s))
    );
    setFeedback(`POD individual (${pod.id}) registado para ${stop.zoneLabel}.`);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-sky-800 dark:bg-sky-500/20 dark:text-sky-300">
            <Route className="h-3 w-3" />
            Multi-Stop Delivery + Proof of Delivery
          </span>
          <h2 className="mt-2 text-lg font-bold tracking-tight">
            Pedido Multidestino (Origem: Armazém em Viana)
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Adicione, remova ou reordene paragens. O pedido global só pode ser
            finalizado após todas as paragens estarem resolvidas com POD individual.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            finalization.canFinalize
              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
              : "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          {finalization.canFinalize ? "Pronto para finalizar" : "Entregas em aberto"}
        </span>
      </div>

      {/* Lista de paragens */}
      <div className="space-y-3">
        {stops.map((stop, idx) => {
          const item = stop.items[0];
          return (
            <div
              key={stop.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800 lg:flex-row lg:items-center"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-600 text-xs font-bold text-white">
                  {stop.sequenceOrder}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">
                      {stop.zoneLabel} — {stop.recipientName}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        stop.status === "delivered"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                          : stop.status === "partial_delivery"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {stop.status === "delivered"
                        ? "Entregue"
                        : stop.status === "partial_delivery"
                          ? "Entrega parcial"
                          : "Pendente"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {stop.address} • {item?.description}:{" "}
                    <strong>
                      {item?.deliveredQuantity ?? 0}/{item?.quantity ?? 0} {item?.unit}
                    </strong>
                    {stop.podId && (
                      <>
                        {" "}
                        • POD: <code>{stop.podId}</code>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleMove(idx, -1)}
                  disabled={idx === 0}
                  title="Mover para cima"
                  className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(idx, 1)}
                  disabled={idx === stops.length - 1}
                  title="Mover para baixo"
                  className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleCompleteWithPod(stop, true)}
                  className="rounded-lg border border-amber-300 px-2.5 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-50 dark:border-amber-600 dark:text-amber-300 dark:hover:bg-amber-950/40"
                >
                  Parcial
                </button>
                <button
                  type="button"
                  onClick={() => handleCompleteWithPod(stop, false)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  POD Total
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(stop.id)}
                  className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Adicionar destino */}
      <form
        onSubmit={handleAddStop}
        className="mt-5 grid gap-3 rounded-xl border border-dashed border-slate-300 p-4 dark:border-slate-700 sm:grid-cols-2 lg:grid-cols-5"
      >
        <select
          value={newZone}
          onChange={(e) => setNewZone(e.target.value)}
          className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
        >
          {ZONE_NAMES.map((z) => (
            <option key={z} value={z} className="text-slate-900">
              Zona: {z}
            </option>
          ))}
        </select>
        <input
          value={newRecipient}
          onChange={(e) => setNewRecipient(e.target.value)}
          placeholder="Destinatário"
          className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
        />
        <input
          value={newItemDesc}
          onChange={(e) => setNewItemDesc(e.target.value)}
          placeholder="Descrição da carga"
          className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
        />
        <input
          type="number"
          min="1"
          value={newItemQty}
          onChange={(e) => setNewItemQty(e.target.value)}
          placeholder="Qtd"
          className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-500"
        >
          <Plus className="h-3.5 w-3.5" />
          Adicionar destino
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950/60">
        <div className="space-y-0.5">
          <p className="font-semibold">
            Route Optimizer: {routePlan.originalDistanceKm} km →{" "}
            <span className="text-emerald-700 dark:text-emerald-400">
              {routePlan.optimizedDistanceKm} km (~{routePlan.estimatedDurationMin} min)
            </span>
          </p>
          <p className="text-[11px] text-slate-500">
            Risco de atraso (IA):{" "}
            <strong className="uppercase">{delayRisk.riskLevel}</strong> ({delayRisk.riskScore}/100) •{" "}
            {finalization.reason}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasOptimizationGain && (
            <button
              type="button"
              onClick={applySuggestedOrder}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Aprovar sequência (-{routePlan.distanceSavedKm.toFixed(1)} km)
            </button>
          )}
          {feedback && <span className="font-medium text-orange-600">{feedback}</span>}
        </div>
      </div>
    </section>
  );
}
