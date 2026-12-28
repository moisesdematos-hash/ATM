"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  Bell,
  Bot,
  Check,
  Copy,
  Download,
  LayoutDashboard,
  MapPin,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Send,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from "lucide-react";

interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  provider?: string;
  model?: string;
  createdAt: string;
}

const STORAGE_KEY = "carga-ao-assistant-history-v1";

const WELCOME_MESSAGE: AssistantMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Olá! Sou o Assistente CargaAO. Conheço as 18 categorias de veículos, tarifas em AOA, regras de áreas de serviço, protecção contra penalizações, entregas multidestino e incentivos em Luanda. Como posso ajudar?",
  provider: "sistema",
  createdAt: new Date().toISOString(),
};

function getQuickPromptsForPath(pathname: string): string[] {
  if (pathname.startsWith("/transportador")) {
    return [
      "Posso ser penalizado por recusar fora da minha área?",
      "Como funcionam os incentivos e o código de indicação?",
      "O que é extensão voluntária de área?",
    ];
  }
  if (pathname.startsWith("/empresa")) {
    return [
      "Qual o melhor plano de subscrição para a minha empresa?",
      "Como funcionam os centros de custo e cashback B2B?",
    ];
  }
  if (pathname.startsWith("/admin")) {
    return [
      "Que regras determinísticas não podem ser alteradas pela IA?",
      "Como resolver administrativamente uma paragem bloqueada?",
    ];
  }
  return [
    "Que veículo recomendas para 2 contentores de 20 pés?",
    "Como é calculado o preço com engarrafamento e demanda?",
    "Como gero recibo PDF ou repito a última entrega?",
  ];
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

const INTERNAL_ROUTE_SET = new Set([
  "/cliente",
  "/transportador",
  "/empresa",
  "/admin",
  "/login",
  "/registo",
]);

function renderMessageWithLinks(content: string): React.ReactNode {
  const tokenRegex =
    /(\[[^\]]+\]\((?:https?:\/\/[^\s)]+|\/(?:cliente|transportador|empresa|admin|login|registo)(?:[/?][^\s)]*)?)\)|https?:\/\/[^\s<>()]+|(?<!\w)\/(?:cliente|transportador|empresa|admin|login|registo)(?!\w))/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(content.slice(lastIndex, match.index));
    }

    const token = match[0];
    const mdMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);

    if (mdMatch) {
      const label = mdMatch[1] ?? token;
      const href = mdMatch[2] ?? "/";
      if (href.startsWith("http://") || href.startsWith("https://")) {
        nodes.push(
          <a
            key={`${match.index}-${href}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-orange-600 underline underline-offset-2 hover:text-orange-500 dark:text-orange-400"
          >
            {label}
          </a>
        );
      } else {
        nodes.push(
          <Link
            key={`${match.index}-${href}`}
            href={href}
            className="font-semibold text-orange-600 underline underline-offset-2 hover:text-orange-500 dark:text-orange-400"
          >
            {label}
          </Link>
        );
      }
    } else if (token.startsWith("http://") || token.startsWith("https://")) {
      const cleanUrl = token.replace(/[.,;:!?)]+$/, "");
      const trailing = token.slice(cleanUrl.length);
      nodes.push(
        <a
          key={`${match.index}-${cleanUrl}`}
          href={cleanUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-orange-600 underline underline-offset-2 hover:text-orange-500 dark:text-orange-400"
        >
          {cleanUrl}
        </a>
      );
      if (trailing) nodes.push(trailing);
    } else if (INTERNAL_ROUTE_SET.has(token)) {
      nodes.push(
        <Link
          key={`${match.index}-${token}`}
          href={token}
          className="inline-flex items-center rounded bg-orange-600/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-orange-700 underline decoration-orange-500/50 underline-offset-2 transition hover:bg-orange-600/25 dark:text-orange-300"
        >
          {token}
        </Link>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < content.length) {
    nodes.push(content.slice(lastIndex));
  }

  return nodes;
}

export function PlatformAssistantWidget() {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([WELCOME_MESSAGE]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [idleRoll, setIdleRoll] = useState(false);
  const [pushStatus, setPushStatus] = useState<"idle" | "granted" | "denied">("idle");
  const listRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Após 5 segundos fechado, o botão salta IMEDIATAMENTE (pirueta 360° + aterragem)
  useEffect(() => {
    if (open) {
      setIdleRoll(false);
      return;
    }
    const timer = setTimeout(() => {
      setIdleRoll(true);
    }, 5_000);
    return () => clearTimeout(timer);
  }, [open]);

  // Carregar memória persistida
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AssistantMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
        }
      }
    } catch {
      // Mantém boas-vindas
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persistir automaticamente a memória
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // Ignora quota
    }
  }, [messages, hydrated]);

  // Auto-scroll
  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  // Atalho Escape para fechar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function sendPrompt(text: string) {
    const clean = text.trim();
    if (!clean || loading) return;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: clean,
      createdAt: new Date().toISOString(),
    };

    const historyPayload = messages
      .filter((m) => m.id !== "welcome")
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setDraft("");
    setLoading(true);

    try {
      const res = await fetch("/api/v1/ai/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: clean,
          context: pathname.startsWith("/admin") ? "appeal_summary" : "order_assistant",
          currentPath: pathname,
          history: historyPayload,
        }),
      });
      const data = (await res.json()) as {
        content?: string;
        providerUsed?: string;
        model?: string;
        error?: string;
      };

      const reply: AssistantMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content:
          data.content ??
          data.error ??
          "Não foi possível obter resposta neste momento.",
        provider: data.providerUsed,
        model: data.model,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, reply]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: "Sem ligação ao servidor. Verifique a internet e tente novamente.",
          provider: "local_fallback",
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleCopy(msg: AssistantMessage) {
    navigator.clipboard?.writeText(msg.content).catch(() => {});
    setCopiedId(msg.id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  function handleDeleteOne(id: string) {
    setMessages((prev) => {
      const next = prev.filter((m) => m.id !== id);
      return next.length > 0 ? next : [WELCOME_MESSAGE];
    });
  }

  function handleClearAll() {
    setMessages([{ ...WELCOME_MESSAGE, createdAt: new Date().toISOString() }]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  function handleExportTxt() {
    const content = messages
      .map(
        (m) =>
          `[${m.role === "user" ? "Utilizador" : `CargaAO (${m.provider ?? "ia"})`}]\n${m.content}\n`
      )
      .join("\n---\n\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `conversa-carga-ao-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function toggleVoiceInput() {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = "pt-PT";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript;
      if (transcript) setDraft((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  async function enablePushNotifications() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setMessages((prev) => [
        ...prev,
        {
          id: `push-${Date.now()}`,
          role: "assistant",
          content:
            "Este browser não suporta Notificações Push nativas. Os alertas continuam visíveis dentro do CargaAO.",
          provider: "sistema",
          createdAt: new Date().toISOString(),
        },
      ]);
      return;
    }

    const permission = await Notification.requestPermission();
    setPushStatus(permission === "granted" ? "granted" : "denied");

    if (permission === "granted") {
      new Notification("CargaAO — Alertas Activados", {
        body: "Receberá avisos de status de viagem, incidentes e oportunidades de incentivo em Luanda.",
        icon: "/icons/icon-192.png",
      });
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `push-${Date.now()}`,
        role: "assistant",
        content:
          permission === "granted"
            ? "Notificações Push activadas! Enviámos um alerta de teste para confirmar."
            : "Permissão de Notificações Push recusada no browser. Pode activar nas definições do site quando quiser.",
        provider: "sistema",
        createdAt: new Date().toISOString(),
      },
    ]);
  }

  const quickPrompts = getQuickPromptsForPath(pathname);

  return (
    <>
      {/* Botão flutuante */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir Assistente CargaAO"
          className={`fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-orange-600 px-4 py-3 text-xs font-semibold text-white shadow-xl shadow-orange-600/30 transition hover:bg-orange-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
            idleRoll ? "animate-assistant-acrobatic" : ""
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span className="hidden sm:inline">Assistente CargaAO</span>
        </button>
      )}

      {/* Janela do assistente */}
      {open && (
        <section
          role="dialog"
          aria-label="Assistente Inteligente CargaAO"
          className={`fixed z-50 flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${
            expanded
              ? "inset-2 max-h-[calc(100dvh-1rem)] sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[640px] sm:w-[560px]"
              : "inset-x-2 bottom-2 top-16 max-h-[calc(100dvh-4.5rem)] sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[540px] sm:w-[400px]"
          }`}
        >
          {/* Cabeçalho com superpoderes */}
          <header className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-600 text-white">
                <Bot className="h-4 w-4" />
              </div>
              <div className="leading-tight">
                <p className="font-display text-xs font-bold">Assistente CargaAO</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Groq · Gemini · Memória activa
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleExportTxt}
                title="Exportar conversa (.txt)"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                title="Limpar toda a conversa"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-red-100 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/60 dark:hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                title={expanded ? "Modo compacto" : "Expandir"}
                className="hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white sm:inline-flex"
              >
                {expanded ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Fechar (Esc)"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Atalhos rápidos de navegação */}
          <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 px-3 py-1.5 text-[10px] font-semibold dark:border-slate-800">
            {[
              { href: "/cliente", label: "Cliente" },
              { href: "/transportador", label: "Transportador" },
              { href: "/empresa", label: "Empresa" },
              { href: "/admin", label: "Admin" },
              { href: "/login", label: "Login" },
            ].map((nav) => (
              <Link
                key={nav.href}
                href={nav.href}
                className="shrink-0 rounded-full border border-slate-200 px-2.5 py-0.5 text-slate-600 hover:border-orange-500/50 hover:text-orange-600 dark:border-slate-700 dark:text-slate-300"
              >
                {nav.label}
              </Link>
            ))}
          </div>

          {/* Barra dos 5 superpoderes */}
          <div className="grid grid-cols-5 gap-1 border-b border-slate-100 bg-slate-50/70 px-2.5 py-1.5 text-[10px] font-semibold dark:border-slate-800 dark:bg-slate-950/60">
            <button
              type="button"
              onClick={() =>
                sendPrompt(
                  "Dá-me o resumo executivo da consola administrativa (pedidos activos, frotas e finanças em AOA) e indica o link /admin."
                )
              }
              className="inline-flex flex-col items-center gap-0.5 rounded-lg py-1 text-slate-600 hover:bg-orange-600/10 hover:text-orange-600 dark:text-slate-300"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Admin
            </button>
            <button
              type="button"
              onClick={() =>
                sendPrompt(
                  "Mostra a visão de GPS em tempo real da frota em Luanda, coordenadas, estado de cada veículo e se há algum desvio."
                )
              }
              className="inline-flex flex-col items-center gap-0.5 rounded-lg py-1 text-slate-600 hover:bg-orange-600/10 hover:text-orange-600 dark:text-slate-300"
            >
              <MapPin className="h-3.5 w-3.5" />
              GPS
            </button>
            <button
              type="button"
              onClick={() =>
                sendPrompt(
                  "Faz a análise preditiva para agora em Luanda: procura, risco de atrasos, gargalos e sugestões de ajuste de rota."
                )
              }
              className="inline-flex flex-col items-center gap-0.5 rounded-lg py-1 text-slate-600 hover:bg-orange-600/10 hover:text-orange-600 dark:text-slate-300"
            >
              <Activity className="h-3.5 w-3.5" />
              Prever
            </button>
            <button
              type="button"
              onClick={() =>
                sendPrompt(
                  "Apresenta o estado financeiro, liquidação e reconciliação exacta (bruto = comissão + líquido) em AOA."
                )
              }
              className="inline-flex flex-col items-center gap-0.5 rounded-lg py-1 text-slate-600 hover:bg-orange-600/10 hover:text-orange-600 dark:text-slate-300"
            >
              <Wallet className="h-3.5 w-3.5" />
              Pagar
            </button>
            <button
              type="button"
              onClick={enablePushNotifications}
              className={`inline-flex flex-col items-center gap-0.5 rounded-lg py-1 transition ${
                pushStatus === "granted"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-slate-600 hover:bg-orange-600/10 hover:text-orange-600 dark:text-slate-300"
              }`}
            >
              <Bell className="h-3.5 w-3.5" />
              {pushStatus === "granted" ? "Activo" : "Push"}
            </button>
          </div>

          {/* Lista de mensagens */}
          <div
            ref={listRef}
            className="flex-1 space-y-2.5 overflow-y-auto p-3 text-xs"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`group rounded-xl border p-3 ${
                  msg.role === "user"
                    ? "ml-8 border-orange-500/30 bg-orange-600/10"
                    : "mr-4 border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                  <span className="font-semibold">
                    {msg.role === "user" ? "Você" : "CargaAO IA"}
                    {msg.provider && msg.role === "assistant" && (
                      <span className="ml-1.5 font-mono opacity-75">
                        [{msg.provider}]
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-1 opacity-80 sm:opacity-0 sm:transition sm:group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => handleCopy(msg)}
                      title="Copiar mensagem"
                      className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-800"
                    >
                      {copiedId === msg.id ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteOne(msg.id)}
                      title="Apagar mensagem"
                      className="rounded p-1 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-950/60"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <p className="whitespace-pre-wrap leading-relaxed">
                  {renderMessageWithLinks(msg.content)}
                </p>
              </div>
            ))}

            {loading && (
              <div className="mr-12 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-950">
                A pensar com conhecimento da plataforma…
              </div>
            )}
          </div>

          {/* Sugestões rápidas contextuais */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 px-3 py-2 dark:border-slate-800">
            {quickPrompts.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => sendPrompt(qp)}
                className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-medium text-slate-700 hover:border-orange-500/50 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Campo de envio + Voz */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(draft);
            }}
            className="flex items-center gap-1.5 border-t border-slate-200 p-2.5 dark:border-slate-800"
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              title="Ditar por voz (quando suportado)"
              className={`rounded-lg border p-2 transition ${
                listening
                  ? "border-red-500 bg-red-500/10 text-red-500"
                  : "border-slate-300 text-slate-500 hover:text-orange-600 dark:border-slate-700"
              }`}
            >
              {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            </button>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Pergunte sobre veículos, preços, zonas..."
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-base focus:border-orange-500 focus:outline-none dark:border-slate-700 sm:text-xs"
            />
            <button
              type="submit"
              disabled={loading || !draft.trim()}
              className="inline-flex items-center justify-center rounded-lg bg-orange-600 p-2 text-white transition hover:bg-orange-500 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
