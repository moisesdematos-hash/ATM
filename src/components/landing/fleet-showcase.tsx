"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  getCategoriesByGroup,
  VEHICLE_GROUP_IMAGES,
  VEHICLE_GROUPS,
  VEHICLE_GROUP_LABELS,
  type VehicleGroup,
} from "@/modules/vehicles/catalog";
import { formatAOA } from "@/shared/config/app";

export function FleetShowcase() {
  const [activeGroup, setActiveGroup] = useState<VehicleGroup>("container_transport");
  const categories = getCategoriesByGroup(activeGroup);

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

      {/* Destaque fotográfico realista do grupo seleccionado */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)]">
        <div className="relative aspect-[21/9] w-full overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={VEHICLE_GROUP_IMAGES[activeGroup]}
            alt={VEHICLE_GROUP_LABELS[activeGroup]}
            loading="lazy"
            className="h-full w-full object-cover"
          />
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
                  {(cat.minCapacityKg / 1000).toFixed(1)}–
                  {(cat.maxCapacityKg / 1000).toFixed(0)} t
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
    </div>
  );
}
