import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("Fase 12 — Auditoria de Segurança e Integridade", () => {
  it("garante que .env.local está ignorado pelo Git", () => {
    const gitignore = fs.readFileSync(
      path.resolve(process.cwd(), ".gitignore"),
      "utf8"
    );
    expect(gitignore).toContain(".env");
    expect(gitignore).toContain(".env*.local");
  });

  it("confirma que não existem chaves service_role hardcoded em src/", () => {
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
      });

    const files = walk(path.resolve(process.cwd(), "src"));
    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      expect(content, `Possível segredo em ${file}`).not.toMatch(/eyJ[a-zA-Z0-9_-]{30,}/);
      expect(content, `Possível segredo em ${file}`).not.toMatch(/sb_secret_/);
    }
  });

  it("valida presença e segurança das 12 migrações SQL (sem DROP TABLE)", () => {
    const migrationsDir = path.resolve(process.cwd(), "supabase/migrations");
    const files = fs.readdirSync(migrationsDir).sort();

    expect(files).toEqual([
      "0001_foundation.sql",
      "0002_catalog_and_rls.sql",
      "0003_service_areas_postgis.sql",
      "0004_penalty_protection_rls.sql",
      "0005_bookings_pricing_rls.sql",
      "0006_multi_stop_pod_rls.sql",
      "0007_payments_subscriptions_rls.sql",
      "0008_supabase_grants.sql",
      "0009_messaging_rls.sql",
      "0010_auth_user_sync.sql",
      "0011_official_19_vehicle_models.sql",
      "0012_road_hazards_realtime.sql",
    ]);

    for (const file of files) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      expect(sql, `DROP TABLE encontrado em ${file}`).not.toMatch(/\bDROP\s+TABLE\b/i);
    }
  });

  it("verifica headers de segurança HTTP em next.config.ts", () => {
    const config = fs.readFileSync(
      path.resolve(process.cwd(), "next.config.ts"),
      "utf8"
    );
    expect(config).toContain("X-Content-Type-Options");
    expect(config).toContain("X-Frame-Options");
    expect(config).toContain("Referrer-Policy");
    expect(config).toContain("Permissions-Policy");
  });
});
