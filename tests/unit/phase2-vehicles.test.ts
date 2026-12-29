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
  it("contém os 19 modelos oficiais nos 4 grupos", () => {
    expect(VEHICLE_CATALOG.length).toBe(19);
    expect(getCategoriesByGroup("commercial_transport").length).toBe(5);
    expect(getCategoriesByGroup("container_transport").length).toBe(5);
    expect(getCategoriesByGroup("specialized_transport").length).toBe(5);
    expect(getCategoriesByGroup("lifting_equipment").length).toBe(4);

    expect(findCategoryBySlug("sidelifter")?.name).toBe("Camião Sidelifter");
    expect(findCategoryBySlug("munck")?.name).toBe("Camião Munck (grua articulada)");
    expect(findCategoryBySlug("lowbed")?.name).toBe("Camião Lowbed (prancha rebaixada)");
    expect(findCategoryBySlug("ambulance")?.name).toBe("Ambulância");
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

describe("Fase 2 — Migrações SQL do catálogo", () => {
  it("inclui todos os 19 slugs oficiais na migração 0011 e RLS na 0002", () => {
    const sql0011Path = path.resolve(
      process.cwd(),
      "supabase/migrations/0011_official_19_vehicle_models.sql"
    );
    const sql0011 = fs.readFileSync(sql0011Path, "utf8");

    for (const cat of VEHICLE_CATALOG) {
      expect(sql0011, `Slug em falta no SQL 0011: ${cat.slug}`).toContain(`'${cat.slug}'`);
    }

    const sql0002Path = path.resolve(
      process.cwd(),
      "supabase/migrations/0002_catalog_and_rls.sql"
    );
    const sql0002 = fs.readFileSync(sql0002Path, "utf8");
    expect(sql0002).toContain("customers_own_or_admin");
    expect(sql0002).toContain("transporters_select_own_or_admin");
    expect(sql0002).toContain("vehicles_write_own_or_admin");
  });
});
