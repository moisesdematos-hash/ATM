"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Download, WifiOff, X } from "lucide-react";
import {
  flushOfflineQueue,
  listOfflineQueue,
} from "@/shared/offline/sync-queue";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaRegister() {
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  useEffect(() => {
    setIsOffline(!navigator.onLine);
    setPendingCount(listOfflineQueue().length);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Falha silenciosa em ambientes sem suporte a Service Worker
      });
    }

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      const promptEvent = event as BeforeInstallPromptEvent;
      (
        window as unknown as { __cargaInstallPrompt?: BeforeInstallPromptEvent }
      ).__cargaInstallPrompt = promptEvent;
      window.dispatchEvent(new Event("carga-ao-install-ready"));
      setInstallPrompt(promptEvent);
    };

    const onQueueChange = () => {
      setPendingCount(listOfflineQueue().length);
    };

    const onOnline = async () => {
      setIsOffline(false);
      const count = listOfflineQueue().length;
      if (count > 0) {
        const result = await flushOfflineQueue(async () => true);
        if (result.syncedCount > 0) {
          setSyncNotice(
            `${result.syncedCount} registo(s) offline sincronizado(s) automaticamente.`
          );
          setTimeout(() => setSyncNotice(null), 4000);
        }
      }
    };

    const onOffline = () => setIsOffline(true);

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("carga-ao-queue-change", onQueueChange);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("carga-ao-queue-change", onQueueChange);
    };
  }, []);

  async function handleInstall() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === "accepted") {
      (
        window as unknown as { __cargaInstallPrompt?: BeforeInstallPromptEvent | null }
      ).__cargaInstallPrompt = null;
      setInstallPrompt(null);
    }
  }

  return (
    <>
      {isOffline && (
        <div
          role="status"
          className="fixed bottom-4 left-4 right-4 z-50 mx-auto flex max-w-md items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-950/95 px-4 py-2.5 text-xs font-medium text-amber-100 shadow-lg backdrop-blur"
        >
          <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
          Sem ligação — modo offline activo
          {pendingCount > 0 ? ` (${pendingCount} em fila)` : ""}.
        </div>
      )}

      {syncNotice && !isOffline && (
        <div
          role="status"
          className="fixed bottom-20 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-950/95 px-4 py-2.5 text-xs font-medium text-emerald-100 shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {syncNotice}
        </div>
      )}

      {installPrompt && !dismissed && !isOffline && (
        <div className="fixed bottom-5 left-5 z-40 flex items-center gap-2 rounded-2xl border border-orange-500/40 bg-slate-900/95 p-2.5 text-xs text-slate-100 shadow-xl backdrop-blur">
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3 py-2 font-semibold text-white transition hover:bg-orange-500"
          >
            <Download className="h-3.5 w-3.5" />
            Instalar App
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Fechar aviso de instalação"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
