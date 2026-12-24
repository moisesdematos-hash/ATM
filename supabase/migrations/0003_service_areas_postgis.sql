-- =============================================================================
-- CargaAO — Migração 0003: Service Area Manager, PostGIS e Políticas RLS
-- =============================================================================

-- Função determinística PostGIS para verificar se um ponto está dentro de uma
-- área de serviço activa (por polígono de fronteira OU raio máximo em km).
CREATE OR REPLACE FUNCTION public.is_point_in_service_area(
  p_service_area_id UUID,
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.service_areas sa
    WHERE sa.id = p_service_area_id
      AND sa.is_active = TRUE
      AND (
        sa.is_temporarily_suspended = FALSE
        OR (sa.suspended_until IS NOT NULL AND sa.suspended_until <= NOW())
      )
      AND (
        -- Cobertura por polígono explícito (service_area_boundaries)
        EXISTS (
          SELECT 1
          FROM public.service_area_boundaries b
          WHERE b.service_area_id = sa.id
            AND ST_Covers(
              b.boundary,
              ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography
            )
        )
        -- Ou cobertura por raio máximo a partir do centro declarado
        OR (
          sa.center_point IS NOT NULL
          AND sa.max_radius_km IS NOT NULL
          AND ST_DWithin(
            sa.center_point,
            ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
            sa.max_radius_km * 1000.0
          )
        )
      )
  );
$$;

-- Histórico de alterações de áreas de serviço (auditoria obrigatória)
CREATE TABLE IF NOT EXISTS public.service_area_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_area_id UUID NOT NULL REFERENCES public.service_areas(id) ON DELETE CASCADE,
  changed_by UUID REFERENCES public.users(id),
  change_type TEXT NOT NULL,
  previous_state JSONB,
  new_state JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.service_area_history ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- POLÍTICAS RLS: ÁREAS DE SERVIÇO, FRONTEIRAS, HORÁRIOS E DISPONIBILIDADE
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS service_areas_own_or_admin ON public.service_areas;
CREATE POLICY service_areas_own_or_admin ON public.service_areas
  FOR ALL USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.transporters t
      WHERE t.id = transporter_id AND t.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.transporters t
      WHERE t.id = transporter_id AND t.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS service_area_boundaries_own_or_admin ON public.service_area_boundaries;
CREATE POLICY service_area_boundaries_own_or_admin ON public.service_area_boundaries
  FOR ALL USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.service_areas sa
      JOIN public.transporters t ON t.id = sa.transporter_id
      WHERE sa.id = service_area_id AND t.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.service_areas sa
      JOIN public.transporters t ON t.id = sa.transporter_id
      WHERE sa.id = service_area_id AND t.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS service_area_vehicle_types_own_or_admin ON public.service_area_vehicle_types;
CREATE POLICY service_area_vehicle_types_own_or_admin ON public.service_area_vehicle_types
  FOR ALL USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.service_areas sa
      JOIN public.transporters t ON t.id = sa.transporter_id
      WHERE sa.id = service_area_id AND t.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.service_areas sa
      JOIN public.transporters t ON t.id = sa.transporter_id
      WHERE sa.id = service_area_id AND t.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS service_area_schedules_own_or_admin ON public.service_area_schedules;
CREATE POLICY service_area_schedules_own_or_admin ON public.service_area_schedules
  FOR ALL USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.service_areas sa
      JOIN public.transporters t ON t.id = sa.transporter_id
      WHERE sa.id = service_area_id AND t.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.service_areas sa
      JOIN public.transporters t ON t.id = sa.transporter_id
      WHERE sa.id = service_area_id AND t.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS service_area_history_own_or_admin ON public.service_area_history;
CREATE POLICY service_area_history_own_or_admin ON public.service_area_history
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.service_areas sa
      JOIN public.transporters t ON t.id = sa.transporter_id
      WHERE sa.id = service_area_id AND t.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS transporter_availability_own_or_admin ON public.transporter_availability;
CREATE POLICY transporter_availability_own_or_admin ON public.transporter_availability
  FOR ALL USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.transporters t
      WHERE t.id = transporter_id AND t.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.transporters t
      WHERE t.id = transporter_id AND t.user_id = auth.uid()
    )
  );
