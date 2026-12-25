import { describe, expect, it } from "vitest";
import {
  createBookingMessage,
  detectOffPlatformSignal,
  DRIVER_QUICK_REPLIES,
  isChatOpenForBooking,
} from "@/modules/messaging/engine";
import {
  buildPhoneCallHref,
  buildWhatsAppHref,
  maskPhoneForDisplay,
  normalizeAngolaPhone,
} from "@/modules/messaging/contacts";

describe("Central de Comunicação por Pedido (Messaging)", () => {
  it("mantém chat aberto apenas durante a viagem e até 24h após fecho", () => {
    expect(isChatOpenForBooking("confirmed")).toBe(true);
    expect(isChatOpenForBooking("in_transit")).toBe(true);
    expect(isChatOpenForBooking("finalized", 12)).toBe(true);
    expect(isChatOpenForBooking("finalized", 36)).toBe(false);
    expect(isChatOpenForBooking("draft")).toBe(false);
  });

  it("cria mensagens com clientMessageId idempotente e respostas rápidas", () => {
    expect(DRIVER_QUICK_REPLIES.length).toBeGreaterThanOrEqual(4);
    const msg = createBookingMessage({
      bookingCode: "CAO-2026-0420",
      senderRole: "transporter",
      senderName: "Transportes Viana Express",
      type: "quick_reply",
      body: DRIVER_QUICK_REPLIES[0],
      clientMessageId: "offline-evt-01",
    });

    expect(msg.clientMessageId).toBe("offline-evt-01");
    expect(msg.isFlaggedForReview).toBe(false);
  });

  it("sinaliza tentativas de pagamento por fora apenas para revisão humana", () => {
    const flagged = detectOffPlatformSignal("Podemos combinar e paga por fora sem recibo");
    expect(flagged.flagged).toBe(true);

    const normal = detectOffPlatformSignal("Chego a Talatona em 15 minutos.");
    expect(normal.flagged).toBe(false);
  });

  it("gera links seguros de Telefone e WhatsApp para números de Angola (+244)", () => {
    expect(normalizeAngolaPhone("923 456 789")).toBe("244923456789");
    expect(normalizeAngolaPhone("+244 923 456 789")).toBe("244923456789");
    expect(() => normalizeAngolaPhone("12345")).toThrow();

    expect(buildPhoneCallHref("923456789")).toBe("tel:+244923456789");
    const wa = buildWhatsAppHref({
      rawPhone: "923456789",
      bookingCode: "CAO-2026-0420",
      senderLabel: "Cliente",
    });
    expect(wa).toContain("https://wa.me/244923456789?text=");
    expect(wa).toContain("CAO-2026-0420");
    expect(maskPhoneForDisplay("923456789")).toBe("+244 923 ••• 789");
  });
});
