"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  Download,
  MessageCircle,
  Shield,
  Smartphone,
  Sparkles,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import { PortalShell } from "@/components/portal-shell";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const APPS = [
  {
    id: "cliente",
    edition: "01",
    scale: "1:43 · Die-Cast",
    name: "CargaAO Cliente",
    subtitle: "Mobilidade de carga à porta",
    badge: "Enviar Cargas",
    href: "/cliente",
    manifest: "/manifests/cliente.webmanifest",
    image: "/images/apps/mini-cliente.jpg",
    imageAlt: "Miniatura de carrinha comercial branca com faixa laranja sobre pedestal de obsidiana",
    description:
      "Experiência rápida ao estilo Uber com mapa de veículos disponíveis em Luanda, preço dinâmico transparente e gestão multidestino.",
    highlights: [
      "Smart Pricing v2 · Recibo PDF",
      "Entregas multidestino com OTP",
      "WhatsApp & telefone em 1 toque",
    ],
    accentBtn:
      "bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 text-white shadow-[0_10px_30px_-10px_rgba(234,88,12,0.7)] hover:brightness-110",
    borderHover: "hover:border-orange-500/50",
    glowClass: "from-orange-500/20 via-transparent to-transparent",
    chip: "border border-orange-500/30 bg-orange-500/15 text-orange-700 dark:text-orange-300",
    dot: "bg-orange-500",
    iconWrap: "bg-gradient-to-br from-orange-500 to-amber-600 text-white",
    icon: UserRound,
  },
  {
    id: "motorista",
    edition: "02",
    scale: "1:50 · Die-Cast",
    name: "CargaAO Motorista",
    subtitle: "Controlo total na estrada",
    badge: "Transportar",
    href: "/transportador",
    manifest: "/manifests/motorista.webmanifest",
    image: "/images/apps/mini-motorista.jpg",
    imageAlt: "Miniatura de camião porta-contentores preto com detalhe verde sobre pedestal de obsidiana",
    description:
      "Concebido para o transportador angolano: ofertas dentro da sua área declarada, protecção contra penalizações injustas e liquidação clara.",
    highlights: [
      "Modo Rápido Online / Offline",
      "As Minhas Áreas & Penalty Protection",
      "Incentivos & valor líquido AOA",
    ],
    accentBtn:
      "bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 text-white shadow-[0_10px_30px_-10px_rgba(5,150,105,0.7)] hover:brightness-110",
    borderHover: "hover:border-emerald-500/50",
    glowClass: "from-emerald-500/20 via-transparent to-transparent",
    chip: "border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
    iconWrap: "bg-gradient-to-br from-emerald-500 to-teal-600 text-white",
    icon: Truck,
  },
  {
    id: "admin",
    edition: "03",
    scale: "1:50 · Frota",
    name: "CargaAO Admin",
    subtitle: "Comando executivo em tempo real",
    badge: "Operações",
    href: "/admin",
    manifest: "/manifests/admin.webmanifest",
    image: "/images/apps/mini-admin.jpg",
    imageAlt: "Miniatura de frota logística com camião lowbed, grua e carrinha sobre base de obsidiana",
    description:
      "Consola operacional de 10 abas com visão integral de pedidos, documentos, rotas, mediação de conflitos e reconciliação financeira.",
    highlights: [
      "Cadastros & validação documental",
      "Penalizações, rotas & mediação",
      "Financeiro, tarifas & auditoria",
    ],
    accentBtn:
      "bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 text-white shadow-[0_10px_30px_-10px_rgba(124,58,237,0.7)] hover:brightness-110",
    borderHover: "hover:border-violet-500/50",
    glowClass: "from-violet-500/20 via-transparent to-transparent",
    chip: "border border-violet-500/30 bg-violet-500/15 text-violet-700 dark:text-violet-300",
    dot: "bg-violet-500",
    iconWrap: "bg-gradient-to-br from-violet-500 to-indigo-600 text-white",
    icon: Shield,
  },
] as const;

export default function BaixarAppsPage() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [modalApp, setModalApp] = useState<(typeof APPS)[number] | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    const win = window as unknown as {
      __cargaInstallPrompt?: BeforeInstallPromptEvent | null;
    };
    if (win.__cargaInstallPrompt) {
      setDeferredPrompt(win.__cargaInstallPrompt);
    }
    const onReady = () => {
      if (win.__cargaInstallPrompt) {
        setDeferredPrompt(win.__cargaInstallPrompt);
      }
    };
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      win.__cargaInstallPrompt = e as BeforeInstallPromptEvent;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("carga-ao-install-ready", onReady);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("carga-ao-install-ready", onReady);
    };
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
    setCopiedUrl(false);

    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      (
        window as unknown as { __cargaInstallPrompt?: BeforeInstallPromptEvent | null }
      ).__cargaInstallPrompt = null;
      setDeferredPrompt(null);
      if (outcome === "accepted") {
        setNotice(`${app.name} instalado no seu dispositivo!`);
        return;
      }
    }

    // Sempre abre um painel activo com atalho directo, copiar link e envio para WhatsApp
    setModalApp(app);
  }

  function handleCopyAppUrl(app: (typeof APPS)[number]) {
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${app.href}`
        : `https://carga-ao-one.vercel.app${app.href}`;
    navigator.clipboard?.writeText(fullUrl).catch(() => {});
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 2500);
  }

  return (
    <PortalShell
      title="Colecção CargaAO"
      subtitle="Três aplicações nativas via PWA — desenhadas com precisão executiva para Luanda e toda a logística de Angola."
      badge="Edição Premium"
      accentClass="border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
    >
      <div className="space-y-8 pb-24">
        {/* Luxury Obsidian Hero Strip */}
        <section className="relative overflow-hidden rounded-3xl border border-zinc-800/80 bg-[#0b0d12] px-6 py-8 text-zinc-100 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.65)] sm:px-10 sm:py-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-gradient-to-b from-amber-400/20 via-orange-500/10 to-transparent blur-3xl"
          />
          <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold tracking-[0.16em] text-amber-300 uppercase">
                <Sparkles className="h-3 w-3" />
                Frota em Miniatura · PWA Instalável
              </div>
              <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
                Engenharia de luxo para quem move Angola.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                Instale cada aplicação directamente no ecrã principal — sem lojas externas, leve, rápida e preparada para trabalhar mesmo com rede irregular.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-4 border-t border-zinc-800 pt-4 text-[11px] text-zinc-400 md:border-t-0 md:border-l md:pt-0 md:pl-6">
              <div>
                <p className="font-mono text-lg font-semibold text-white">03</p>
                <p className="tracking-wider uppercase">Apps</p>
              </div>
              <div className="h-8 w-px bg-zinc-800" />
              <div>
                <p className="font-mono text-lg font-semibold text-amber-300">AOA</p>
                <p className="tracking-wider uppercase">Luanda</p>
              </div>
              <div className="h-8 w-px bg-zinc-800" />
              <div>
                <p className="font-mono text-lg font-semibold text-emerald-400">v3</p>
                <p className="tracking-wider uppercase">Offline</p>
              </div>
            </div>
          </div>
        </section>

        {/* 3 Luxury Miniature Collector Cards */}
        <div className="grid gap-6 lg:grid-cols-3">
          {APPS.map((app) => {
            const Icon = app.icon;
            return (
              <article
                key={app.id}
                className={`group relative flex flex-col overflow-hidden rounded-3xl border border-zinc-200/90 bg-white shadow-[0_20px_50px_-28px_rgba(15,23,42,0.28)] transition-all duration-300 dark:border-zinc-800/90 dark:bg-[#0e1117] dark:shadow-[0_24px_60px_-28px_rgba(0,0,0,0.8)] ${app.borderHover}`}
              >
                {/* Miniature Vehicle Studio Showcase */}
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0b0d12]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={app.image}
                    alt={app.imageAlt}
                    className="h-full w-full object-cover object-center transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.05]"
                  />
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0d12] via-[#0b0d12]/15 to-transparent`}
                  />
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity duration-500 group-hover:opacity-100 ${app.glowClass}`}
                  />

                  <div className="absolute top-3.5 right-3.5 left-3.5 flex items-center justify-between">
                    <span className="rounded-full border border-white/15 bg-black/55 px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.14em] text-zinc-200 uppercase backdrop-blur-md">
                      {app.scale}
                    </span>
                    <span className="font-mono text-xs font-semibold tracking-widest text-amber-300/90 drop-shadow">
                      N.º {app.edition}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-lg ${app.iconWrap}`}>
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase backdrop-blur-md ${app.chip}`}>
                      {app.badge}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <p className="text-[11px] font-medium tracking-[0.14em] text-zinc-500 uppercase dark:text-zinc-400">
                      {app.subtitle}
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                      {app.name}
                    </h3>
                    <p className="mt-2.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {app.description}
                    </p>

                    <div className="my-5 h-px bg-gradient-to-r from-zinc-200 via-zinc-300/70 to-transparent dark:from-zinc-800 dark:via-zinc-700/70" />

                    <ul className="space-y-2 text-[11px] text-zinc-700 dark:text-zinc-300">
                      {app.highlights.map((item) => (
                        <li key={item} className="flex items-center gap-2.5">
                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${app.dot}`} />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => handleInstall(app)}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-xs font-bold tracking-wide transition active:scale-[0.99] ${app.accentBtn}`}
                    >
                      <Download className="h-4 w-4" />
                      Instalar {app.name}
                    </button>
                    <p className="text-center text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                      {deferredPrompt
                        ? "● Instalador pronto (1 clique)"
                        : "● Tocar para instalar ou enviar para o telemóvel"}
                    </p>
                    <Link
                      href={app.href}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl border border-zinc-200 bg-zinc-50/70 px-4 py-2.5 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                      Abrir no browser
                      <ArrowRight className="h-3.5 w-3.5 transition-transform motion-safe:group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {notice && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-400/50 bg-emerald-50 p-4 text-xs text-emerald-900 shadow-sm dark:border-emerald-600/40 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{notice}</span>
          </div>
        )}

        {/* Refined Installation Concierge */}
        <section className="rounded-3xl border border-zinc-200/90 bg-white/90 p-6 shadow-sm backdrop-blur-sm dark:border-zinc-800/90 dark:bg-[#0e1117]/90">
          <p className="mb-4 font-mono text-[10px] font-semibold tracking-[0.18em] text-zinc-500 uppercase dark:text-zinc-400">
            Guia rápido de instalação
          </p>
          <div className="grid gap-5 text-xs sm:grid-cols-2">
            <div className="flex items-start gap-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300">
                <Smartphone className="h-4 w-4" />
              </div>
              <div>
                <p className="font-bold text-zinc-900 dark:text-white">Android (Chrome / Edge)</p>
                <p className="mt-1 leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Toque em <strong>Instalar</strong> acima — ou abra o link da app desejada, toque em <strong>⋮</strong> e escolha <strong>Instalar aplicação</strong>.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300">
                <Smartphone className="h-4 w-4" />
              </div>
              <div>
                <p className="font-bold text-zinc-900 dark:text-white">iPhone / iPad (Safari)</p>
                <p className="mt-1 leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Abra o link da app desejada no <strong>Safari</strong>, toque em <strong>Partilhar (□↑)</strong> e escolha <strong>Adicionar ao Ecrã Principal</strong>.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Modal activo de instalação directa (quando o browser não dispara prompt automático) */}
      {modalApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Instalar ${modalApp.name}`}
          onClick={() => setModalApp(null)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-3xl border border-zinc-700 bg-[#0e1117] text-zinc-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0b0d12]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={modalApp.image}
                alt={modalApp.imageAlt}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0e1117] via-transparent to-transparent" />
              <button
                type="button"
                onClick={() => setModalApp(null)}
                aria-label="Fechar janela de instalação"
                className="absolute right-3 top-3 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="absolute bottom-3 left-4 right-4">
                <p className="font-mono text-[10px] tracking-[0.14em] text-amber-300 uppercase">
                  Instalação directa · PWA
                </p>
                <h3 className="font-display text-2xl font-bold text-white">
                  {modalApp.name}
                </h3>
              </div>
            </div>

            <div className="space-y-4 p-5 text-xs">
              <div className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3.5 text-zinc-300">
                <p>
                  <strong className="text-white">Android (Chrome / Edge):</strong> toque em{" "}
                  <strong>Abrir app</strong> abaixo, depois em <strong>⋮ → Instalar aplicação</strong>.
                </p>
                <p>
                  <strong className="text-white">iPhone / iPad (Safari):</strong> toque em{" "}
                  <strong>Abrir app</strong>, depois em <strong>Partilhar (□↑) → Adicionar ao Ecrã Principal</strong>.
                </p>
              </div>

              <div className="space-y-2">
                <Link
                  href={modalApp.href}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold ${modalApp.accentBtn}`}
                >
                  Abrir {modalApp.name} agora
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyAppUrl(modalApp)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-[11px] font-semibold text-zinc-100 hover:bg-zinc-800"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedUrl ? "Link copiado!" : "Copiar link"}
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Instalar ${modalApp.name} no telemóvel:\nhttps://carga-ao-one.vercel.app${modalApp.href}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-[11px] font-bold text-white hover:bg-emerald-500"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
