"use client";

import { useState } from "react";
import { Truck } from "lucide-react";
import { formatAOA } from "@/shared/config/app";
import {
  getCategoriesByGroup,
  VEHICLE_GROUPS,
  VEHICLE_GROUP_LABELS,
  type VehicleGroup,
} from "@/modules/vehicles/catalog";

export function VehicleCatalogBrowser() {
  const [activeGroup, setActiveGroup] = useState<VehicleGroup | "all">("all");

  const categories =
    activeGroup === "all"
      ? getCategoriesByGroup()
      : getCategoriesByGroup(activeGroup);

  return (
    <div className="space-y-4">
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
          Todos ({getCategoriesByGroup().length})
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
            {VEHICLE_GROUP_LABELS[group]} ({getCategoriesByGroup(group).length})
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <article
            key={cat.slug}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-orange-500/50 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300">
                  <Truck className="h-4 w-4" />
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {VEHICLE_GROUP_LABELS[cat.group]}
                </span>
              </div>
              <h3 className="mt-3 font-semibold">{cat.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {cat.description}
              </p>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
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
                  {(cat.minCapacityKg / 1000).toFixed(1)}–
                  {(cat.maxCapacityKg / 1000).toFixed(0)} t
                </dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </div>
  );
}
