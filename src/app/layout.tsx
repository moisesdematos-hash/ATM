import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { PwaRegister } from "@/components/pwa-register";
import { PlatformAssistantWidget } from "@/components/platform-assistant-widget";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"],
  display: "swap",
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3001";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "CargaAO — Transporte de Cargas e Logística Multidestino em Angola",
    template: "%s | CargaAO",
  },
  description:
    "Conectamos cargas, equipamentos especializados e frotas em Luanda e Angola. Áreas de serviço declaradas, protecção contra penalizações indevidas e entregas multidestino com preço transparente em AOA.",
  applicationName: "CargaAO",
  keywords: [
    "transporte de cargas Angola",
    "logística Luanda",
    "MUNCK",
    "LOWBED",
    "SIDELIFTER",
    "entregas multidestino",
    "contentores 20 pés",
    "contentores 40 pés",
  ],
  openGraph: {
    type: "website",
    locale: "pt_AO",
    url: APP_URL,
    siteName: "CargaAO",
    title: "CargaAO — Logística Inteligente e Justa para Angola",
    description:
      "Transporte de mercadorias, equipamentos pesados e entregas multidestino com cobertura geográfica declarada e preço transparente em Kwanzas (AOA).",
  },
  twitter: {
    card: "summary_large_image",
    title: "CargaAO — Transporte de Cargas em Angola",
    description:
      "18 categorias de veículos, áreas de serviço declaradas, Penalty Protection Engine e entregas multidestino em Luanda.",
  },
  robots: {
    index: true,
    follow: true,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "CargaAO",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#090b0e",
  width: "device-width",
  initialScale: 1,
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('carga-ao-theme');var d=t?t==='dark':true;document.documentElement.classList.toggle('dark',d);}catch(e){document.documentElement.classList.add('dark');}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-AO"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} scroll-smooth`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen font-sans antialiased selection:bg-orange-600/30 selection:text-orange-100">
        <a
          href="#conteudo-principal"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-orange-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-none"
        >
          Saltar para o conteúdo principal
        </a>
        {children}
        <PlatformAssistantWidget />
        <PwaRegister />
      </body>
    </html>
  );
}
