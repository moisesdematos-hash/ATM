export const VEHICLE_GROUPS = [
  "container_transport",
  "lifting_equipment",
  "specialized_transport",
  "commercial_transport",
] as const;

export type VehicleGroup = (typeof VEHICLE_GROUPS)[number];

export const VEHICLE_GROUP_LABELS: Record<VehicleGroup, string> = {
  container_transport: "Transporte de contentores",
  lifting_equipment: "Equipamentos de elevação",
  specialized_transport: "Transporte especializado",
  commercial_transport: "Transporte comercial",
};

export const VEHICLE_GROUP_IMAGES: Record<VehicleGroup, string> = {
  container_transport: "/images/vehicles/container-transport.jpg",
  lifting_equipment: "/images/vehicles/lifting-equipment.jpg",
  specialized_transport: "/images/vehicles/specialized-transport.jpg",
  commercial_transport: "/images/vehicles/commercial-transport.jpg",
};

export interface VehicleCategory {
  slug: string;
  name: string;
  group: VehicleGroup;
  description: string;
  basePriceAoa: number;
  pricePerKmAoa: number;
  pricePerStopAoa: number;
  minCapacityKg: number;
  maxCapacityKg: number;
}

export const VEHICLE_CATALOG: readonly VehicleCategory[] = [
  // Transporte de contentores
  { slug: "container-20ft", name: "Camião porta-contentores 20 pés", group: "container_transport", description: "Transporte de contentor ISO de 20 pés (ex.: Porto de Luanda ↔ Viana).", basePriceAoa: 120000, pricePerKmAoa: 1800, pricePerStopAoa: 25000, minCapacityKg: 5000, maxCapacityKg: 28000 },
  { slug: "container-40ft", name: "Camião porta-contentores 40 pés", group: "container_transport", description: "Transporte de contentor ISO de 40 pés / High Cube.", basePriceAoa: 165000, pricePerKmAoa: 2300, pricePerStopAoa: 30000, minCapacityKg: 10000, maxCapacityKg: 35000 },
  { slug: "sidelifter", name: "SIDELIFTER", group: "container_transport", description: "Camião com sistema lateral de carga e descarga autónoma de contentores.", basePriceAoa: 240000, pricePerKmAoa: 2800, pricePerStopAoa: 40000, minCapacityKg: 10000, maxCapacityKg: 36000 },

  // Equipamentos de elevação
  { slug: "munck", name: "MUNCK", group: "lifting_equipment", description: "Camião com guindaste articulado para carga, descarga e movimentação.", basePriceAoa: 150000, pricePerKmAoa: 2100, pricePerStopAoa: 35000, minCapacityKg: 2000, maxCapacityKg: 15000 },
  { slug: "munck-dual-arm", name: "MUNCK com dois braços", group: "lifting_equipment", description: "Equipamento de elevação reforçado com dois braços articulados.", basePriceAoa: 210000, pricePerKmAoa: 2600, pricePerStopAoa: 45000, minCapacityKg: 4000, maxCapacityKg: 22000 },
  { slug: "marlift", name: "MARLIFT", group: "lifting_equipment", description: "Sistema especializado de içamento e movimentação de cargas pesadas.", basePriceAoa: 230000, pricePerKmAoa: 2700, pricePerStopAoa: 45000, minCapacityKg: 5000, maxCapacityKg: 25000 },
  { slug: "liftgate-truck", name: "Camião com plataforma elevatória", group: "lifting_equipment", description: "Plataforma elevatória traseira ideal para paletes e distribuição urbana.", basePriceAoa: 75000, pricePerKmAoa: 1200, pricePerStopAoa: 15000, minCapacityKg: 1000, maxCapacityKg: 8000 },
  { slug: "crane", name: "Grua", group: "lifting_equipment", description: "Grua móvel para operações industriais, estaleiros e içamento vertical.", basePriceAoa: 320000, pricePerKmAoa: 3500, pricePerStopAoa: 60000, minCapacityKg: 5000, maxCapacityKg: 80000 },

  // Transporte especializado
  { slug: "lowbed", name: "LOWBED", group: "specialized_transport", description: "Prancha rebaixada para máquinas pesadas, escavadoras e carga indivisível.", basePriceAoa: 280000, pricePerKmAoa: 3200, pricePerStopAoa: 50000, minCapacityKg: 10000, maxCapacityKg: 60000 },
  { slug: "tow-truck", name: "Pronto-socorro", group: "specialized_transport", description: "Reboque e transporte assistido de viaturas ligeiras e pesadas.", basePriceAoa: 65000, pricePerKmAoa: 1500, pricePerStopAoa: 10000, minCapacityKg: 500, maxCapacityKg: 12000 },
  { slug: "dump-truck", name: "Camião basculante", group: "specialized_transport", description: "Transporte de agregados, areia, brita e materiais de construção.", basePriceAoa: 95000, pricePerKmAoa: 1600, pricePerStopAoa: 18000, minCapacityKg: 5000, maxCapacityKg: 30000 },
  { slug: "refrigerated", name: "Camião frigorífico", group: "specialized_transport", description: "Transporte com cadeia de frio controlada para alimentares e fármacos.", basePriceAoa: 130000, pricePerKmAoa: 1900, pricePerStopAoa: 22000, minCapacityKg: 1000, maxCapacityKg: 20000 },
  { slug: "tanker", name: "Cisterna", group: "specialized_transport", description: "Transporte de líquidos, água potável ou produtos autorizados.", basePriceAoa: 140000, pricePerKmAoa: 2000, pricePerStopAoa: 25000, minCapacityKg: 3000, maxCapacityKg: 30000 },

  // Transporte comercial
  { slug: "general-cargo", name: "Camião de carga geral", group: "commercial_transport", description: "Camião aberto ou fechado para mercadorias paletizadas e distribuição.", basePriceAoa: 80000, pricePerKmAoa: 1300, pricePerStopAoa: 15000, minCapacityKg: 2000, maxCapacityKg: 18000 },
  { slug: "van", name: "Furgão", group: "commercial_transport", description: "Ideal para encomendas, mudanças ligeiras e entregas multidestino urbanas.", basePriceAoa: 35000, pricePerKmAoa: 800, pricePerStopAoa: 7500, minCapacityKg: 300, maxCapacityKg: 2500 },
  { slug: "pickup", name: "Carrinha", group: "commercial_transport", description: "Carrinha aberta/caixa fechada para entregas ágeis em Luanda.", basePriceAoa: 25000, pricePerKmAoa: 650, pricePerStopAoa: 5000, minCapacityKg: 200, maxCapacityKg: 1500 },
  { slug: "commercial-vehicle", name: "Viatura comercial", group: "commercial_transport", description: "Viatura ligeira autorizada para carga expressa e distribuição comercial.", basePriceAoa: 18000, pricePerKmAoa: 500, pricePerStopAoa: 4000, minCapacityKg: 50, maxCapacityKg: 800 },
  { slug: "other-authorized", name: "Outro veículo autorizado", group: "commercial_transport", description: "Categoria extensível para veículos especiais mediante aprovação admin.", basePriceAoa: 50000, pricePerKmAoa: 1000, pricePerStopAoa: 10000, minCapacityKg: 100, maxCapacityKg: 15000 },
] as const;

export function getCategoriesByGroup(group?: VehicleGroup): readonly VehicleCategory[] {
  if (!group) return VEHICLE_CATALOG;
  return VEHICLE_CATALOG.filter((c) => c.group === group);
}

export function findCategoryBySlug(slug: string): VehicleCategory | undefined {
  return VEHICLE_CATALOG.find((c) => c.slug === slug);
}
