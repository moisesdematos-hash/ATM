import { NextRequest, NextResponse } from "next/server";
import {
  calculateSmartPrice,
  pricingInputSchema,
} from "@/modules/pricing/engine";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = pricingInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados de cotação inválidos.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const quote = calculateSmartPrice(parsed.data);
    return NextResponse.json(quote);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao calcular preço." },
      { status: 400 }
    );
  }
}
