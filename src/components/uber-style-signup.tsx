"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileCheck2,
  MapPin,
  ShieldCheck,
  Truck,
  UserRound,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/shared/supabase/client";
import { ThemeToggle } from "@/components/theme-toggle";
import { VEHICLE_CATALOG } from "@/modules/vehicles/catalog";
import { ANGOLA_PLATE_REGEX } from "@/modules/vehicles/schemas";
import {
  getRequiredDocumentsForType,
  TRANSPORTER_TYPES,
  TRANSPORTER_TYPE_LABELS,
  type TransporterType,
} from "@/modules/transporters/schemas";
import {
  ANGOLA_PROVINCES,
  LUANDA_MUNICIPALITIES,
} from "@/modules/customers/schemas";
import { LUANDA_CORRIDORS } from "@/modules/service-areas/schemas";

type SignupProfile = "choose" | "client" | "transporter" | "enterprise";

const TOTAL_DRIVER_STEPS = 4;

export function UberStyleSignup({
  initialProfile = "choose",
}: {
  initialProfile?: SignupProfile;
}) {
  const [profile, setProfile] = useState<SignupProfile>(initialProfile);
  const [driverStep, setDriverStep] = useState(1);

  // Conta comum
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [province, setProvince] = useState("Luanda");
  const [municipality, setMunicipality] = useState("Viana");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Empresa / Cliente B2B
  const [companyName, setCompanyName] = useState("");
  const [nif, setNif] = useState("");

  // Motorista passo 1–4
  const [transporterType, setTransporterType] =
    useState<TransporterType>("independent");
  const [categorySlug, setCategorySlug] = useState("open-bed-truck");
  const [plateNumber, setPlateNumber] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("2021");
  const [maxWeightKg, setMaxWeightKg] = useState("10000");
  const [supportsMultiStop, setSupportsMultiStop] = useState(true);
  const [radiusKm, setRadiusKm] = useState("18");
  const [corridor, setCorridor] = useState<string>(LUANDA_CORRIDORS[0]);
  const [selectedDocs, setSelectedDocs] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  const requiredDocs = getRequiredDocumentsForType(transporterType);

  async function handleGoogleSignup(role: "client" | "transporter" | "enterprise_admin") {
    setError(null);
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const target =
        role === "transporter"
          ? "/transportador"
          : role === "enterprise_admin"
            ? "/empresa"
            : "/cliente";
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            target
          )}`,
        },
      });
      if (oauthErr) {
        setError(oauthErr.message);
        setLoading(false);
      }
    } catch {
      setError("Não foi possível iniciar registo com Google.");
      setLoading(false);
    }
  }

  async function submitAccount(role: "client" | "transporter" | "enterprise_admin") {
    setError(null);

    if (!acceptedTerms) {
      setError("Deve aceitar os Termos de Uso e a Política de Privacidade.");
      return;
    }
    if (fullName.trim().length < 3) {
      setError("Indique o nome completo.");
      return;
    }
    if (!/^\+?244?\s?9\d{8}$/.test(phone.trim())) {
      setError("Indique um telefone angolano válido (ex.: +244 923 000 000).");
      return;
    }
    if (password.length < 6) {
      setError("A palavra-passe deve ter pelo menos 6 caracteres.");
      return;
    }
    if (role === "enterprise_admin" && (companyName.trim().length < 2 || nif.trim().length < 9)) {
      setError("Indique a razão social e o NIF válido da empresa.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signUpErr } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
            role,
            province,
            municipality,
            ...(role === "enterprise_admin" ? { company_name: companyName.trim(), nif: nif.trim() } : {}),
            ...(role === "transporter"
              ? {
                  transporter_type: transporterType,
                  vehicle_category_slug: categorySlug,
                  plate_number: plateNumber.trim().toUpperCase(),
                  max_weight_kg: Number(maxWeightKg) || 0,
                  service_area_radius_km: Number(radiusKm) || 18,
                  accepted_corridor: corridor,
                  supports_multi_stop: supportsMultiStop,
                }
              : {}),
          },
        },
      });

      if (signUpErr) {
        setError(signUpErr.message);
      } else {
        setDoneMessage(
          role === "transporter"
            ? "Cadastro de transportador submetido! Confirme o seu email e acompanhe a validação documental em /transportador."
            : role === "enterprise_admin"
              ? "Conta empresarial criada! Confirme o seu email para aceder ao Portal Empresarial."
              : "Conta de cliente criada! Confirme o seu email para começar a pedir transportes em Luanda."
        );
      }
    } catch {
      setError("Erro ao comunicar com o servidor de autenticação.");
    } finally {
      setLoading(false);
    }
  }

  function validateDriverNextStep() {
    setError(null);
    if (driverStep === 1) {
      if (fullName.trim().length < 3 || !/^\+?244?\s?9\d{8}$/.test(phone.trim())) {
        setError("Preencha o nome completo e um telefone angolano válido (+244 9XX XXX XXX).");
        return;
      }
      if (!email.includes("@") || password.length < 6) {
        setError("Indique um email válido e palavra-passe com pelo menos 6 caracteres.");
        return;
      }
    }
    if (driverStep === 2) {
      const normalizedPlate = plateNumber.trim().toUpperCase();
      if (!ANGOLA_PLATE_REGEX.test(normalizedPlate)) {
        setError("Matrícula angolana inválida (exemplo: LD-45-89-AB).");
        return;
      }
      if (brand.trim().length < 2 || model.trim().length < 1) {
        setError("Indique a marca e o modelo do veículo.");
        return;
      }
    }
    setDriverStep((s) => Math.min(TOTAL_DRIVER_STEPS, s + 1));
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--background)] px-4 py-10 text-[var(--foreground)]">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        {/* Topo */}
        <div className="mb-6 flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600 text-white">
              <Truck className="h-5 w-5" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight">CargaAO</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/login"
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Já tenho conta
            </Link>
          </div>
        </div>

        {/* Estado de sucesso */}
        {doneMessage ? (
          <div className="space-y-4 py-6 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <h1 className="font-display text-2xl font-bold">Bem-vindo ao CargaAO!</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">{doneMessage}</p>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-6 py-3 text-sm font-bold text-white hover:bg-orange-500"
            >
              Ir para Iniciar Sessão
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : profile === "choose" ? (
          /* PASSO 0: Escolha de perfil estilo Uber */
          <div className="space-y-5">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Como vai usar o CargaAO?
              </h1>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                Escolha o seu perfil para criar a conta em poucos passos.
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  id: "client" as const,
                  title: "Quero enviar cargas (Cliente)",
                  desc: "Peça camiões, equipamentos e entregas multidestino em Luanda com preço em AOA.",
                  icon: UserRound,
                  accent: "text-orange-600 bg-orange-100 dark:bg-orange-500/20 dark:text-orange-300",
                },
                {
                  id: "transporter" as const,
                  title: "Quero transportar (Motorista / Frota)",
                  desc: "Registe o veículo, configure As Minhas Áreas de Serviço e ganhe com zero penalização injusta.",
                  icon: Truck,
                  accent: "text-emerald-600 bg-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-300",
                },
                {
                  id: "enterprise" as const,
                  title: "Conta Empresarial (B2B / Armazém)",
                  desc: "Centros de custo, rotas recorrentes, facturação em AOA e comissões reduzidas.",
                  icon: Building2,
                  accent: "text-sky-600 bg-sky-100 dark:bg-sky-500/20 dark:text-sky-300",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setProfile(item.id);
                      setDriverStep(1);
                      setError(null);
                    }}
                    className="group flex w-full items-center gap-4 rounded-2xl border border-slate-200 p-4 text-left transition hover:border-orange-500 hover:bg-orange-50/40 dark:border-slate-800 dark:hover:bg-orange-500/5"
                  >
                    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${item.accent}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-base font-bold">{item.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {item.desc}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-orange-600" />
                  </button>
                );
              })}
            </div>
          </div>
        ) : profile === "client" || profile === "enterprise" ? (
          /* REGISTO CLIENTE / EMPRESA */
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitAccount(profile === "enterprise" ? "enterprise_admin" : "client");
            }}
            className="space-y-4"
          >
            <button
              type="button"
              onClick={() => {
                setProfile("choose");
                setError(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-orange-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Mudar perfil
            </button>

            <div>
              <h1 className="font-display text-xl font-bold">
                {profile === "enterprise" ? "Criar Conta Empresarial" : "Criar Conta de Cliente"}
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">
                Rápido, seguro e preparado para Angola (`+244` · `AOA`).
              </p>
            </div>

            {profile === "enterprise" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Nome da empresa *"
                  className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
                />
                <input
                  required
                  value={nif}
                  onChange={(e) => setNif(e.target.value)}
                  placeholder="NIF *"
                  className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
                />
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nome completo *"
                className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
              />
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Telefone (+244 9XX...) *"
                className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
              >
                {ANGOLA_PROVINCES.map((p) => (
                  <option key={p} value={p} className="text-slate-900">
                    Província: {p}
                  </option>
                ))}
              </select>
              <select
                value={municipality}
                onChange={(e) => setMunicipality(e.target.value)}
                className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
              >
                {LUANDA_MUNICIPALITIES.map((m) => (
                  <option key={m} value={m} className="text-slate-900">
                    Município: {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email *"
                className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
              />
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Palavra-passe (mín. 6) *"
                className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
              />
            </div>

            <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 accent-orange-600"
              />
              Aceito os Termos de Utilização e a Política de Privacidade do CargaAO.
            </label>

            {error && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-orange-600 py-3 text-sm font-bold text-white hover:bg-orange-500 disabled:opacity-60"
            >
              {loading ? "A criar conta..." : "Criar Conta"}
            </button>

            <button
              type="button"
              onClick={() =>
                handleGoogleSignup(
                  profile === "enterprise" ? "enterprise_admin" : "client"
                )
              }
              disabled={loading}
              className="w-full rounded-xl border border-slate-300 py-2.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Ou registar rapidamente com Google
            </button>
          </form>
        ) : (
          /* ONBOARDING MOTORISTA 4 PASSOS (estilo Uber Driver) */
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  if (driverStep > 1) {
                    setDriverStep(driverStep - 1);
                  } else {
                    setProfile("choose");
                  }
                  setError(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-emerald-600"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar
              </button>
              <span className="font-mono text-xs font-semibold text-emerald-600">
                Passo {driverStep}/{TOTAL_DRIVER_STEPS}
              </span>
            </div>

            <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all"
                style={{ width: `${(driverStep / TOTAL_DRIVER_STEPS) * 100}%` }}
              />
            </div>

            {driverStep === 1 && (
              <div className="space-y-3">
                <h1 className="font-display text-xl font-bold">Dados da Conta &amp; Perfil</h1>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {TRANSPORTER_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTransporterType(t)}
                      className={`rounded-lg border px-2 py-2 text-[11px] font-semibold transition ${
                        transporterType === t
                          ? "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                          : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {TRANSPORTER_TYPE_LABELS[t]}
                    </button>
                  ))}
                </div>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nome completo *"
                  className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
                />
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Telefone Angola (+244 9XX XXX XXX) *"
                  className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email *"
                    className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
                  />
                  <input
                    type="password"
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Palavra-passe (mín. 6) *"
                    className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
                  />
                </div>
              </div>
            )}

            {driverStep === 2 && (
              <div className="space-y-3">
                <h1 className="font-display text-xl font-bold">Seu Veículo / Equipamento</h1>
                <select
                  value={categorySlug}
                  onChange={(e) => setCategorySlug(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
                >
                  {VEHICLE_CATALOG.map((cat) => (
                    <option key={cat.slug} value={cat.slug} className="text-slate-900">
                      {cat.name}
                    </option>
                  ))}
                </select>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value)}
                    placeholder="Matrícula (ex.: LD-45-89-AB) *"
                    className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm uppercase dark:border-slate-700"
                  />
                  <input
                    type="number"
                    value={maxWeightKg}
                    onChange={(e) => setMaxWeightKg(e.target.value)}
                    placeholder="Capacidade máx. (kg)"
                    className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Marca *"
                    className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
                  />
                  <input
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Modelo *"
                    className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
                  />
                  <input
                    type="number"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="Ano"
                    className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={supportsMultiStop}
                    onChange={(e) => setSupportsMultiStop(e.target.checked)}
                    className="accent-emerald-600"
                  />
                  Apto para entregas multidestino
                </label>
              </div>
            )}

            {driverStep === 3 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-emerald-600">
                  <MapPin className="h-5 w-5" />
                  <h1 className="font-display text-xl font-bold">
                    As Minhas Áreas de Serviço
                  </h1>
                </div>
                <p className="text-xs text-slate-500">
                  Obrigatório: pedidos fora desta cobertura nunca penalizam a sua conta.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
                  >
                    {ANGOLA_PROVINCES.map((p) => (
                      <option key={p} value={p} className="text-slate-900">
                        Província: {p}
                      </option>
                    ))}
                  </select>
                  <select
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
                  >
                    {LUANDA_MUNICIPALITIES.map((m) => (
                      <option key={m} value={m} className="text-slate-900">
                        Município: {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="number"
                    min="2"
                    max="500"
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(e.target.value)}
                    placeholder="Raio máximo (km)"
                    className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
                  />
                  <select
                    value={corridor}
                    onChange={(e) => setCorridor(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
                  >
                    {LUANDA_CORRIDORS.map((c) => (
                      <option key={c} value={c} className="text-slate-900">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-start gap-2 rounded-xl border border-emerald-300/60 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-600/40 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Pode adicionar mais municípios, ajustar horários ou suspender zonas quando quiser em /transportador.
                </div>
              </div>
            )}

            {driverStep === 4 && (
              <div className="space-y-3">
                <h1 className="font-display text-xl font-bold">Documentos &amp; Confirmação</h1>
                <p className="text-xs text-slate-500">
                  Seleccione os ficheiros (ou poderá anexar/substituir depois no portal do transportador).
                </p>
                <div className="space-y-2">
                  {requiredDocs.map((doc) => (
                    <label
                      key={doc.code}
                      className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs hover:border-emerald-500/50 dark:border-slate-800"
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <FileCheck2 className="h-4 w-4 text-emerald-600" />
                        {doc.label}
                      </span>
                      <span className="truncate text-[11px] text-slate-500">
                        {selectedDocs[doc.code] ?? "Seleccionar ficheiro"}
                      </span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setSelectedDocs((prev) => ({
                              ...prev,
                              [doc.code]: file.name,
                            }));
                          }
                        }}
                      />
                    </label>
                  ))}
                </div>

                <label className="flex items-start gap-2 pt-1 text-xs text-slate-600 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 accent-emerald-600"
                  />
                  Aceito os Termos do Transportador, a política Penalty Protection e a Política de Privacidade do CargaAO.
                </label>
              </div>
            )}

            {error && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
                {error}
              </p>
            )}

            {driverStep < TOTAL_DRIVER_STEPS ? (
              <button
                type="button"
                onClick={validateDriverNextStep}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-500"
              >
                Continuar
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={loading}
                onClick={() => submitAccount("transporter")}
                className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-60"
              >
                {loading ? "A submeter cadastro..." : "Concluir Cadastro de Transportador"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
