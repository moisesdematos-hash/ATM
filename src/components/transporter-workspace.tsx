"use client";

import { useState } from "react";
import {
  Award,
  Brain,
  MapPin,
  MessageSquare,
  Power,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { DriverQuickMode } from "@/components/driver-quick-mode";
import { ServiceAreaManager } from "@/components/service-area-manager";
import { PenaltyProtectionPanel } from "@/components/penalty-protection-panel";
import { BookingChatPanel } from "@/components/booking-chat-panel";
import { TransporterIntelligencePanel } from "@/components/transporter-intelligence-panel";
import { TransporterIncentivesPanel } from "@/components/transporter-incentives-panel";
import { TransporterOnboardingPanel } from "@/components/transporter-onboarding-panel";

type TransporterTab = "quick" | "areas" | "protection" | "chat" | "incentives" | "intelligence" | "fleet";

const TABS: Array<{
  id: TransporterTab;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "quick",
    label: "Modo Rápido",
    description:
      "Fique online, veja o ganho líquido em AOA e aceite ou recuse em 1 toque.",
    icon: Power,
  },
  {
    id: "areas",
    label: "Áreas de Serviço",
    description:
      "Configure províncias, municípios, raios, corredores e simule extensões voluntárias.",
    icon: MapPin,
  },
  {
    id: "protection",
    label: "Penalty Protection",
    description:
      "Consulte isenções automáticas fora da cobertura e submeta contestações auditáveis.",
    icon: ShieldCheck,
  },
  {
    id: "chat",
    label: "Comunicação",
    description:
      "Respostas rápidas, incidentes na estrada, Telefone, WhatsApp e mediação Admin.",
    icon: MessageSquare,
  },
  {
    id: "incentives",
    label: "Incentivos",
    description:
      "Missões, bónus de extensão voluntária, comissão reduzida e indicação de frotas.",
    icon: Award,
  },
  {
    id: "intelligence",
    label: "Inteligência & Ofertas",
    description:
      "Previsão de procura em Luanda (IA) e razões transparentes de atribuição.",
    icon: Brain,
  },
  {
    id: "fleet",
    label: "Veículos & Docs",
    description:
      "Perfil operacional, checklist documental obrigatória e registo de viaturas.",
    icon: Truck,
  },
];

export function TransporterWorkspace() {
  const [activeTab, setActiveTab] = useState<TransporterTab>("quick");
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
              Cobertura
            </p>
            <p className="truncate text-xs font-semibold">
              As Minhas Áreas de Serviço
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Protecção activa
            </p>
            <p className="truncate text-xs font-semibold">
              Zero penalizações fora da área
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
            <MessageSquare className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Canal operacional
            </p>
            <p className="truncate text-xs font-semibold">
              Chat, Telefone &amp; WhatsApp
            </p>
          </div>
        </div>
      </div>

      {/* Navegação por abas limpa e mobile-first */}
      <div className="space-y-3">
        <nav
          role="tablist"
          aria-label="Secções da aplicação do transportador"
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
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  isActive
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-700 hover:border-emerald-500/40 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-emerald-400"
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
        {activeTab === "quick" && <DriverQuickMode />}
        {activeTab === "areas" && <ServiceAreaManager />}
        {activeTab === "protection" && <PenaltyProtectionPanel />}
        {activeTab === "chat" && (
          <BookingChatPanel
            role="transporter"
            title="Comunicação da Viagem (Motorista ↔ Cliente ↔ Admin)"
          />
        )}
        {activeTab === "incentives" && <TransporterIncentivesPanel />}
        {activeTab === "intelligence" && <TransporterIntelligencePanel />}
        {activeTab === "fleet" && <TransporterOnboardingPanel />}
      </div>
    </div>
  );
}
