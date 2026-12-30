"use client";

import { useEffect, useState } from "react";
import {
  HAZARD_META,
  LUANDA_SEED_HAZARDS,
  type HazardType,
  type RoadHazard,
} from "@/modules/map-hazards/catalog";
import { LUANDA_ZONE_PRESETS } from "@/modules/service-areas/schemas";
import { createSupabaseBrowserClient } from "@/shared/supabase/client";

function tryGetSupabase() {
  try {
    return createSupabaseBrowserClient();
  } catch {
    return null;
  }
}

const STORAGE_KEY = "carga-ao:road-hazards-v1";
const UPDATE_EVENT = "carga-ao:hazards-updated";

interface SupabaseHazardRow {
  id: string;
  type: HazardType;
  title: string;
  description: string;
  zone: string;
  lat: number;
  lng: number;
  confirm_count: number;
  gone_count: number;
  is_active: boolean;
  created_at: string;
}

function rowToHazard(row: SupabaseHazardRow): RoadHazard {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    description: row.description,
    zone: row.zone,
    point: { lat: row.lat, lng: row.lng },
    reportedAt: new Date(row.created_at).toLocaleTimeString("pt-AO", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    confirmCount: row.confirm_count ?? 1,
    goneCount: row.gone_count ?? 0,
  };
}

export function loadRoadHazards(): RoadHazard[] {
  if (typeof window === "undefined") return LUANDA_SEED_HAZARDS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return LUANDA_SEED_HAZARDS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return LUANDA_SEED_HAZARDS;
    return parsed as RoadHazard[];
  } catch {
    return LUANDA_SEED_HAZARDS;
  }
}

function saveRoadHazards(items: RoadHazard[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(UPDATE_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function useRoadHazards() {
  const [hazards, setHazards] = useState<RoadHazard[]>(LUANDA_SEED_HAZARDS);
  const [realtimeActive, setRealtimeActive] = useState(false);

  useEffect(() => {
    setHazards(loadRoadHazards());
    const sync = () => setHazards(loadRoadHazards());
    window.addEventListener(UPDATE_EVENT, sync);
    window.addEventListener("storage", sync);

    const supabase = tryGetSupabase();
    let channel: ReturnType<NonNullable<typeof supabase>["channel"]> | null = null;

    if (supabase) {
      supabase
        .from("road_hazards")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(60)
        .then(({ data, error }: { data: unknown; error: unknown }) => {
          if (!error && Array.isArray(data) && data.length > 0) {
            const mapped = (data as SupabaseHazardRow[]).map(rowToHazard);
            setHazards(mapped);
            saveRoadHazards(mapped);
            setRealtimeActive(true);
          }
        });

      channel = supabase
        .channel("public:road_hazards")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "road_hazards" },
          () => {
            supabase
              .from("road_hazards")
              .select("*")
              .eq("is_active", true)
              .order("created_at", { ascending: false })
              .limit(60)
              .then(({ data, error }: { data: unknown; error: unknown }) => {
                if (!error && Array.isArray(data)) {
                  const mapped = (data as SupabaseHazardRow[]).map(rowToHazard);
                  setHazards(mapped);
                  saveRoadHazards(mapped);
                  setRealtimeActive(true);
                }
              });
          }
        )
        .subscribe();
    }

    return () => {
      window.removeEventListener(UPDATE_EVENT, sync);
      window.removeEventListener("storage", sync);
      if (supabase && channel) {
        supabase.removeChannel(channel);
      }
    };
  }, []);

  function addHazard(input: {
    type: HazardType;
    zone: string;
    note: string;
    reportedBy?: string;
  }) {
    const zonePt = LUANDA_ZONE_PRESETS[input.zone] ?? LUANDA_ZONE_PRESETS.Viana!;
    const meta = HAZARD_META[input.type];
    const offsetLat = (Math.random() - 0.5) * 0.012;
    const offsetLng = (Math.random() - 0.5) * 0.012;
    const newItem: RoadHazard = {
      id: `hz-${Date.now()}`,
      type: input.type,
      title: meta.label,
      description:
        input.note.trim() ||
        `${meta.label} reportado${input.reportedBy ? ` por ${input.reportedBy}` : ""}.`,
      zone: input.zone,
      point: { lat: zonePt.lat + offsetLat, lng: zonePt.lng + offsetLng },
      reportedAt: "agora mesmo",
      confirmCount: 1,
      goneCount: 0,
    };
    const next = [newItem, ...loadRoadHazards()].slice(0, 60);
    setHazards(next);
    saveRoadHazards(next);

    const supabase = tryGetSupabase();
    if (supabase) {
      supabase
        .from("road_hazards")
        .insert({
          id: newItem.id,
          type: newItem.type,
          title: newItem.title,
          description: newItem.description,
          zone: newItem.zone,
          lat: newItem.point.lat,
          lng: newItem.point.lng,
          reported_by: input.reportedBy ?? "comunidade",
        })
        .then(() => {
          // silent best-effort sync
        });
    }
    return newItem;
  }

  function voteHazard(id: string, kind: "confirm" | "gone") {
    const current = loadRoadHazards();
    let updatedItem: RoadHazard | null = null;
    const next = current
      .map((h) => {
        if (h.id !== id) return h;
        const confirmCount = (h.confirmCount ?? 1) + (kind === "confirm" ? 1 : 0);
        const goneCount = (h.goneCount ?? 0) + (kind === "gone" ? 1 : 0);
        updatedItem = { ...h, confirmCount, goneCount };
        return updatedItem;
      })
      .filter((h) => (h.goneCount ?? 0) < 3);

    setHazards(next);
    saveRoadHazards(next);

    const supabase = tryGetSupabase();
    if (supabase && updatedItem) {
      const target = updatedItem as RoadHazard;
      supabase
        .from("road_hazards")
        .update({
          confirm_count: target.confirmCount ?? 1,
          gone_count: target.goneCount ?? 0,
          is_active: (target.goneCount ?? 0) < 3,
        })
        .eq("id", id)
        .then(() => {
          // silent best-effort sync
        });
    }
  }

  return { hazards, addHazard, voteHazard, realtimeActive };
}
