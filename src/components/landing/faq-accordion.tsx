"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

const FAQ_ITEMS = [
  {
    q: "Um transportador é penalizado se recusar um pedido fora da sua área?",
    a: "Não. O Service Area Manager valida recolha, pontos intermédios e destino antes do envio. Recusas ou ausências de resposta em pedidos incompatíveis ficam automaticamente isentas pelo Penalty Protection Engine, sem afectar a classificação.",
  },
  {
    q: "Posso aceitar uma viagem fora da minha área habitual sem alterar a minha cobertura?",
    a: "Sim. A plataforma apresenta uma opção de extensão voluntária pontual com distância, tempo estimado, preço e custo estimado de deslocação. A aceitação exige confirmação explícita e nunca modifica automaticamente As Minhas Áreas de Serviço.",
  },
  {
    q: "Como funcionam os pedidos multidestino?",
    a: "Num único pedido define uma origem (por exemplo, Armazém em Viana) e vários destinos com destinatário, carga, janela de entrega e instruções próprias. Cada paragem exige comprovativo individual (POD por OTP, assinatura, fotografia e GPS).",
  },
  {
    q: "O preço pode ser alterado depois de confirmar o transporte?",
    a: "Não. O Smart Pricing Engine apresenta a discriminação completa em Kwanzas (AOA) antes da confirmação. Após aprovado pelo cliente, o valor fica bloqueado contra alterações unilaterais.",
  },
  {
    q: "Que tipos de veículos e equipamentos estão disponíveis?",
    a: "O catálogo inclui 19 modelos oficiais organizados em 4 grupos: Carga Geral (caixa aberta, caixa fechada, lona/Tautliner, plataforma, basculante), Contentores e Equipamentos (20/40 pés, Sidelifter, Munck, Lowbed), Cisternas e Especiais (combustível, água, frigorífico, porta-vidros, furgão) e Veículos Ligeiros e Especiais (cabine dupla, ligeiro, pronto-socorro, ambulância).",
  },
  {
    q: "A plataforma funciona como aplicação instalável no telemóvel?",
    a: "Sim. O CargaAO é um PWA optimizado para dispositivos móveis e conectividade irregular, com suporte a instalação no ecrã inicial e modo offline para leitura de contingência.",
  },
] as const;

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-[var(--ed-border)] border-y border-[var(--ed-border)]">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.q}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 py-5 text-left transition hover:text-[#EA580C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <span className="font-display text-base font-medium text-[var(--ed-ink)]">
                {item.q}
              </span>
              <Plus
                className={`h-4 w-4 shrink-0 text-[#EA580C] transition-transform duration-200 ${
                  isOpen ? "rotate-45" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="pb-5 pr-8 text-sm leading-relaxed text-[var(--ed-muted)]">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
