export const BOOKING_STATUSES = [
  "draft",
  "submitted",
  "awaiting_transporter",
  "proposal_received",
  "transporter_selected",
  "confirmed",
  "en_route_pickup",
  "at_pickup",
  "cargo_picked_up",
  "in_transit",
  "en_route_next_stop",
  "partial_delivery",
  "completed",
  "incident_reported",
  "return_requested",
  "in_resolution",
  "cancelled",
  "finalized",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  draft: "Rascunho",
  submitted: "Pedido submetido",
  awaiting_transporter: "Aguardando transportador",
  proposal_received: "Proposta recebida",
  transporter_selected: "Transportador seleccionado",
  confirmed: "Reserva confirmada",
  en_route_pickup: "A caminho da recolha",
  at_pickup: "No local de recolha",
  cargo_picked_up: "Carga recolhida",
  in_transit: "Em trânsito",
  en_route_next_stop: "A caminho do próximo destino",
  partial_delivery: "Entrega parcial",
  completed: "Entrega concluída",
  incident_reported: "Incidente registado",
  return_requested: "Devolução solicitada",
  in_resolution: "Em resolução",
  cancelled: "Cancelado",
  finalized: "Finalizado",
};

const ALLOWED_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  draft: ["submitted", "cancelled"],
  submitted: ["awaiting_transporter", "cancelled"],
  awaiting_transporter: ["proposal_received", "transporter_selected", "cancelled"],
  proposal_received: ["transporter_selected", "awaiting_transporter", "cancelled"],
  transporter_selected: ["confirmed", "awaiting_transporter", "cancelled"],
  confirmed: ["en_route_pickup", "incident_reported", "cancelled"],
  en_route_pickup: ["at_pickup", "incident_reported", "cancelled"],
  at_pickup: ["cargo_picked_up", "incident_reported", "cancelled"],
  cargo_picked_up: ["in_transit", "incident_reported"],
  in_transit: [
    "en_route_next_stop",
    "partial_delivery",
    "completed",
    "incident_reported",
    "return_requested",
  ],
  en_route_next_stop: [
    "in_transit",
    "partial_delivery",
    "completed",
    "incident_reported",
    "return_requested",
  ],
  partial_delivery: [
    "en_route_next_stop",
    "in_transit",
    "completed",
    "incident_reported",
    "return_requested",
    "in_resolution",
  ],
  completed: ["finalized", "incident_reported", "in_resolution"],
  incident_reported: ["in_resolution", "in_transit", "return_requested", "cancelled"],
  return_requested: ["in_resolution", "finalized"],
  in_resolution: ["in_transit", "completed", "finalized", "cancelled"],
  cancelled: [],
  finalized: [],
};

export function canTransitionBookingStatus(
  from: BookingStatus,
  to: BookingStatus
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}
