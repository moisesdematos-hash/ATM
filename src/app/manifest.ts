import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CargaAO — Transporte de Cargas Angola",
    short_name: "CargaAO",
    description:
      "Plataforma inteligente de transporte de mercadorias, equipamentos pesados e entregas multidestino em Angola.",
    start_url: "/",
    display: "standalone",
    background_color: "#0f172a",
    theme_color: "#ea580c",
    lang: "pt-AO",
    orientation: "portrait",
  };
}
