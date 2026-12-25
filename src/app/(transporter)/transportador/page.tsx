import { PortalShell } from "@/components/portal-shell";
import { TransporterWorkspace } from "@/components/transporter-workspace";

export default function TransporterPortalPage() {
  return (
    <PortalShell
      title="Aplicação do Transportador e Motorista"
      subtitle="As Minhas Áreas de Serviço, protecção contra penalizações, comunicação, previsão de procura e frota."
      badge="Perfil: Transportador"
      accentClass="bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
    >
      <TransporterWorkspace />
    </PortalShell>
  );
}
