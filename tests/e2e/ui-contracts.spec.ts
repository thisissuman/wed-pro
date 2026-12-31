import { test, expect } from "@playwright/test";

// Public demos only. Provider-backed editor/lifecycle checks are a separate gate.
for (const template of ["royal", "floral-elegance", "royal-3d-cinema", "ruby-royale"]) {
  for (const width of [320, 360, 1280]) {
    for (const theme of ["light", "dark"]) {
      test(`${template}: ${width}px, ${theme} studio, reduced motion and gallery keyboard`, async ({ page }, testInfo) => {
        await page.setViewportSize({ width, height: width < 400 ? 800 : 900 });
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.addInitScript(value => localStorage.setItem("theme", value), theme);
        const errors: string[] = [];
        page.on("pageerror", error => errors.push(error.message));
        await page.goto(`/preview/${template}`);
        const opener = page.getByRole("dialog");
        await expect(opener).toBeVisible();
        const seal = page.getByRole("button", { name: /open (the wedding )?invitation/i });
        await expect(seal).toBeEnabled();
        await seal.focus(); await expect(seal).toBeFocused(); await page.keyboard.press("Enter");
        await expect(opener).toHaveCount(0);
        if (template === "ruby-royale") {
          await expect(page.locator(".ruby-hero video, .ruby-leaf, .ruby-shower, .ruby-hero time, .ruby-hero canvas")).toHaveCount(0);
          await expect(page.locator(".ruby-calendar time")).toBeVisible();
          await expect(page.locator(".ruby-assembly--static img")).toHaveAttribute(
            "src", "/media/ruby-royale/assembly-v4/f_100.webp",
          );
        }
        await expect(page.getByText("Rahul Mehta").first()).toBeVisible();
        await expect(page.getByText("Ananya Sharma").first()).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
        const music = page.getByRole("button", { name: /^(play|pause)( wedding)? music$/i });
        await expect(music).toHaveCount(1);
        const musicSize = await music.boundingBox();
        expect(musicSize!.width).toBeGreaterThanOrEqual(43.5);
        expect(musicSize!.height).toBeGreaterThanOrEqual(43.5);
        for (const heading of await page.locator("h1").all()) await expect(heading).toHaveCSS("opacity", "1");
        // Synthetic long-copy stress on the actual heading styles, not a saved edit.
        await page.locator("h1").first().evaluate(element => {
          element.textContent = "Ananya Lakshmi Priyadarshini Sharma & Rahul Aditya Chandrashekhar Mehta";
        });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
        if (template !== "royal-3d-cinema") {
        const photo = page.locator("#preview-section-gallery button").first();
        await photo.scrollIntoViewIfNeeded(); await photo.focus(); await page.keyboard.press("Enter");
        const gallery = page.getByRole("dialog");
        await expect(gallery).toBeVisible();
        await expect(gallery).toHaveAccessibleName(/gallery/i);
        if (template === "ruby-royale") await expect(page.locator(".ruby-venue iframe")).toBeHidden();
        for (let i = 0; i < 8; i++) {
          await page.keyboard.press("Tab");
          expect(await gallery.evaluate(element => element.contains(document.activeElement))).toBe(true);
        }
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("Escape");
        await expect(gallery).toBeHidden(); await expect(photo).toBeFocused();
        if (template === "ruby-royale") await expect(page.locator(".ruby-venue iframe")).toBeVisible();
        }
        expect(errors).toEqual([]);
        if ((width === 360 && theme === "dark") || (width === 1280 && theme === "light")) {
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.screenshot({ path: testInfo.outputPath("template-layout.png"), fullPage: false });
        }
      });
    }
  }
}

test("marketing hierarchy, static media boundaries and unauthorized upload", async ({ page, request }) => {
  for (const route of ["/", "/template"]) {
    await page.goto(route); await expect(page.locator("h1")).toHaveCount(1);
  }
  for (const route of ["/dashboard/media/photo.mp4", "/dashboard/invitations/preview.png/edit"]) {
    const response = await request.get(route, { maxRedirects: 0 });
    expect(response.status()).toBe(307); expect(response.headers().location).toContain("/login");
  }
  const frame = await request.get("/media/royal-3d-cinema/v1/frames/low/f_001.webp");
  expect(frame.status()).toBe(200); expect(frame.headers()["set-cookie"]).toBeUndefined();
  expect(frame.headers()["cache-control"]).toContain("immutable");
  const ranged = await request.get("/media/royal-3d-cinema/v1/films/film1.mp4", { headers: { Range: "bytes=0-99" } });
  expect(ranged.status()).toBe(206); expect(ranged.headers()["content-range"]).toMatch(/^bytes 0-99\//);
  expect(ranged.headers()["set-cookie"]).toBeUndefined();
  for (const endpoint of ["upload", "complete"]) {
    const response = await request.post(`/api/cloudinary/${endpoint}`, { data: {}, headers: { Origin: new URL(process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000").origin } });
    expect(response.status()).toBe(401);
  }
});

test("Ruby Royale opens from the picker and turns to the wedding day", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/template");
  const preview = page.locator('a[href="/preview/ruby-royale"]');
  await expect(page.locator("main h1")).toHaveCSS("opacity", "1");
  await preview.scrollIntoViewIfNeeded();
  await expect(page.getByRole("article").filter({ has: preview })).toHaveCSS("transform", "none");
  await preview.click();
  await expect(page).toHaveURL(/\/preview\/ruby-royale$/);
  const cover = page.getByRole("dialog");
  await expect(cover.locator("time")).toHaveCount(0);
  await page.getByRole("button", { name: "Open invitation" }).click();
  await expect(cover).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Play music" })).toBeVisible();
  const film = page.locator(".ruby-hero video");
  if (await page.evaluate(() => document.createElement("video").canPlayType('video/mp4; codecs="avc1.64001f"'))) {
    await expect.poll(() => film.evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0);
    await expect(film).toHaveJSProperty("muted", true);
    await page.getByRole("button", { name: "Skip film" }).click();
    await expect(film).toHaveCount(0);
    await page.getByRole("button", { name: "Replay film" }).click();
    await expect.poll(() => film.evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Skip film" }).click();
  }
  await expect(page.locator(".ruby-heading")).toHaveCSS("opacity", "1");
  await expect(page.locator(".ruby-note")).toContainText("Sharma");
  await expect(page.locator(".ruby-heading > *")).toHaveCount(1);
  await expect(page.locator(".ruby-hero time, .ruby-hero canvas, .ruby-scratch")).toHaveCount(0);
  const shower = page.locator(".ruby-shower");
  await expect(shower).toHaveCSS("pointer-events", "none");
  await page.locator(".ruby-heading h1").click();
  await expect(shower.locator("i").first()).toBeAttached();
  await expect(shower.locator("i")).toHaveCount(0);
  const calendar = page.locator(".ruby-calendar");
  const date = await calendar.locator("time").getAttribute("datetime");
  expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  await expect(calendar.locator(".ruby-leaf")).toHaveCount(4);
  await calendar.evaluate(el => el.scrollIntoView({ block: "start", behavior: "instant" }));
  await expect(calendar).toHaveAttribute("data-arrived", "false");
  await expect(shower.locator("i").first()).toBeAttached();
  await calendar.evaluate(el => el.scrollIntoView({ block: "end", behavior: "instant" }));
  await expect(calendar).toHaveAttribute("data-arrived", "true");
  await expect(calendar.locator(".ruby-glitter i").first()).toHaveCount(1);
  await expect(calendar.locator(".ruby-day")).toHaveText(String(Number(date!.slice(-2))));
  const calendarUrl = await calendar.getByRole("link", { name: /google calendar/i }).getAttribute("href");
  expect(new URL(calendarUrl!).searchParams.get("dates")?.split("/")[0]).toBe(date!.replaceAll("-", ""));
  await expect(page.locator(".ruby-pair img")).toHaveCount(2);
  await expect(page.locator(".ruby-venue iframe")).toHaveAttribute("src", /^https:\/\/www\.google\.com\/maps\?/);
  await expect(page.locator(".ruby-venue img, #preview-section-events, #preview-section-rsvp")).toHaveCount(0);
  await expect(page.locator(".ruby-end h2")).toHaveText(["Until we meet", "With love"]);
});

test("Ruby Royale reveals the invitation when the film request fails", async ({ page }) => {
  // Use a fresh page so a decoded replay cannot bypass the simulated outage.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/ruby-royale/film-ruby2.mp4", route => route.abort());
  await page.goto("/preview/ruby-royale");
  const request = page.waitForRequest("**/ruby-royale/film-ruby2.mp4");
  await page.getByRole("button", { name: "Open invitation" }).click();
  await request;
  await expect(page.locator(".ruby-hero video")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Replay film" })).toBeVisible();
  await expect(page.locator(".ruby-heading")).toHaveCSS("opacity", "1");
  await expect(page.locator(".ruby-note")).toContainText("Sharma");
});

test("Ruby Royale demo loads the default scroll animation and skips to the letter", async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/preview/ruby-royale");
  await page.getByRole("button", { name: "Open invitation" }).click();
  const stage = page.locator(".ruby-assembly");
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute("data-ready", "true");
  await expect(stage.locator("img")).toHaveAttribute("src", "/media/ruby-royale/assembly-v4/f_001.webp");
  await page.getByRole("button", { name: "Skip scroll animation" }).click();
  await expect(page.locator(".ruby-note")).toBeInViewport();
  expect((await request.get("/api/ruby-frames/invalid/f_100.webp")).status()).toBe(404);
});
