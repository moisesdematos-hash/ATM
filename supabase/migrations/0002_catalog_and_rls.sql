-- =============================================================================
-- CargaAO — Migração 0002: Catálogo de Veículos (Angola) e Políticas RLS
-- =============================================================================

-- Seed idempotente das 18 categorias de veículos e equipamentos (valores ref. AOA)
INSERT INTO public.vehicle_categories (
  slug, name, vehicle_group, description,
  base_price_aoa, price_per_km_aoa, price_per_stop_aoa,
  min_capacity_kg, max_capacity_kg, is_active
) VALUES
  -- Transporte de contentores
  ('container-20ft', 'Camião porta-contentores 20 pés', 'container_transport', 'Transporte de contentor ISO de 20 pés (ex.: Porto de Luanda ↔ Viana).', 120000, 1800, 25000, 5000, 28000, TRUE),
  ('container-40ft', 'Camião porta-contentores 40 pés', 'container_transport', 'Transporte de contentor ISO de 40 pés / High Cube.', 165000, 2300, 30000, 10000, 35000, TRUE),
  ('sidelifter', 'SIDELIFTER', 'container_transport', 'Camião com sistema lateral de carga e descarga autónoma de contentores.', 240000, 2800, 40000, 10000, 36000, TRUE),

  -- Equipamentos de elevação
  ('munck', 'MUNCK', 'lifting_equipment', 'Camião com guindaste articulado para carga, descarga e movimentação.', 150000, 2100, 35000, 2000, 15000, TRUE),
  ('munck-dual-arm', 'MUNCK com dois braços', 'lifting_equipment', 'Equipamento de elevação reforçado com dois braços articulados.', 210000, 2600, 45000, 4000, 22000, TRUE),
  ('marlift', 'MARLIFT', 'lifting_equipment', 'Sistema especializado de içamento e movimentação de cargas pesadas.', 230000, 2700, 45000, 5000, 25000, TRUE),
  ('liftgate-truck', 'Camião com plataforma elevatória', 'lifting_equipment', 'Plataforma elevatória traseira ideal para paletes e distribuição urbana.', 75000, 1200, 15000, 1000, 8000, TRUE),
  ('crane', 'Grua', 'lifting_equipment', 'Grua móvel para operações industriais, estaleiros e içamento vertical.', 320000, 3500, 60000, 5000, 80000, TRUE),

  -- Transporte especializado
  ('lowbed', 'LOWBED', 'specialized_transport', 'Prancha rebaixada para máquinas pesadas, escavadoras e carga indivisível.', 280000, 3200, 50000, 10000, 60000, TRUE),
  ('tow-truck', 'Pronto-socorro', 'specialized_transport', 'Reboque e transporte assistido de viaturas ligeiras e pesadas.', 65000, 1500, 10000, 500, 12000, TRUE),
  ('dump-truck', 'Camião basculante', 'specialized_transport', 'Transporte de agregados, areia, brita e materiais de construção.', 95000, 1600, 18000, 5000, 30000, TRUE),
  ('refrigerated', 'Camião frigorífico', 'specialized_transport', 'Transporte com cadeia de frio controlada para alimentares e fármacos.', 130000, 1900, 22000, 1000, 20000, TRUE),
  ('tanker', 'Cisterna', 'specialized_transport', 'Transporte de líquidos, água potável ou produtos autorizados.', 140000, 2000, 25000, 3000, 30000, TRUE),

  -- Transporte comercial
  ('general-cargo', 'Camião de carga geral', 'commercial_transport', 'Camião aberto ou fechado para mercadorias paletizadas e distribuição.', 80000, 1300, 15000, 2000, 18000, TRUE),
  ('van', 'Furgão', 'commercial_transport', 'Ideal para encomendas, mudanças ligeiras e entregas multidestino urbanas.', 35000, 800, 7500, 300, 2500, TRUE),
  ('pickup', 'Carrinha', 'commercial_transport', 'Carrinha aberta/caixa fechada para entregas ágeis em Luanda.', 25000, 650, 5000, 200, 1500, TRUE),
  ('commercial-vehicle', 'Viatura comercial', 'commercial_transport', 'Viatura ligeira autorizada para carga expressa e distribuição comercial.', 18000, 500, 4000, 50, 800, TRUE),
  ('other-authorized', 'Outro veículo autorizado', 'commercial_transport', 'Categoria extensível para veículos especiais mediante aprovação admin.', 50000, 1000, 10000, 100, 15000, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- -----------------------------------------------------------------------------
-- POLÍTICAS RLS: CLIENTES, TRANSPORTADORES, DOCUMENTOS E VEÍCULOS
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS customers_own_or_admin ON public.customers;
CREATE POLICY customers_own_or_admin ON public.customers
  FOR ALL USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS transporters_select_own_or_admin ON public.transporters;
CREATE POLICY transporters_select_own_or_admin ON public.transporters
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin() OR verification = 'verified');

DROP POLICY IF EXISTS transporters_write_own_or_admin ON public.transporters;
CREATE POLICY transporters_write_own_or_admin ON public.transporters
  FOR INSERT WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS transporters_update_own_or_admin ON public.transporters;
CREATE POLICY transporters_update_own_or_admin ON public.transporters
  FOR UPDATE USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS transporter_documents_own_or_admin ON public.transporter_documents;
CREATE POLICY transporter_documents_own_or_admin ON public.transporter_documents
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

DROP POLICY IF EXISTS vehicles_select_active_or_owner ON public.vehicles;
CREATE POLICY vehicles_select_active_or_owner ON public.vehicles
  FOR SELECT USING (
    public.is_admin()
    OR (is_active = TRUE AND verification = 'verified')
    OR EXISTS (
      SELECT 1 FROM public.transporters t
      WHERE t.id = transporter_id AND t.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS vehicles_write_own_or_admin ON public.vehicles;
CREATE POLICY vehicles_write_own_or_admin ON public.vehicles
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
