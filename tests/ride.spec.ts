import { test, expect } from "@playwright/test";

test("old bookmarks open the ride, with accessible stops and five working papers", async ({ page, request, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#portfolio");
  const initialPapers = await page.evaluate(html =>
    Array.from(new DOMParser().parseFromString(html, "text/html").querySelectorAll('main a[href$=".pdf"]'),
      link => link.getAttribute("href")), await (await request.get("/")).text());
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
      expect(paths.slice().sort()).toEqual(initialPapers.sort());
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
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(await page.title());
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

test("GitHub returns through Fishing Village at normal speed", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  const start = new Date("2026-06-01T12:00:00Z");
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 1000));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".scene")).toHaveAttribute("data-scene", "airport");
  await page.getByRole("button", { name: "GitHub", exact: true }).click();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByRole("button", { name: "Restart" }).click();
  const village = page.locator('[data-scene="fishing-village"]');
  await expect(village).toBeVisible();
  const target = page.locator(".route button.target");
  const marker = () => page.locator(".track span").evaluate(el =>
    el.getBoundingClientRect().left - el.parentElement!.getBoundingClientRect().left);
  expect(await marker()).toBeCloseTo(0, 1);
  await expect(target).toHaveText("Welcome");
  await expect(page.locator(".route [data-upcoming]")).toHaveText("Welcome");
  if (isMobile) await expect(page.locator(".ride-ticket strong")).toHaveText("Welcome");
  // Wait for decoding before starting the ride clock. Slow CI runners can
  // otherwise spend most of the test waiting for the next painted frame.
  const decode = () => village.locator("img").evaluateAll(images =>
    Promise.all(images.map(image => (image as HTMLImageElement).decode())));
  await decode();
  const offset = (selector: string) => village.locator(selector).evaluate(el =>
    new DOMMatrix(getComputedStyle(el).transform).m41);
  await page.clock.runFor(700);
  expect(await offset(".doors .left")).toBeLessThan(0);
  await page.clock.runFor(1300);
  expect(await offset(".doors .left")).toBe(0);
  // The pan starts 3.67 seconds after Restart, halfway through the tunnel.
  await page.clock.runFor(1500);
  expect(await offset(".layer-1")).toBe(0);
  await page.clock.runFor(400);
  expect(await offset(".layer-1")).toBeLessThan(0);
  expect(await marker()).toBeCloseTo(0, 1);
  await page.clock.runFor(3800);
  const fish = village.locator(".village-fish");
  await expect(fish).toBeVisible();
  expect(await marker()).toBeCloseTo(0, 1);
  await page.getByRole("button", { name: "Pause ride" }).click();
  const koi = fish.locator(".koi");
  const paused = await koi.getAttribute("transform");
  expect(paused).toContain("translate");
  for (const theme of ["day", "night"]) {
    const toggle = page.getByRole("button", { name: "Switch to " + theme });
    if (await toggle.isVisible()) await toggle.click();
    const layers = village.locator(".strip img");
    await expect(layers).toHaveCount(3);
    await expect.poll(() => layers.evaluateAll((images, prefix) =>
      images.every(img => img instanceof HTMLImageElement && img.src.includes(prefix) && img.naturalWidth > 0),
      "/" + theme + "-")).toBe(true);
  }
  await decode();
  await page.clock.runFor(500);
  expect(await koi.getAttribute("transform")).toBe(paused);
  await page.getByRole("button", { name: "Resume ride" }).click();
  await page.clock.runFor(1650);
  await expect(fish).toBeVisible();
  expect(await marker()).toBeCloseTo(0, 1);
  await expect(fish.locator(".jump")).toHaveAttribute("transform", "translate(180 0)");
  expect(await koi.getAttribute("transform")).not.toBe(paused);
  await expect(target).toHaveText("Welcome");
  await page.clock.runFor(1700);
  await expect(fish).toBeHidden();
  await expect(target).toHaveText("Welcome");
  await page.clock.runFor(1650);
  const airport = page.locator('[data-scene="airport"]');
  await expect(airport).toBeVisible();
  expect(await marker()).toBeCloseTo(0, 1);
  await expect(target).toHaveText("Airport");
  if (isMobile) await expect(page.locator(".ride-ticket strong")).toHaveText("Airport");
  await airport.locator("img").evaluateAll(images =>
    Promise.all(images.map(image => (image as HTMLImageElement).decode())));
  await page.clock.runFor(2500);
  const jet = airport.locator(".airport-taxiway-jet");
  expect(await marker()).toBeGreaterThan(0);
  await expect(jet).toBeVisible();
  const transform = () => jet.evaluate(el => getComputedStyle(el).transform);
  const taxi = await transform();
  await page.clock.runFor(1200);
  expect(await transform()).not.toBe(taxi);
  await page.getByRole("button", { name: "Skip to arrival" }).click();
  await expect(page.locator('.route [aria-current="location"]')).toHaveText(/Airport/);
});
