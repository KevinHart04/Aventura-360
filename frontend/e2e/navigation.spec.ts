import { expect, test } from "@playwright/test";

test("se puede ir al catálogo y volver al inicio desde el menú", async ({
  page,
}) => {
  await page.goto("/");

  await page
    .getByRole("banner")
    .getByRole("link", { name: "Catálogo", exact: true })
    .click();
  await expect(page).toHaveURL(/\/catalogo$/);

  await page.getByRole("link", { name: "Aventura 360, ir al inicio" }).click();
  await expect(
    page.getByRole("heading", { name: /Equipate para/ }),
  ).toBeVisible();
});

test("Ofertas lleva al bloque de ofertas del inicio", async ({ page }) => {
  await page.goto("/catalogo");

  await page
    .getByRole("banner")
    .getByRole("link", { name: "Ofertas", exact: true })
    .click();

  await expect(page).toHaveURL(/\/#ofertas$/);
  await expect(
    page.getByRole("heading", { name: "¡No te pierdas estas ofertas!" }),
  ).toBeInViewport();
});
