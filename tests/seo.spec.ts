import { expect, test } from "@playwright/test";

const home = "https://sariol.dev/";

test.describe("Startup failure", () => {
  test.use({ javaScriptEnabled: true });

  test("the portfolio stays visible if the ride bundle fails", async ({ page }) => {
    await page.route("**/assets/*.js", route => route.abort());
    await page.goto("/");
    await expect(page.locator(".profile h1")).toBeVisible();
    await expect(page.getByRole("link", { name: "Résumé" })).toBeVisible();
  });
});

test.use({ javaScriptEnabled: false });

test("the profile and research are readable without JavaScript", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Diego Renzo Sariol");
  await expect(page.getByRole("link", { name: "GitHub projects" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", home);
  const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
  expect(schema).toMatchObject({
    "@type": "ProfilePage", url: home,
    mainEntity: { "@type": "Person", name: "Diego Renzo Sariol" },
  });

  const robots = await request.get("/robots.txt");
  expect(robots.ok()).toBe(true);
  const rules = await robots.text();
  expect(rules).toContain("Sitemap: " + home + "sitemap.xml");
  expect(rules).not.toMatch(/^Disallow:[ \t]*\//im);

  const papers = await page.locator('main a[href$=".pdf"]').evaluateAll((links, base) =>
    links.map(link => new URL(link.getAttribute("href")!, base).href), home);
  expect(new Set(papers).size).toBe(5);
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  const locations = await page.evaluate(xml =>
    Array.from(new DOMParser().parseFromString(xml, "application/xml").querySelectorAll("urlset > url > loc"),
      loc => loc.textContent), await sitemap.text());
  expect(locations.sort()).toEqual([home, ...papers].sort());
});

test("shared links use the canonical profile and a full-size preview", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('[property="og:url"]')).toHaveAttribute("content", home);
  await expect(page.locator('[property="og:title"]')).toHaveAttribute("content", await page.title());
  const image = await page.locator('[property="og:image"]').getAttribute("content");
  expect(image).toMatch(/^https:\/\/sariol\.dev\//);
  await expect(page.locator('[name="twitter:image"]')).toHaveAttribute("content", image!);
  const size = await page.evaluate(async src => {
    const preview = new Image();
    preview.src = src;
    await preview.decode();
    return [preview.naturalWidth, preview.naturalHeight];
  }, new URL(image!).pathname);
  expect(size).toEqual([1200, 630]);
});
