-- CargaAO — Catálogo Oficial de 19 Modelos de Veículos (Angola)
-- Migração não-destrutiva: faz UPSERT dos 19 modelos oficiais e mantém os 4 enums existentes.

INSERT INTO public.vehicle_categories
  (slug, name, vehicle_group, description, base_price_aoa, price_per_km_aoa, price_per_stop_aoa, min_capacity_kg, max_capacity_kg, is_active)
VALUES
  -- 1. Carga Geral (commercial_transport)
  ('open-bed-truck', 'Camião de caixa aberta', 'commercial_transport', 'Transporte de mercadorias em geral, materiais e cargas paletizadas (1 a 3 t).', 55000, 1000, 10000, 1000, 3000, true),
  ('closed-box-truck', 'Camião de caixa fechada (Furgão)', 'commercial_transport', 'Transporte protegido contra chuva e pó para distribuição comercial (3 a 8 t).', 75000, 1250, 14000, 3000, 8000, true),
  ('tautliner', 'Camião de lona (Tautliner)', 'commercial_transport', 'Acesso lateral rápido para carga/descarga de paletes e indústria (8 a 25 t).', 125000, 1850, 22000, 8000, 25000, true),
  ('flatbed-truck', 'Camião plataforma', 'commercial_transport', 'Plataforma aberta para estruturas metálicas, tubos, bobines e equipamentos (8 a 30 t).', 135000, 2000, 24000, 8000, 30000, true),
  ('dump-truck', 'Camião basculante', 'commercial_transport', 'Transporte de agregados, areia, brita e materiais de construção (10 a 30 t).', 95000, 1600, 18000, 10000, 30000, true),

  -- 2. Contentores e Equipamentos (container_transport)
  ('container-20ft', 'Porta-contentores de 20 pés', 'container_transport', 'Transporte de contentor ISO de 20 pés (até 28 t carga útil).', 120000, 1800, 25000, 5000, 28000, true),
  ('container-40ft', 'Porta-contentores de 40 pés', 'container_transport', 'Transporte de contentor ISO de 40 pés / High Cube (até 26–28 t carga útil).', 165000, 2300, 30000, 10000, 28000, true),
  ('sidelifter', 'Camião Sidelifter', 'container_transport', 'Carga e descarga lateral autónoma de contentores sem grua externa (até 30 t).', 240000, 2800, 40000, 10000, 30000, true),
  ('munck', 'Camião Munck (grua articulada)', 'container_transport', 'Carga do veículo de 5 a 20 t; capacidade da grua conforme alcance.', 150000, 2100, 35000, 5000, 20000, true),
  ('lowbed', 'Camião Lowbed (prancha rebaixada)', 'container_transport', 'Prancha rebaixada para máquinas pesadas, escavadoras e carga indivisível (20 a 60 t).', 280000, 3200, 50000, 20000, 60000, true),

  -- 3. Cisternas e Especiais (specialized_transport)
  ('fuel-tanker', 'Camião-cisterna (combustível)', 'specialized_transport', 'Transporte certificado de combustível e derivados (10.000 a 45.000 litros).', 180000, 2500, 30000, 10000, 45000, true),
  ('water-tanker', 'Camião-cisterna (água)', 'specialized_transport', 'Abastecimento de água potável ou industrial (10.000 a 30.000 litros).', 120000, 1800, 22000, 10000, 30000, true),
  ('refrigerated', 'Camião frigorífico', 'specialized_transport', 'Transporte com cadeia de frio controlada (5 a 25 t).', 130000, 1900, 22000, 5000, 25000, true),
  ('glass-carrier', 'Camião porta-vidros', 'specialized_transport', 'Estrutura reforçada e cavalete para vidros e chapas (até 8 t).', 110000, 1700, 20000, 1000, 8000, true),
  ('van', 'Furgão (van de carga)', 'specialized_transport', 'Encomendas, mudanças ligeiras e entregas multidestino urbanas (0,5 a 2,5 t).', 35000, 800, 7500, 500, 2500, true),

  -- 4. Veículos Ligeiros e Especiais (lifting_equipment)
  ('double-cab', 'Cabine dupla (4x4/4x2)', 'lifting_equipment', 'Serviços de apoio com 5 lugares + caixa de carga aberta (até 1,5 t).', 28000, 650, 5000, 100, 1500, true),
  ('light-cargo', 'Mercadoria ligeiro (pequena carga)', 'lifting_equipment', 'Entregas urbanas rápidas e pequenas cargas comerciais (até 1 t).', 22000, 550, 4500, 100, 1000, true),
  ('tow-truck', 'Pronto-socorro (reboque e assistência)', 'lifting_equipment', 'Reboque e assistência de veículos ligeiros e médios (até 5 t).', 65000, 1500, 10000, 500, 5000, true),
  ('ambulance', 'Ambulância', 'lifting_equipment', 'Transporte de doentes e emergência (equipada, conforme categoria).', 45000, 1200, 0, 100, 1000, true)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  vehicle_group = EXCLUDED.vehicle_group,
  description = EXCLUDED.description,
  base_price_aoa = EXCLUDED.base_price_aoa,
  price_per_km_aoa = EXCLUDED.price_per_km_aoa,
  price_per_stop_aoa = EXCLUDED.price_per_stop_aoa,
  min_capacity_kg = EXCLUDED.min_capacity_kg,
  max_capacity_kg = EXCLUDED.max_capacity_kg,
  is_active = true;

-- Desactiva categorias antigas substituídas pela grelha oficial (sem apagar registos históricos)
UPDATE public.vehicle_categories
SET is_active = false
WHERE slug NOT IN (
  'open-bed-truck', 'closed-box-truck', 'tautliner', 'flatbed-truck', 'dump-truck',
  'container-20ft', 'container-40ft', 'sidelifter', 'munck', 'lowbed',
  'fuel-tanker', 'water-tanker', 'refrigerated', 'glass-carrier', 'van',
  'double-cab', 'light-cargo', 'tow-truck', 'ambulance'
);
