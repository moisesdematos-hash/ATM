import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  getCategoriesByGroup,
  VEHICLE_GROUPS,
  VEHICLE_GROUP_LABELS,
  type VehicleCategory,
  type VehicleGroup,
} from "@/modules/vehicles/catalog";

interface DbCategoryRow {
  slug: string;
  name: string;
  vehicle_group: VehicleGroup;
  description: string | null;
  base_price_aoa: number | string;
  price_per_km_aoa: number | string;
  price_per_stop_aoa: number | string;
  min_capacity_kg: number | string | null;
  max_capacity_kg: number | string | null;
}

export async function GET(request: NextRequest) {
  const groupParam = request.nextUrl.searchParams.get("group");

  if (groupParam && !VEHICLE_GROUPS.includes(groupParam as VehicleGroup)) {
    return NextResponse.json(
      { error: "Grupo de veículo inválido.", allowedGroups: VEHICLE_GROUPS },
      { status: 400 }
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      let query = supabase
        .from("vehicle_categories")
        .select(
          "slug,name,vehicle_group,description,base_price_aoa,price_per_km_aoa,price_per_stop_aoa,min_capacity_kg,max_capacity_kg"
        )
        .eq("is_active", true);

      if (groupParam) {
        query = query.eq("vehicle_group", groupParam);
      }

      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        const categories: VehicleCategory[] = (data as DbCategoryRow[]).map((row) => ({
          slug: row.slug,
          name: row.name,
          group: row.vehicle_group,
          description: row.description ?? "",
          basePriceAoa: Number(row.base_price_aoa),
          pricePerKmAoa: Number(row.price_per_km_aoa),
          pricePerStopAoa: Number(row.price_per_stop_aoa),
          minCapacityKg: Number(row.min_capacity_kg ?? 0),
          maxCapacityKg: Number(row.max_capacity_kg ?? 0),
        }));

        return NextResponse.json({
          source: "supabase",
          currency: "AOA",
          count: categories.length,
          groups: VEHICLE_GROUP_LABELS,
          categories,
        });
      }
    } catch {
      // Fallback gracioso para catálogo local tipado
    }
  }

  const categories = getCategoriesByGroup(
    groupParam ? (groupParam as VehicleGroup) : undefined
  );

  return NextResponse.json({
    source: "catalog_fallback",
    currency: "AOA",
    count: categories.length,
    groups: VEHICLE_GROUP_LABELS,
    categories,
  });
}
