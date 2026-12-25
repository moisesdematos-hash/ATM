# CargaAO — Plataforma de Transporte de Cargas Angola

Plataforma modular mobile-first (PWA) para transporte de mercadorias, equipamentos especializados e logística multidestino em Angola (lançamento inicial: **Luanda**).

- **Idioma:** `pt-AO`
- **Moeda:** Kwanza (`AOA`)
- **Fuso horário:** `Africa/Luanda`
- **Stack:** Next.js 15 (App Router), TypeScript (`strict`), Tailwind CSS v4, Supabase (PostgreSQL + PostGIS + Auth + Storage + Realtime), Zod, Vitest e Playwright.

## Interfaces (4 Portais)
- `/` — Landing page e acesso rápido
- `/cliente` — Multi-Stop Delivery, Smart Pricing Engine (AOA) e catálogo de 18 veículos/equipamentos
- `/transportador` — **AS MINHAS ÁREAS DE SERVIÇO**, Penalty Protection Engine e cadastro/checklist documental
- `/empresa` — Centros de custo, rotas recorrentes e planos de subscrição B2B
- `/admin` — KPIs, matriz dos 20 módulos e explicabilidade de decisões automáticas
- `/login` — Autenticação via Supabase Auth

## APIs REST (`/api/v1`)
- `GET /api/v1/health`
- `GET /api/v1/vehicle-categories?group=...`
- `POST /api/v1/service-areas/evaluate`
- `POST /api/v1/penalties/evaluate`
- `POST /api/v1/pricing/quote`
- `POST /api/v1/routes/optimize`

## Ordem de Execução das Migrações no Supabase (SQL Editor)
Todas as migrações são idempotentes e não contêm operações destrutivas (`DROP TABLE`):
1. `supabase/migrations/0001_foundation.sql`
2. `supabase/migrations/0002_catalog_and_rls.sql`
3. `supabase/migrations/0003_service_areas_postgis.sql`
4. `supabase/migrations/0004_penalty_protection_rls.sql`
5. `supabase/migrations/0005_bookings_pricing_rls.sql`
6. `supabase/migrations/0006_multi_stop_pod_rls.sql`
7. `supabase/migrations/0007_payments_subscriptions_rls.sql`
8. `supabase/migrations/0008_supabase_grants.sql`
9. `supabase/migrations/0009_messaging_rls.sql`
10. `supabase/migrations/0010_auth_user_sync.sql`

## Comandos
```bash
pnpm dev        # Desenvolvimento local
pnpm typecheck  # Verificação TypeScript strict
pnpm lint       # ESLint
pnpm test       # Testes unitários e de integração (Vitest)
pnpm build      # Build de produção
```

## Variáveis de Ambiente
Copie `.env.example` para `.env.local` e configure as chaves do Supabase. **Nunca commite `.env.local` nem exponha `SUPABASE_SERVICE_ROLE_KEY` no cliente.**
