import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import manifest from "@/app/manifest";

describe("Sistema PWA — Instalável e Offline-Ready", () => {
  it("expõe manifest completo em pt-AO com ícones e atalhos para os 4 portais", () => {
    const data = manifest();
    expect(data.lang).toBe("pt-AO");
    expect(data.display).toBe("standalone");
    expect(data.icons?.length).toBeGreaterThanOrEqual(3);
    expect(data.shortcuts?.map((s) => s.url)).toEqual([
      "/cliente",
      "/transportador",
      "/empresa",
      "/admin",
    ]);
  });

  it("contém ícones PNG reais, service worker e página offline", () => {
    for (const rel of [
      "public/icons/icon-192.png",
      "public/icons/icon-512.png",
      "public/icons/apple-touch-icon.png",
      "public/sw.js",
      "public/offline.html",
    ]) {
      const full = path.resolve(process.cwd(), rel);
      expect(fs.existsSync(full), `Em falta: ${rel}`).toBe(true);
      expect(fs.statSync(full).size).toBeGreaterThan(100);
    }

    const sw = fs.readFileSync(path.resolve(process.cwd(), "public/sw.js"), "utf8");
    expect(sw).toContain("offline.html");
    expect(sw).toContain("/api/");
  });
});
