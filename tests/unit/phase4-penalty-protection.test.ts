import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  evaluatePenaltyProtection,
  submitPenaltyAppeal,
} from "@/modules/penalty-protection/engine";

describe("Fase 4 — Penalty Protection Engine", () => {
  it("recusa de pedido fora da área declarada não penaliza", () => {
    const decision = evaluatePenaltyProtection({
      transporterId: "t-1",
      bookingId: "b-1",
      eventType: "refusal",
      reasonCode: "out_of_service_area",
      offerWasCompatible: false,
      isVoluntaryExtensionOffer: false,
    });

    expect(decision.status).toBe("protected_exempt");
    expect(decision.penaltyPoints).toBe(0);
    expect(decision.affectsRating).toBe(false);
    expect(decision.auditEntry.decisionStatus).toBe("protected_exempt");
  });

  it("ausência de resposta a oferta incompatível ou extensão voluntária não penaliza", () => {
    const incompat = evaluatePenaltyProtection({
      transporterId: "t-1",
      bookingId: "b-2",
      eventType: "no_response",
      offerWasCompatible: false,
      isVoluntaryExtensionOffer: false,
    });
    expect(incompat.status).toBe("protected_exempt");
    expect(incompat.penaltyPoints).toBe(0);

    const voluntary = evaluatePenaltyProtection({
      transporterId: "t-1",
      bookingId: "b-3",
      eventType: "no_response",
      offerWasCompatible: true,
      isVoluntaryExtensionOffer: true,
    });
    expect(voluntary.status).toBe("protected_exempt");
    expect(voluntary.penaltyPoints).toBe(0);
  });

  it("falha técnica ou risco de segurança isenta de penalização", () => {
    const tech = evaluatePenaltyProtection({
      transporterId: "t-1",
      bookingId: "b-4",
      eventType: "refusal",
      reasonCode: "technical_failure",
      offerWasCompatible: true,
      isVoluntaryExtensionOffer: false,
    });
    expect(tech.status).toBe("protected_exempt");
    expect(tech.classification).toBe("technical_or_safety");
  });

  it("recusa injustificada em oferta compatível segue para revisão auditada (sem aplicação cega)", () => {
    const decision = evaluatePenaltyProtection({
      transporterId: "t-1",
      bookingId: "b-5",
      eventType: "refusal",
      reasonCode: "unjustified_refusal",
      offerWasCompatible: true,
      isVoluntaryExtensionOffer: false,
    });

    expect(decision.status).toBe("pending_review");
    expect(decision.affectsRating).toBe(false);
    expect(decision.canAppeal).toBe(true);
    expect(decision.auditEntry.module).toBe("penalty-protection");
  });

  it("penalização contestada gera processo de revisão auditável", () => {
    const appeal = submitPenaltyAppeal({
      penaltyId: "pen-1",
      transporterId: "t-1",
      justification: "A estrada principal em Viana estava interditada por obras.",
    });

    expect(appeal.status).toBe("under_review");
    expect(appeal.auditEntry.action).toBe("appeal_submitted");
    expect(appeal.auditEntry.decisionStatus).toBe("appealed");

    expect(() =>
      submitPenaltyAppeal({
        penaltyId: "pen-1",
        transporterId: "t-1",
        justification: "curto",
      })
    ).toThrow();
  });

  it("migração SQL 0004 contém constraint de explicação e políticas RLS", () => {
    const sqlPath = path.resolve(
      process.cwd(),
      "supabase/migrations/0004_penalty_protection_rls.sql"
    );
    const sql = fs.readFileSync(sqlPath, "utf8");
    expect(sql).toContain("chk_penalties_explanation_not_empty");
    expect(sql).toContain("penalties_select_own_or_admin");
    expect(sql).toContain("penalty_appeals_insert_own");
  });
});
