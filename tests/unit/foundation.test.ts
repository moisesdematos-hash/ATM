import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { APP_CONFIG, formatAOA, formatLuandaDateTime } from "@/shared/config/app";
import { PLATFORM_MODULES } from "@/shared/config/modules";
import { publicEnvSchema } from "@/shared/config/env";
import {
  BOOKING_STATUSES,
  canTransitionBookingStatus,
} from "@/shared/domain/booking-lifecycle";
import { canAccessPortal, isAdminRole } from "@/modules/identity/rbac";

describe("Fase 1 — Configuração e Localização (Angola)", () => {
  it("define pt-AO, AOA e Africa/Luanda como padrões", () => {
    expect(APP_CONFIG.locale).toBe("pt-AO");
    expect(APP_CONFIG.currency).toBe("AOA");
    expect(APP_CONFIG.timezone).toBe("Africa/Luanda");
    expect(APP_CONFIG.defaultProvince).toBe("Luanda");
  });

  it("formata valores em Kwanzas (AOA)", () => {
    const formatted = formatAOA(150000);
    expect(formatted).toMatch(/150/);
    expect(formatted).toMatch(/Kz|AOA/);
  });

  it("formata data/hora no fuso Africa/Luanda", () => {
    const formatted = formatLuandaDateTime("2026-12-24T22:00:00Z");
    expect(formatted).toContain("23:00");
  });

  it("valida variáveis públicas de ambiente com Zod", () => {
    const valid = publicEnvSchema.safeParse({
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_1234567890",
    });
    expect(valid.success).toBe(true);

    const invalid = publicEnvSchema.safeParse({
      NEXT_PUBLIC_SUPABASE_URL: "not-a-url",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "short",
    });
    expect(invalid.success).toBe(false);
  });
});

describe("Fase 1 — Registo Modular (20 módulos obrigatórios)", () => {
  it("contém os 20 módulos técnicos obrigatórios", () => {
    expect(PLATFORM_MODULES.length).toBe(20);
    const ids = PLATFORM_MODULES.map((m) => m.id);
    expect(ids).toContain("service-areas");
    expect(ids).toContain("geofencing");
    expect(ids).toContain("penalty-protection");
    expect(ids).toContain("multi-stop");
    expect(ids).toContain("pod");
    expect(ids).toContain("route-optimizer");
    expect(ids).toContain("dispatch");
    expect(ids).toContain("pricing");
  });
});

describe("Fase 1 — RBAC e Acesso aos 4 Portais", () => {
  it("garante isolamento entre perfis", () => {
    expect(canAccessPortal("client", "cliente")).toBe(true);
    expect(canAccessPortal("client", "transportador")).toBe(false);
    expect(canAccessPortal("client", "admin")).toBe(false);

    expect(canAccessPortal("transporter", "transportador")).toBe(true);
    expect(canAccessPortal("transporter", "empresa")).toBe(false);
    expect(canAccessPortal("transporter", "admin")).toBe(false);

    expect(canAccessPortal("enterprise_admin", "empresa")).toBe(true);
    expect(canAccessPortal("enterprise_admin", "admin")).toBe(false);

    expect(canAccessPortal("admin", "admin")).toBe(true);
    expect(isAdminRole("super_admin")).toBe(true);
    expect(isAdminRole("client")).toBe(false);
  });
});

describe("Fase 1 — Ciclo de Vida do Transporte (18 estados)", () => {
  it("suporta todos os 18 estados obrigatórios", () => {
    expect(BOOKING_STATUSES.length).toBe(18);
  });

  it("permite transições válidas e bloqueia inválidas", () => {
    expect(canTransitionBookingStatus("draft", "submitted")).toBe(true);
    expect(canTransitionBookingStatus("in_transit", "en_route_next_stop")).toBe(true);
    expect(canTransitionBookingStatus("partial_delivery", "completed")).toBe(true);
    expect(canTransitionBookingStatus("completed", "finalized")).toBe(true);

    expect(canTransitionBookingStatus("draft", "completed")).toBe(false);
    expect(canTransitionBookingStatus("cancelled", "confirmed")).toBe(false);
    expect(canTransitionBookingStatus("finalized", "in_transit")).toBe(false);
  });
});

describe("Fase 1 — Migração SQL Fundação (PostGIS + RLS)", () => {
  it("inclui todas as tabelas mínimas obrigatórias e PostGIS/RLS", () => {
    const sqlPath = path.resolve(
      process.cwd(),
      "supabase/migrations/0001_foundation.sql"
    );
    const sql = fs.readFileSync(sqlPath, "utf8");

    expect(sql).toContain("CREATE EXTENSION IF NOT EXISTS postgis");
    expect(sql).toContain("ENABLE ROW LEVEL SECURITY");

    const requiredTables = [
      "users",
      "customers",
      "transporters",
      "transporter_documents",
      "vehicles",
      "vehicle_categories",
      "service_areas",
      "service_area_boundaries",
      "service_area_vehicle_types",
      "service_area_schedules",
      "bookings",
      "booking_stops",
      "booking_stop_items",
      "booking_assignments",
      "route_plans",
      "route_waypoints",
      "delivery_events",
      "proof_of_delivery",
      "transporter_availability",
      "rejection_reasons",
      "penalties",
      "penalty_appeals",
      "pricing_quotes",
      "payments",
      "commissions",
      "subscriptions",
      "notifications",
      "incidents",
      "audit_logs",
    ];

    for (const table of requiredTables) {
      expect(sql, `Tabela em falta: ${table}`).toContain(
        `CREATE TABLE IF NOT EXISTS public.${table}`
      );
    }
  });
});
