import { z } from "zod";
import type { GeoPoint } from "@/modules/service-areas/schemas";

export const STOP_STATUSES = [
  "pending",
  "en_route",
  "arrived",
  "delivered",
  "partial_delivery",
  "failed",
  "rescheduled",
  "return_requested",
  "cancelled",
] as const;

export type StopStatus = (typeof STOP_STATUSES)[number];

export const INCIDENT_TYPES = [
  "recipient_absent",
  "incorrect_address",
  "cargo_refused",
  "vehicle_breakdown",
  "access_blocked",
  "retry_requested",
  "reschedule_requested",
  "return_requested",
] as const;

export type StopIncidentType = (typeof INCIDENT_TYPES)[number];

export interface StopCargoItem {
  id: string;
  description: string;
  quantity: number;
  deliveredQuantity: number;
  unit: string;
  weightKg?: number;
}

export interface DeliveryStop {
  id: string;
  sequenceOrder: number;
  recipientName: string;
  recipientPhone: string;
  address: string;
  zoneLabel: string;
  location: GeoPoint;
  unloadInstructions?: string;
  windowStart?: string;
  windowEnd?: string;
  status: StopStatus;
  items: StopCargoItem[];
  podId?: string;
  adminResolved?: boolean;
  incidentType?: StopIncidentType;
}

export const addStopSchema = z.object({
  recipientName: z.string().min(2),
  recipientPhone: z.string().min(9),
  address: z.string().min(3),
  zoneLabel: z.string().min(2),
  location: z.object({ lat: z.number(), lng: z.number() }),
  unloadInstructions: z.string().optional(),
  itemDescription: z.string().min(2),
  itemQuantity: z.number().positive(),
  itemUnit: z.string().default("cx"),
});

function normalizeSequence(stops: DeliveryStop[]): DeliveryStop[] {
  return stops.map((stop, idx) => ({ ...stop, sequenceOrder: idx + 1 }));
}

export function addDeliveryStop(
  stops: readonly DeliveryStop[],
  newStop: Omit<DeliveryStop, "sequenceOrder" | "status">
): DeliveryStop[] {
  return normalizeSequence([
    ...stops,
    { ...newStop, sequenceOrder: stops.length + 1, status: "pending" },
  ]);
}

export function removeDeliveryStop(
  stops: readonly DeliveryStop[],
  stopId: string
): DeliveryStop[] {
  if (stops.length <= 1) {
    throw new Error("Um pedido deve manter pelo menos um destino.");
  }
  return normalizeSequence(stops.filter((s) => s.id !== stopId));
}

export function reorderDeliveryStops(
  stops: readonly DeliveryStop[],
  fromIndex: number,
  toIndex: number
): DeliveryStop[] {
  if (
    fromIndex < 0 ||
    fromIndex >= stops.length ||
    toIndex < 0 ||
    toIndex >= stops.length
  ) {
    return [...stops];
  }
  const clone = [...stops];
  const [moved] = clone.splice(fromIndex, 1);
  if (!moved) return clone;
  clone.splice(toIndex, 0, moved);
  return normalizeSequence(clone);
}

/**
 * Regista entrega parcial ou total de um item numa paragem,
 * mantendo o controlo exacto das quantidades ainda não entregues.
 */
export function recordStopDeliveryProgress(
  stop: DeliveryStop,
  itemId: string,
  deliveredNow: number
): { updatedStop: DeliveryStop; remainingQuantity: number } {
  const updatedItems = stop.items.map((item) => {
    if (item.id !== itemId) return item;
    const nextDelivered = Math.min(item.quantity, Math.max(0, deliveredNow));
    return { ...item, deliveredQuantity: nextDelivered };
  });

  const totalQty = updatedItems.reduce((acc, i) => acc + i.quantity, 0);
  const totalDelivered = updatedItems.reduce((acc, i) => acc + i.deliveredQuantity, 0);
  const remainingQuantity = Math.max(0, totalQty - totalDelivered);

  const nextStatus: StopStatus =
    totalDelivered === 0
      ? "pending"
      : remainingQuantity === 0
        ? "delivered"
        : "partial_delivery";

  return {
    updatedStop: {
      ...stop,
      items: updatedItems,
      status: nextStatus,
    },
    remainingQuantity,
  };
}

/**
 * O pedido global só pode ser finalizado quando TODAS as paragens
 * estiverem concluídas, canceladas ou com resolução administrativa registada.
 */
export function canFinalizeMultiStopOrder(stops: readonly DeliveryStop[]): {
  canFinalize: boolean;
  unresolvedStopIds: string[];
  reason: string;
} {
  if (stops.length === 0) {
    return {
      canFinalize: false,
      unresolvedStopIds: [],
      reason: "O pedido não possui destinos registados.",
    };
  }

  const unresolved = stops.filter(
    (s) =>
      s.status !== "delivered" &&
      s.status !== "cancelled" &&
      !s.adminResolved
  );

  if (unresolved.length > 0) {
    return {
      canFinalize: false,
      unresolvedStopIds: unresolved.map((s) => s.id),
      reason: `Existem ${unresolved.length} paragem(ns) ainda não concluídas ou sem resolução administrativa.`,
    };
  }

  return {
    canFinalize: true,
    unresolvedStopIds: [],
    reason: "Todas as paragens foram concluídas ou administrativamente resolvidas.",
  };
}
