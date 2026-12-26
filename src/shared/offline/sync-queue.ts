export type OfflineEventType = "message" | "incident" | "pod" | "service_area";

export interface OfflineQueueItem {
  clientEventId: string;
  type: OfflineEventType;
  label: string;
  payload: Record<string, unknown>;
  createdAt: string;
  attempts: number;
}

const STORAGE_KEY = "carga-ao-offline-queue-v1";

function readStore(): OfflineQueueItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OfflineQueueItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStore(items: OfflineQueueItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent("carga-ao-queue-change", { detail: items.length }));
  } catch {
    // Ignora limite de quota
  }
}

export function listOfflineQueue(): OfflineQueueItem[] {
  return readStore();
}

/**
 * Deduplicação idempotente por `clientEventId` (evita envios duplicados).
 */
export function enqueueOfflineEvent(
  items: OfflineQueueItem[],
  entry: Omit<OfflineQueueItem, "createdAt" | "attempts">
): OfflineQueueItem[] {
  if (items.some((i) => i.clientEventId === entry.clientEventId)) {
    return items;
  }
  return [
    ...items,
    {
      ...entry,
      createdAt: new Date().toISOString(),
      attempts: 0,
    },
  ];
}

export function queueOfflineAction(
  entry: Omit<OfflineQueueItem, "createdAt" | "attempts">
): OfflineQueueItem[] {
  const next = enqueueOfflineEvent(readStore(), entry);
  writeStore(next);
  return next;
}

export function clearOfflineQueue(): void {
  writeStore([]);
}

/**
 * Processa a fila mantendo apenas os itens que falharem (para próxima tentativa).
 */
export async function processOfflineQueueItems(
  items: readonly OfflineQueueItem[],
  sender: (item: OfflineQueueItem) => Promise<boolean>
): Promise<{
  syncedCount: number;
  remaining: OfflineQueueItem[];
}> {
  let syncedCount = 0;
  const remaining: OfflineQueueItem[] = [];

  for (const item of items) {
    try {
      const ok = await sender(item);
      if (ok) {
        syncedCount += 1;
      } else {
        remaining.push({ ...item, attempts: item.attempts + 1 });
      }
    } catch {
      remaining.push({ ...item, attempts: item.attempts + 1 });
    }
  }

  return { syncedCount, remaining };
}

export async function flushOfflineQueue(
  sender: (item: OfflineQueueItem) => Promise<boolean>
): Promise<{ syncedCount: number; remainingCount: number }> {
  const current = readStore();
  if (current.length === 0) return { syncedCount: 0, remainingCount: 0 };

  const { syncedCount, remaining } = await processOfflineQueueItems(current, sender);
  writeStore(remaining);
  return { syncedCount, remainingCount: remaining.length };
}
