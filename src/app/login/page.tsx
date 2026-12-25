"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, KeyRound, Lock, Mail, Phone, Truck, User } from "lucide-react";
import { createSupabaseBrowserClient } from "@/shared/supabase/client";
import { ThemeToggle } from "@/components/theme-toggle";

type AuthMode = "login" | "signup" | "reset";
type SignupRole = "client" | "transporter" | "enterprise_admin";

const ROLE_REDIRECT: Record<string, string> = {
  client: "/cliente",
  transporter: "/transportador",
  enterprise_admin: "/empresa",
  enterprise_member: "/empresa",
  admin: "/admin",
  super_admin: "/admin",
};

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [signupRole, setSignupRole] = useState<SignupRole>("client");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === "login") {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (authError) {
          setError(authError.message);
        } else {
          const metaRole = (data.user?.user_metadata?.role as string | undefined) ?? "client";
          setMessage("Sessão iniciada. A redireccionar...");
          router.push(ROLE_REDIRECT[metaRole] ?? "/cliente");
        }
      } else if (mode === "signup") {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              phone: phone.trim(),
              role: signupRole,
            },
          },
        });
        if (signUpError) {
          setError(signUpError.message);
        } else {
          setMessage(
            "Conta criada! Verifique o seu email (se a confirmação estiver activa no Supabase) e inicie sessão."
          );
          setMode("login");
        }
      } else {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email);
        if (resetError) {
          setError(resetError.message);
        } else {
          setMessage("Link de recuperação enviado para o seu email.");
        }
      }
    } catch {
      setError("Não foi possível ligar ao serviço de autenticação.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--background)] px-4 py-12 text-[var(--foreground)]">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900/90 sm:p-8">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600 text-white">
              <Truck className="h-5 w-5" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight">CargaAO</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar
            </Link>
          </div>
        </div>

        {/* Abas Entrar / Criar Conta / Recuperar */}
        <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold dark:bg-slate-950">
          {(
            [
              { id: "login", label: "Entrar" },
              { id: "signup", label: "Criar Conta" },
              { id: "reset", label: "Recuperar" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id);
                setError(null);
                setMessage(null);
              }}
              className={`rounded-lg py-2 transition ${
                mode === tab.id
                  ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <h1 className="font-display text-xl font-bold">
          {mode === "login"
            ? "Entrar na plataforma"
            : mode === "signup"
              ? "Criar nova conta"
              : "Recuperar palavra-passe"}
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Autenticação segura via Supabase Auth com RLS por perfil.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === "signup" && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-medium">Perfil</label>
                <div className="grid grid-cols-3 gap-1.5 text-[11px] font-semibold">
                  {(
                    [
                      { id: "client", label: "Cliente" },
                      { id: "transporter", label: "Transportador" },
                      { id: "enterprise_admin", label: "Empresa" },
                    ] as const
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSignupRole(r.id)}
                      className={`rounded-lg border px-2 py-2 transition ${
                        signupRole === r.id
                          ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300"
                          : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="fullName" className="mb-1.5 block text-xs font-medium">
                  Nome completo
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    id="fullName"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="João Manuel"
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="phone" className="mb-1.5 block text-xs font-medium">
                  Telefone Angola (+244)
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    id="phone"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+244 923 000 000"
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-medium">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@empresa.co.ao"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          {mode !== "reset" && (
            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs font-medium">
                Palavra-passe
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
              {error}
            </p>
          )}
          {message && (
            <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-500 disabled:opacity-60"
          >
            {mode === "reset" && <KeyRound className="h-4 w-4" />}
            {loading
              ? "A processar..."
              : mode === "login"
                ? "Entrar"
                : mode === "signup"
                  ? "Criar Conta"
                  : "Enviar link de recuperação"}
          </button>
        </form>
      </div>
    </div>
  );
}
