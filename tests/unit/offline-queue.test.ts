import { describe, expect, it } from "vitest";
import {
  enqueueOfflineEvent,
  processOfflineQueueItems,
  type OfflineQueueItem,
} from "@/shared/offline/sync-queue";

describe("Fila Offline PWA (Idempotência e Sincronização)", () => {
  it("evita duplicados quando o mesmo clientEventId é enfileirado", () => {
    const once = enqueueOfflineEvent([], {
      clientEventId: "evt-pod-1",
      type: "pod",
      label: "POD Talatona",
      payload: { stopId: "s1" },
    });
    const twice = enqueueOfflineEvent(once, {
      clientEventId: "evt-pod-1",
      type: "pod",
      label: "POD Talatona",
      payload: { stopId: "s1" },
    });

    expect(once.length).toBe(1);
    expect(twice.length).toBe(1);
  });

  it("remove eventos sincronizados e mantém os que falharam para nova tentativa", async () => {
    const queue: OfflineQueueItem[] = [
      {
        clientEventId: "evt-1",
        type: "message",
        label: "Mensagem 1",
        payload: {},
        createdAt: "2026-12-26T21:00:00Z",
        attempts: 0,
      },
      {
        clientEventId: "evt-2",
        type: "incident",
        label: "Incidente estrada",
        payload: {},
        createdAt: "2026-12-26T21:01:00Z",
        attempts: 0,
      },
    ];

    const result = await processOfflineQueueItems(queue, async (item) => {
      return item.clientEventId === "evt-1";
    });

    expect(result.syncedCount).toBe(1);
    expect(result.remaining.length).toBe(1);
    expect(result.remaining[0]?.clientEventId).toBe("evt-2");
    expect(result.remaining[0]?.attempts).toBe(1);
  });
});
