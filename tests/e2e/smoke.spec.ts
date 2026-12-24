import { expect, test } from "@playwright/test";

test.describe("CargaAO — Smoke E2E (4 Portais + Health API)", () => {
  test("home carrega com identidade CargaAO e Angola", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("CargaAO")).toBeVisible();
    await expect(page.getByText("Service Area Manager")).toBeVisible();
    await expect(page.getByText("Penalty Protection Engine")).toBeVisible();
    await expect(page.getByText("Multi-Stop Delivery")).toBeVisible();
  });

  test("portal do cliente apresenta multidestino, pricing e catálogo", async ({ page }) => {
    await page.goto("/cliente");
    await expect(page.getByText("Pedido Multidestino")).toBeVisible();
    await expect(page.getByText("Smart Pricing Engine (AOA)")).toBeVisible();
    await expect(page.getByText("SIDELIFTER")).toBeVisible();
  });

  test("portal do transportador apresenta AS MINHAS ÁREAS DE SERVIÇO e Penalty Protection", async ({ page }) => {
    await page.goto("/transportador");
    await expect(page.getByText("AS MINHAS ÁREAS DE SERVIÇO")).toBeVisible();
    await expect(page.getByText("Protecção contra Penalizações")).toBeVisible();
  });

  test("portais empresarial e administrativo carregam correctamente", async ({ page }) => {
    await page.goto("/empresa");
    await expect(page.getByText("Centros de Custo (Luanda)")).toBeVisible();

    await page.goto("/admin");
    await expect(page.getByText("Governação e Explicabilidade de Decisões Automáticas")).toBeVisible();
  });

  test("API /api/v1/health responde ok em AOA e Africa/Luanda", async ({ request }) => {
    const res = await request.get("/api/v1/health");
    expect(res.ok()).toBeTruthy();
    const json = await res.json();
    expect(json.status).toBe("ok");
    expect(json.currency).toBe("AOA");
    expect(json.timezone).toBe("Africa/Luanda");
  });
});
