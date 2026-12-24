-- =============================================================================
-- CargaAO — Migração 0001: Fundação Relacional, PostGIS, Auditoria e RLS
-- Mercado: Angola (Luanda MVP) | Moeda: AOA | Fuso: Africa/Luanda
-- =============================================================================

-- Extensões obrigatórias
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;

-- -----------------------------------------------------------------------------
-- ENUMS DE DOMÍNIO
-- -----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM (
    'client',
    'transporter',
    'enterprise_admin',
    'enterprise_member',
    'admin',
    'super_admin'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE verification_status AS ENUM (
    'pending',
    'in_review',
    'verified',
    'rejected',
    'suspended'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE vehicle_group AS ENUM (
    'container_transport',
    'lifting_equipment',
    'specialized_transport',
    'commercial_transport'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE booking_status AS ENUM (
    'draft',
    'submitted',
    'awaiting_transporter',
    'proposal_received',
    'transporter_selected',
    'confirmed',
    'en_route_pickup',
    'at_pickup',
    'cargo_picked_up',
    'in_transit',
    'en_route_next_stop',
    'partial_delivery',
    'completed',
    'incident_reported',
    'return_requested',
    'in_resolution',
    'cancelled',
    'finalized'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE stop_status AS ENUM (
    'pending',
    'en_route',
    'arrived',
    'delivered',
    'partial_delivery',
    'failed',
    'rescheduled',
    'return_requested',
    'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE rejection_category AS ENUM (
    'out_of_service_area',
    'incompatible_corridor',
    'vehicle_incompatible',
    'capacity_exceeded',
    'unavailable_schedule',
    'technical_failure',
    'unjustified_refusal',
    'safety_concern',
    'other_justified'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE penalty_status AS ENUM (
    'pending_review',
    'protected_exempt',
    'applied',
    'appealed',
    'overturned',
    'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_status AS ENUM (
    'pending',
    'authorized',
    'paid',
    'partially_refunded',
    'refunded',
    'failed',
    'disputed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- -----------------------------------------------------------------------------
-- FUNÇÃO AUXILIAR DE UPDATED_AT
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 1. IDENTIDADE E UTILIZADORES (ligado a auth.users do Supabase)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  phone TEXT UNIQUE,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'client',
  locale TEXT NOT NULL DEFAULT 'pt-AO',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  customer_type TEXT NOT NULL CHECK (customer_type IN ('individual', 'business')),
  company_name TEXT,
  nif TEXT,
  billing_address TEXT,
  province TEXT NOT NULL DEFAULT 'Luanda',
  municipality TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.transporters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  transporter_type TEXT NOT NULL CHECK (transporter_type IN ('independent', 'company', 'equipment_operator')),
  company_name TEXT,
  nif TEXT,
  license_number TEXT,
  verification verification_status NOT NULL DEFAULT 'pending',
  rating NUMERIC(3,2) NOT NULL DEFAULT 5.00 CHECK (rating >= 0 AND rating <= 5),
  total_trips INTEGER NOT NULL DEFAULT 0 CHECK (total_trips >= 0),
  supports_multi_stop BOOLEAN NOT NULL DEFAULT TRUE,
  is_available BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.transporter_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transporter_id UUID NOT NULL REFERENCES public.transporters(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL,
  file_path TEXT NOT NULL,
  expires_at DATE,
  status verification_status NOT NULL DEFAULT 'pending',
  reviewer_id UUID REFERENCES public.users(id),
  review_notes TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 2. CATÁLOGO DE VEÍCULOS E EQUIPAMENTOS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vehicle_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  vehicle_group vehicle_group NOT NULL,
  description TEXT,
  base_price_aoa NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (base_price_aoa >= 0),
  price_per_km_aoa NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (price_per_km_aoa >= 0),
  price_per_stop_aoa NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (price_per_stop_aoa >= 0),
  min_capacity_kg NUMERIC(12,2),
  max_capacity_kg NUMERIC(12,2),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transporter_id UUID NOT NULL REFERENCES public.transporters(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.vehicle_categories(id),
  plate_number TEXT NOT NULL UNIQUE,
  brand TEXT,
  model TEXT,
  manufacture_year INTEGER CHECK (manufacture_year >= 1980 AND manufacture_year <= 2035),
  max_weight_kg NUMERIC(12,2) NOT NULL CHECK (max_weight_kg > 0),
  max_volume_m3 NUMERIC(10,2),
  length_m NUMERIC(8,2),
  width_m NUMERIC(8,2),
  height_m NUMERIC(8,2),
  specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  verification verification_status NOT NULL DEFAULT 'pending',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  supports_multi_stop BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3. SERVICE AREA MANAGER E GEOFENCING (POSTGIS)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.service_areas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transporter_id UUID NOT NULL REFERENCES public.transporters(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  province TEXT NOT NULL,
  municipality TEXT,
  commune TEXT,
  locality TEXT,
  neighborhood TEXT,
  center_point GEOGRAPHY(Point, 4326),
  max_radius_km NUMERIC(8,2) CHECK (max_radius_km IS NULL OR max_radius_km > 0),
  accepted_corridors JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_temporarily_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  suspended_until TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.service_area_boundaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_area_id UUID NOT NULL REFERENCES public.service_areas(id) ON DELETE CASCADE,
  boundary GEOGRAPHY(MultiPolygon, 4326) NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.service_area_vehicle_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_area_id UUID NOT NULL REFERENCES public.service_areas(id) ON DELETE CASCADE,
  vehicle_category_id UUID NOT NULL REFERENCES public.vehicle_categories(id),
  vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE CASCADE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (service_area_id, vehicle_category_id, vehicle_id)
);

CREATE TABLE IF NOT EXISTS public.service_area_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_area_id UUID NOT NULL REFERENCES public.service_areas(id) ON DELETE CASCADE,
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  CHECK (end_time > start_time)
);

CREATE TABLE IF NOT EXISTS public.transporter_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transporter_id UUID NOT NULL UNIQUE REFERENCES public.transporters(id) ON DELETE CASCADE,
  is_online BOOLEAN NOT NULL DEFAULT FALSE,
  current_location GEOGRAPHY(Point, 4326),
  heading_deg NUMERIC(5,2),
  last_ping_at TIMESTAMPTZ,
  active_vehicle_id UUID REFERENCES public.vehicles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 4. PEDIDOS, MULTI-STOP DELIVERY E ROTAS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES public.customers(id),
  transporter_id UUID REFERENCES public.transporters(id),
  vehicle_category_id UUID NOT NULL REFERENCES public.vehicle_categories(id),
  vehicle_id UUID REFERENCES public.vehicles(id),
  status booking_status NOT NULL DEFAULT 'draft',
  is_multi_stop BOOLEAN NOT NULL DEFAULT FALSE,
  is_scheduled BOOLEAN NOT NULL DEFAULT FALSE,
  scheduled_for TIMESTAMPTZ,
  pickup_address TEXT NOT NULL,
  pickup_province TEXT NOT NULL DEFAULT 'Luanda',
  pickup_municipality TEXT,
  pickup_location GEOGRAPHY(Point, 4326),
  pickup_contact_name TEXT,
  pickup_contact_phone TEXT,
  pickup_instructions TEXT,
  currency TEXT NOT NULL DEFAULT 'AOA',
  estimated_price_aoa NUMERIC(14,2) CHECK (estimated_price_aoa IS NULL OR estimated_price_aoa >= 0),
  confirmed_price_aoa NUMERIC(14,2) CHECK (confirmed_price_aoa IS NULL OR confirmed_price_aoa >= 0),
  total_distance_km NUMERIC(10,2),
  total_duration_min INTEGER,
  total_stops INTEGER NOT NULL DEFAULT 1 CHECK (total_stops >= 1),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.booking_stops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  sequence_order INTEGER NOT NULL CHECK (sequence_order >= 1),
  optimized_order INTEGER CHECK (optimized_order IS NULL OR optimized_order >= 1),
  recipient_name TEXT NOT NULL,
  recipient_phone TEXT NOT NULL,
  address TEXT NOT NULL,
  province TEXT NOT NULL DEFAULT 'Luanda',
  municipality TEXT,
  location GEOGRAPHY(Point, 4326),
  unload_instructions TEXT,
  window_start TIMESTAMPTZ,
  window_end TIMESTAMPTZ,
  status stop_status NOT NULL DEFAULT 'pending',
  arrived_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (booking_id, sequence_order)
);

CREATE TABLE IF NOT EXISTS public.booking_stop_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_stop_id UUID NOT NULL REFERENCES public.booking_stops(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  quantity NUMERIC(12,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  delivered_quantity NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (delivered_quantity >= 0),
  unit TEXT NOT NULL DEFAULT 'un',
  weight_kg NUMERIC(12,2) CHECK (weight_kg IS NULL OR weight_kg >= 0),
  volume_m3 NUMERIC(10,2) CHECK (volume_m3 IS NULL OR volume_m3 >= 0),
  special_handling JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.booking_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  transporter_id UUID NOT NULL REFERENCES public.transporters(id),
  vehicle_id UUID REFERENCES public.vehicles(id),
  is_voluntary_area_extension BOOLEAN NOT NULL DEFAULT FALSE,
  extension_acknowledged_at TIMESTAMPTZ,
  match_score NUMERIC(6,2),
  match_reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
  offer_status TEXT NOT NULL CHECK (offer_status IN ('offered', 'accepted', 'rejected', 'expired', 'cancelled')),
  rejection_reason_code rejection_category,
  rejection_notes TEXT,
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.route_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  version INTEGER NOT NULL DEFAULT 1,
  provider TEXT NOT NULL DEFAULT 'osrm',
  distance_km NUMERIC(10,2) NOT NULL CHECK (distance_km >= 0),
  duration_min INTEGER NOT NULL CHECK (duration_min >= 0),
  toll_estimate_aoa NUMERIC(14,2) NOT NULL DEFAULT 0,
  route_geometry GEOGRAPHY(LineString, 4326),
  is_approved_by_customer BOOLEAN NOT NULL DEFAULT FALSE,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (booking_id, version)
);

CREATE TABLE IF NOT EXISTS public.route_waypoints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_plan_id UUID NOT NULL REFERENCES public.route_plans(id) ON DELETE CASCADE,
  booking_stop_id UUID REFERENCES public.booking_stops(id) ON DELETE SET NULL,
  order_index INTEGER NOT NULL CHECK (order_index >= 0),
  label TEXT NOT NULL,
  location GEOGRAPHY(Point, 4326) NOT NULL,
  eta_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.delivery_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  booking_stop_id UUID REFERENCES public.booking_stops(id) ON DELETE SET NULL,
  actor_id UUID REFERENCES public.users(id),
  event_type TEXT NOT NULL,
  description TEXT,
  location GEOGRAPHY(Point, 4326),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  client_event_id TEXT UNIQUE, -- Idempotência para envio offline PWA
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.proof_of_delivery (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_stop_id UUID NOT NULL REFERENCES public.booking_stops(id) ON DELETE CASCADE,
  received_by_name TEXT NOT NULL,
  otp_verified BOOLEAN NOT NULL DEFAULT FALSE,
  signature_path TEXT,
  photo_paths JSONB NOT NULL DEFAULT '[]'::jsonb,
  location GEOGRAPHY(Point, 4326),
  is_partial BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  captured_by UUID REFERENCES public.users(id),
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 5. PENALTY PROTECTION ENGINE E CONTESTAÇÕES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rejection_reasons (
  code rejection_category PRIMARY KEY,
  label_pt TEXT NOT NULL,
  is_penalty_exempt BOOLEAN NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.penalties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transporter_id UUID NOT NULL REFERENCES public.transporters(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  assignment_id UUID REFERENCES public.booking_assignments(id) ON DELETE SET NULL,
  reason_code rejection_category,
  status penalty_status NOT NULL DEFAULT 'pending_review',
  penalty_points NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (penalty_points >= 0),
  decision_explanation TEXT NOT NULL,
  context_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  decided_by UUID REFERENCES public.users(id),
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.penalty_appeals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  penalty_id UUID NOT NULL REFERENCES public.penalties(id) ON DELETE CASCADE,
  transporter_id UUID NOT NULL REFERENCES public.transporters(id) ON DELETE CASCADE,
  justification TEXT NOT NULL,
  evidence_paths JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'under_review', 'accepted', 'rejected')),
  resolution_notes TEXT,
  reviewed_by UUID REFERENCES public.users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 6. PRECIFICAÇÃO, PAGAMENTOS, COMISSÕES E SUBSCRIÇÕES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pricing_quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  vehicle_category_id UUID NOT NULL REFERENCES public.vehicle_categories(id),
  currency TEXT NOT NULL DEFAULT 'AOA',
  base_price_aoa NUMERIC(14,2) NOT NULL,
  distance_price_aoa NUMERIC(14,2) NOT NULL DEFAULT 0,
  stops_price_aoa NUMERIC(14,2) NOT NULL DEFAULT 0,
  waiting_price_aoa NUMERIC(14,2) NOT NULL DEFAULT 0,
  special_services_aoa NUMERIC(14,2) NOT NULL DEFAULT 0,
  additional_fees_aoa NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_price_aoa NUMERIC(14,2) NOT NULL CHECK (total_price_aoa >= 0),
  breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  rules_version TEXT NOT NULL DEFAULT 'v1',
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE RESTRICT,
  customer_id UUID NOT NULL REFERENCES public.customers(id),
  amount_aoa NUMERIC(14,2) NOT NULL CHECK (amount_aoa >= 0),
  currency TEXT NOT NULL DEFAULT 'AOA',
  method TEXT NOT NULL,
  provider_reference TEXT,
  status payment_status NOT NULL DEFAULT 'pending',
  paid_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE RESTRICT,
  transporter_id UUID NOT NULL REFERENCES public.transporters(id),
  gross_amount_aoa NUMERIC(14,2) NOT NULL,
  commission_rate NUMERIC(5,4) NOT NULL CHECK (commission_rate >= 0 AND commission_rate <= 1),
  commission_amount_aoa NUMERIC(14,2) NOT NULL CHECK (commission_amount_aoa >= 0),
  net_transporter_amount_aoa NUMERIC(14,2) NOT NULL CHECK (net_transporter_amount_aoa >= 0),
  rule_source TEXT NOT NULL DEFAULT 'hybrid_default',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  plan_code TEXT NOT NULL,
  plan_name TEXT NOT NULL,
  price_monthly_aoa NUMERIC(14,2) NOT NULL CHECK (price_monthly_aoa >= 0),
  status TEXT NOT NULL CHECK (status IN ('active', 'past_due', 'cancelled', 'trial')),
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 7. NOTIFICAÇÕES, INCIDENTES E AUDITORIA
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'in_app',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  booking_stop_id UUID REFERENCES public.booking_stops(id) ON DELETE SET NULL,
  reported_by UUID NOT NULL REFERENCES public.users(id),
  incident_type TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_resolution', 'resolved', 'closed')),
  resolution_notes TEXT,
  resolved_by UUID REFERENCES public.users(id),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.users(id),
  actor_role user_role,
  module TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  reason TEXT,
  before_state JSONB,
  after_state JSONB,
  ip_address INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- ÍNDICES (RELACIONAIS + POSTGIS GIST)
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_service_areas_transporter ON public.service_areas(transporter_id);
CREATE INDEX IF NOT EXISTS idx_service_areas_center_gist ON public.service_areas USING GIST (center_point);
CREATE INDEX IF NOT EXISTS idx_service_area_boundaries_gist ON public.service_area_boundaries USING GIST (boundary);
CREATE INDEX IF NOT EXISTS idx_transporter_availability_loc_gist ON public.transporter_availability USING GIST (current_location);
CREATE INDEX IF NOT EXISTS idx_bookings_customer ON public.bookings(customer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_transporter ON public.bookings(transporter_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_pickup_gist ON public.bookings USING GIST (pickup_location);
CREATE INDEX IF NOT EXISTS idx_booking_stops_booking ON public.booking_stops(booking_id);
CREATE INDEX IF NOT EXISTS idx_booking_stops_location_gist ON public.booking_stops USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_penalties_transporter ON public.penalties(transporter_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

-- -----------------------------------------------------------------------------
-- TRIGGERS UPDATED_AT
-- -----------------------------------------------------------------------------
DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'users','customers','transporters','transporter_documents',
    'vehicle_categories','vehicles','service_areas','bookings',
    'booking_stops','penalties','penalty_appeals','payments',
    'subscriptions','incidents'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;

-- -----------------------------------------------------------------------------
-- SEED INICIAL DE MOTIVOS DE RECUSA (PENALTY PROTECTION)
-- -----------------------------------------------------------------------------
INSERT INTO public.rejection_reasons (code, label_pt, is_penalty_exempt, description) VALUES
  ('out_of_service_area', 'Fora da área de serviço', TRUE, 'Pedido fora da cobertura geográfica declarada pelo transportador.'),
  ('incompatible_corridor', 'Corredor não autorizado', TRUE, 'Rota fora dos corredores operacionais configurados.'),
  ('vehicle_incompatible', 'Veículo incompatível', TRUE, 'Tipo ou especificações do veículo não correspondem à carga.'),
  ('capacity_exceeded', 'Capacidade excedida', TRUE, 'Peso ou volume superior ao limite técnico registado.'),
  ('unavailable_schedule', 'Fora do horário declarado', TRUE, 'Pedido fora dos horários de disponibilidade configurados.'),
  ('technical_failure', 'Falha técnica / avaria', TRUE, 'Indisponibilidade técnica ou de comunicação devidamente registada.'),
  ('safety_concern', 'Risco de segurança', TRUE, 'Condições inseguras de acesso, descarga ou carga.'),
  ('other_justified', 'Outro motivo justificado', TRUE, 'Motivo operacional sujeito a verificação administrativa.'),
  ('unjustified_refusal', 'Recusa injustificada', FALSE, 'Recusa dentro das áreas, horários e condições previamente aceites.')
ON CONFLICT (code) DO NOTHING;

-- -----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) BASELINE — NEGAÇÃO POR DEFEITO
-- -----------------------------------------------------------------------------
DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'users','customers','transporters','transporter_documents',
    'vehicle_categories','vehicles','service_areas','service_area_boundaries',
    'service_area_vehicle_types','service_area_schedules','transporter_availability',
    'bookings','booking_stops','booking_stop_items','booking_assignments',
    'route_plans','route_waypoints','delivery_events','proof_of_delivery',
    'rejection_reasons','penalties','penalty_appeals','pricing_quotes',
    'payments','commissions','subscriptions','notifications','incidents','audit_logs'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END $$;

-- Função auxiliar de verificação de admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role IN ('admin', 'super_admin') AND is_active = TRUE
  );
$$;

-- Políticas de leitura pública de catálogos de referência
DROP POLICY IF EXISTS vehicle_categories_read_all ON public.vehicle_categories;
CREATE POLICY vehicle_categories_read_all ON public.vehicle_categories
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS rejection_reasons_read_all ON public.rejection_reasons;
CREATE POLICY rejection_reasons_read_all ON public.rejection_reasons
  FOR SELECT USING (TRUE);

-- Políticas base para utilizadores (cada um vê/edita apenas o próprio perfil)
DROP POLICY IF EXISTS users_select_own_or_admin ON public.users;
CREATE POLICY users_select_own_or_admin ON public.users
  FOR SELECT USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS users_update_own_or_admin ON public.users;
CREATE POLICY users_update_own_or_admin ON public.users
  FOR UPDATE USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

-- Auditoria visível apenas para administradores
DROP POLICY IF EXISTS audit_logs_admin_only ON public.audit_logs;
CREATE POLICY audit_logs_admin_only ON public.audit_logs
  FOR SELECT USING (public.is_admin());
