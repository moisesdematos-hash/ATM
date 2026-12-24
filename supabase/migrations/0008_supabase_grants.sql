-- =============================================================================
-- CargaAO — Migração 0008: Privilégios mínimos (GRANTS) para Supabase PostgREST
-- Nota: RLS continua 100% activo em todas as tabelas; estes GRANTs apenas
-- permitem que o PostgREST chegue à avaliação das políticas RLS.
-- =============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Catálogos públicos de referência (leitura)
GRANT SELECT ON public.vehicle_categories TO anon, authenticated;
GRANT SELECT ON public.rejection_reasons TO anon, authenticated;

-- Utilizadores autenticados (cada acção é estritamente filtrada pelas políticas RLS)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Funções auxiliares usadas em políticas RLS e consultas PostGIS
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_point_in_service_area(UUID, DOUBLE PRECISION, DOUBLE PRECISION) TO authenticated;
