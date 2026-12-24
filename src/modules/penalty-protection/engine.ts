import { z } from "zod";
import type { RouteCompatibilityResult } from "@/modules/service-areas/schemas";

export const REJECTION_CATEGORIES = [
  "out_of_service_area",
  "incompatible_corridor",
  "vehicle_incompatible",
  "capacity_exceeded",
  "unavailable_schedule",
  "technical_failure",
  "safety_concern",
  "other_justified",
  "unjustified_refusal",
] as const;

export type RejectionCategory = (typeof REJECTION_CATEGORIES)[number];

export const REJECTION_CATEGORY_LABELS: Record<RejectionCategory, string> = {
  out_of_service_area: "Fora da área de serviço",
  incompatible_corridor: "Corredor não autorizado",
  vehicle_incompatible: "Veículo incompatível",
  capacity_exceeded: "Capacidade excedida",
  unavailable_schedule: "Fora do horário declarado",
  technical_failure: "Falha técnica / avaria",
  safety_concern: "Risco de segurança",
  other_justified: "Outro motivo justificado",
  unjustified_refusal: "Recusa injustificada",
};

const EXEMPT_CATEGORIES = new Set<RejectionCategory>([
  "out_of_service_area",
  "incompatible_corridor",
  "vehicle_incompatible",
  "capacity_exceeded",
  "unavailable_schedule",
  "technical_failure",
  "safety_concern",
  "other_justified",
]);

export type PenaltyDecisionStatus =
  | "protected_exempt"
  | "pending_review"
  | "applied"
  | "appealed"
  | "overturned"
  | "cancelled";

export const penaltyEvaluationInputSchema = z.object({
  transporterId: z.string().min(1),
  bookingId: z.string().min(1),
  assignmentId: z.string().optional(),
  eventType: z.enum(["refusal", "no_response"]),
  reasonCode: z.enum(REJECTION_CATEGORIES).optional(),
  offerWasCompatible: z.boolean(),
  geofencingReasonCode: z.string().optional(),
  isVoluntaryExtensionOffer: z.boolean().default(false),
  notes: z.string().optional(),
});

export type PenaltyEvaluationInput = z.infer<typeof penaltyEvaluationInputSchema>;

export interface PenaltyAuditEntry {
  module: "penalty-protection";
  action: "evaluate_offer_event" | "appeal_submitted";
  entityId: string;
  transporterId: string;
  decisionStatus: PenaltyDecisionStatus;
  reason: string;
  timestamp: string;
}

export interface PenaltyDecision {
  status: PenaltyDecisionStatus;
  penaltyPoints: number;
  affectsRating: boolean;
  classification: "justified_exemption" | "incompatible_offer" | "technical_or_safety" | "requires_admin_review";
  decisionExplanation: string;
  canAppeal: boolean;
  contextSnapshot: Record<string, unknown>;
  auditEntry: PenaltyAuditEntry;
}

export interface PenaltyAppealRecord {
  id: string;
  penaltyId: string;
  transporterId: string;
  justification: string;
  status: "under_review";
  createdAt: string;
  auditEntry: PenaltyAuditEntry;
}

/**
 * Avalia deterministicamente se um evento de recusa ou não-resposta pode
 * gerar revisão de penalização. Regras obrigatórias:
 * - Oferta incompatível geograficamente ou extensão voluntária: NUNCA penaliza.
 * - Motivos justificados (técnico, segurança, capacidade, horário): NUNCA penaliza.
 * - Recusa/não-resposta injustificada dentro das condições aceites: vai para
 *   revisão administrativa (`pending_review`), nunca aplicação cega automática.
 */
export function evaluatePenaltyProtection(
  input: PenaltyEvaluationInput,
  geofenceResult?: Pick<RouteCompatibilityResult, "eligible" | "reasonCode" | "explanation">
): PenaltyDecision {
  const now = new Date().toISOString();
  const isGeofenceIncompatible =
    !input.offerWasCompatible || (geofenceResult ? !geofenceResult.eligible : false);

  const buildResult = (
    status: PenaltyDecisionStatus,
    penaltyPoints: number,
    affectsRating: boolean,
    classification: PenaltyDecision["classification"],
    decisionExplanation: string
  ): PenaltyDecision => ({
    status,
    penaltyPoints,
    affectsRating,
    classification,
    decisionExplanation,
    canAppeal: status === "pending_review" || status === "applied",
    contextSnapshot: {
      bookingId: input.bookingId,
      assignmentId: input.assignmentId ?? null,
      eventType: input.eventType,
      reasonCode: input.reasonCode ?? null,
      offerWasCompatible: input.offerWasCompatible,
      geofencingReasonCode:
        geofenceResult?.reasonCode ?? input.geofencingReasonCode ?? null,
      isVoluntaryExtensionOffer: input.isVoluntaryExtensionOffer,
    },
    auditEntry: {
      module: "penalty-protection",
      action: "evaluate_offer_event",
      entityId: input.bookingId,
      transporterId: input.transporterId,
      decisionStatus: status,
      reason: decisionExplanation,
      timestamp: now,
    },
  });

  // Regra 1: Extensão voluntária recusada ou ignorada nunca penaliza
  if (input.isVoluntaryExtensionOffer) {
    return buildResult(
      "protected_exempt",
      0,
      false,
      "incompatible_offer",
      "Proposta de extensão voluntária fora da área habitual: recusa ou ausência de resposta é sempre isenta de penalização."
    );
  }

  // Regra 2: Oferta incompatível com as áreas declaradas nunca penaliza
  if (isGeofenceIncompatible) {
    const detail = geofenceResult?.explanation
      ? ` (${geofenceResult.explanation})`
      : "";
    return buildResult(
      "protected_exempt",
      0,
      false,
      "incompatible_offer",
      `Oferta incompatível com a cobertura geográfica ou operacional declarada${detail}. Nenhuma penalização aplicada e a classificação não é afectada.`
    );
  }

  // Regra 3: Motivos justificados declarados (falha técnica, segurança, capacidade, etc.)
  if (input.reasonCode && EXEMPT_CATEGORIES.has(input.reasonCode)) {
    const isTechOrSafety =
      input.reasonCode === "technical_failure" ||
      input.reasonCode === "safety_concern";
    return buildResult(
      "protected_exempt",
      0,
      false,
      isTechOrSafety ? "technical_or_safety" : "justified_exemption",
      `Evento isento de penalização por motivo justificado: ${REJECTION_CATEGORY_LABELS[input.reasonCode]}.`
    );
  }

  // Regra 4: Incumprimento potencial dentro das condições aceites -> revisão obrigatória
  const actionLabel =
    input.eventType === "no_response" ? "Ausência de resposta" : "Recusa injustificada";
  return buildResult(
    "pending_review",
    1,
    false, // Só afecta classificação após validação administrativa final
    "requires_admin_review",
    `${actionLabel} a pedido compatível com as áreas, veículo e horários declarados. Encaminhado para verificação administrativa (sem penalização automática cega); contestação permitida.`
  );
}

/**
 * Abre um processo auditável de contestação para uma penalização em revisão/aplicada.
 */
export function submitPenaltyAppeal(params: {
  penaltyId: string;
  transporterId: string;
  justification: string;
}): PenaltyAppealRecord {
  const cleanJustification = params.justification.trim();
  if (cleanJustification.length < 10) {
    throw new Error("A justificação da contestação deve ter pelo menos 10 caracteres.");
  }

  const now = new Date().toISOString();
  const id = `appeal-${Date.now()}`;

  return {
    id,
    penaltyId: params.penaltyId,
    transporterId: params.transporterId,
    justification: cleanJustification,
    status: "under_review",
    createdAt: now,
    auditEntry: {
      module: "penalty-protection",
      action: "appeal_submitted",
      entityId: params.penaltyId,
      transporterId: params.transporterId,
      decisionStatus: "appealed",
      reason: `Contestação submetida pelo transportador: ${cleanJustification}`,
      timestamp: now,
    },
  };
}
