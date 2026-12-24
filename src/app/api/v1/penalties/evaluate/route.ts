import { NextRequest, NextResponse } from "next/server";
import {
  evaluatePenaltyProtection,
  penaltyEvaluationInputSchema,
} from "@/modules/penalty-protection/engine";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = penaltyEvaluationInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados de avaliação inválidos.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const decision = evaluatePenaltyProtection(parsed.data);
  return NextResponse.json(decision);
}
