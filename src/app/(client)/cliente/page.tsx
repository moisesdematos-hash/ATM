import { PortalShell } from "@/components/portal-shell";
import { BookingPricingSimulator } from "@/components/booking-pricing-simulator";
import { MultiStopBuilder } from "@/components/multi-stop-builder";
import { BookingChatPanel } from "@/components/booking-chat-panel";
import { VehicleCatalogBrowser } from "@/components/vehicle-catalog-browser";

export default function ClientPortalPage() {
  return (
    <PortalShell
      title="Aplicação do Cliente"
      subtitle="Crie pedidos multidestino, simule o preço transparente em AOA e consulte o catálogo de veículos e equipamentos."
      badge="Perfil: Cliente"
      accentClass="bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300"
    >
      <div className="space-y-8">
        <MultiStopBuilder />
        <BookingChatPanel role="client" />
        <BookingPricingSimulator />
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">Catálogo de Veículos e Equipamentos</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              18 categorias organizadas em 4 grupos operacionais adaptados à logística de Angola.
            </p>
          </div>
          <VehicleCatalogBrowser />
        </section>
      </div>
    </PortalShell>
  );
}
