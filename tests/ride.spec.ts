import { test, expect } from "@playwright/test";

test("old bookmarks open the ride, with accessible stops and five working papers", async ({ page, request, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#portfolio");
  const route = page.getByRole("group", { name: "Route map" });
  await expect(route.locator('[aria-current="location"]')).toHaveText(/Airport/);
  await page.getByRole("button", { name: /Switch to (day|night)/ }).click();
  for (const name of ["Info Center", "Library", "GitHub"]) {
    const stop = route.getByRole("button", { name, exact: true });
    await stop.click();
    await expect(stop).toHaveAttribute("aria-current", "location");
    await expect(page.locator(".destination .station-art")).toHaveAttribute("data-station", name);
    if (isMobile) await expect(page.locator(".ride-ticket strong")).toHaveText(name);
    if (name === "Library") {
      if (isMobile) await page.locator(".ride-ticket button").click();
      const papers = page.locator(isMobile ? "dialog[open] a" : ".bookshelf a");
      await expect(papers).toHaveCount(5);
      const paths = await papers.evaluateAll(links => links.map(link => link.getAttribute("href")));
      expect(new Set(paths).size).toBe(5);
      for (const path of paths) {
        expect(path).toMatch(/^\/[a-z-]+\.pdf$/);
        const response = await request.get(path!);
        expect(response.ok()).toBe(true);
        expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
      }
      if (isMobile) await page.getByRole("button", { name: "Close" }).click();
    }
  }
  await expect(page.locator(isMobile ? ".ride-ticket a" : ".projects a")).toHaveAttribute("href", "https://github.com/sariold");
});

test("the train moves, pauses and resumes", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const layer = page.locator(".layer-1");
  const position = () => layer.evaluate(el => el.getBoundingClientRect().x);
  const start = await position();
  await expect.poll(position).toBeLessThan(start - 2);
  await page.getByRole("button", { name: "Pause ride" }).click();
  const resume = page.getByRole("button", { name: "Resume ride" });
  await expect(resume).toBeVisible();
  const paused = await position();
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  expect(await position()).toBeCloseTo(paused);
  await resume.click();
  await expect.poll(position).toBeLessThan(paused - 2);
});
