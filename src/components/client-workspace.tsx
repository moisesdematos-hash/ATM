"use client";

import { useState } from "react";
import {
  Calculator,
  MapPin,
  MessageSquare,
  Navigation,
  Route,
  Truck,
} from "lucide-react";
import { ClientQuickRide } from "@/components/client-quick-ride";
import { BookingPricingSimulator } from "@/components/booking-pricing-simulator";
import { MultiStopBuilder } from "@/components/multi-stop-builder";
import { BookingChatPanel } from "@/components/booking-chat-panel";
import { VehicleCatalogBrowser } from "@/components/vehicle-catalog-browser";
import { VEHICLE_CATALOG } from "@/modules/vehicles/catalog";

type ClientTab = "quick" | "quote" | "multistop" | "chat" | "fleet";

const TABS: Array<{
  id: ClientTab;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "quick",
    label: "Pedir Agora",
    description: "Mapa com veículos perto, origem/destino e preço instantâneo em AOA.",
    icon: Navigation,
  },
  {
    id: "quote",
    label: "Simulador & Recibo",
    description: "Ajuste engarrafamento, demanda, extras, repita entrega e gere recibo PDF.",
    icon: Calculator,
  },
  {
    id: "multistop",
    label: "Entregas Multidestino",
    description: "Gerir paragens, Route Optimizer e POD individual.",
    icon: Route,
  },
  {
    id: "chat",
    label: "Comunicação",
    description: "Chat directo com motorista e mediação Admin.",
    icon: MessageSquare,
  },
  {
    id: "fleet",
    label: `Catálogo (${VEHICLE_CATALOG.length})`,
    description: "Contentores, elevação, especializado e comercial.",
    icon: Truck,
  },
];

export function ClientWorkspace() {
  const [activeTab, setActiveTab] = useState<ClientTab>("quick");
  const currentTab = TABS.find((t) => t.id === activeTab) ?? TABS[0]!;

  return (
    <div className="space-y-3 sm:space-y-6">
      {/* Faixa compacta de contexto operacional (oculta no telemóvel para libertar o mapa) */}
      <div className="hidden gap-3 sm:grid sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300">
            <MapPin className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Cobertura inicial
            </p>
            <p className="truncate text-xs font-semibold">Luanda · Angola</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
            <Calculator className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Precificação
            </p>
            <p className="truncate text-xs font-semibold">
              Transparente e bloqueada (AOA)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
            <Truck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Frota disponível
            </p>
            <p className="truncate text-xs font-semibold">
              {VEHICLE_CATALOG.length} categorias especializadas
            </p>
          </div>
        </div>
      </div>

      {/* Navegação por abas limpa e mobile-first */}
      <div className="space-y-3">
        <nav
          role="tablist"
          aria-label="Secções da aplicação do cliente"
          className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-3 dark:border-slate-800"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                  isActive
                    ? "bg-orange-600 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-700 hover:border-orange-500/40 hover:text-orange-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-orange-400"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          {currentTab.description}
        </p>
      </div>

      {/* Conteúdo focado da aba activa */}
      <div>
        {activeTab === "quick" && (
          <ClientQuickRide onOpenMultiStop={() => setActiveTab("multistop")} />
        )}
        {activeTab === "quote" && <BookingPricingSimulator />}
        {activeTab === "multistop" && <MultiStopBuilder />}
        {activeTab === "chat" && (
          <BookingChatPanel
            role="client"
            title="Comunicação do Pedido (Cliente ↔ Motorista ↔ Admin)"
          />
        )}
        {activeTab === "fleet" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="mb-5">
              <h2 className="font-display text-lg font-bold tracking-tight">
                Catálogo de Veículos e Equipamentos
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                18 categorias organizadas em 4 grupos operacionais com tarifas de
                referência em Kwanzas (AOA).
              </p>
            </div>
            <VehicleCatalogBrowser />
          </section>
        )}
      </div>
    </div>
  );
}
