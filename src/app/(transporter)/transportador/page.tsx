import { PortalShell } from "@/components/portal-shell";
import { ServiceAreaManager } from "@/components/service-area-manager";
import { PenaltyProtectionPanel } from "@/components/penalty-protection-panel";
import { TransporterIntelligencePanel } from "@/components/transporter-intelligence-panel";
import { BookingChatPanel } from "@/components/booking-chat-panel";
import { TransporterOnboardingPanel } from "@/components/transporter-onboarding-panel";

export default function TransporterPortalPage() {
  return (
    <PortalShell
      title="Aplicação do Transportador e Motorista"
      subtitle="As Minhas Áreas de Serviço, protecção contra penalizações, previsão de procura (IA), cadastro documental e registo de veículos."
      badge="Perfil: Transportador"
      accentClass="bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
    >
      <div className="space-y-8">
        <TransporterIntelligencePanel />
        <BookingChatPanel role="transporter" />
        <ServiceAreaManager />
        <PenaltyProtectionPanel />
        <TransporterOnboardingPanel />
      </div>
    </PortalShell>
  );
}
