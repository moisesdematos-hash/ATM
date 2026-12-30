-- =============================================================================
-- CargaAO — Migração 0012: Alertas Viários em Tempo Real (Supabase Realtime)
-- Não-destrutiva. Permite a clientes e motoristas partilhar
-- engarrafamentos, radares, buracos, op. stop, obstruções e acidentes ao vivo.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.road_hazards (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN (
    'traffic_jam', 'radar', 'pothole', 'no_lighting', 'stop_check',
    'road_obstruction', 'accident', 'school_zone', 'imminent_danger'
  )),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  zone TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  reported_by TEXT NOT NULL DEFAULT 'comunidade',
  confirm_count INTEGER NOT NULL DEFAULT 1,
  gone_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_road_hazards_active_created
  ON public.road_hazards (is_active, created_at DESC);

ALTER TABLE public.road_hazards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "road_hazards_select_public" ON public.road_hazards;
CREATE POLICY "road_hazards_select_public"
  ON public.road_hazards
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "road_hazards_insert_public" ON public.road_hazards;
CREATE POLICY "road_hazards_insert_public"
  ON public.road_hazards
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "road_hazards_update_votes" ON public.road_hazards;
CREATE POLICY "road_hazards_update_votes"
  ON public.road_hazards
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE ON public.road_hazards TO anon, authenticated;

-- Activar Realtime na tabela (ignora erro se já estiver adicionada)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.road_hazards;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
