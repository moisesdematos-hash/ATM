export interface PlatformModule {
  id: string;
  name: string;
  phase: number;
  status: "implemented" | "active_foundation" | "planned";
  description: string;
}

export const PLATFORM_MODULES: readonly PlatformModule[] = [
  { id: "identity", name: "Identity & Access", phase: 1, status: "active_foundation", description: "Autenticação Supabase, RBAC e sessões." },
  { id: "customers", name: "Customer Management", phase: 2, status: "implemented", description: "Schemas Angola, NIF e gestão de clientes." },
  { id: "transporters", name: "Transporter Management", phase: 2, status: "implemented", description: "Perfis e checklist dinâmica de documentos." },
  { id: "vehicles", name: "Vehicle Management", phase: 2, status: "implemented", description: "Catálogo dinâmico com 18 categorias em 4 grupos." },
  { id: "service-areas", name: "Service Area Manager", phase: 3, status: "implemented", description: "Secção As Minhas Áreas de Serviço e extensão voluntária." },
  { id: "geofencing", name: "Geofencing Engine", phase: 3, status: "implemented", description: "Validação completa de rota (PostGIS + Haversine)." },
  { id: "penalty-protection", name: "Penalty Protection Engine", phase: 4, status: "implemented", description: "Isenção fora da área, contestações e auditoria." },
  { id: "bookings", name: "Booking Management", phase: 5, status: "implemented", description: "Pedidos imediatos/agendados e 18 estados." },
  { id: "pricing", name: "Smart Pricing", phase: 5, status: "implemented", description: "Precificação determinística e bloqueada em AOA." },
  { id: "multi-stop", name: "Multi-Stop Delivery", phase: 6, status: "implemented", description: "Paragens, cargas, entregas parciais e finalização." },
  { id: "pod", name: "Proof of Delivery", phase: 6, status: "implemented", description: "Comprovativo individual por destino (OTP, assinatura, foto, GPS)." },
  { id: "route-optimizer", name: "Route Optimizer", phase: 7, status: "implemented", description: "Optimização sem alteração automática sem aprovação." },
  { id: "tracking", name: "GPS Tracking", phase: 7, status: "implemented", description: "Geofence de chegada, desvios e privacidade operacional." },
  { id: "dispatch", name: "Dispatch & Matching", phase: 8, status: "implemented", description: "Ranking explicável respeitando área declarada." },
  { id: "payments", name: "Payments", phase: 9, status: "implemented", description: "Comissões híbridas reconciliadas (adaptadores sem custos)." },
  { id: "subscriptions", name: "Subscription Management", phase: 9, status: "implemented", description: "4 planos em AOA com taxas híbridas." },
  { id: "administration", name: "Administration", phase: 10, status: "implemented", description: "Supervisão operacional e explicabilidade de decisões." },
  { id: "reporting", name: "Reporting & Analytics", phase: 10, status: "implemented", description: "Indicadores e centros de custo empresariais." },
  { id: "ai-gateway", name: "AI Logistics Gateway", phase: 11, status: "implemented", description: "IA híbrida não-destrutiva para procura, atrasos e anomalias." },
  { id: "notifications", name: "Notifications", phase: 1, status: "active_foundation", description: "Eventos e alertas internos da plataforma." },
] as const;
