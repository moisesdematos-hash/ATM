import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  buildVoluntaryExtensionOffer,
  evaluateRouteCompatibility,
} from "@/modules/geofencing/engine";
import {
  LUANDA_ZONE_PRESETS,
  type ServiceArea,
} from "@/modules/service-areas/schemas";

const BASE_AREA: ServiceArea = {
  id: "sa-viana",
  transporterId: "t-1",
  name: "Cobertura Viana",
  province: "Luanda",
  municipalities: ["Viana", "Cazenga"],
  center: LUANDA_ZONE_PRESETS.Viana!,
  maxRadiusKm: 12,
  vehicleCategorySlugs: ["general-cargo", "van"],
  acceptedCorridors: ["Porto de Luanda ↔ Viana", "Viana ↔ Kilamba"],
  schedules: [{ dayOfWeek: 1, startTime: "08:00", endTime: "18:00", isActive: true }],
  isTemporarilySuspended: false,
  isActive: true,
};

describe("Fase 3 — Service Area Manager & Geofencing Engine", () => {
  it("aceita pedidos totalmente dentro da área e categoria declaradas", () => {
    const result = evaluateRouteCompatibility([BASE_AREA], {
      pickup: LUANDA_ZONE_PRESETS.Viana!,
      destination: LUANDA_ZONE_PRESETS.Cazenga!,
      vehicleCategorySlug: "general-cargo",
      corridorCode: "Porto de Luanda ↔ Viana",
    });

    expect(result.eligible).toBe(true);
    expect(result.reasonCode).toBe("compatible");
    expect(result.requiresVoluntaryExtension).toBe(false);
  });

  it("rejeita pedidos com destino fora do raio declarado", () => {
    const result = evaluateRouteCompatibility([BASE_AREA], {
      pickup: LUANDA_ZONE_PRESETS.Viana!,
      destination: LUANDA_ZONE_PRESETS.Benfica!,
      vehicleCategorySlug: "general-cargo",
    });

    expect(result.eligible).toBe(false);
    expect(result.reasonCode).toBe("destination_out_of_area");
    expect(result.requiresVoluntaryExtension).toBe(true);
  });

  it("detecta ponto intermédio (waypoint) fora da cobertura mesmo com recolha válida", () => {
    const result = evaluateRouteCompatibility([BASE_AREA], {
      pickup: LUANDA_ZONE_PRESETS.Viana!,
      waypoints: [LUANDA_ZONE_PRESETS.Benfica!],
      destination: LUANDA_ZONE_PRESETS.Cazenga!,
      vehicleCategorySlug: "general-cargo",
    });

    expect(result.eligible).toBe(false);
    expect(result.reasonCode).toBe("waypoint_out_of_area");
    expect(result.outsidePoints).toContain("Benfica");
  });

  it("respeita suspensão temporária e cobertura distinta por categoria de veículo", () => {
    const suspended = { ...BASE_AREA, isTemporarilySuspended: true };
    const rSuspended = evaluateRouteCompatibility([suspended], {
      pickup: LUANDA_ZONE_PRESETS.Viana!,
      destination: LUANDA_ZONE_PRESETS.Cazenga!,
      vehicleCategorySlug: "general-cargo",
    });
    expect(rSuspended.eligible).toBe(false);
    expect(rSuspended.reasonCode).toBe("area_suspended");

    const rCategory = evaluateRouteCompatibility([BASE_AREA], {
      pickup: LUANDA_ZONE_PRESETS.Viana!,
      destination: LUANDA_ZONE_PRESETS.Cazenga!,
      vehicleCategorySlug: "lowbed",
    });
    expect(rCategory.eligible).toBe(false);
    expect(rCategory.reasonCode).toBe("vehicle_not_covered");
  });

  it("extensão voluntária exige aceitação explícita e não altera a área permanente", () => {
    const offer = buildVoluntaryExtensionOffer({
      currentAreas: [BASE_AREA],
      pickup: LUANDA_ZONE_PRESETS.Viana!,
      destination: LUANDA_ZONE_PRESETS.Benfica!,
      offeredPriceAoa: 110000,
    });

    expect(offer.requiresExplicitAcceptance).toBe(true);
    expect(offer.modifiesPermanentArea).toBe(false);
    expect(offer.totalDistanceKm).toBeGreaterThan(0);
    expect(BASE_AREA.maxRadiusKm).toBe(12);
  });

  it("migração SQL 0003 contém função PostGIS ST_DWithin/ST_Covers e RLS", () => {
    const sqlPath = path.resolve(
      process.cwd(),
      "supabase/migrations/0003_service_areas_postgis.sql"
    );
    const sql = fs.readFileSync(sqlPath, "utf8");
    expect(sql).toContain("is_point_in_service_area");
    expect(sql).toContain("ST_Covers");
    expect(sql).toContain("ST_DWithin");
    expect(sql).toContain("service_areas_own_or_admin");
  });
});
