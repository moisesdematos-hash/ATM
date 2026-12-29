"use client";

import { useState } from "react";
import { formatAOA } from "@/shared/config/app";
import {
  CATALOG_ANGOLA_NOTE,
  getCategoryImage,
  VEHICLE_GROUPS,
  VEHICLE_GROUP_LABELS,
  type VehicleGroup,
} from "@/modules/vehicles/catalog";
import { useManagedCatalog } from "@/modules/vehicles/store";

export function VehicleCatalogBrowser() {
  const { activeCatalog } = useManagedCatalog();
  const [activeGroup, setActiveGroup] = useState<VehicleGroup | "all">("all");

  const categories =
    activeGroup === "all"
      ? activeCatalog
      : activeCatalog.filter((c) => c.group === activeGroup);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveGroup("all")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            activeGroup === "all"
              ? "bg-orange-600 text-white"
              : "bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          }`}
        >
          Todos ({activeCatalog.length})
        </button>
        {VEHICLE_GROUPS.map((group) => (
          <button
            key={group}
            type="button"
            onClick={() => setActiveGroup(group)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              activeGroup === group
                ? "bg-orange-600 text-white"
                : "bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            }`}
          >
            {VEHICLE_GROUP_LABELS[group]} ({activeCatalog.filter((c) => c.group === group).length})
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <article
            key={cat.slug}
            className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-orange-500/50 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getCategoryImage(cat)}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                  {VEHICLE_GROUP_LABELS[cat.group]}
                </span>
              </div>
              <div className="p-4 pb-0">
                <h3 className="font-display font-semibold">{cat.name}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {cat.description}
                </p>
              </div>
            </div>

            <dl className="m-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Base ref.</dt>
                <dd className="font-semibold">{formatAOA(cat.basePriceAoa)}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Por km</dt>
                <dd className="font-semibold">{formatAOA(cat.pricePerKmAoa)}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Por paragem</dt>
                <dd className="font-semibold">{formatAOA(cat.pricePerStopAoa)}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Capacidade</dt>
                <dd className="font-semibold">
                  {cat.capacityLabel ??
                    `${(cat.minCapacityKg / 1000).toFixed(1)}–${(cat.maxCapacityKg / 1000).toFixed(0)} t`}
                </dd>
              </div>
            </dl>
          </article>
        ))}
      </div>

      <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
        <strong>Nota:</strong> {CATALOG_ANGOLA_NOTE}
      </p>
    </div>
  );
}
