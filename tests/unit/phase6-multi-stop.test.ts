import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  addDeliveryStop,
  canFinalizeMultiStopOrder,
  recordStopDeliveryProgress,
  removeDeliveryStop,
  reorderDeliveryStops,
  type DeliveryStop,
} from "@/modules/multi-stop/engine";
import { createProofOfDelivery } from "@/modules/pod/engine";
import { LUANDA_ZONE_PRESETS } from "@/modules/service-areas/schemas";

const INITIAL: DeliveryStop[] = [
  {
    id: "s1",
    sequenceOrder: 1,
    recipientName: "Loja Talatona",
    recipientPhone: "+244 923111111",
    address: "Talatona",
    zoneLabel: "Talatona",
    location: LUANDA_ZONE_PRESETS.Talatona!,
    status: "pending",
    items: [{ id: "i1", description: "Paletes", quantity: 10, deliveredQuantity: 0, unit: "pal" }],
  },
  {
    id: "s2",
    sequenceOrder: 2,
    recipientName: "Armazém Benfica",
    recipientPhone: "+244 923222222",
    address: "Benfica",
    zoneLabel: "Benfica",
    location: LUANDA_ZONE_PRESETS.Benfica!,
    status: "pending",
    items: [{ id: "i2", description: "Caixas", quantity: 20, deliveredQuantity: 0, unit: "cx" }],
  },
];

describe("Fase 6 — Multi-Stop Delivery & Proof of Delivery", () => {
  it("adiciona, remove e reordena destinos mantendo sequência 1..N", () => {
    const withKilamba = addDeliveryStop(INITIAL, {
      id: "s3",
      recipientName: "Kilamba",
      recipientPhone: "+244 923333333",
      address: "Kilamba",
      zoneLabel: "Kilamba",
      location: LUANDA_ZONE_PRESETS.Kilamba!,
      items: [{ id: "i3", description: "Sacos", quantity: 5, deliveredQuantity: 0, unit: "sc" }],
    });
    expect(withKilamba.length).toBe(3);
    expect(withKilamba[2]?.sequenceOrder).toBe(3);

    const reordered = reorderDeliveryStops(withKilamba, 2, 0);
    expect(reordered[0]?.id).toBe("s3");
    expect(reordered[0]?.sequenceOrder).toBe(1);

    const removed = removeDeliveryStop(reordered, "s2");
    expect(removed.length).toBe(2);
    expect(removed.map((s) => s.sequenceOrder)).toEqual([1, 2]);
  });

  it("regista entrega parcial e mantém saldo pendente", () => {
    const { updatedStop, remainingQuantity } = recordStopDeliveryProgress(
      INITIAL[0]!,
      "i1",
      4
    );
    expect(updatedStop.status).toBe("partial_delivery");
    expect(remainingQuantity).toBe(6);

    const finalStep = recordStopDeliveryProgress(updatedStop, "i1", 10);
    expect(finalStep.updatedStop.status).toBe("delivered");
    expect(finalStep.remainingQuantity).toBe(0);
  });

  it("exige evidência no comprovativo individual (POD)", () => {
    expect(() =>
      createProofOfDelivery({
        bookingStopId: "s1",
        receivedByName: "Pedro",
        otpVerified: false,
        hasSignature: false,
        photoCount: 0,
        location: LUANDA_ZONE_PRESETS.Talatona!,
        isPartial: false,
      })
    ).toThrow();

    const pod = createProofOfDelivery({
      bookingStopId: "s1",
      receivedByName: "Pedro",
      otpVerified: true,
      hasSignature: false,
      photoCount: 1,
      location: LUANDA_ZONE_PRESETS.Talatona!,
      isPartial: false,
    });
    expect(pod.id).toContain("pod-s1-");
  });

  it("só permite finalizar o pedido quando todas as paragens estiverem resolvidas", () => {
    expect(canFinalizeMultiStopOrder(INITIAL).canFinalize).toBe(false);

    const oneDone: DeliveryStop[] = [
      { ...INITIAL[0]!, status: "delivered" },
      { ...INITIAL[1]!, status: "partial_delivery" },
    ];
    expect(canFinalizeMultiStopOrder(oneDone).canFinalize).toBe(false);

    const allResolved: DeliveryStop[] = [
      { ...INITIAL[0]!, status: "delivered" },
      { ...INITIAL[1]!, status: "failed", adminResolved: true },
    ];
    expect(canFinalizeMultiStopOrder(allResolved).canFinalize).toBe(true);
  });

  it("migração SQL 0006 contém políticas RLS para paragens e POD", () => {
    const sqlPath = path.resolve(
      process.cwd(),
      "supabase/migrations/0006_multi_stop_pod_rls.sql"
    );
    const sql = fs.readFileSync(sqlPath, "utf8");
    expect(sql).toContain("booking_stops_participants_or_admin");
    expect(sql).toContain("proof_of_delivery_participants_or_admin");
  });
});
