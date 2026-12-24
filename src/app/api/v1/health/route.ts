import { NextResponse } from "next/server";
import { APP_CONFIG } from "@/shared/config/app";
import { PLATFORM_MODULES } from "@/shared/config/modules";

export async function GET() {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );

  return NextResponse.json({
    status: "ok",
    app: APP_CONFIG.name,
    phase: 1,
    locale: APP_CONFIG.locale,
    currency: APP_CONFIG.currency,
    timezone: APP_CONFIG.timezone,
    supabaseConfigured,
    modulesCount: PLATFORM_MODULES.length,
    timestamp: new Date().toISOString(),
  });
}
