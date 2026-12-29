"use client";

import { useState } from "react";
import {
  Check,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  getCategoryImage,
  VEHICLE_GROUPS,
  VEHICLE_GROUP_LABELS,
  type VehicleGroup,
} from "@/modules/vehicles/catalog";
import {
  buildEmptyCategory,
  slugifyModelName,
  useManagedCatalog,
  type ManagedVehicleCategory,
} from "@/modules/vehicles/store";
import { formatAOA } from "@/shared/config/app";

interface AdminFleetManagerProps {
  onAudit: (module: string, action: string, target: string, summary: string) => void;
}

const GROUP_LETTER: Record<VehicleGroup, string> = {
  commercial_transport: "A",
  container_transport: "B",
  specialized_transport: "C",
  lifting_equipment: "D",
};

export function AdminFleetManager({ onAudit }: AdminFleetManagerProps) {
  const { catalog, updateCatalog, resetCatalog } = useManagedCatalog();
  const [groupFilter, setGroupFilter] = useState<VehicleGroup | "all">("all");
  const [query, setQuery] = useState("");
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [draft, setDraft] = useState<ManagedVehicleCategory>(buildEmptyCategory());
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = catalog.filter((item) => {
    const matchesGroup = groupFilter === "all" || item.group === groupFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.slug.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    return matchesGroup && matchesQuery;
  });

  const activeCount = catalog.filter((c) => c.isActive).length;
  const pausedCount = catalog.length - activeCount;
  const avgBase =
    catalog.length > 0
      ? Math.round(catalog.reduce((sum, c) => sum + c.basePriceAoa, 0) / catalog.length)
      : 0;

  function openCreate() {
    setEditingSlug(null);
    setDraft(buildEmptyCategory(groupFilter === "all" ? "commercial_transport" : groupFilter));
    setIsCreating(true);
    setFeedback(null);
  }

  function openEdit(item: ManagedVehicleCategory) {
    setIsCreating(false);
    setEditingSlug(item.slug);
    setDraft({ ...item });
    setConfirmDeleteSlug(null);
    setFeedback(null);
  }

  function cancelForm() {
    setIsCreating(false);
    setEditingSlug(null);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = draft.name.trim();
    if (!trimmedName) {
      setFeedback("Indique o nome do modelo antes de guardar.");
      return;
    }

    const basePriceAoa = Math.max(0, Number(draft.basePriceAoa) || 0);
    const pricePerKmAoa = Math.max(0, Number(draft.pricePerKmAoa) || 0);
    const pricePerStopAoa = Math.max(0, Number(draft.pricePerStopAoa) || 0);
    const minCapacityKg = Math.max(0, Number(draft.minCapacityKg) || 0);
    const maxCapacityKg = Math.max(minCapacityKg, Number(draft.maxCapacityKg) || 0);

    if (isCreating) {
      const slugBase = slugifyModelName(draft.slug.trim() || trimmedName);
      const uniqueSlug = catalog.some((c) => c.slug === slugBase)
        ? `${slugBase}-${String(Date.now()).slice(-3)}`
        : slugBase;
      const created: ManagedVehicleCategory = {
        ...draft,
        slug: uniqueSlug,
        name: trimmedName,
        description: draft.description.trim() || "Modelo adicionado pelo painel administrativo.",
        capacityLabel: draft.capacityLabel?.trim() || undefined,
        basePriceAoa,
        pricePerKmAoa,
        pricePerStopAoa,
        minCapacityKg,
        maxCapacityKg,
        isActive: true,
      };
      updateCatalog([created, ...catalog]);
      onAudit(
        "vehicles",
        "model_created",
        created.name,
        `Novo modelo criado (${VEHICLE_GROUP_LABELS[created.group]}) · Base ${formatAOA(created.basePriceAoa)}.`
      );
      setFeedback(`Modelo "${created.name}" adicionado e sincronizado!`);
      setIsCreating(false);
      return;
    }

    if (editingSlug) {
      const next = catalog.map((item) =>
        item.slug === editingSlug
          ? {
              ...draft,
              slug: editingSlug,
              name: trimmedName,
              description: draft.description.trim(),
              capacityLabel: draft.capacityLabel?.trim() || undefined,
              basePriceAoa,
              pricePerKmAoa,
              pricePerStopAoa,
              minCapacityKg,
              maxCapacityKg,
            }
          : item
      );
      updateCatalog(next);
      onAudit(
        "vehicles",
        "model_updated",
        trimmedName,
        `Modelo/tarifas actualizados: Base ${formatAOA(basePriceAoa)} · ${formatAOA(pricePerKmAoa)}/km · ${formatAOA(pricePerStopAoa)}/paragem.`
      );
      setFeedback(`"${trimmedName}" actualizado com sucesso!`);
      setEditingSlug(null);
    }
  }

  function handleQuickAdjust(slug: string, delta: number) {
    const target = catalog.find((c) => c.slug === slug);
    if (!target) return;
    const nextBase = Math.max(5000, target.basePriceAoa + delta);
    updateCatalog(catalog.map((c) => (c.slug === slug ? { ...c, basePriceAoa: nextBase } : c)));
    onAudit(
      "vehicles",
      "tariff_adjusted",
      target.name,
      `Tarifa base ajustada de ${formatAOA(target.basePriceAoa)} para ${formatAOA(nextBase)}.`
    );
  }

  function handleToggleActive(slug: string) {
    const target = catalog.find((c) => c.slug === slug);
    if (!target) return;
    const nextActive = !target.isActive;
    updateCatalog(catalog.map((c) => (c.slug === slug ? { ...c, isActive: nextActive } : c)));
    onAudit(
      "vehicles",
      nextActive ? "model_activated" : "model_paused",
      target.name,
      nextActive ? "Modelo reactivado no catálogo." : "Modelo pausado (oculto para novos pedidos)."
    );
  }

  function handleDelete(slug: string) {
    const target = catalog.find((c) => c.slug === slug);
    if (!target) return;
    updateCatalog(catalog.filter((c) => c.slug !== slug));
    setConfirmDeleteSlug(null);
    if (editingSlug === slug) setEditingSlug(null);
    onAudit(
      "vehicles",
      "model_deleted",
      target.name,
      `Modelo removido do catálogo (${target.slug}).`
    );
    setFeedback(`Modelo "${target.name}" apagado.`);
  }

  function handleResetDefaults() {
    resetCatalog();
    setEditingSlug(null);
    setIsCreating(false);
    setConfirmDeleteSlug(null);
    onAudit(
      "vehicles",
      "catalog_reset",
      "Catálogo Oficial (19)",
      "Catálogo e tarifas repostos para os 19 modelos oficiais de Angola."
    );
    setFeedback("Catálogo reposto para os 19 modelos oficiais.");
  }

  return (
    <div className="space-y-4">
      {/* Resumo rápido */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] text-slate-500">Total de modelos</p>
          <p className="mt-1 font-display text-2xl font-bold">{catalog.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] text-slate-500">Activos</p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-600">{activeCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] text-slate-500">Pausados</p>
          <p className="mt-1 font-display text-2xl font-bold text-amber-600">{pausedCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] text-slate-500">Tarifa base média</p>
          <p className="mt-1 font-mono text-lg font-bold text-violet-600">{formatAOA(avgBase)}</p>
        </div>
      </div>

      {/* Barra de acções */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pesquisar modelo…"
              className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs focus:border-violet-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value as VehicleGroup | "all")}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="all">Todos os grupos</option>
            {VEHICLE_GROUPS.map((g) => (
              <option key={g} value={g}>
                {GROUP_LETTER[g]} — {VEHICLE_GROUP_LABELS[g]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Repor oficiais (19)
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-violet-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Novo modelo
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-400/50 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900 dark:border-emerald-600/40 dark:bg-emerald-950/40 dark:text-emerald-200">
          {feedback}
        </div>
      )}

      {/* Formulário de Criação / Edição */}
      {(isCreating || editingSlug) && (
        <form
          onSubmit={handleSave}
          className="space-y-3 rounded-2xl border border-violet-500/40 bg-violet-50/40 p-4 dark:bg-violet-950/20"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold">
              {isCreating ? "Adicionar novo modelo" : `Editar modelo: ${draft.name}`}
            </h3>
            <button
              type="button"
              onClick={cancelForm}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs sm:col-span-2">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Nome do modelo</span>
              <input
                type="text"
                required
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Ex.: Camião Munck 15 t"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
            <label className="text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Grupo (A–D)</span>
              <select
                value={draft.group}
                onChange={(e) => setDraft({ ...draft, group: e.target.value as VehicleGroup })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                {VEHICLE_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {GROUP_LETTER[g]} — {VEHICLE_GROUP_LABELS[g]}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Etiqueta de capacidade</span>
              <input
                type="text"
                value={draft.capacityLabel ?? ""}
                onChange={(e) => setDraft({ ...draft, capacityLabel: e.target.value })}
                placeholder="Ex.: 8 a 25 t / 30.000 L"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </label>

            <label className="text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Tarifa base (AOA)</span>
              <input
                type="number"
                min={0}
                step={1000}
                value={draft.basePriceAoa}
                onChange={(e) => setDraft({ ...draft, basePriceAoa: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
            <label className="text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Por km (AOA)</span>
              <input
                type="number"
                min={0}
                step={50}
                value={draft.pricePerKmAoa}
                onChange={(e) => setDraft({ ...draft, pricePerKmAoa: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
            <label className="text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Por paragem (AOA)</span>
              <input
                type="number"
                min={0}
                step={500}
                value={draft.pricePerStopAoa}
                onChange={(e) => setDraft({ ...draft, pricePerStopAoa: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label>
                <span className="font-semibold text-slate-600 dark:text-slate-300">Mín. (kg)</span>
                <input
                  type="number"
                  min={0}
                  value={draft.minCapacityKg}
                  onChange={(e) => setDraft({ ...draft, minCapacityKg: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </label>
              <label>
                <span className="font-semibold text-slate-600 dark:text-slate-300">Máx. (kg)</span>
                <input
                  type="number"
                  min={0}
                  value={draft.maxCapacityKg}
                  onChange={(e) => setDraft({ ...draft, maxCapacityKg: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </label>
            </div>

            <label className="text-xs sm:col-span-2 lg:col-span-4">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Descrição operacional</span>
              <input
                type="text"
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="Ex.: Transporte de carga seca paletizada com rampa traseira."
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={cancelForm}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-violet-500"
            >
              <Check className="h-3.5 w-3.5" />
              {isCreating ? "Criar modelo" : "Guardar alterações"}
            </button>
          </div>
        </form>
      )}

      {/* Tabela completa */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60">
              <tr>
                <th className="px-4 py-3 font-semibold">Modelo</th>
                <th className="px-3 py-3 font-semibold">Grupo</th>
                <th className="px-3 py-3 font-semibold">Capacidade</th>
                <th className="px-3 py-3 font-semibold">Base</th>
                <th className="px-3 py-3 font-semibold">Por km</th>
                <th className="px-3 py-3 font-semibold">Paragem</th>
                <th className="px-3 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 text-right font-semibold">Acções</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((item) => (
                <tr
                  key={item.slug}
                  className={item.isActive ? "" : "opacity-55"}
                >
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getCategoryImage(item)}
                        alt={item.name}
                        className="h-9 w-14 shrink-0 rounded object-cover"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold">{item.name}</p>
                        <p className="font-mono text-[10px] text-slate-400">{item.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-slate-500">
                    <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                      {GROUP_LETTER[item.group]}
                    </span>{" "}
                    · {VEHICLE_GROUP_LABELS[item.group]}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px]">
                    {item.capacityLabel ??
                      `${(item.minCapacityKg / 1000).toFixed(1)}–${(item.maxCapacityKg / 1000).toFixed(0)} t`}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold">{formatAOA(item.basePriceAoa)}</span>
                      <button
                        type="button"
                        onClick={() => handleQuickAdjust(item.slug, -5000)}
                        className="rounded border border-slate-300 px-1 py-0.5 text-[10px] hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                        title="Diminuir 5.000 AOA"
                      >
                        -5k
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickAdjust(item.slug, 5000)}
                        className="rounded border border-slate-300 px-1 py-0.5 text-[10px] hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                        title="Aumentar 5.000 AOA"
                      >
                        +5k
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-mono">{formatAOA(item.pricePerKmAoa)}</td>
                  <td className="px-3 py-2.5 font-mono">{formatAOA(item.pricePerStopAoa)}</td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.isActive
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                      }`}
                    >
                      {item.isActive ? "Activo" : "Pausado"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-[10px] font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                        title="Editar modelo e tarifas"
                      >
                        <Pencil className="h-3 w-3" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(item.slug)}
                        className="rounded border border-slate-300 p-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                        title={item.isActive ? "Pausar modelo" : "Activar modelo"}
                      >
                        {item.isActive ? (
                          <Pause className="h-3 w-3 text-amber-600" />
                        ) : (
                          <Play className="h-3 w-3 text-emerald-600" />
                        )}
                      </button>
                      {confirmDeleteSlug === item.slug ? (
                        <button
                          type="button"
                          onClick={() => handleDelete(item.slug)}
                          className="rounded bg-red-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-red-500"
                        >
                          Confirmar
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSlug(item.slug)}
                          className="rounded border border-red-300 p-1 text-red-600 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950/40"
                          title="Apagar modelo"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    Nenhum modelo encontrado para este filtro.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        As alterações ficam guardadas localmente neste navegador e sincronizam automaticamente com a aba <strong>Pedir Agora</strong> e o <strong>Catálogo</strong> do Cliente.
      </p>
    </div>
  );
}
