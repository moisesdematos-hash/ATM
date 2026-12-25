import { z } from "zod";
import type { AIRecommendationMeta } from "@/modules/ai-gateway/engine";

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

export const aiAssistRequestSchema = z.object({
  prompt: z.string().min(3, "Descreva a sua solicitação.").max(2000),
  context: z.enum(["order_assistant", "document_triage", "support", "appeal_summary"]).default("order_assistant"),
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
  modelVersion: "multi-provider-v1",
};

const SYSTEM_PROMPT_PT =
  "És o assistente logístico do CargaAO (Angola/Luanda). Responde em português de Angola (pt-AO), de forma objectiva e curta. Usa Kwanza (AOA). Nunca prometas alterar preços confirmados, nunca ignores áreas de serviço declaradas e nunca apliques penalizações automáticas.";

export function getEnvAIConfig(): AIProviderConfig {
  return {
    groqApiKey: process.env.GROQ_API_KEY,
    groqModel: process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile",
    geminiApiKey: process.env.GEMINI_API_KEY,
    geminiModel: process.env.GEMINI_MODEL ?? "gemini-2.0-flash",
    openrouterApiKey: process.env.OPENROUTER_API_KEY,
    openrouterModel:
      process.env.OPENROUTER_MODEL ?? "meta-llama/llama-3.3-70b-instruct:free",
    timeoutMs: 8000,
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
  prompt: string,
  cfg: AIProviderConfig
): Promise<{ text: string; model: string }> {
  const model = cfg.groqModel ?? "llama-3.3-70b-versatile";
  const res = await fetchWithTimeout(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.groqApiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          { role: "system", content: SYSTEM_PROMPT_PT },
          { role: "user", content: prompt },
        ],
      }),
    },
    cfg.timeoutMs ?? 8000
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
  prompt: string,
  cfg: AIProviderConfig
): Promise<{ text: string; model: string }> {
  const model = cfg.geminiModel ?? "gemini-2.0-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(cfg.geminiApiKey ?? "")}`;
  const res = await fetchWithTimeout(
    url,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT_PT }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2 },
      }),
    },
    cfg.timeoutMs ?? 8000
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
  prompt: string,
  cfg: AIProviderConfig
): Promise<{ text: string; model: string }> {
  const model = cfg.openrouterModel ?? "meta-llama/llama-3.3-70b-instruct:free";
  const res = await fetchWithTimeout(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.openrouterApiKey}`,
        "X-Title": "CargaAO",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          { role: "system", content: SYSTEM_PROMPT_PT },
          { role: "user", content: prompt },
        ],
      }),
    },
    cfg.timeoutMs ?? 8000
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
      "Modo local activo: pode criar o seu pedido em /cliente seleccionando a categoria de veículo, origem e destino(s) em Luanda com preço transparente em AOA.",
    document_triage:
      "Modo local activo: a validação documental continua disponível para revisão humana em /admin.",
    support:
      "Modo local activo: consulte os portais /cliente, /transportador, /empresa ou /admin para operações imediatas.",
    appeal_summary:
      "Modo local activo: todas as contestações são revistas deterministicamente em /admin com trilha de auditoria.",
  };
  return labels[req.context];
}

/**
 * Camada multi-provedor com failover automático:
 * Groq (velocidade) → Gemini (multimodal/qualidade) → OpenRouter (fallback :free) → Local determinístico.
 */
export async function runAIWithFailover(
  req: AIAssistRequest,
  config: AIProviderConfig = getEnvAIConfig()
): Promise<AIAssistResponse> {
  const attemptedProviders: AIAssistResponse["attemptedProviders"] = [];
  const prompt = `[Contexto: ${req.context}]\n${req.prompt}`;

  const pipeline: Array<{
    name: Exclude<AIProviderName, "local_fallback">;
    enabled: boolean;
    invoke: () => Promise<{ text: string; model: string }>;
  }> = [
    {
      name: "groq",
      enabled: Boolean(config.groqApiKey),
      invoke: () => callGroq(prompt, config),
    },
    {
      name: "gemini",
      enabled: Boolean(config.geminiApiKey),
      invoke: () => callGemini(prompt, config),
    },
    {
      name: "openrouter",
      enabled: Boolean(config.openrouterApiKey),
      invoke: () => callOpenRouter(prompt, config),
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
