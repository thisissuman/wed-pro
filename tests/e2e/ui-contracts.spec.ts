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
        // Ruby's modal focuses the seal after hydration. Forcing focus can send
        // Enter to the server-rendered button before its handler is attached.
        if (template !== "ruby-royale") await seal.focus();
        await expect(seal).toBeFocused();
        await seal.press("Enter");
        await expect(opener).toHaveCount(0);
        if (template === "ruby-royale") {
          await expect(page.locator(".ruby-hero video, .ruby-leaf, .ruby-shower, .ruby-hero time, .ruby-hero canvas")).toHaveCount(0);
          await expect(page.locator(".ruby-calendar time")).toHaveCount(2);
          await expect(page.locator(".ruby-date-row > span")).toHaveText(["Marriage", "Reception"]);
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
        await photo.scrollIntoViewIfNeeded(); await photo.press("Enter");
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
  const pause = page.getByRole("button", { name: "Pause music" });
  await expect(pause).toBeVisible();
  await pause.click();
  await expect(page.getByRole("button", { name: "Play music" })).toBeVisible();
  const film = page.locator(".ruby-hero video");
  if (await page.evaluate(() => document.createElement("video").canPlayType('video/mp4; codecs="avc1.64001f"'))) {
    await expect.poll(() => film.evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0);
    await expect(film).toHaveJSProperty("muted", true);
    await expect(page.getByRole("button", { name: /skip film/i })).toHaveCount(0);
    await film.evaluate((el: HTMLVideoElement) => { el.currentTime = 3; });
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
  const calendars = page.locator(".ruby-calendar");
  const calendar = calendars.first();
  const date = await calendars.locator("time").first().getAttribute("datetime");
  expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  await expect(calendar.locator(".ruby-leaf")).toHaveCount(4);
  await calendar.evaluate(el => el.scrollIntoView({ block: "start", behavior: "instant" }));
  await expect(calendar).toHaveAttribute("data-arrived", "false");
  await expect(shower.locator("i").first()).toBeAttached();
  await calendar.evaluate(el => el.scrollIntoView({ block: "end", behavior: "instant" }));
  await expect(calendar).toHaveAttribute("data-arrived", "true");
  await expect(calendar.locator(".ruby-glitter i").first()).toHaveCount(1);
  const next = new Date(date!);
  next.setUTCDate(next.getUTCDate() + 1);
  const reception = next.toISOString().slice(0, 10);
  await expect(calendars).toHaveCount(date!.slice(0, 7) === reception.slice(0, 7) ? 1 : 2);
  await expect(calendars.locator(".ruby-day")).toHaveText([date!, reception].map(d => String(Number(d.slice(-2)))));
  await expect(calendars.locator(".ruby-day-reception")).toHaveCount(1);
  for (const [label, day] of [["Marriage", date!], ["Reception", reception]]) {
    const row = calendars.locator(".ruby-date-row").filter({ hasText: label });
    await expect(row.locator("time")).toHaveAttribute("datetime", day);
    const link = row.getByRole("link", { name: `Add ${label} to Google Calendar` });
    const url = new URL((await link.getAttribute("href"))!);
    expect(url.searchParams.get("dates")?.split("/")[0]).toBe(day.replaceAll("-", ""));
    expect((await link.boundingBox())!.width).toBeGreaterThanOrEqual(44);
  }
  await expect(page.locator(".ruby-pair img")).toHaveCount(2);
  await expect(page.locator(".ruby-venue iframe")).toHaveAttribute("src", /^https:\/\/www\.google\.com\/maps\?/);
  await expect(page.locator(".ruby-venue img, #preview-section-events, #preview-section-rsvp")).toHaveCount(0);
  await expect(page.locator(".ruby-end h2")).toHaveText(["Until we meet", "With love"]);
});

test("Ruby Royale spotlights the dates and chimes only with music on", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when) {
      if (this.context.state === "running") performance.mark("bell-partial");
      start.call(this, when);
    };
  });
  const sounds = () => page.evaluate(() => performance.getEntriesByName("bell-partial").length);
  await page.goto("/preview/ruby-royale");
  const open = page.getByRole("button", { name: "Open invitation" });
  await expect(open).toBeFocused();
  await open.click();
  const pause = page.getByRole("button", { name: "Pause music" });
  await expect(pause).toBeVisible();
  const calendar = page.locator(".ruby-calendar").first();
  const scroll = async (progress: number) => {
    await calendar.evaluate((el, target) => {
      const top = el.getBoundingClientRect().top + target * (el.clientHeight - innerHeight);
      window.scrollBy({ top, behavior: "instant" });
    }, progress);
    await expect(calendar).toHaveAttribute("data-arrived", String(progress >= 0.81));
  };
  await scroll(0.4);
  expect(await sounds()).toBe(0);
  await scroll(0.95);
  await expect.poll(sounds).toBeGreaterThan(0);
  const first = await sounds();
  const shade = () => calendar.locator(".ruby-stack > .ruby-paper").evaluate(
    el => Number(getComputedStyle(el, "::after").opacity),
  );
  await expect.poll(shade).toBeGreaterThan(0.5);
  await expect(calendar.locator(".ruby-leaf").first()).toHaveCSS("opacity", "0");
  await expect.poll(shade).toBe(0);
  await scroll(0.74);
  await scroll(0.95);
  expect(await sounds()).toBe(first);
  await pause.click();
  await scroll(0.3);
  await scroll(0.95);
  expect(await sounds()).toBe(first);
  await page.getByRole("button", { name: "Play music" }).click();
  await expect(pause).toBeVisible();
  await scroll(0.3);
  await scroll(0.95);
  await expect.poll(sounds).toBeGreaterThan(first);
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

test("Ruby Royale demo reverses the letter when scrolling back up", async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/preview/ruby-royale");
  const opener = page.getByRole("button", { name: "Open invitation" });
  await expect(opener).toBeFocused();
  await opener.click();
  const stage = page.locator(".ruby-assembly");
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute("data-ready", "true");
  await expect(stage.locator("img")).toHaveAttribute("src", "/media/ruby-royale/assembly-v4/f_001.webp");
  await expect(page.getByRole("button", { name: /skip/i })).toHaveCount(0);
  const envelope = page.locator(".ruby-envelope");
  const position = (ratio: number) => envelope.evaluate((el, fraction) =>
    window.scrollBy({ top: el.getBoundingClientRect().top - innerHeight * fraction, behavior: "instant" }), ratio);
  const lift = () => page.locator(".ruby-note").evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42);
  await position(0.4);
  await expect(envelope).toHaveAttribute("data-open", "false");
  await expect.poll(lift).toBeGreaterThan(300);
  await position(0.2);
  await expect.poll(lift).toBeLessThan(1);
  await position(0.85);
  await expect.poll(lift).toBeGreaterThan(300);
  await position(0.2);
  await expect.poll(lift).toBeGreaterThan(40);
  await expect.poll(lift).toBeLessThan(1);
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await expect.poll(() => page.locator(".ruby-end").evaluate(el =>
    Math.abs(el.getBoundingClientRect().bottom - innerHeight))).toBeLessThan(2);
  expect((await request.get("/api/ruby-frames/invalid/f_100.webp")).status()).toBe(404);
});

test("Ruby Royale portraits and story wait until visible and replay from both directions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/preview/ruby-royale");
  const open = page.getByRole("button", { name: "Open invitation" });
  await expect(open).toBeFocused();
  await open.click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  for (const selector of [".ruby-pair .ruby-photo", ".ruby-story .ruby-caption"]) {
    const item = page.locator(selector).first();
    const move = (ratio: number) => item.evaluate((node, fraction) => {
      window.scrollBy({ top: node.getBoundingClientRect().top - innerHeight * fraction, behavior: "instant" });
    }, ratio);
    await move(0.94);
    await expect(item).toHaveAttribute("data-ruby-reveal", "below");
    await expect(item).toHaveCSS("opacity", "0.16");
    await move(0.42);
    await expect(item).toHaveAttribute("data-ruby-reveal", "visible");
    await expect.poll(() => item.evaluate(node => {
      const opacity = Number(getComputedStyle(node).opacity);
      return opacity > 0.2 && opacity < 0.95;
    })).toBe(true);
    await expect(item).toHaveCSS("opacity", "1");
    await move(-1);
    await expect(item).toHaveAttribute("data-ruby-reveal", "above");
    await move(0.4);
    await expect(item).toHaveAttribute("data-ruby-reveal", "visible");
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("[data-ruby-reveal]")).toHaveCount(0);
});

test("Ruby Royale portrait sequences follow each person in both scroll directions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/preview/ruby-royale");
  const open = page.getByRole("button", { name: "Open invitation" });
  await expect(open).toBeFocused();
  await open.click();
  await expect(open).toHaveCount(0);
  for (const side of ["groom", "bride"]) {
    const portrait = page.locator(`.ruby-couple-portrait[data-side="${side}"]`);
    const frame = async () => Number(await portrait.locator("canvas").getAttribute("data-frame"));
    const move = (fraction: number) => portrait.evaluate((el, target) => {
      const box = el.getBoundingClientRect();
      window.scrollBy({ top: box.top + box.height / 2 - innerHeight * target, behavior: "instant" });
    }, fraction);
    await move(0.74);
    await expect(portrait).toHaveAttribute("data-ready", "true");
    await expect.poll(frame).toBeLessThan(30);
    await expect(portrait).toHaveCSS("opacity", "1");
    expect((await portrait.boundingBox())!.width).toBeGreaterThan(250);
    await move(0.22);
    await expect.poll(frame).toBeGreaterThan(85);
    await move(0.64);
    await expect.poll(frame).toBeLessThan(40);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".ruby-pair canvas")).toHaveCount(0);
  await expect(page.locator(".ruby-pair img")).toHaveCount(2);
});

test("Ruby Royale replay brings the film back into view and restarts it twice", async ({ page }) => {
  test.skip(!await page.evaluate(() => Boolean(document.createElement("video").canPlayType('video/mp4; codecs="avc1.64001f"'))));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/preview/ruby-royale");
  const open = page.getByRole("button", { name: "Open invitation" });
  await expect(open).toBeFocused();
  await open.click();
  const video = page.locator(".ruby-hero video");
  const time = () => video.evaluate((el: HTMLVideoElement) => el.currentTime);
  await expect.poll(time).toBeGreaterThan(0);
  for (let attempt = 0; attempt < 2; attempt++) {
    await video.evaluate((el: HTMLVideoElement) => { el.currentTime = el.duration - 0.15; });
    const replay = page.getByRole("button", { name: "Replay film" });
    await expect(replay).toBeVisible();
    await replay.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50);
    await replay.click();
    await expect.poll(time).toBeGreaterThan(0);
    expect(await time()).toBeLessThan(3);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(2);
  }
});

test("Ruby Royale holds the hero after the fade and respects manual scrolling", async ({ page }) => {
  test.skip(!await page.evaluate(() => Boolean(document.createElement("video").canPlayType('video/mp4; codecs="avc1.64001f"'))));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/preview/ruby-royale");
  const open = page.getByRole("button", { name: "Open invitation" });
  await expect(open).toBeFocused();
  await open.click();
  const film = page.locator(".ruby-hero video");
  const finishDance = async () => {
    await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0);
    await film.evaluate((v: HTMLVideoElement) => { v.currentTime = v.duration - 0.15; });
    await expect(film).toHaveCSS("opacity", "0");
    expect(await page.evaluate(() => scrollY)).toBeLessThan(2);
  };
  await finishDance();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.getByRole("button", { name: "Replay film" }).click();
  await finishDance();
  await page.evaluate(() => scrollTo({ top: 90, behavior: "instant" }));
  await expect(film).toHaveCount(0);
  expect(await page.evaluate(() => scrollY)).toBe(90);
});
