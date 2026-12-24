import Link from "next/link";
import {
  Building2,
  MapPin,
  Route,
  Shield,
  ShieldCheck,
  Truck,
  UserRound,
} from "lucide-react";
import { APP_CONFIG } from "@/shared/config/app";
import { PLATFORM_MODULES } from "@/shared/config/modules";

const PORTALS = [
  {
    href: "/cliente",
    title: "Aplicação do Cliente",
    description:
      "Solicite camiões, equipamentos especializados e entregas multidestino com preço transparente em AOA.",
    icon: UserRound,
    badge: "Particulares & Comerciantes",
  },
  {
    href: "/transportador",
    title: "Aplicação do Transportador",
    description:
      "Configure As Minhas Áreas de Serviço, proteja a sua reputação e receba apenas pedidos compatíveis.",
    icon: Truck,
    badge: "Frotas & Independentes",
  },
  {
    href: "/empresa",
    title: "Portal Empresarial",
    description:
      "Multi-conta, colaboradores, centros de custo, pedidos recorrentes e acompanhamento consolidado.",
    icon: Building2,
    badge: "B2B & Armazéns",
  },
  {
    href: "/admin",
    title: "Painel Administrativo",
    description:
      "Validação documental, auditoria de penalizações, monitorização de rotas e decisões explicáveis.",
    icon: Shield,
    badge: "Operações Angola",
  },
] as const;

export default function HomePage() {
  const activeCount = PLATFORM_MODULES.filter(
    (m) => m.status === "active_foundation"
  ).length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600 text-white shadow-lg shadow-orange-600/20">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold leading-none tracking-tight">
                {APP_CONFIG.name}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Luanda • Angola • {APP_CONFIG.currency}
              </p>
            </div>
          </div>
          <Link
            href="/login"
            className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-500"
          >
            Entrar
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <section className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-400">
            Fase 1 — Fundação Técnica Activa ({activeCount}/
            {PLATFORM_MODULES.length} módulos)
          </span>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Transporte de cargas, equipamentos e logística multidestino para{" "}
            <span className="text-orange-500">Angola</span>
          </h1>
          <p className="mt-4 text-base text-slate-300 sm:text-lg">
            Simplicidade operacional com cobertura geográfica justa, protecção
            contra penalizações indevidas e comprovativos individuais por
            destino. Fuso horário: <strong>{APP_CONFIG.timezone}</strong>.
          </p>
        </section>

        <section className="mt-10 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <MapPin className="h-5 w-5 text-orange-500" />
            <h2 className="mt-3 font-semibold">Service Area Manager</h2>
            <p className="mt-1 text-sm text-slate-400">
              Cobertura por província, município, comuna, bairro, raio e
              corredor operacional.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <h2 className="mt-3 font-semibold">Penalty Protection Engine</h2>
            <p className="mt-1 text-sm text-slate-400">
              Nenhuma penalização por recusar pedidos fora da área declarada.
              Tudo auditado e contestável.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <Route className="h-5 w-5 text-sky-400" />
            <h2 className="mt-3 font-semibold">Multi-Stop Delivery</h2>
            <p className="mt-1 text-sm text-slate-400">
              Um pedido, múltiplos destinos (ex.: Viana → Talatona → Benfica →
              Kilamba → Cacuaco) com POD individual.
            </p>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-lg font-bold tracking-tight">
            Interfaces da Plataforma
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {PORTALS.map((portal) => {
              const Icon = portal.icon;
              return (
                <Link
                  key={portal.href}
                  href={portal.href}
                  className="group rounded-2xl border border-slate-800 bg-slate-900/70 p-6 transition hover:border-orange-500/50 hover:bg-slate-900"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-orange-400 transition group-hover:bg-orange-600 group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-300">
                      {portal.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold group-hover:text-orange-400">
                    {portal.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-400">
                    {portal.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
