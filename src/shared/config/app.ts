export const APP_CONFIG = {
  name: process.env.NEXT_PUBLIC_APP_NAME ?? "CargaAO",
  locale: "pt-AO",
  currency: "AOA",
  timezone: "Africa/Luanda",
  defaultProvince: "Luanda",
  launchCity: "Luanda",
  coordinates: {
    luandaCenter: { lat: -8.839, lng: 13.2894 },
  },
} as const;

export function formatAOA(amount: number): string {
  return new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatLuandaDateTime(date: Date | string): string {
  const parsed = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("pt-AO", {
    timeZone: APP_CONFIG.timezone,
    dateStyle: "short",
    timeStyle: "short",
  }).format(parsed);
}
