import { afterEach, describe, expect, it, vi } from "vitest";
import { runAIWithFailover } from "@/modules/ai-gateway/providers";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AI Multi-Provider Layer (Groq → Gemini → OpenRouter → Local)", () => {
  it("usa fallback local determinístico quando não existem chaves configuradas", async () => {
    const res = await runAIWithFailover(
      { prompt: "Preciso de um camião em Viana", context: "order_assistant" },
      {}
    );

    expect(res.providerUsed).toBe("local_fallback");
    expect(res.attemptedProviders.length).toBe(3);
    expect(res.guardrails.advisoryOnly).toBe(true);
    expect(res.guardrails.canModifyLockedPrice).toBe(false);
    expect(res.guardrails.canOverrideGeofence).toBe(false);
    expect(res.guardrails.canAutoPenalize).toBe(false);
  });

  it("faz failover automático de Groq para Gemini e depois para OpenRouter", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("groq.com")) {
        return new Response("rate limit", { status: 429 });
      }
      if (url.includes("generativelanguage.googleapis.com")) {
        return new Response("service unavailable", { status: 503 });
      }
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: "Sugestão: camião de carga geral em Viana." } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await runAIWithFailover(
      { prompt: "Transporte Viana → Talatona", context: "order_assistant" },
      {
        groqApiKey: "test-groq",
        geminiApiKey: "test-gemini",
        openrouterApiKey: "test-openrouter",
      }
    );

    expect(res.providerUsed).toBe("openrouter");
    expect(res.content).toContain("Viana");
    expect(res.attemptedProviders.map((a) => `${a.provider}:${a.ok}`)).toEqual([
      "groq:false",
      "gemini:false",
      "openrouter:true",
    ]);
  });

  it("usa Groq directamente quando responde com sucesso (menor latência)", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: "Resposta rápida do Groq." } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await runAIWithFailover(
      { prompt: "Resumo de pedido", context: "support" },
      { groqApiKey: "test-groq", geminiApiKey: "test-gemini" }
    );

    expect(res.providerUsed).toBe("groq");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
