import { describe, expect, it } from "vitest";
import {
  buildLiveOperationsSnapshot,
  formatSnapshotForPrompt,
} from "@/modules/ai-gateway/tools";

describe("AI Operations Snapshot (Admin, GPS, Preditivo, Financeiro)", () => {
  it("gera snapshot completo com reconciliação financeira exacta", () => {
    const snap = buildLiveOperationsSnapshot();

    expect(snap.orders.length).toBeGreaterThan(0);
    expect(snap.fleetGps.length).toBeGreaterThan(0);
    expect(snap.predictiveAlerts.length).toBe(4);
    expect(snap.financeSummary.currency).toBe("AOA");
    expect(snap.financeSummary.isReconciled).toBe(true);
    expect(snap.financeSummary.totalGrossAoa).toBe(
      snap.financeSummary.totalCommissionAoa + snap.financeSummary.totalNetAoa
    );
    expect(snap.activeIncentivesCount).toBeGreaterThan(0);
  });

  it("formata o snapshot para o prompt do Assistente CargaAO", () => {
    const text = formatSnapshotForPrompt(buildLiveOperationsSnapshot());
    expect(text).toContain("GPS em tempo real");
    expect(text).toContain("Análise preditiva");
    expect(text).toContain("Financeiro reconciliado");
    expect(text).toContain("aprovação humana explícita");
  });
});
