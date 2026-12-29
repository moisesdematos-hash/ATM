"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  CATALOG_ANGOLA_NOTE,
  getCategoriesByGroup,
  VEHICLE_GROUP_IMAGES,
  VEHICLE_GROUPS,
  VEHICLE_GROUP_LABELS,
  type VehicleGroup,
} from "@/modules/vehicles/catalog";
import { formatAOA } from "@/shared/config/app";

const GROUP_META: Record<VehicleGroup, { edition: string; scale: string; tagline: string }> = {
  commercial_transport: {
    edition: "N.º 01",
    scale: "1:43 · Carga Geral",
    tagline: "Transporte de mercadorias em geral",
  },
  container_transport: {
    edition: "N.º 02",
    scale: "1:50 · Contentores",
    tagline: "Transporte e movimentação de contentores",
  },
  specialized_transport: {
    edition: "N.º 03",
    scale: "1:50 · Cisternas",
    tagline: "Líquidos, frio, vidro e distribuição",
  },
  lifting_equipment: {
    edition: "N.º 04",
    scale: "1:43 · Apoio",
    tagline: "Ligeiros, reboque e emergências",
  },
};

export function FleetShowcase() {
  const [activeGroup, setActiveGroup] = useState<VehicleGroup>("commercial_transport");
  const categories = getCategoriesByGroup(activeGroup);
  const meta = GROUP_META[activeGroup];

  return (
    <div>
      {/* Abas limpas sublinhadas — estética editorial */}
      <div
        role="tablist"
        aria-label="Grupos de veículos e equipamentos"
        className="flex gap-1 overflow-x-auto border-b border-[var(--ed-border)]"
      >
        {VEHICLE_GROUPS.map((group) => {
          const isActive = activeGroup === group;
          const count = getCategoriesByGroup(group).length;
          return (
            <button
              key={group}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => setActiveGroup(group)}
              className={`relative shrink-0 px-4 py-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                isActive ? "text-[var(--ed-ink)]" : "text-[var(--ed-muted)] hover:text-[var(--ed-ink)]"
              }`}
            >
              {VEHICLE_GROUP_LABELS[group]}
              <span className="ml-2 font-mono text-[11px] text-[var(--ed-muted)]">
                {count}
              </span>
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#EA580C]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Destaque de luxo com miniatura die-cast em pedestal de obsidiana */}
      <div className="group relative mt-6 overflow-hidden rounded-3xl border border-zinc-800/80 bg-[#0b0d12] shadow-[0_28px_70px_-32px_rgba(0,0,0,0.65)]">
        <div className="relative aspect-[16/9] w-full overflow-hidden sm:aspect-[21/9]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={VEHICLE_GROUP_IMAGES[activeGroup]}
            alt={`Miniatura ${VEHICLE_GROUP_LABELS[activeGroup]}`}
            loading="lazy"
            className="h-full w-full object-cover object-center transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.04]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0d12] via-[#0b0d12]/20 to-transparent"
          />
          <div className="absolute top-4 right-4 left-4 flex items-center justify-between">
            <span className="rounded-full border border-white/15 bg-black/55 px-3 py-1 font-mono text-[10px] font-medium tracking-[0.15em] text-zinc-200 uppercase backdrop-blur-md">
              {meta.scale}
            </span>
            <span className="font-mono text-xs font-semibold tracking-widest text-amber-300/95">
              {meta.edition}
            </span>
          </div>
          <div className="absolute right-5 bottom-4 left-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[10px] tracking-[0.16em] text-amber-300/80 uppercase">
                {meta.tagline}
              </p>
              <p className="mt-0.5 font-display text-lg font-bold text-white sm:text-2xl">
                {VEHICLE_GROUP_LABELS[activeGroup]}
              </p>
            </div>
            <Link
              href="/cliente"
              className="inline-flex w-fit items-center gap-1.5 rounded-full border border-amber-400/35 bg-black/55 px-3.5 py-1.5 text-[11px] font-semibold text-amber-200 backdrop-blur-md transition hover:border-amber-400/70 hover:bg-black/75"
            >
              Simular no mapa
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Lista editorial estruturada */}
      <div className="divide-y divide-[var(--ed-border)] border-b border-[var(--ed-border)]">
        {categories.map((cat) => (
          <div
            key={cat.slug}
            className="grid gap-3 py-5 transition hover:bg-[var(--ed-surface)]/70 sm:grid-cols-12 sm:items-center sm:px-3"
          >
            <div className="sm:col-span-5">
              <h3 className="font-display text-base font-semibold text-[var(--ed-ink)]">
                {cat.name}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ed-muted)]">
                {cat.description}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 font-mono text-xs sm:col-span-5">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[var(--ed-muted)]">
                  Base ref.
                </p>
                <p className="mt-0.5 font-semibold text-[var(--ed-ink)]">
                  {formatAOA(cat.basePriceAoa)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[var(--ed-muted)]">
                  Por km
                </p>
                <p className="mt-0.5 text-[var(--ed-ink)]">
                  {formatAOA(cat.pricePerKmAoa)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[var(--ed-muted)]">
                  Capacidade
                </p>
                <p className="mt-0.5 text-[var(--ed-ink)]">
                  {cat.capacityLabel ??
                    `${(cat.minCapacityKg / 1000).toFixed(1)}–${(cat.maxCapacityKg / 1000).toFixed(0)} t`}
                </p>
              </div>
            </div>
            <div className="sm:col-span-2 sm:text-right">
              <Link
                href="/cliente"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] transition hover:text-orange-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
              >
                Simular
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-[var(--ed-muted)]">
        <strong>Nota:</strong> {CATALOG_ANGOLA_NOTE}
      </p>
    </div>
  );
}
