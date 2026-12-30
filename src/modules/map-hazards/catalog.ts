import type { GeoPoint } from "@/modules/service-areas/schemas";

export const HAZARD_TYPES = [
  "traffic_jam",
  "radar",
  "pothole",
  "no_lighting",
  "stop_check",
  "road_obstruction",
  "accident",
  "school_zone",
  "imminent_danger",
] as const;

export type HazardType = (typeof HAZARD_TYPES)[number];

export interface HazardMeta {
  label: string;
  shortLabel: string;
  symbol: string;
  color: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
}

export const HAZARD_META: Record<HazardType, HazardMeta> = {
  traffic_jam: {
    label: "Engarrafamento",
    shortLabel: "Trânsito",
    symbol: "🚗",
    color: "#ef4444",
    bgClass: "bg-red-500/15",
    textClass: "text-red-700 dark:text-red-300",
    borderClass: "border-red-500/40",
  },
  radar: {
    label: "Radar de velocidade",
    shortLabel: "Radar",
    symbol: "📷",
    color: "#3b82f6",
    bgClass: "bg-blue-500/15",
    textClass: "text-blue-700 dark:text-blue-300",
    borderClass: "border-blue-500/40",
  },
  pothole: {
    label: "Buraco na via",
    shortLabel: "Buraco",
    symbol: "🕳️",
    color: "#d97706",
    bgClass: "bg-amber-500/15",
    textClass: "text-amber-800 dark:text-amber-300",
    borderClass: "border-amber-500/40",
  },
  no_lighting: {
    label: "Falta de iluminação",
    shortLabel: "Sem luz",
    symbol: "💡",
    color: "#475569",
    bgClass: "bg-slate-500/15",
    textClass: "text-slate-700 dark:text-slate-300",
    borderClass: "border-slate-500/40",
  },
  stop_check: {
    label: "Operação Stop",
    shortLabel: "Op. Stop",
    symbol: "🛑",
    color: "#8b5cf6",
    bgClass: "bg-violet-500/15",
    textClass: "text-violet-700 dark:text-violet-300",
    borderClass: "border-violet-500/40",
  },
  road_obstruction: {
    label: "Obstrução de via",
    shortLabel: "Obstrução",
    symbol: "🚧",
    color: "#f97316",
    bgClass: "bg-orange-500/15",
    textClass: "text-orange-700 dark:text-orange-300",
    borderClass: "border-orange-500/40",
  },
  accident: {
    label: "Acidente na via",
    shortLabel: "Acidente",
    symbol: "💥",
    color: "#e11d48",
    bgClass: "bg-rose-500/15",
    textClass: "text-rose-700 dark:text-rose-300",
    borderClass: "border-rose-500/40",
  },
  school_zone: {
    label: "Aproximação de escola",
    shortLabel: "Escola",
    symbol: "🏫",
    color: "#eab308",
    bgClass: "bg-yellow-500/15",
    textClass: "text-yellow-800 dark:text-yellow-300",
    borderClass: "border-yellow-500/40",
  },
  imminent_danger: {
    label: "Perigo iminente",
    shortLabel: "Perigo",
    symbol: "⚠️",
    color: "#dc2626",
    bgClass: "bg-rose-600/15",
    textClass: "text-rose-700 dark:text-rose-300",
    borderClass: "border-rose-600/50",
  },
};

export interface RoadHazard {
  id: string;
  type: HazardType;
  title: string;
  description: string;
  zone: string;
  point: GeoPoint;
  reportedAt: string;
  confirmCount?: number;
  goneCount?: number;
}

export const LUANDA_SEED_HAZARDS: RoadHazard[] = [
  {
    id: "hz-1",
    type: "traffic_jam",
    title: "Engarrafamento intenso",
    description: "Congestionamento na EN230 sentido Viana → Luanda.",
    zone: "Viana",
    point: { lat: -8.876, lng: 13.318 },
    reportedAt: "há 6 min",
  },
  {
    id: "hz-2",
    type: "radar",
    title: "Radar fixo",
    description: "Controlo de velocidade (60 km/h) na Via Expressa.",
    zone: "Talatona",
    point: { lat: -8.926, lng: 13.235 },
    reportedAt: "activo",
  },
  {
    id: "hz-3",
    type: "pothole",
    title: "Buracos profundos",
    description: "Faixa da direita danificada; atenção a camiões pesados.",
    zone: "Cacuaco",
    point: { lat: -8.812, lng: 13.352 },
    reportedAt: "há 22 min",
  },
  {
    id: "hz-4",
    type: "no_lighting",
    title: "Sem iluminação pública",
    description: "Troço escuro após as 18h30; redobrar cuidado à noite.",
    zone: "Benfica",
    point: { lat: -8.952, lng: 13.175 },
    reportedAt: "noite",
  },
  {
    id: "hz-5",
    type: "stop_check",
    title: "Operação Stop",
    description: "Verificação de documentos e carga no acesso principal.",
    zone: "Kilamba",
    point: { lat: -8.972, lng: 13.268 },
    reportedAt: "há 11 min",
  },
  {
    id: "hz-6",
    type: "school_zone",
    title: "Zona escolar",
    description: "Aproximação de escola — reduzir velocidade e buzinar só se necessário.",
    zone: "Luanda",
    point: { lat: -8.856, lng: 13.265 },
    reportedAt: "fixo",
  },
  {
    id: "hz-7",
    type: "imminent_danger",
    title: "Perigo iminente",
    description: "Derrame de óleo na curva — risco elevado de derrapagem.",
    zone: "Viana",
    point: { lat: -8.902, lng: 13.338 },
    reportedAt: "há 3 min",
  },
  {
    id: "hz-8",
    type: "road_obstruction",
    title: "Obstrução de via",
    description: "Obras e camião parado a ocupar a faixa esquerda.",
    zone: "Cacuaco",
    point: { lat: -8.832, lng: 13.334 },
    reportedAt: "há 8 min",
  },
  {
    id: "hz-9",
    type: "accident",
    title: "Acidente ligeiro",
    description: "Colisão junto à rotunda; trânsito lento nos dois sentidos.",
    zone: "Talatona",
    point: { lat: -8.918, lng: 13.214 },
    reportedAt: "há 5 min",
  },
];
