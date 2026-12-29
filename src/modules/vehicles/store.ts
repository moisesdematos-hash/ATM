"use client";

import { useEffect, useState } from "react";
import {
  VEHICLE_CATALOG,
  type VehicleCategory,
  type VehicleGroup,
} from "@/modules/vehicles/catalog";

export interface ManagedVehicleCategory extends VehicleCategory {
  isActive: boolean;
}

const STORAGE_KEY = "carga-ao:managed-catalog-v1";
const UPDATE_EVENT = "carga-ao:catalog-updated";

export function getDefaultManagedCatalog(): ManagedVehicleCategory[] {
  return VEHICLE_CATALOG.map((c) => ({ ...c, isActive: true }));
}

export function loadManagedCatalog(): ManagedVehicleCategory[] {
  if (typeof window === "undefined") return getDefaultManagedCatalog();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultManagedCatalog();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return getDefaultManagedCatalog();
    }
    return parsed as ManagedVehicleCategory[];
  } catch {
    return getDefaultManagedCatalog();
  }
}

export function saveManagedCatalog(items: ManagedVehicleCategory[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(UPDATE_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function resetManagedCatalog(): ManagedVehicleCategory[] {
  const defaults = getDefaultManagedCatalog();
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new Event(UPDATE_EVENT));
    } catch {
      // ignore
    }
  }
  return defaults;
}

export function slugifyModelName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || `modelo-${Date.now()}`;
}

export function useManagedCatalog(): {
  catalog: ManagedVehicleCategory[];
  activeCatalog: ManagedVehicleCategory[];
  updateCatalog: (next: ManagedVehicleCategory[]) => void;
  resetCatalog: () => void;
} {
  const [catalog, setCatalog] = useState<ManagedVehicleCategory[]>(getDefaultManagedCatalog);

  useEffect(() => {
    setCatalog(loadManagedCatalog());
    const sync = () => setCatalog(loadManagedCatalog());
    window.addEventListener(UPDATE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(UPDATE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  function updateCatalog(next: ManagedVehicleCategory[]) {
    setCatalog(next);
    saveManagedCatalog(next);
  }

  function resetCatalog() {
    setCatalog(resetManagedCatalog());
  }

  return {
    catalog,
    activeCatalog: catalog.filter((c) => c.isActive),
    updateCatalog,
    resetCatalog,
  };
}

export function buildEmptyCategory(group: VehicleGroup = "commercial_transport"): ManagedVehicleCategory {
  return {
    slug: "",
    name: "",
    group,
    description: "",
    capacityLabel: "",
    basePriceAoa: 50000,
    pricePerKmAoa: 1000,
    pricePerStopAoa: 10000,
    minCapacityKg: 1000,
    maxCapacityKg: 5000,
    isActive: true,
  };
}
