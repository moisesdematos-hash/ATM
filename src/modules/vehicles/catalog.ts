export const VEHICLE_GROUPS = [
  "commercial_transport",
  "container_transport",
  "specialized_transport",
  "lifting_equipment",
] as const;

export type VehicleGroup = (typeof VEHICLE_GROUPS)[number];

export const VEHICLE_GROUP_LABELS: Record<VehicleGroup, string> = {
  commercial_transport: "Carga Geral",
  container_transport: "Contentores e Equipamentos",
  specialized_transport: "Cisternas e Especiais",
  lifting_equipment: "Veículos Ligeiros e Especiais",
};

export const VEHICLE_GROUP_IMAGES: Record<VehicleGroup, string> = {
  commercial_transport: "/images/vehicles/commercial-transport.jpg",
  container_transport: "/images/vehicles/container-transport.jpg",
  specialized_transport: "/images/vehicles/specialized-transport.jpg",
  lifting_equipment: "/images/vehicles/lifting-equipment.jpg",
};

export const VEHICLE_CATEGORY_IMAGES: Record<string, string> = {
  // 1. Carga Geral
  "open-bed-truck": "/images/vehicles/models/open-bed-truck.jpg",
  "closed-box-truck": "/images/vehicles/models/closed-box-truck.jpg",
  tautliner: "/images/vehicles/models/tautliner.jpg",
  "flatbed-truck": "/images/vehicles/models/flatbed-truck.jpg",
  "dump-truck": "/images/vehicles/models/dump-truck.jpg",
  // 2. Contentores e Equipamentos
  "container-20ft": "/images/vehicles/models/container-20ft.jpg",
  "container-40ft": "/images/vehicles/models/container-40ft.jpg",
  sidelifter: "/images/vehicles/models/sidelifter.jpg",
  munck: "/images/vehicles/models/munck.jpg",
  lowbed: "/images/vehicles/models/lowbed.jpg",
  // 3. Cisternas e Especiais
  "fuel-tanker": "/images/vehicles/models/fuel-tanker.jpg",
  "water-tanker": "/images/vehicles/models/water-tanker.jpg",
  refrigerated: "/images/vehicles/models/refrigerated.jpg",
  "glass-carrier": "/images/vehicles/models/glass-carrier.jpg",
  van: "/images/vehicles/models/van.jpg",
  // 4. Veículos Ligeiros e Especiais
  "double-cab": "/images/vehicles/models/double-cab.jpg",
  "light-cargo": "/images/vehicles/models/light-cargo.jpg",
  "tow-truck": "/images/vehicles/models/tow-truck.jpg",
  ambulance: "/images/vehicles/models/ambulance.jpg",
};

export function getCategoryImage(category: Pick<VehicleCategory, "slug" | "group">): string {
  return VEHICLE_CATEGORY_IMAGES[category.slug] ?? VEHICLE_GROUP_IMAGES[category.group];
}

export const CATALOG_ANGOLA_NOTE =
  "As capacidades indicadas são aproximadas e podem variar conforme o fabricante, configuração do veículo, número de eixos e legislação em vigor em Angola. Para o cadastro na plataforma, confirme sempre os dados reais do veículo (livrete, peso bruto total e carga útil).";

export interface VehicleCategory {
  slug: string;
  name: string;
  group: VehicleGroup;
  description: string;
  capacityLabel?: string;
  basePriceAoa: number;
  pricePerKmAoa: number;
  pricePerStopAoa: number;
  minCapacityKg: number;
  maxCapacityKg: number;
}

export const VEHICLE_CATALOG: readonly VehicleCategory[] = [
  // 1. Carga Geral — Transporte de mercadorias em geral (5)
  {
    slug: "open-bed-truck",
    name: "Camião de caixa aberta",
    group: "commercial_transport",
    description: "Transporte de mercadorias em geral, materiais e cargas paletizadas.",
    capacityLabel: "1 a 3 t",
    basePriceAoa: 55000,
    pricePerKmAoa: 1000,
    pricePerStopAoa: 10000,
    minCapacityKg: 1000,
    maxCapacityKg: 3000,
  },
  {
    slug: "closed-box-truck",
    name: "Camião de caixa fechada (Furgão)",
    group: "commercial_transport",
    description: "Transporte protegido contra chuva e pó para distribuição comercial.",
    capacityLabel: "3 a 8 t",
    basePriceAoa: 75000,
    pricePerKmAoa: 1250,
    pricePerStopAoa: 14000,
    minCapacityKg: 3000,
    maxCapacityKg: 8000,
  },
  {
    slug: "tautliner",
    name: "Camião de lona (Tautliner)",
    group: "commercial_transport",
    description: "Acesso lateral rápido para carga/descarga de paletes e indústria.",
    capacityLabel: "8 a 25 t",
    basePriceAoa: 125000,
    pricePerKmAoa: 1850,
    pricePerStopAoa: 22000,
    minCapacityKg: 8000,
    maxCapacityKg: 25000,
  },
  {
    slug: "flatbed-truck",
    name: "Camião plataforma",
    group: "commercial_transport",
    description: "Plataforma aberta para estruturas metálicas, tubos, bobines e equipamentos.",
    capacityLabel: "8 a 30 t",
    basePriceAoa: 135000,
    pricePerKmAoa: 2000,
    pricePerStopAoa: 24000,
    minCapacityKg: 8000,
    maxCapacityKg: 30000,
  },
  {
    slug: "dump-truck",
    name: "Camião basculante",
    group: "commercial_transport",
    description: "Transporte de agregados, areia, brita e materiais de construção.",
    capacityLabel: "10 a 30 t",
    basePriceAoa: 95000,
    pricePerKmAoa: 1600,
    pricePerStopAoa: 18000,
    minCapacityKg: 10000,
    maxCapacityKg: 30000,
  },

  // 2. Contentores e Equipamentos (5)
  {
    slug: "container-20ft",
    name: "Porta-contentores de 20 pés",
    group: "container_transport",
    description: "Transporte de contentor ISO de 20 pés (ex.: Porto de Luanda ↔ Viana).",
    capacityLabel: "Até 28 t",
    basePriceAoa: 120000,
    pricePerKmAoa: 1800,
    pricePerStopAoa: 25000,
    minCapacityKg: 5000,
    maxCapacityKg: 28000,
  },
  {
    slug: "container-40ft",
    name: "Porta-contentores de 40 pés",
    group: "container_transport",
    description: "Transporte de contentor ISO de 40 pés / High Cube.",
    capacityLabel: "Até 26–28 t",
    basePriceAoa: 165000,
    pricePerKmAoa: 2300,
    pricePerStopAoa: 30000,
    minCapacityKg: 10000,
    maxCapacityKg: 28000,
  },
  {
    slug: "sidelifter",
    name: "Camião Sidelifter",
    group: "container_transport",
    description: "Carga e descarga lateral autónoma de contentores sem grua externa.",
    capacityLabel: "Até 30 t",
    basePriceAoa: 240000,
    pricePerKmAoa: 2800,
    pricePerStopAoa: 40000,
    minCapacityKg: 10000,
    maxCapacityKg: 30000,
  },
  {
    slug: "munck",
    name: "Camião Munck (grua articulada)",
    group: "container_transport",
    description: "Carga do veículo de 5 a 20 t; capacidade da grua conforme alcance.",
    capacityLabel: "5 a 20 t",
    basePriceAoa: 150000,
    pricePerKmAoa: 2100,
    pricePerStopAoa: 35000,
    minCapacityKg: 5000,
    maxCapacityKg: 20000,
  },
  {
    slug: "lowbed",
    name: "Camião Lowbed (prancha rebaixada)",
    group: "container_transport",
    description: "Prancha rebaixada para máquinas pesadas, escavadoras e carga indivisível.",
    capacityLabel: "20 a 60 t",
    basePriceAoa: 280000,
    pricePerKmAoa: 3200,
    pricePerStopAoa: 50000,
    minCapacityKg: 20000,
    maxCapacityKg: 60000,
  },

  // 3. Cisternas e Especiais (5)
  {
    slug: "fuel-tanker",
    name: "Camião-cisterna (combustível)",
    group: "specialized_transport",
    description: "Transporte certificado de combustível e derivados (normas de segurança).",
    capacityLabel: "10.000–45.000 L",
    basePriceAoa: 180000,
    pricePerKmAoa: 2500,
    pricePerStopAoa: 30000,
    minCapacityKg: 10000,
    maxCapacityKg: 45000,
  },
  {
    slug: "water-tanker",
    name: "Camião-cisterna (água)",
    group: "specialized_transport",
    description: "Abastecimento de água potável ou industrial para obras e empresas.",
    capacityLabel: "10.000–30.000 L",
    basePriceAoa: 120000,
    pricePerKmAoa: 1800,
    pricePerStopAoa: 22000,
    minCapacityKg: 10000,
    maxCapacityKg: 30000,
  },
  {
    slug: "refrigerated",
    name: "Camião frigorífico",
    group: "specialized_transport",
    description: "Transporte com cadeia de frio controlada para alimentares e fármacos.",
    capacityLabel: "5 a 25 t",
    basePriceAoa: 130000,
    pricePerKmAoa: 1900,
    pricePerStopAoa: 22000,
    minCapacityKg: 5000,
    maxCapacityKg: 25000,
  },
  {
    slug: "glass-carrier",
    name: "Camião porta-vidros",
    group: "specialized_transport",
    description: "Estrutura reforçada e cavalete para transporte seguro de vidros e chapas.",
    capacityLabel: "Até 8 t",
    basePriceAoa: 110000,
    pricePerKmAoa: 1700,
    pricePerStopAoa: 20000,
    minCapacityKg: 1000,
    maxCapacityKg: 8000,
  },
  {
    slug: "van",
    name: "Furgão (van de carga)",
    group: "specialized_transport",
    description: "Ideal para encomendas, mudanças ligeiras e entregas multidestino urbanas.",
    capacityLabel: "0,5 a 2,5 t",
    basePriceAoa: 35000,
    pricePerKmAoa: 800,
    pricePerStopAoa: 7500,
    minCapacityKg: 500,
    maxCapacityKg: 2500,
  },

  // 4. Veículos Ligeiros e Especiais (4)
  {
    slug: "double-cab",
    name: "Cabine dupla (4x4/4x2)",
    group: "lifting_equipment",
    description: "Serviços de apoio com 5 lugares + caixa de carga aberta.",
    capacityLabel: "Até 1,5 t",
    basePriceAoa: 28000,
    pricePerKmAoa: 650,
    pricePerStopAoa: 5000,
    minCapacityKg: 100,
    maxCapacityKg: 1500,
  },
  {
    slug: "light-cargo",
    name: "Mercadoria ligeiro (pequena carga)",
    group: "lifting_equipment",
    description: "Ideal para entregas urbanas rápidas e pequenas cargas comerciais.",
    capacityLabel: "Até 1 t",
    basePriceAoa: 22000,
    pricePerKmAoa: 550,
    pricePerStopAoa: 4500,
    minCapacityKg: 100,
    maxCapacityKg: 1000,
  },
  {
    slug: "tow-truck",
    name: "Pronto-socorro (reboque e assistência)",
    group: "lifting_equipment",
    description: "Reboque e assistência rodoviária de veículos ligeiros e médios.",
    capacityLabel: "Até 5 t",
    basePriceAoa: 65000,
    pricePerKmAoa: 1500,
    pricePerStopAoa: 10000,
    minCapacityKg: 500,
    maxCapacityKg: 5000,
  },
  {
    slug: "ambulance",
    name: "Ambulância",
    group: "lifting_equipment",
    description: "Transporte de doentes e emergência (equipada, conforme categoria).",
    capacityLabel: "Doentes",
    basePriceAoa: 45000,
    pricePerKmAoa: 1200,
    pricePerStopAoa: 0,
    minCapacityKg: 100,
    maxCapacityKg: 1000,
  },
] as const;

export function getCategoriesByGroup(group?: VehicleGroup): readonly VehicleCategory[] {
  if (!group) return VEHICLE_CATALOG;
  return VEHICLE_CATALOG.filter((c) => c.group === group);
}

export function findCategoryBySlug(slug: string): VehicleCategory | undefined {
  return VEHICLE_CATALOG.find((c) => c.slug === slug);
}
