import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  MapPin,
  Route,
  Shield,
  ShieldCheck,
  Truck,
  UserRound,
} from "lucide-react";
import { APP_CONFIG } from "@/shared/config/app";
import { PLATFORM_MODULES } from "@/shared/config/modules";
import { VEHICLE_CATALOG } from "@/modules/vehicles/catalog";
import { BOOKING_STATUSES } from "@/shared/domain/booking-lifecycle";
import { LuandaCorridorVisual } from "@/components/landing/luanda-corridor-visual";
import { FleetShowcase } from "@/components/landing/fleet-showcase";
import { FaqAccordion } from "@/components/landing/faq-accordion";
import { ThemeToggle } from "@/components/theme-toggle";

const PORTALS = [
  {
    href: "/cliente",
    code: "01",
    title: "Aplicação do Cliente",
    description:
      "Peça camiões, equipamentos especializados e entregas multidestino com discriminação transparente em AOA.",
    audience: "Particulares · Comerciantes",
    icon: UserRound,
  },
  {
    href: "/transportador",
    code: "02",
    title: "Aplicação do Transportador",
    description:
      "Configure As Minhas Áreas de Serviço, registe veículos e trabalhe com protecção real contra penalizações indevidas.",
    audience: "Independentes · Frotas",
    icon: Truck,
  },
  {
    href: "/empresa",
    code: "03",
    title: "Portal Empresarial",
    description:
      "Centros de custo, rotas recorrentes, colaboradores e planos de subscrição com comissão reduzida.",
    audience: "B2B · Armazéns · Importadores",
    icon: Building2,
  },
  {
    href: "/admin",
    code: "04",
    title: "Consola Administrativa",
    description:
      "Validação documental, auditoria de penalizações, monitorização de rotas, tarifas e explicabilidade.",
    audience: "Operações Angola",
    icon: Shield,
  },
] as const;

const PILLARS = [
  {
    number: "01",
    icon: MapPin,
    title: "Service Area Manager",
    description:
      "Cada transportador declara província, município, raio, categorias e corredores. A plataforma valida a rota inteira — recolha, pontos intermédios e destino — antes de enviar qualquer oferta.",
  },
  {
    number: "02",
    icon: ShieldCheck,
    title: "Penalty Protection Engine",
    description:
      "Recusar ou não responder a pedidos fora da cobertura declarada nunca reduz a classificação. Falhas técnicas e extensões voluntárias são sempre isentas e auditáveis.",
  },
  {
    number: "03",
    icon: Route,
    title: "Multi-Stop Delivery",
    description:
      "Uma origem e múltiplos destinos num único pedido. Controlo de entregas parciais, Proof of Delivery individual (OTP, assinatura, foto, GPS) e finalização só após resolução total.",
  },
] as const;

const STEPS = [
  {
    step: "01",
    title: "Defina a carga, o veículo e os destinos",
    description:
      "Escolha entre 18 categorias — de carrinhas a SIDELIFTER, MUNCK e LOWBED — e adicione uma ou várias paragens em Luanda.",
  },
  {
    step: "02",
    title: "Confirme o preço transparente em AOA",
    description:
      "O Smart Pricing Engine discrimina tarifa base, distância, paragens, espera e serviços especiais. Após aprovação, o valor fica bloqueado.",
  },
  {
    step: "03",
    title: "Acompanhe cada entrega com comprovativo",
    description:
      "Matching determinístico com transportadores cobertos na rota, tracking durante a viagem e POD individual por cada destinatário.",
  },
] as const;

const MULTI_STOP_DEMO = [
  { stop: "ORIGEM", zone: "Armazém em Viana", note: "Carga consolidada e conferida", state: "Pronto" },
  { stop: "01", zone: "Talatona", note: "Descarga paletizada · OTP verificado", state: "Entregue" },
  { stop: "02", zone: "Benfica", note: "Entrega parcial · saldo registado", state: "Parcial" },
  { stop: "03", zone: "Kilamba", note: "Em rota · janela confirmada", state: "Em trânsito" },
  { stop: "04", zone: "Cacuaco", note: "Aguarda chegada e POD individual", state: "Pendente" },
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--ed-bg)] text-[var(--ed-ink)]">
      {/* 1. HEADER STICKY MINIMALISTA */}
      <header className="sticky top-0 z-40 border-b border-[var(--ed-border)]/80 bg-[var(--ed-bg)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EA580C] text-white">
              <Truck className="h-4 w-4" />
            </div>
            <div className="leading-none">
              <span className="font-display text-base font-bold tracking-tight">
                {APP_CONFIG.name}
              </span>
              <span className="ml-2 hidden font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ed-muted)] sm:inline">
                Luanda · AO
              </span>
            </div>
          </Link>

          <nav
            aria-label="Navegação principal"
            className="hidden items-center gap-7 text-xs font-medium text-[var(--ed-muted)] md:flex"
          >
            <a href="#solucao" className="transition hover:text-[var(--ed-ink)]">
              Solução
            </a>
            <a href="#frota" className="transition hover:text-[var(--ed-ink)]">
              Frota
            </a>
            <a href="#multidestino" className="transition hover:text-[var(--ed-ink)]">
              Multidestino
            </a>
            <a href="#portais" className="transition hover:text-[var(--ed-ink)]">
              Portais
            </a>
            <a href="#faq" className="transition hover:text-[var(--ed-ink)]">
              FAQ
            </a>
            <Link href="/baixar" className="font-semibold text-[#EA580C] transition hover:text-orange-400">
              Baixar Apps
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-xs font-medium text-[var(--ed-muted)] transition hover:text-[var(--ed-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              Entrar
            </Link>
            <Link
              href="/cliente"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-orange-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            >
              Pedir transporte
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main id="conteudo-principal">
        {/* 2. HERO ASSIMÉTRICO DE ALTO IMPACTO */}
        <section className="editorial-grid relative border-b border-[var(--ed-border)]">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-24">
            <div className="lg:col-span-7">
              <p className="animate-fade-up inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#EA580C]">
                <span className="h-px w-6 bg-[#EA580C]" />
                Logística de Cargas &amp; Equipamentos · Angola
              </p>

              <h1 className="animate-fade-up-delay-1 mt-5 font-display text-4xl font-bold leading-[1.06] tracking-tight text-[var(--ed-ink)] sm:text-5xl lg:text-6xl">
                Carga certa.
                <br />
                Rota justa.
                <br />
                <span className="text-[#EA580C]">Preço em Kwanzas.</span>
              </h1>

              <p className="animate-fade-up-delay-2 mt-6 max-w-xl text-base leading-relaxed text-[var(--ed-muted)] sm:text-lg">
                Conectamos mercadorias, contentores e equipamentos pesados em
                Luanda com cobertura geográfica declarada, protecção contra
                penalizações indevidas e entregas multidestino com comprovativo
                individual por paragem.
              </p>

              <div className="animate-fade-up-delay-2 mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/cliente"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-orange-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                >
                  Pedir transporte agora
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/transportador"
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--ed-border-strong)] bg-[var(--ed-surface)] px-6 py-3.5 text-sm font-semibold text-[var(--ed-ink)] transition hover:border-[#EA580C]/60 hover:bg-[var(--ed-surface-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                >
                  Sou transportador
                  <ArrowUpRight className="h-4 w-4 text-[var(--ed-muted)]" />
                </Link>
              </div>

              {/* Indicadores estritamente factuais da plataforma */}
              <dl className="mt-10 grid max-w-xl grid-cols-2 gap-6 border-t border-[var(--ed-border)] pt-6 sm:grid-cols-4">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--ed-muted)]">
                    Categorias
                  </dt>
                  <dd className="mt-1 font-display text-2xl font-bold text-[var(--ed-ink)]">
                    {VEHICLE_CATALOG.length}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--ed-muted)]">
                    Módulos
                  </dt>
                  <dd className="mt-1 font-display text-2xl font-bold text-[var(--ed-ink)]">
                    {PLATFORM_MODULES.length}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--ed-muted)]">
                    Estados
                  </dt>
                  <dd className="mt-1 font-display text-2xl font-bold text-[var(--ed-ink)]">
                    {BOOKING_STATUSES.length}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--ed-muted)]">
                    Moeda
                  </dt>
                  <dd className="mt-1 font-display text-2xl font-bold text-[#EA580C]">
                    {APP_CONFIG.currency}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-5">
              <LuandaCorridorVisual />
            </div>
          </div>
        </section>

        {/* 3. FAIXA DE COBERTURA E CONTEXTO OPERACIONAL */}
        <section
          aria-label="Zonas de operação iniciais"
          className="border-b border-[var(--ed-border)] bg-[var(--ed-surface)]/60"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ed-muted)] sm:px-6 lg:px-8">
            <span>Lançamento operacional: Luanda</span>
            <span className="text-[var(--ed-ink)]">
              Porto · Viana · Talatona · Benfica · Kilamba · Cacuaco · Cazenga
            </span>
            <span>Fuso: {APP_CONFIG.timezone}</span>
          </div>
        </section>

        {/* 4. OS 3 PILARES DIFERENCIADORES */}
        <section
          id="solucao"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
        >
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#EA580C]">
              Por que o CargaAO é diferente
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Justiça para quem transporta. Transparência para quem envia.
            </h2>
          </div>

          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-border)] md:grid-cols-3">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <article
                  key={pillar.number}
                  className="bg-[var(--ed-bg)] p-7 transition hover:bg-[var(--ed-surface)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[var(--ed-muted)]">
                      {pillar.number}
                    </span>
                    <Icon className="h-5 w-5 text-[#EA580C]" />
                  </div>
                  <h3 className="mt-6 font-display text-xl font-semibold text-[var(--ed-ink)]">
                    {pillar.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--ed-muted)]">
                    {pillar.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* 5. COMO FUNCIONA */}
        <section className="border-y border-[var(--ed-border)] bg-[var(--ed-surface)]/50">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#EA580C]">
              Como funciona
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Do pedido ao comprovativo em três passos
            </h2>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {STEPS.map((item) => (
                <div key={item.step} className="border-t border-[var(--ed-border-strong)] pt-5">
                  <span className="font-mono text-xs font-semibold text-[#EA580C]">
                    PASSO {item.step}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-semibold text-[var(--ed-ink)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ed-muted)]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. CATÁLOGO REAL DE FROTA (18 CATEGORIAS) */}
        <section
          id="frota"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#EA580C]">
                Catálogo dinâmico
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                18 categorias de veículos e equipamentos
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ed-muted)]">
                Valores de referência em Kwanzas (AOA) sincronizados com a base
                de dados operacional da plataforma.
              </p>
            </div>
            <Link
              href="/cliente"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#EA580C] hover:text-orange-400"
            >
              Abrir simulador completo
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10">
            <FleetShowcase />
          </div>
        </section>

        {/* 7. DEMONSTRAÇÃO MULTIDESTINO */}
        <section
          id="multidestino"
          className="border-y border-[var(--ed-border)] bg-[var(--ed-surface)]/50"
        >
          <div className="mx-auto grid max-w-7xl items-start gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#EA580C]">
                Multi-Stop Delivery
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Um único pedido. Vários destinos controlados.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[var(--ed-muted)]">
                Ideal para distribuição comercial, armazéns e abastecimento de
                lojas. Adicione, remova ou reordene paragens com cálculo de rota
                pelo Route Optimizer — que nunca altera os destinos sem
                autorização do cliente.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-[var(--ed-ink)]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Comprovativo individual por destino (OTP, assinatura, foto, GPS)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Entregas parciais com controlo de mercadoria restante
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Fecho global apenas quando todas as paragens forem resolvidas
                </li>
              </ul>
              <Link
                href="/cliente"
                className="mt-8 inline-flex items-center gap-2 rounded-xl border border-[var(--ed-border-strong)] bg-[var(--ed-bg)] px-5 py-3 text-xs font-semibold text-[var(--ed-ink)] transition hover:border-[#EA580C]/60"
              >
                Testar pedido multidestino
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="lg:col-span-7">
              <div className="divide-y divide-[var(--ed-border)] overflow-hidden rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-bg)]">
                {MULTI_STOP_DEMO.map((row) => (
                  <div
                    key={row.stop}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                  >
                    <div className="flex items-center gap-4">
                      <span className="w-16 shrink-0 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#EA580C]">
                        {row.stop}
                      </span>
                      <div>
                        <p className="font-display text-sm font-semibold text-[var(--ed-ink)]">
                          {row.zone}
                        </p>
                        <p className="text-xs text-[var(--ed-muted)]">{row.note}</p>
                      </div>
                    </div>
                    <span className="rounded-full border border-[var(--ed-border)] bg-[var(--ed-surface)] px-2.5 py-1 font-mono text-[10px] text-[var(--ed-muted)]">
                      {row.state}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 8. ECOSSISTEMA — 4 PORTAIS REAIS */}
        <section
          id="portais"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
        >
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#EA580C]">
              Quatro interfaces integradas
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Entre no perfil certo para a sua operação
            </h2>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {PORTALS.map((portal) => {
              const Icon = portal.icon;
              return (
                <Link
                  key={portal.href}
                  href={portal.href}
                  className="group flex flex-col justify-between rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)]/70 p-7 transition hover:border-[#EA580C]/60 hover:bg-[var(--ed-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-[var(--ed-muted)]">
                        {portal.code} · {portal.audience}
                      </span>
                      <Icon className="h-5 w-5 text-[#EA580C]" />
                    </div>
                    <h3 className="mt-5 font-display text-xl font-semibold text-[var(--ed-ink)] transition group-hover:text-[#EA580C]">
                      {portal.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ed-muted)]">
                      {portal.description}
                    </p>
                  </div>
                  <div className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ed-ink)] group-hover:text-[#EA580C]">
                    Abrir portal
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 9. FAQ */}
        <section
          id="faq"
          className="border-t border-[var(--ed-border)] bg-[var(--ed-surface)]/40"
        >
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#EA580C]">
                Perguntas frequentes
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight">
                Regras claras antes da primeira viagem
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ed-muted)]">
                Todas as decisões críticas de cobertura, preço e penalização são
                determinísticas, explicáveis e auditáveis.
              </p>
            </div>
            <div className="lg:col-span-8">
              <FaqAccordion />
            </div>
          </div>
        </section>

        {/* 10. CTA FINAL */}
        <section className="border-t border-[var(--ed-border)]">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="rounded-2xl border border-[#EA580C]/40 bg-[var(--ed-surface)] p-8 sm:p-12 lg:flex lg:items-center lg:justify-between lg:gap-10">
              <div className="max-w-2xl">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#EA580C]">
                  Pronto para operar em Luanda
                </p>
                <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                  Comece a transportar com previsibilidade e respeito por quem
                  está na estrada.
                </h2>
              </div>
              <div className="mt-8 flex flex-wrap gap-3 lg:mt-0 lg:shrink-0">
                <Link
                  href="/cliente"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-orange-500"
                >
                  Pedir transporte
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/empresa"
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--ed-border-strong)] px-6 py-3.5 text-sm font-semibold text-[var(--ed-ink)] transition hover:border-[#EA580C]/60"
                >
                  Portal empresarial
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* RODAPÉ ESTRUTURADO */}
      <footer className="border-t border-[var(--ed-border)] bg-[var(--ed-bg)]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 text-xs text-[var(--ed-muted)] sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div>
            <div className="flex items-center gap-2 text-[var(--ed-ink)]">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EA580C] text-white">
                <Truck className="h-3.5 w-3.5" />
              </div>
              <span className="font-display text-sm font-bold">
                {APP_CONFIG.name}
              </span>
            </div>
            <p className="mt-3 leading-relaxed">
              Plataforma de transporte de mercadorias, equipamentos pesados e
              logística multidestino adaptada a Angola.
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ed-ink)]">
              Plataforma
            </p>
            <ul className="mt-3 space-y-2">
              <li><Link href="/cliente" className="hover:text-[var(--ed-ink)]">Aplicação do Cliente</Link></li>
              <li><Link href="/transportador" className="hover:text-[var(--ed-ink)]">Aplicação do Transportador</Link></li>
              <li><Link href="/empresa" className="hover:text-[var(--ed-ink)]">Portal Empresarial</Link></li>
              <li><Link href="/admin" className="hover:text-[var(--ed-ink)]">Consola Administrativa</Link></li>
              <li><Link href="/baixar" className="font-semibold text-[#EA580C] hover:text-orange-400">Baixar Apps (PWA)</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ed-ink)]">
              Módulos Chave
            </p>
            <ul className="mt-3 space-y-2">
              <li><a href="#solucao" className="hover:text-[var(--ed-ink)]">Service Area Manager</a></li>
              <li><a href="#solucao" className="hover:text-[var(--ed-ink)]">Penalty Protection Engine</a></li>
              <li><a href="#multidestino" className="hover:text-[var(--ed-ink)]">Multi-Stop Delivery</a></li>
              <li><a href="#frota" className="hover:text-[var(--ed-ink)]">Catálogo de Frota (18)</a></li>
            </ul>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ed-ink)]">
              Região &amp; Moeda
            </p>
            <ul className="mt-3 space-y-2 font-mono text-[11px]">
              <li>Luanda, Angola</li>
              <li>Idioma: {APP_CONFIG.locale}</li>
              <li>Moeda: {APP_CONFIG.currency} (Kwanza)</li>
              <li>Fuso: {APP_CONFIG.timezone}</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[var(--ed-border)] px-4 py-5 text-center text-[11px] text-[var(--ed-muted)]">
          © {new Date().getFullYear()} {APP_CONFIG.name} — Transporte de Cargas Angola.
        </div>
      </footer>
    </div>
  );
}
