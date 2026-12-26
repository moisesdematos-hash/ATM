"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { CheckCircle2, MapPin, ShieldCheck } from "lucide-react";

const LuandaCorridorLiveMap = dynamic(
  () =>
    import("@/components/landing/luanda-corridor-live-map").then(
      (m) => m.LuandaCorridorLiveMap
    ),
  { ssr: false }
);

interface CorridorNode {
  id: string;
  order: string;
  name: string;
  role: string;
  detail: string;
  status: string;
  x: number;
  y: number;
}

const NODES: readonly CorridorNode[] = [
  {
    id: "porto",
    order: "00",
    name: "Porto de Luanda",
    role: "Recolha / Contentores",
    detail: "Saída de contentores ISO 20/40 pés e carga importada com verificação documental.",
    status: "Cobertura activa",
    x: 112,
    y: 92,
  },
  {
    id: "cacuaco",
    order: "04",
    name: "Cacuaco",
    role: "Destino industrial",
    detail: "Corredor norte para depósitos e materiais pesados com POD individual.",
    status: "POD exigido",
    x: 278,
    y: 66,
  },
  {
    id: "viana",
    order: "ORIGEM",
    name: "Viana (Armazém)",
    role: "Hub de distribuição",
    detail: "Ponto de consolidação para pedidos multidestino e equipamentos MUNCK / LOWBED.",
    status: "Área declarada",
    x: 316,
    y: 162,
  },
  {
    id: "talatona",
    order: "01",
    name: "Talatona",
    role: "Paragem 01",
    detail: "Janela de descarga definida, OTP individual e registo de quantidade entregue.",
    status: "Compatível",
    x: 138,
    y: 224,
  },
  {
    id: "benfica",
    order: "02",
    name: "Benfica",
    role: "Paragem 02",
    detail: "Controlo de entregas parciais sem perder o saldo da mercadoria restante.",
    status: "Compatível",
    x: 82,
    y: 292,
  },
  {
    id: "kilamba",
    order: "03",
    name: "Kilamba",
    role: "Paragem 03",
    detail: "Rota validada contra raio e corredor autorizado do transportador.",
    status: "Compatível",
    x: 248,
    y: 288,
  },
];

export function LuandaCorridorVisual() {
  const [selectedId, setSelectedId] = useState<string>("viana");
  const [viewMode, setViewMode] = useState<"map" | "schematic">("map");
  const active = NODES.find((n) => n.id === selectedId) ?? NODES[2]!;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ed-border)] pb-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ed-muted)]">
            Corredor Operacional • Luanda
          </p>
          <p className="mt-1 font-display text-sm font-semibold text-[var(--ed-ink)]">
            Validação geográfica de rota completa
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-[var(--ed-border)] bg-[var(--ed-bg)] p-0.5 font-mono text-[10px]">
          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={`rounded-md px-2.5 py-1 font-semibold transition ${
              viewMode === "map"
                ? "bg-[#EA580C] text-white"
                : "text-[var(--ed-muted)] hover:text-[var(--ed-ink)]"
            }`}
          >
            Mapa real
          </button>
          <button
            type="button"
            onClick={() => setViewMode("schematic")}
            className={`rounded-md px-2.5 py-1 font-semibold transition ${
              viewMode === "schematic"
                ? "bg-[#EA580C] text-white"
                : "text-[var(--ed-muted)] hover:text-[var(--ed-ink)]"
            }`}
          >
            Esquema
          </button>
        </div>
      </div>

      {/* Mapa real OpenStreetMap OU Esquema editorial SVG */}
      <div className="relative mt-4">
        {viewMode === "map" ? (
          <LuandaCorridorLiveMap
            selectedZoneId={selectedId}
            onSelectZone={setSelectedId}
          />
        ) : (
        <svg
          viewBox="0 0 400 340"
          className="h-auto w-full"
          role="img"
          aria-label="Diagrama interactivo dos corredores operacionais de Luanda"
        >
          {/* Malha de referência subtil */}
          <g stroke="var(--ed-border)" strokeWidth="1" opacity="0.6">
            <line x1="0" y1="85" x2="400" y2="85" />
            <line x1="0" y1="170" x2="400" y2="170" />
            <line x1="0" y1="255" x2="400" y2="255" />
            <line x1="100" y1="0" x2="100" y2="340" />
            <line x1="200" y1="0" x2="200" y2="340" />
            <line x1="300" y1="0" x2="300" y2="340" />
          </g>

          {/* Zona de cobertura declarada (anel subtil em volta de Viana) */}
          <circle
            cx="236"
            cy="196"
            r="142"
            fill="rgba(234, 88, 12, 0.04)"
            stroke="rgba(234, 88, 12, 0.25)"
            strokeDasharray="4 6"
          />

          {/* Ligações de corredor */}
          <g fill="none" stroke="var(--ed-border-strong)" strokeWidth="2">
            <path d="M112 92 L316 162" />
            <path d="M316 162 L278 66" />
          </g>

          {/* Rota multidestino activa animada */}
          <path
            d="M316 162 L138 224 L82 292 L248 288 L278 66"
            fill="none"
            stroke="#EA580C"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="animate-route-dash"
          />

          {/* Nós clicáveis */}
          {NODES.map((node) => {
            const isSelected = node.id === active.id;
            const isHub = node.id === "viana";
            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => setSelectedId(node.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(node.id);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`Inspeccionar zona ${node.name}`}
                className="cursor-pointer outline-none"
              >
                {isSelected && (
                  <circle
                    r="18"
                    fill={isHub ? "rgba(234,88,12,0.18)" : "rgba(16,185,129,0.16)"}
                  />
                )}
                <circle
                  r={isHub ? "8" : "6.5"}
                  fill={isSelected ? "#EA580C" : "var(--ed-surface)"}
                  stroke={isHub || isSelected ? "#EA580C" : "var(--ed-muted)"}
                  strokeWidth="2"
                />
                <text
                  x={node.x > 260 ? -12 : 12}
                  y={node.y > 270 ? 22 : 4}
                  textAnchor={node.x > 260 ? "end" : "start"}
                  fill={isSelected ? "var(--ed-ink)" : "var(--ed-muted)"}
                  fontSize="11"
                  fontWeight={isSelected ? "600" : "500"}
                  className="select-none font-sans"
                >
                  {node.name}
                </text>
              </g>
            );
          })}
        </svg>
        )}
      </div>

      {/* Painel do nó seleccionado */}
      <div className="mt-4 rounded-xl border border-[var(--ed-border)] bg-[var(--ed-bg)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#EA580C]" />
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#EA580C]">
              {active.order}
            </span>
            <h3 className="font-display text-sm font-semibold text-[var(--ed-ink)]">
              {active.name}
            </h3>
          </div>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            {active.status}
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--ed-muted)]">
          {active.detail}
        </p>
        <div className="mt-3 flex items-center gap-1.5 border-t border-[var(--ed-border)] pt-2.5 text-[11px] text-[var(--ed-muted)]">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          Recusa fora da área declarada nunca gera penalização.
        </div>
      </div>
    </div>
  );
}
