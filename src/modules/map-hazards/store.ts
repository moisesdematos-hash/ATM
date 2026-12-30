"use client";

import { useEffect, useState } from "react";
import {
  HAZARD_META,
  LUANDA_SEED_HAZARDS,
  type HazardType,
  type RoadHazard,
} from "@/modules/map-hazards/catalog";
import { LUANDA_ZONE_PRESETS } from "@/modules/service-areas/schemas";

const STORAGE_KEY = "carga-ao:road-hazards-v1";
const UPDATE_EVENT = "carga-ao:hazards-updated";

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

  useEffect(() => {
    setHazards(loadRoadHazards());
    const sync = () => setHazards(loadRoadHazards());
    window.addEventListener(UPDATE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(UPDATE_EVENT, sync);
      window.removeEventListener("storage", sync);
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
    };
    const next = [newItem, ...loadRoadHazards()].slice(0, 60);
    setHazards(next);
    saveRoadHazards(next);
    return newItem;
  }

  return { hazards, addHazard };
}
