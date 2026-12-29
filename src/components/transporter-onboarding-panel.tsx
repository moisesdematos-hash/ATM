"use client";

import { useState } from "react";
import { CheckCircle2, FileCheck2, Plus, Truck } from "lucide-react";
import {
  getRequiredDocumentsForType,
  TRANSPORTER_TYPES,
  TRANSPORTER_TYPE_LABELS,
  type TransporterType,
} from "@/modules/transporters/schemas";
import { VEHICLE_CATALOG } from "@/modules/vehicles/catalog";
import {
  vehicleRegistrationSchema,
  type VehicleRegistrationInput,
} from "@/modules/vehicles/schemas";

export function TransporterOnboardingPanel() {
  const [transporterType, setTransporterType] =
    useState<TransporterType>("independent");
  const [categorySlug, setCategorySlug] = useState<string>("open-bed-truck");
  const [plateNumber, setPlateNumber] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [manufactureYear, setManufactureYear] = useState("2020");
  const [maxWeightKg, setMaxWeightKg] = useState("10000");
  const [supportsMultiStop, setSupportsMultiStop] = useState(true);
  const [vehicles, setVehicles] = useState<VehicleRegistrationInput[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const requiredDocs = getRequiredDocumentsForType(transporterType);

  function handleAddVehicle(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const parsed = vehicleRegistrationSchema.safeParse({
      categorySlug,
      plateNumber,
      brand,
      model,
      manufactureYear,
      maxWeightKg,
      supportsMultiStop,
      operatingProvince: "Luanda",
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Dados do veículo inválidos.");
      return;
    }

    setVehicles((prev) => [parsed.data, ...prev]);
    setPlateNumber("");
    setBrand("");
    setModel("");
    setFormSuccess(`Veículo ${parsed.data.plateNumber} validado e adicionado (pré-visualização local).`);
  }

  return (
    <div className="space-y-8">
      {/* Perfil e Checklist Documental */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">
              Tipo de Transportador e Documentação Obrigatória
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Os documentos exigidos adaptam-se automaticamente ao perfil seleccionado.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {TRANSPORTER_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTransporterType(type)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  transporterType === type
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {TRANSPORTER_TYPE_LABELS[type]}
              </button>
            ))}
          </div>
        </div>

        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {requiredDocs.map((doc) => (
            <li
              key={doc.code}
              className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
            >
              <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <div>
                <p className="text-sm font-medium">{doc.label}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Estado inicial: Pendente de validação
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Registo de Veículos e Equipamentos */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5">
          <h2 className="text-lg font-semibold">Registar Veículo ou Equipamento</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Validação de matrícula angolana (ex.: <code>LD-45-89-AB</code>) e capacidade técnica.
          </p>
        </div>

        <form onSubmit={handleAddVehicle} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="categorySlug" className="mb-1 block text-xs font-medium">
              Categoria
            </label>
            <select
              id="categorySlug"
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            >
              {VEHICLE_CATALOG.map((cat) => (
                <option key={cat.slug} value={cat.slug} className="text-slate-900">
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="plateNumber" className="mb-1 block text-xs font-medium">
              Matrícula (AO)
            </label>
            <input
              id="plateNumber"
              required
              value={plateNumber}
              onChange={(e) => setPlateNumber(e.target.value)}
              placeholder="LD-45-89-AB"
              className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm uppercase dark:border-slate-700"
            />
          </div>

          <div>
            <label htmlFor="brand" className="mb-1 block text-xs font-medium">
              Marca
            </label>
            <input
              id="brand"
              required
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Volvo / Mercedes / Isuzu"
              className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </div>

          <div>
            <label htmlFor="model" className="mb-1 block text-xs font-medium">
              Modelo
            </label>
            <input
              id="model"
              required
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="FH16 / Actros"
              className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </div>

          <div>
            <label htmlFor="manufactureYear" className="mb-1 block text-xs font-medium">
              Ano
            </label>
            <input
              id="manufactureYear"
              type="number"
              required
              value={manufactureYear}
              onChange={(e) => setManufactureYear(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </div>

          <div>
            <label htmlFor="maxWeightKg" className="mb-1 block text-xs font-medium">
              Capacidade Máxima (kg)
            </label>
            <input
              id="maxWeightKg"
              type="number"
              required
              value={maxWeightKg}
              onChange={(e) => setMaxWeightKg(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </div>

          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-3">
            <input
              id="supportsMultiStop"
              type="checkbox"
              checked={supportsMultiStop}
              onChange={(e) => setSupportsMultiStop(e.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
            <label htmlFor="supportsMultiStop" className="text-sm">
              Apto para entregas multidestino
            </label>
          </div>

          {formError && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300 sm:col-span-2 lg:col-span-3">
              {formError}
            </p>
          )}
          {formSuccess && (
            <p className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300 sm:col-span-2 lg:col-span-3">
              <CheckCircle2 className="h-4 w-4" />
              {formSuccess}
            </p>
          )}

          <div className="sm:col-span-2 lg:col-span-3">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
            >
              <Plus className="h-4 w-4" />
              Validar e adicionar veículo
            </button>
          </div>
        </form>

        {vehicles.length > 0 && (
          <div className="mt-6 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="text-sm font-semibold">Veículos validados nesta sessão</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {vehicles.map((v) => (
                <div
                  key={v.plateNumber}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                >
                  <Truck className="h-5 w-5 text-emerald-600" />
                  <div className="text-xs">
                    <p className="font-semibold">
                      {v.plateNumber} — {v.brand} {v.model} ({v.manufactureYear})
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {v.maxWeightKg.toLocaleString("pt-AO")} kg •{" "}
                      {v.supportsMultiStop ? "Multidestino" : "Destino único"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
