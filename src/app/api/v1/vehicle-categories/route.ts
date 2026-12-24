import { NextRequest, NextResponse } from "next/server";
import {
  getCategoriesByGroup,
  VEHICLE_GROUPS,
  VEHICLE_GROUP_LABELS,
  type VehicleGroup,
} from "@/modules/vehicles/catalog";

export async function GET(request: NextRequest) {
  const groupParam = request.nextUrl.searchParams.get("group");

  if (groupParam && !VEHICLE_GROUPS.includes(groupParam as VehicleGroup)) {
    return NextResponse.json(
      { error: "Grupo de veículo inválido.", allowedGroups: VEHICLE_GROUPS },
      { status: 400 }
    );
  }

  const categories = getCategoriesByGroup(
    groupParam ? (groupParam as VehicleGroup) : undefined
  );

  return NextResponse.json({
    currency: "AOA",
    count: categories.length,
    groups: VEHICLE_GROUP_LABELS,
    categories,
  });
}
