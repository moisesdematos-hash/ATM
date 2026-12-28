"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Shield,
  Smartphone,
  Truck,
  UserRound,
} from "lucide-react";
import { PortalShell } from "@/components/portal-shell";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const APPS = [
  {
    id: "cliente",
    name: "CargaAO Cliente",
    badge: "Enviar Cargas",
    href: "/cliente",
    manifest: "/manifests/cliente.webmanifest",
    description:
      "Pedir Agora (estilo Uber), mapa com veículos disponíveis, Smart Pricing v2, Multidestino, Recibo PDF e WhatsApp.",
    accent: "bg-orange-600 hover:bg-orange-500",
    chip: "bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300",
    icon: UserRound,
  },
  {
    id: "motorista",
    name: "CargaAO Motorista",
    badge: "Transportar",
    href: "/transportador",
    manifest: "/manifests/motorista.webmanifest",
    description:
      "Modo Rápido Online/Offline, As Minhas Áreas de Serviço, Penalty Protection, Incentivos e comunicação em 1 toque.",
    accent: "bg-emerald-600 hover:bg-emerald-500",
    chip: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300",
    icon: Truck,
  },
  {
    id: "admin",
    name: "CargaAO Admin",
    badge: "Operações",
    href: "/admin",
    manifest: "/manifests/admin.webmanifest",
    description:
      "Consola operacional de 10 abas: cadastros, validação documental, penalizações, rotas, mediação, incentivos e financeiro.",
    accent: "bg-violet-600 hover:bg-violet-500",
    chip: "bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-300",
    icon: Shield,
  },
] as const;

export default function BaixarAppsPage() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  function swapManifest(manifestUrl: string) {
    let link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "manifest";
      document.head.appendChild(link);
    }
    link.href = manifestUrl;
  }

  async function handleInstall(app: (typeof APPS)[number]) {
    swapManifest(app.manifest);
    setNotice(null);

    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      setNotice(
        outcome === "accepted"
          ? `${app.name} instalado no seu dispositivo!`
          : `Pode instalar ${app.name} a qualquer momento abrindo "${app.href}" e escolhendo "Adicionar ao ecrã principal".`
      );
      return;
    }

    setNotice(
      `Para instalar "${app.name}" no telemóvel: abra ${app.href} no Chrome (Android) ou Safari (iPhone) e toque em "Adicionar ao ecrã principal".`
    );
  }

  return (
    <PortalShell
      title="Baixar Aplicações CargaAO"
      subtitle="Escolha qual aplicação quer instalar no telemóvel ou computador — Cliente, Motorista ou Painel de Administração."
      badge="Apps PWA"
      accentClass="bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300"
    >
      <div className="space-y-6">
        <div className="grid gap-5 md:grid-cols-3">
          {APPS.map((app) => {
            const Icon = app.icon;
            return (
              <article
                key={app.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-white ${app.accent.split(" ")[0]}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${app.chip}`}>
                      {app.badge}
                    </span>
                  </div>
                  <h2 className="mt-4 font-display text-xl font-bold">{app.name}</h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {app.description}
                  </p>
                </div>

                <div className="mt-6 space-y-2">
                  <button
                    type="button"
                    onClick={() => handleInstall(app)}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-bold text-white transition ${app.accent}`}
                  >
                    <Download className="h-4 w-4" />
                    Instalar {app.name}
                  </button>
                  <Link
                    href={app.href}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Abrir no browser
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        {notice && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-400/50 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-600/40 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{notice}</span>
          </div>
        )}

        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-xs dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" />
            <div>
              <p className="font-bold">Android (Chrome / Edge)</p>
              <p className="mt-1 text-slate-600 dark:text-slate-400">
                Toque em <strong>Instalar</strong> acima — ou abra o link da app desejada, toque em <strong>⋮</strong> e escolha <strong>Instalar aplicação</strong>.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" />
            <div>
              <p className="font-bold">iPhone / iPad (Safari)</p>
              <p className="mt-1 text-slate-600 dark:text-slate-400">
                Abra o link da app desejada no <strong>Safari</strong>, toque em <strong>Partilhar (□↑)</strong> e escolha <strong>Adicionar ao Ecrã Principal</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
