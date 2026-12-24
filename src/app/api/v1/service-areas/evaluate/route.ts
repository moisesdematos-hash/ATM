import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  geoPointSchema,
  serviceAreaSchema,
} from "@/modules/service-areas/schemas";
import { evaluateRouteCompatibility } from "@/modules/geofencing/engine";

const evaluatePayloadSchema = z.object({
  areas: z.array(serviceAreaSchema),
  pickup: geoPointSchema,
  waypoints: z.array(geoPointSchema).optional(),
  destination: geoPointSchema,
  vehicleCategorySlug: z.string().min(1),
  corridorCode: z.string().optional(),
  atIsoTime: z.string().optional(),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = evaluatePayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados de avaliação inválidos.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const result = evaluateRouteCompatibility(parsed.data.areas, {
    pickup: parsed.data.pickup,
    waypoints: parsed.data.waypoints,
    destination: parsed.data.destination,
    vehicleCategorySlug: parsed.data.vehicleCategorySlug,
    corridorCode: parsed.data.corridorCode,
    atIsoTime: parsed.data.atIsoTime,
  });

  return NextResponse.json(result);
}
