import { PortalShell } from "@/components/portal-shell";
import { EnterpriseOperationsConsole } from "@/components/enterprise-operations-console";

export default function EnterprisePortalPage() {
  return (
    <PortalShell
      title="Portal Empresarial"
      subtitle="Gestão interactiva de centros de custo, rotas recorrentes, colaboradores e simulação de planos em AOA."
      badge="Perfil: Empresarial"
      accentClass="bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300"
    >
      <EnterpriseOperationsConsole />
    </PortalShell>
  );
}
