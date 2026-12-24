import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CargaAO — Transporte de Cargas e Logística Multidestino em Angola",
  description:
    "Plataforma inteligente de transporte de mercadorias, equipamentos pesados, áreas de serviço declaradas e entregas multidestino em Angola.",
};

export const viewport: Viewport = {
  themeColor: "#ea580c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-AO">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
