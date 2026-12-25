import { NextRequest, NextResponse } from "next/server";
import {
  aiAssistRequestSchema,
  getEnvAIConfig,
  runAIWithFailover,
} from "@/modules/ai-gateway/providers";

export async function GET() {
  const cfg = getEnvAIConfig();
  return NextResponse.json({
    order: ["groq", "gemini", "openrouter", "local_fallback"],
    configured: {
      groq: Boolean(cfg.groqApiKey),
      gemini: Boolean(cfg.geminiApiKey),
      openrouter: Boolean(cfg.openrouterApiKey),
    },
    advisoryOnly: true,
  });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = aiAssistRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Pedido de IA inválido.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const result = await runAIWithFailover(parsed.data);
  return NextResponse.json(result);
}
