import { z } from "zod";
import type { BookingStatus } from "@/shared/domain/booking-lifecycle";

export type ChatParticipantRole = "client" | "transporter" | "admin";

export type MessageType =
  | "text"
  | "quick_reply"
  | "incident"
  | "system"
  | "admin_mediation";

export interface BookingMessage {
  id: string;
  clientMessageId: string;
  bookingCode: string;
  stopLabel?: string;
  senderRole: ChatParticipantRole;
  senderName: string;
  type: MessageType;
  body: string;
  createdAt: string;
  isFlaggedForReview: boolean;
  flagReason?: string;
}

export const DRIVER_QUICK_REPLIES = [
  "A caminho da recolha.",
  "Cheguei ao local de recolha.",
  "Trânsito intenso no percurso.",
  "A aguardar descarga no destino.",
  "Destinatário ausente — a aguardar orientação.",
] as const;

export const CLIENT_QUICK_REPLIES = [
  "Equipa pronta para receber a carga.",
  "Por favor ligue ao chegar à portaria.",
  "Confirmo a alteração de horário de descarga.",
  "Aguarde no acesso principal.",
] as const;

export const createMessageSchema = z.object({
  bookingCode: z.string().min(3),
  stopLabel: z.string().optional(),
  senderRole: z.enum(["client", "transporter", "admin"]),
  senderName: z.string().min(2),
  type: z
    .enum(["text", "quick_reply", "incident", "system", "admin_mediation"])
    .default("text"),
  body: z.string().trim().min(1, "Escreva uma mensagem.").max(1000),
  clientMessageId: z.string().optional(),
});

const ACTIVE_CHAT_STATUSES = new Set<BookingStatus>([
  "confirmed",
  "en_route_pickup",
  "at_pickup",
  "cargo_picked_up",
  "in_transit",
  "en_route_next_stop",
  "partial_delivery",
  "incident_reported",
  "return_requested",
  "in_resolution",
  "completed",
]);

/**
 * Privacidade: chat operacional activo da confirmação até à janela de 24h pós-entrega.
 */
export function isChatOpenForBooking(
  status: BookingStatus,
  hoursSinceCompletion = 0
): boolean {
  if (status === "finalized" || status === "cancelled") {
    return hoursSinceCompletion <= 24;
  }
  return ACTIVE_CHAT_STATUSES.has(status);
}

/**
 * Detecta possíveis tentativas de pagamento/contacto por fora da plataforma.
 * Apenas sinaliza para revisão humana — nunca bloqueia mensagens legítimas.
 */
export function detectOffPlatformSignal(text: string): {
  flagged: boolean;
  reason?: string;
} {
  const lower = text.toLowerCase();
  if (
    lower.includes("paga por fora") ||
    lower.includes("pagar por fora") ||
    lower.includes("sem recibo") ||
    lower.includes("transferência directa para o meu")
  ) {
    return {
      flagged: true,
      reason: "Possível menção a pagamento fora da plataforma (revisão humana).",
    };
  }
  return { flagged: false };
}

export function createBookingMessage(
  raw: z.input<typeof createMessageSchema>
): BookingMessage {
  const parsed = createMessageSchema.parse(raw);
  const signal = detectOffPlatformSignal(parsed.body);

  return {
    id: `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    clientMessageId: parsed.clientMessageId ?? `cli-${Date.now()}`,
    bookingCode: parsed.bookingCode,
    stopLabel: parsed.stopLabel,
    senderRole: parsed.senderRole,
    senderName: parsed.senderName,
    type: parsed.type,
    body: parsed.body,
    createdAt: new Date().toISOString(),
    isFlaggedForReview: signal.flagged,
    flagReason: signal.reason,
  };
}
