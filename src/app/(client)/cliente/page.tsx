import { PortalShell } from "@/components/portal-shell";
import { ClientWorkspace } from "@/components/client-workspace";

export default function ClientPortalPage() {
  return (
    <PortalShell
      title="Aplicação do Cliente"
      subtitle="Solicite transportes, faça entregas multidestino, comunique em tempo real e consulte a frota disponível."
      badge="Perfil: Cliente"
      accentClass="bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300"
    >
      <ClientWorkspace />
    </PortalShell>
  );
}
