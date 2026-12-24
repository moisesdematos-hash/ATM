import { PortalShell } from "@/components/portal-shell";
import { AdminOperationsConsole } from "@/components/admin-operations-console";

export default function AdminPortalPage() {
  return (
    <PortalShell
      title="Consola Operacional de Administração"
      subtitle="Validação documental, auditoria de penalizações, monitorização de rotas multidestino, tarifas, financeiro e log de auditoria."
      badge="Perfil: Admin"
      accentClass="bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-300"
    >
      <AdminOperationsConsole />
    </PortalShell>
  );
}
