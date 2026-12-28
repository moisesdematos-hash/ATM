import { NextResponse } from "next/server";
import { buildLiveOperationsSnapshot } from "@/modules/ai-gateway/tools";

export async function GET() {
  const snapshot = buildLiveOperationsSnapshot();
  return NextResponse.json(snapshot);
}
