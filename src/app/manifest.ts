import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "CargaAO — Transporte de Cargas Angola",
    short_name: "CargaAO",
    description:
      "Plataforma inteligente de transporte de mercadorias, equipamentos pesados, áreas de serviço declaradas e entregas multidestino em Angola.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0f172a",
    theme_color: "#ea580c",
    lang: "pt-AO",
    orientation: "portrait",
    categories: ["business", "logistics", "navigation"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Pedir Transporte",
        short_name: "Cliente",
        url: "/cliente",
      },
      {
        name: "Áreas de Serviço",
        short_name: "Transportador",
        url: "/transportador",
      },
      {
        name: "Portal Empresarial",
        short_name: "Empresa",
        url: "/empresa",
      },
      {
        name: "Administração",
        short_name: "Admin",
        url: "/admin",
      },
    ],
  };
}
