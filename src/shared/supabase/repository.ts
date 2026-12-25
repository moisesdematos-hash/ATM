import { createSupabaseBrowserClient } from "@/shared/supabase/client";
import type { ServiceArea } from "@/modules/service-areas/schemas";

export interface SyncResult<T = void> {
  synced: boolean;
  data?: T;
  reason?: string;
}

/**
 * Grava uma área de serviço real no Supabase (PostGIS POINT) quando autenticado.
 * Devolve estado honesto `synced: false` quando o utilizador ainda não iniciou sessão.
 */
export async function saveServiceAreaToSupabase(
  area: ServiceArea
): Promise<SyncResult<{ id: string }>> {
  try {
    const supabase = createSupabaseBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        synced: false,
        reason: "Sessão local — inicie sessão em /login para guardar na nuvem.",
      };
    }

    const { data: transporter } = await supabase
      .from("transporters")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!transporter) {
      return {
        synced: false,
        reason: "Perfil de transportador não encontrado para esta conta.",
      };
    }

    const { data, error } = await supabase
      .from("service_areas")
      .insert({
        transporter_id: transporter.id,
        name: area.name,
        province: area.province,
        municipality: area.municipalities[0] ?? null,
        center_point: `SRID=4326;POINT(${area.center.lng} ${area.center.lat})`,
        max_radius_km: area.maxRadiusKm,
        accepted_corridors: area.acceptedCorridors,
        is_active: area.isActive,
        created_by: user.id,
      })
      .select("id")
      .single();

    if (error) {
      return { synced: false, reason: error.message };
    }
    return { synced: true, data: { id: data.id } };
  } catch (err) {
    return {
      synced: false,
      reason: err instanceof Error ? err.message : "Erro ao sincronizar com Supabase.",
    };
  }
}

/**
 * Verifica se existe sessão autenticada no Supabase.
 */
export async function getCurrentAuthSummary(): Promise<{
  authenticated: boolean;
  email?: string;
  role?: string;
}> {
  try {
    const supabase = createSupabaseBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { authenticated: false };
    return {
      authenticated: true,
      email: user.email,
      role: (user.user_metadata?.role as string | undefined) ?? "client",
    };
  } catch {
    return { authenticated: false };
  }
}
