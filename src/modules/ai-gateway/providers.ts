import { z } from "zod";
import type { AIRecommendationMeta } from "@/modules/ai-gateway/engine";
import { VEHICLE_CATALOG } from "@/modules/vehicles/catalog";
import {
  buildLiveOperationsSnapshot,
  formatSnapshotForPrompt,
} from "@/modules/ai-gateway/tools";

export type AIProviderName = "groq" | "gemini" | "openrouter" | "local_fallback";

export interface AIProviderConfig {
  groqApiKey?: string;
  groqModel?: string;
  geminiApiKey?: string;
  geminiModel?: string;
  openrouterApiKey?: string;
  openrouterModel?: string;
  timeoutMs?: number;
}

export const chatHistoryItemSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(2000),
});

export const aiAssistRequestSchema = z.object({
  prompt: z.string().min(2, "Descreva a sua solicitação.").max(2000),
  context: z
    .enum(["order_assistant", "document_triage", "support", "appeal_summary"])
    .default("order_assistant"),
  currentPath: z.string().max(120).optional(),
  history: z.array(chatHistoryItemSchema).max(16).optional(),
});

export type AIAssistRequest = z.infer<typeof aiAssistRequestSchema>;

export interface AIAssistResponse {
  providerUsed: AIProviderName;
  model: string;
  content: string;
  attemptedProviders: Array<{ provider: AIProviderName; ok: boolean; reason?: string }>;
  guardrails: AIRecommendationMeta;
}

const GUARDRAILS: AIRecommendationMeta = {
  advisoryOnly: true,
  canModifyLockedPrice: false,
  canOverrideGeofence: false,
  canAutoPenalize: false,
  modelVersion: "multi-provider-v2",
};

const CATALOG_SUMMARY = VEHICLE_CATALOG.map(
  (c) =>
    `- ${c.name}: base ${c.basePriceAoa} AOA, ${c.pricePerKmAoa} AOA/km, ${c.pricePerStopAoa} AOA/paragem, ${(
      c.minCapacityKg / 1000
    ).toFixed(1)}-${(c.maxCapacityKg / 1000).toFixed(0)} t`
).join("\n");

function buildPlatformSystemPrompt(currentPath?: string): string {
  const snapshotText = formatSnapshotForPrompt(buildLiveOperationsSnapshot());
  return `És o Assistente Oficial do CargaAO (Plataforma Inteligente de Transporte de Cargas e Logística Multidestino de Angola, lançamento inicial em Luanda).
Responde SEMPRE em português de Angola (pt-AO), de forma objectiva, clara e útil.
Usa Kwanza (AOA) e fuso horário Africa/Luanda.

CONHECIMENTO OFICIAL DA PLATAFORMA:
- Portais reais:
  * / (Landing page)
  * /cliente (Pedir Agora estilo Uber com mapa de veículos perto, Simulador Smart Pricing v2 + Repetir última entrega + Recibo PDF/WhatsApp, Entregas Multidestino + Route Optimizer, Comunicação + Ligar/WhatsApp, Catálogo de 18 veículos com fotos reais)
  * /transportador (Modo Rápido Online/Offline com ganho líquido AOA e Aceitar/Recusar em 1 toque, As Minhas Áreas de Serviço com mapa OpenStreetMap/Leaflet e raio real, Penalty Protection Engine, Comunicação + Incidentes + Ligar/WhatsApp, Incentivos & Referral, Inteligência & Ofertas, Veículos & Docs)
  * /empresa (Centros de custo, rotas recorrentes e planos de subscrição B2B com comissão reduzida)
  * /admin (Consola operacional com 10 abas: Visão Geral, Cadastros, Validação Documental, Penalizações, Pedidos & Rotas, Comunicações/Mediação, Incentivos, Frota & Tarifas, Financeiro e Auditoria)
  * /login (Entrar, Recuperar palavra-passe e Entrar com Google)
  * /registo (Cadastro dedicado estilo Uber: Cliente, Motorista em 4 passos com veículo/áreas/documentos e Empresa B2B; suporta /registo?perfil=cliente|transportador|empresa)
- Regras inegociáveis (NUNCA contradizer):
  1. Service Area Manager: valida rota completa (recolha + waypoints + destino).
  2. Penalty Protection Engine: recusa ou não-resposta fora da cobertura declarada, falha técnica ou extensão voluntária NUNCA penaliza.
  3. Smart Pricing v2: calcula em função de tarifa base, distância (km), tempo de viagem (min), engarrafamento (Livre 0%, Moderado +10%, Intenso +22%, Severo +35%) e demanda (Baixa -5%, Normal 0%, Elevada +12%, Pico +25%). Após confirmação do cliente, o preço fica bloqueado.
  4. Multi-Stop Delivery: cada paragem exige Proof of Delivery (POD) individual (OTP, assinatura, foto, GPS). Pedido global só finaliza após resolução de todas as paragens.
  5. Incentivos: bónus só libertados com viagem finalizada + POD válido + pagamento reconciliado.
  6. Comunicação: chat interno auditável + botões Ligar (tel:+244) e WhatsApp (+244) com referência automática do pedido.
  7. PWA: aplicação instalável com modo offline de contingência e fila offline idempotente.
  8. Recibos & Recompra: em /cliente o utilizador pode confirmar/bloquear o preço, gerar recibo PDF imprimível, copiar ou partilhar no WhatsApp e repetir a última entrega em 1 toque.
- Sempre que indicares um portal ao utilizador, escreve o caminho exacto (/cliente, /transportador, /empresa, /admin, /login ou /registo) para ficar clicável automaticamente.
- Catálogo oficial (18 categorias):
${CATALOG_SUMMARY}
- Zonas de referência em Luanda: Porto de Luanda, Viana, Talatona, Benfica, Kilamba, Cacuaco, Cazenga.
- Página actual do utilizador: ${currentPath ?? "desconhecida"}.

${snapshotText}`;
}

export function getEnvAIConfig(): AIProviderConfig {
  return {
    groqApiKey: process.env.GROQ_API_KEY,
    groqModel: process.env.GROQ_MODEL ?? "openai/gpt-oss-20b",
    geminiApiKey: process.env.GEMINI_API_KEY,
    geminiModel: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
    openrouterApiKey: process.env.OPENROUTER_API_KEY,
    openrouterModel:
      process.env.OPENROUTER_MODEL ?? "meta-llama/llama-3.3-70b-instruct:free",
    timeoutMs: 12000,
  };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callGroq(
  req: AIAssistRequest,
  systemPrompt: string,
  cfg: AIProviderConfig
): Promise<{ text: string; model: string }> {
  const model = cfg.groqModel ?? "openai/gpt-oss-20b";
  const messages = [
    { role: "system", content: systemPrompt },
    ...(req.history ?? []).map((h) => ({ role: h.role, content: h.content })),
    { role: "user", content: `[Contexto: ${req.context}]\n${req.prompt}` },
  ];

  const res = await fetchWithTimeout(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.groqApiKey}`,
      },
      body: JSON.stringify({ model, temperature: 0.25, messages }),
    },
    cfg.timeoutMs ?? 12000
  );
  if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("Resposta vazia do Groq");
  return { text, model };
}

async function callGemini(
  req: AIAssistRequest,
  systemPrompt: string,
  cfg: AIProviderConfig
): Promise<{ text: string; model: string }> {
  const model = cfg.geminiModel ?? "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(cfg.geminiApiKey ?? "")}`;

  const contents = [
    ...(req.history ?? []).map((h) => ({
      role: h.role === "assistant" ? "model" : "user",
      parts: [{ text: h.content }],
    })),
    { role: "user", parts: [{ text: `[Contexto: ${req.context}]\n${req.prompt}` }] },
  ];

  const res = await fetchWithTimeout(
    url,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.25 },
      }),
    },
    cfg.timeoutMs ?? 12000
  );
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error("Resposta vazia do Gemini");
  return { text, model };
}

async function callOpenRouter(
  req: AIAssistRequest,
  systemPrompt: string,
  cfg: AIProviderConfig
): Promise<{ text: string; model: string }> {
  const model = cfg.openrouterModel ?? "meta-llama/llama-3.3-70b-instruct:free";
  const messages = [
    { role: "system", content: systemPrompt },
    ...(req.history ?? []).map((h) => ({ role: h.role, content: h.content })),
    { role: "user", content: `[Contexto: ${req.context}]\n${req.prompt}` },
  ];

  const res = await fetchWithTimeout(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.openrouterApiKey}`,
        "X-Title": "CargaAO",
      },
      body: JSON.stringify({ model, temperature: 0.25, messages }),
    },
    cfg.timeoutMs ?? 12000
  );
  if (!res.ok) throw new Error(`OpenRouter HTTP ${res.status}`);
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("Resposta vazia do OpenRouter");
  return { text, model };
}

function buildLocalFallback(req: AIAssistRequest): string {
  const labels: Record<AIAssistRequest["context"], string> = {
    order_assistant:
      "Modo local activo: pode criar o seu pedido em /cliente seleccionando uma das 18 categorias de veículo, origem e destino(s) em Luanda com preço transparente em AOA.",
    document_triage:
      "Modo local activo: a validação documental continua disponível para revisão humana em /admin.",
    support:
      "Modo local activo: consulte os portais /cliente, /transportador, /empresa ou /admin para operações imediatas.",
    appeal_summary:
      "Modo local activo: todas as contestações são revistas deterministicamente em /admin com trilha de auditoria.",
  };
  return labels[req.context];
}

export async function runAIWithFailover(
  req: AIAssistRequest,
  config: AIProviderConfig = getEnvAIConfig()
): Promise<AIAssistResponse> {
  const attemptedProviders: AIAssistResponse["attemptedProviders"] = [];
  const systemPrompt = buildPlatformSystemPrompt(req.currentPath);

  const pipeline: Array<{
    name: Exclude<AIProviderName, "local_fallback">;
    enabled: boolean;
    invoke: () => Promise<{ text: string; model: string }>;
  }> = [
    {
      name: "groq",
      enabled: Boolean(config.groqApiKey),
      invoke: () => callGroq(req, systemPrompt, config),
    },
    {
      name: "gemini",
      enabled: Boolean(config.geminiApiKey),
      invoke: () => callGemini(req, systemPrompt, config),
    },
    {
      name: "openrouter",
      enabled: Boolean(config.openrouterApiKey),
      invoke: () => callOpenRouter(req, systemPrompt, config),
    },
  ];

  for (const step of pipeline) {
    if (!step.enabled) {
      attemptedProviders.push({
        provider: step.name,
        ok: false,
        reason: "API key não configurada",
      });
      continue;
    }

    try {
      const { text, model } = await step.invoke();
      attemptedProviders.push({ provider: step.name, ok: true });
      return {
        providerUsed: step.name,
        model,
        content: text,
        attemptedProviders,
        guardrails: GUARDRAILS,
      };
    } catch (err) {
      attemptedProviders.push({
        provider: step.name,
        ok: false,
        reason: err instanceof Error ? err.message : "Erro ao contactar provedor",
      });
    }
  }

  return {
    providerUsed: "local_fallback",
    model: "deterministic-pt-ao-v1",
    content: buildLocalFallback(req),
    attemptedProviders,
    guardrails: GUARDRAILS,
  };
}
