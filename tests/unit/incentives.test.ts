import { describe, expect, it } from "vitest";
import {
  evaluateIncentiveEligibility,
  INITIAL_INCENTIVE_CAMPAIGNS,
} from "@/modules/incentives/engine";

const STREAK = INITIAL_INCENTIVE_CAMPAIGNS.find((c) => c.code === "weekly_streak_10")!;

describe("Motor de Incentivos Bilateral (Anti-Fraude)", () => {
  it("bloqueia bónus sem viagem finalizada, sem POD ou sem pagamento reconciliado", () => {
    expect(
      evaluateIncentiveEligibility({
        campaign: STREAK,
        bookingStatus: "in_transit",
        hasValidPod: true,
        isPaymentReconciled: true,
        completedCount: 10,
      }).eligible
    ).toBe(false);

    expect(
      evaluateIncentiveEligibility({
        campaign: STREAK,
        bookingStatus: "finalized",
        hasValidPod: false,
        isPaymentReconciled: true,
        completedCount: 10,
      }).eligible
    ).toBe(false);

    expect(
      evaluateIncentiveEligibility({
        campaign: STREAK,
        bookingStatus: "finalized",
        hasValidPod: true,
        isPaymentReconciled: false,
        completedCount: 10,
      }).eligible
    ).toBe(false);
  });

  it("aprova bónus quando todas as condições e orçamento estão cumpridos", () => {
    const res = evaluateIncentiveEligibility({
      campaign: STREAK,
      bookingStatus: "finalized",
      hasValidPod: true,
      isPaymentReconciled: true,
      completedCount: 10,
    });
    expect(res.eligible).toBe(true);
    expect(res.awardAmountAoa).toBe(15000);
  });

  it("bloqueia concessão quando o tecto orçamental da campanha esgotou", () => {
    const res = evaluateIncentiveEligibility({
      campaign: { ...STREAK, spentAoa: STREAK.maxBudgetAoa },
      bookingStatus: "finalized",
      hasValidPod: true,
      isPaymentReconciled: true,
      completedCount: 10,
    });
    expect(res.eligible).toBe(false);
    expect(res.reason).toContain("orçamental");
  });
});
