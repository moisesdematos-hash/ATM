"use client";

import { useState } from "react";
import {
  AlertTriangle,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
  ShieldAlert,
} from "lucide-react";
import {
  buildPhoneCallHref,
  buildWhatsAppHref,
} from "@/modules/messaging/contacts";
import { queueOfflineAction } from "@/shared/offline/sync-queue";
import {
  CLIENT_QUICK_REPLIES,
  createBookingMessage,
  DRIVER_QUICK_REPLIES,
  type BookingMessage,
  type ChatParticipantRole,
  type MessageType,
} from "@/modules/messaging/engine";
import { formatLuandaDateTime } from "@/shared/config/app";

interface BookingChatPanelProps {
  role: ChatParticipantRole;
  bookingCode?: string;
  title?: string;
  counterpartyPhone?: string;
  isContactUnlocked?: boolean;
}

const INITIAL_MESSAGES: BookingMessage[] = [
  {
    id: "m-1",
    clientMessageId: "seed-1",
    bookingCode: "CAO-2026-0420",
    senderRole: "client",
    senderName: "Distribuidora Viana Lda",
    type: "text",
    body: "Boa tarde. A carga está consolidada na doca 2 do armazém em Viana.",
    createdAt: "2026-12-25T00:05:00Z",
    isFlaggedForReview: false,
  },
  {
    id: "m-2",
    clientMessageId: "seed-2",
    bookingCode: "CAO-2026-0420",
    senderRole: "transporter",
    senderName: "Transportes Viana Express",
    type: "quick_reply",
    body: "A caminho da recolha.",
    createdAt: "2026-12-25T00:08:00Z",
    isFlaggedForReview: false,
  },
];

const ROLE_DISPLAY: Record<ChatParticipantRole, { name: string; badge: string }> = {
  client: { name: "Distribuidora Viana Lda", badge: "Cliente" },
  transporter: { name: "Transportes Viana Express", badge: "Motorista" },
  admin: { name: "Equipa Operacional Admin", badge: "Mediação Admin" },
};

export function BookingChatPanel({
  role,
  bookingCode = "CAO-2026-0420",
  title = "Comunicação do Pedido (Cliente ↔ Motorista ↔ Admin)",
  counterpartyPhone = "+244 923 456 789",
  isContactUnlocked = true,
}: BookingChatPanelProps) {
  const [messages, setMessages] = useState<BookingMessage[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState("");
  const [escalated, setEscalated] = useState(false);

  const phoneHref = buildPhoneCallHref(counterpartyPhone);
  const whatsappHref = buildWhatsAppHref({
    rawPhone: counterpartyPhone,
    bookingCode,
    senderLabel: ROLE_DISPLAY[role].badge,
  });

  const quickReplies =
    role === "transporter"
      ? DRIVER_QUICK_REPLIES
      : role === "client"
        ? CLIENT_QUICK_REPLIES
        : [];

  function pushMessage(body: string, type: MessageType) {
    const sender = ROLE_DISPLAY[role];
    const msg = createBookingMessage({
      bookingCode,
      senderRole: role,
      senderName: sender.name,
      type,
      body,
    });
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      queueOfflineAction({
        clientEventId: msg.clientMessageId,
        type: type === "incident" ? "incident" : "message",
        label: `${bookingCode} (${type})`,
        payload: { body: msg.body, senderRole: msg.senderRole },
      });
    }
    setMessages((prev) => [...prev, msg]);
  }

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    pushMessage(draft, role === "admin" ? "admin_mediation" : "text");
    setDraft("");
  }

  function handleEscalate() {
    setEscalated(true);
    pushMessage(
      "Conversa escalada para mediação administrativa com acesso ao histórico, GPS e PODs.",
      "system"
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 font-display text-base font-semibold">
            <MessageSquare className="h-4 w-4 text-orange-600" />
            {title}
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Pedido <code className="font-mono">{bookingCode}</code> • Histórico
            auditável • Contacto pessoal protegido fora da viagem.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isContactUnlocked && (
            <>
              <a
                href={phoneHref}
                onClick={() =>
                  pushMessage(
                    "Tentativa de chamada telefónica directa iniciada pelo canal do pedido.",
                    "system"
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1.5 text-[11px] font-semibold text-sky-800 transition hover:bg-sky-100 dark:border-sky-600/50 dark:bg-sky-950/40 dark:text-sky-300 dark:hover:bg-sky-900/50"
              >
                <Phone className="h-3.5 w-3.5" />
                Ligar
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  pushMessage(
                    "Contacto via WhatsApp aberto com referência automática do pedido.",
                    "system"
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/60 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-600/50 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            </>
          )}
          {escalated && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
              <ShieldAlert className="h-3.5 w-3.5" />
              Em mediação
            </span>
          )}
          {role !== "admin" && !escalated && (
            <button
              type="button"
              onClick={handleEscalate}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-50 dark:border-amber-600/60 dark:text-amber-300 dark:hover:bg-amber-950/40"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Chamar Admin
            </button>
          )}
        </div>
      </div>

      {/* Respostas rápidas */}
      {quickReplies.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {quickReplies.map((reply) => (
            <button
              key={reply}
              type="button"
              onClick={() => pushMessage(reply, "quick_reply")}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-700 transition hover:border-orange-500/50 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
            >
              {reply}
            </button>
          ))}
          {role === "transporter" && (
            <button
              type="button"
              onClick={() =>
                pushMessage(
                  "Incidente registado na estrada — GPS e horário anexados para a equipa Admin.",
                  "incident"
                )
              }
              className="rounded-full border border-red-300 bg-red-50 px-3 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
            >
              Reportar incidente
            </button>
          )}
        </div>
      )}

      {/* Mensagens */}
      <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
        {messages.map((msg) => {
          const isMine = msg.senderRole === role;
          const isSystem = msg.type === "system";
          const isIncident = msg.type === "incident";
          return (
            <div
              key={msg.id}
              className={`rounded-xl border p-3 text-xs ${
                isSystem
                  ? "border-amber-300/70 bg-amber-50 text-amber-900 dark:border-amber-600/40 dark:bg-amber-950/40 dark:text-amber-200"
                  : isIncident
                    ? "border-red-300/70 bg-red-50 text-red-900 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-200"
                    : isMine
                      ? "ml-6 border-orange-500/30 bg-orange-600/10 text-slate-900 dark:text-slate-100"
                      : "mr-6 border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                <span className="font-semibold">
                  {msg.senderName} ({ROLE_DISPLAY[msg.senderRole].badge})
                </span>
                <span>{formatLuandaDateTime(msg.createdAt)}</span>
              </div>
              <p className="mt-1 leading-relaxed">{msg.body}</p>
              {msg.isFlaggedForReview && (
                <p className="mt-1.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                  ⚠ {msg.flagReason}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Campo de envio */}
      <form onSubmit={handleSend} className="mt-3 flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            role === "admin"
              ? "Escrever mensagem de mediação para cliente e motorista..."
              : "Escreva uma mensagem ligada a este pedido..."
          }
          className="flex-1 rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs focus:border-orange-500 focus:outline-none dark:border-slate-700"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-orange-500"
        >
          <Send className="h-3.5 w-3.5" />
          Enviar
        </button>
      </form>
      {/* Aviso de protecção */}
      <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
        Para sua protecção e prova de entrega, registe acordos importantes,
        incidentes e comprovativos (POD) dentro da plataforma.
      </p>
    </section>
  );
}
