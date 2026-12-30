"use client";

import { useEffect, useState } from "react";

export type WalletTxType =
  | "topup"
  | "commission_debit"
  | "bonus_credit"
  | "manual_adjust";

export interface WalletTransaction {
  id: string;
  at: string;
  type: WalletTxType;
  amountAoa: number; // positivo = crédito, negativo = débito
  balanceAfterAoa: number;
  reference: string;
  note: string;
}

export interface DriverWalletState {
  driverName: string;
  balanceAoa: number;
  minRequiredBalanceAoa: number;
  transactions: WalletTransaction[];
}

const STORAGE_KEY = "carga-ao:driver-wallet-v1";
const UPDATE_EVENT = "carga-ao:wallet-updated";

export const TOPUP_PRESETS_AOA = [10000, 25000, 50000, 100000] as const;

export function getDefaultWallet(): DriverWalletState {
  return {
    driverName: "Mateus Domingos",
    balanceAoa: 35000,
    minRequiredBalanceAoa: 5000,
    transactions: [
      {
        id: "wtx-init-1",
        at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
        type: "topup",
        amountAoa: 50000,
        balanceAfterAoa: 50000,
        reference: "MCX-88412",
        note: "Carregamento inicial via Multicaixa Express",
      },
      {
        id: "wtx-init-2",
        at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
        type: "commission_debit",
        amountAoa: -15000,
        balanceAfterAoa: 35000,
        reference: "CAO-2026-0498",
        note: "Comissão da plataforma (viagem concluída)",
      },
    ],
  };
}

export function loadWallet(): DriverWalletState {
  if (typeof window === "undefined") return getDefaultWallet();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultWallet();
    const parsed = JSON.parse(raw) as DriverWalletState;
    if (typeof parsed?.balanceAoa !== "number" || !Array.isArray(parsed.transactions)) {
      return getDefaultWallet();
    }
    return parsed;
  } catch {
    return getDefaultWallet();
  }
}

export function saveWallet(state: DriverWalletState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event(UPDATE_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function canAcceptWithBalance(
  balanceAoa: number,
  estimatedCommissionAoa: number,
  minRequiredBalanceAoa = 5000
): boolean {
  return balanceAoa >= Math.max(minRequiredBalanceAoa, estimatedCommissionAoa);
}

export function useDriverWallet() {
  const [wallet, setWallet] = useState<DriverWalletState>(getDefaultWallet);

  useEffect(() => {
    setWallet(loadWallet());
    const sync = () => setWallet(loadWallet());
    window.addEventListener(UPDATE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(UPDATE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  function applyTransaction(
    type: WalletTxType,
    signedAmountAoa: number,
    reference: string,
    note: string
  ): DriverWalletState {
    const current = loadWallet();
    const nextBalance = current.balanceAoa + Math.round(signedAmountAoa);
    const tx: WalletTransaction = {
      id: `wtx-${Date.now()}-${current.transactions.length}`,
      at: new Date().toISOString(),
      type,
      amountAoa: Math.round(signedAmountAoa),
      balanceAfterAoa: nextBalance,
      reference,
      note,
    };
    const next: DriverWalletState = {
      ...current,
      balanceAoa: nextBalance,
      transactions: [tx, ...current.transactions].slice(0, 30),
    };
    setWallet(next);
    saveWallet(next);
    return next;
  }

  return {
    wallet,
    topUp: (amountAoa: number, methodLabel: string) =>
      applyTransaction(
        "topup",
        Math.abs(amountAoa),
        `REC-${String(Date.now()).slice(-5)}`,
        `Carregamento via ${methodLabel}`
      ),
    debitCommission: (amountAoa: number, bookingCode: string) =>
      applyTransaction(
        "commission_debit",
        -Math.abs(amountAoa),
        bookingCode,
        `Comissão descontada automaticamente (${bookingCode})`
      ),
    adminAdjust: (signedAmountAoa: number, note: string) =>
      applyTransaction(
        signedAmountAoa >= 0 ? "bonus_credit" : "manual_adjust",
        signedAmountAoa,
        `ADM-${String(Date.now()).slice(-4)}`,
        note
      ),
  };
}
