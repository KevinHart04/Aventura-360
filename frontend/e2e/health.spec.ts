import { expect, test } from "@playwright/test";

test("la web carga y el backend responde", async ({ page }) => {
  const products = page.waitForResponse(/\/api\/catalog\/products\//);

  await page.goto("/");

  expect((await products).ok()).toBe(true);
  await expect(
    page.getByRole("heading", { name: "Selección Destacada" }),
  ).toBeVisible();
  await expect(page.getByRole("status")).toHaveCount(0);
  await expect(page.getByRole("alert")).toHaveCount(0);
});
