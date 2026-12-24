import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { geoPointSchema } from "@/modules/service-areas/schemas";
import { optimizeMultiStopRoute } from "@/modules/route-optimizer/engine";

const optimizeSchema = z.object({
  origin: geoPointSchema,
  stops: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
        location: geoPointSchema,
      })
    )
    .min(1, "Indique pelo menos uma paragem"),
  estimatedTollPerLegAoa: z.number().min(0).optional(),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = optimizeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados de optimização inválidos.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const plan = optimizeMultiStopRoute(parsed.data);
  return NextResponse.json(plan);
}
