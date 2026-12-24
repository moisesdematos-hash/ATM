import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  findCategoryBySlug,
  getCategoriesByGroup,
  VEHICLE_CATALOG,
} from "@/modules/vehicles/catalog";
import { vehicleRegistrationSchema } from "@/modules/vehicles/schemas";
import { customerProfileSchema } from "@/modules/customers/schemas";
import {
  getRequiredDocumentsForType,
  transporterProfileSchema,
} from "@/modules/transporters/schemas";

describe("Fase 2 — Catálogo Dinâmico de Veículos e Equipamentos", () => {
  it("contém as 18 categorias obrigatórias nos 4 grupos", () => {
    expect(VEHICLE_CATALOG.length).toBe(18);
    expect(getCategoriesByGroup("container_transport").length).toBe(3);
    expect(getCategoriesByGroup("lifting_equipment").length).toBe(5);
    expect(getCategoriesByGroup("specialized_transport").length).toBe(5);
    expect(getCategoriesByGroup("commercial_transport").length).toBe(5);

    expect(findCategoryBySlug("sidelifter")?.name).toBe("SIDELIFTER");
    expect(findCategoryBySlug("munck-dual-arm")?.name).toBe("MUNCK com dois braços");
    expect(findCategoryBySlug("marlift")?.name).toBe("MARLIFT");
    expect(findCategoryBySlug("lowbed")?.name).toBe("LOWBED");
  });

  it("valida matrícula angolana e capacidade técnica no registo", () => {
    const ok = vehicleRegistrationSchema.safeParse({
      categorySlug: "munck",
      plateNumber: "ld-45-89-ab",
      brand: "Volvo",
      model: "FMX",
      manufactureYear: 2021,
      maxWeightKg: 12000,
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.plateNumber).toBe("LD-45-89-AB");
    }

    const badPlate = vehicleRegistrationSchema.safeParse({
      categorySlug: "munck",
      plateNumber: "INVALID",
      brand: "Volvo",
      model: "FMX",
      manufactureYear: 2021,
      maxWeightKg: 12000,
    });
    expect(badPlate.success).toBe(false);
  });
});

describe("Fase 2 — Cadastro de Clientes e Transportadores", () => {
  it("exige NIF e nome da empresa para cliente empresarial", () => {
    const businessMissingNif = customerProfileSchema.safeParse({
      customerType: "business",
      fullName: "Ana Manuel",
      phone: "+244 923123456",
      companyName: "Distribuidora Viana Lda",
    });
    expect(businessMissingNif.success).toBe(false);

    const businessOk = customerProfileSchema.safeParse({
      customerType: "business",
      fullName: "Ana Manuel",
      phone: "+244923123456",
      companyName: "Distribuidora Viana Lda",
      nif: "5417123456",
      province: "Luanda",
      municipality: "Viana",
    });
    expect(businessOk.success).toBe(true);
  });

  it("adapta a checklist documental ao tipo de transportador", () => {
    const independentCodes = getRequiredDocumentsForType("independent").map((d) => d.code);
    const companyCodes = getRequiredDocumentsForType("company").map((d) => d.code);

    expect(independentCodes).toContain("driving_license");
    expect(independentCodes).not.toContain("commercial_license");
    expect(companyCodes).toContain("commercial_license");
  });

  it("exige nome da empresa para transportador do tipo company", () => {
    const bad = transporterProfileSchema.safeParse({
      transporterType: "company",
      fullName: "Carlos Silva",
      phone: "923123456",
    });
    expect(bad.success).toBe(false);
  });
});

describe("Fase 2 — Migração SQL 0002", () => {
  it("inclui todos os 18 slugs do catálogo e políticas RLS", () => {
    const sqlPath = path.resolve(
      process.cwd(),
      "supabase/migrations/0002_catalog_and_rls.sql"
    );
    const sql = fs.readFileSync(sqlPath, "utf8");

    for (const cat of VEHICLE_CATALOG) {
      expect(sql, `Slug em falta no SQL: ${cat.slug}`).toContain(`'${cat.slug}'`);
    }
    expect(sql).toContain("customers_own_or_admin");
    expect(sql).toContain("transporters_select_own_or_admin");
    expect(sql).toContain("vehicles_write_own_or_admin");
  });
});
