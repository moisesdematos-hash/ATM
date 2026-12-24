import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  assertPaymentMatchesLockedPrice,
  calculateHybridCommission,
} from "@/modules/payments/engine";
import { SUBSCRIPTION_PLANS } from "@/modules/subscriptions/plans";

describe("Fase 9 — Pagamentos, Comissões Híbridas e Subscrições", () => {
  it("calcula comissão híbrida com reconciliação exacta (bruto = comissão + líquido)", () => {
    const free = calculateHybridCommission({
      grossAmountAoa: 100000,
      subscriptionPlanCode: "free",
    });
    expect(free.commissionRate).toBe(0.12);
    expect(free.commissionAmountAoa).toBe(12000);
    expect(free.netTransporterAmountAoa).toBe(88000);

    const pro = calculateHybridCommission({
      grossAmountAoa: 155555,
      subscriptionPlanCode: "transporter_pro",
    });
    expect(pro.commissionAmountAoa + pro.netTransporterAmountAoa).toBe(pro.grossAmountAoa);
  });

  it("impede divergência entre pagamento e preço confirmado/bloqueado", () => {
    expect(
      assertPaymentMatchesLockedPrice({
        lockedPriceAoa: 106000,
        paymentAmountAoa: 106000,
      }).valid
    ).toBe(true);

    const mismatch = assertPaymentMatchesLockedPrice({
      lockedPriceAoa: 106000,
      paymentAmountAoa: 110000,
    });
    expect(mismatch.valid).toBe(false);
    expect(mismatch.differenceAoa).toBe(4000);
  });

  it("disponibiliza 4 planos de subscrição em AOA e RLS financeira", () => {
    expect(SUBSCRIPTION_PLANS.length).toBe(4);
    const sqlPath = path.resolve(
      process.cwd(),
      "supabase/migrations/0007_payments_subscriptions_rls.sql"
    );
    const sql = fs.readFileSync(sqlPath, "utf8");
    expect(sql).toContain("payments_participants_or_admin");
    expect(sql).toContain("commissions_transporter_or_admin");
  });
});
