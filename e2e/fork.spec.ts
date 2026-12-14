import { expect, test, type Page } from "@playwright/test";

// What this fork adds: languages, translated data, spoilers and the player's own marks.
// Kept apart from map.spec.ts so upstream changes to that file merge cleanly.

const mapReady = (page: Page) => page.locator("#map[data-ready]").waitFor();
const popup = (page: Page) => page.locator(".maplibregl-popup:not(.tip) .maplibregl-popup-content");
const openPanel = async (page: Page) => {
  if ((await page.locator("body").getAttribute("class"))?.includes("closed"))
    await page.locator(".ctl-filters").click();
};

for (const [lang, filters, name] of [
  ["fr", "Filtres", "Coffre à butin jaune (toit de la station-service)"],
  ["de", "Filter", "Gelbe Beutekiste (Tankstellendach)"],
  ["es", "Filtros", "Caja de botín amarilla (tejado de la gasolinera)"],
] as const)
  test(`?lang=${lang} shows the interface and the data in that language`, async ({ page }) => {
    await page.goto(`./?lang=${lang}&id=yellow-loot-box-9115`);
    await mapReady(page);
    await expect(page.locator(".ctl-filters")).toContainText(filters);
    await expect(popup(page).locator("h3")).toHaveText(name);
    await expect(popup(page).locator(".pop-orig")).toHaveText("Yellow Loot Box (gas station roof)");
  });

test("?lang=ru shows the interface and the data in Russian, and the choice sticks", async ({ page }) => {
  await page.goto("./?lang=ru&id=yellow-loot-box-9115");
  await mapReady(page);
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.locator(".ctl-filters")).toContainText("Фильтры");
  // A descriptive name is translated, with the original under it; the description is in Russian.
  await expect(popup(page).locator("h3")).toContainText("ящик");
  await expect(popup(page).locator(".pop-orig")).toHaveText("Yellow Loot Box (gas station roof)");
  await expect(
    popup(page).locator(".pop-body > p:not(.pop-orig, .pop-edition, .pop-unverified)").first(),
  ).toContainText(/[а-яё]/i);

  // Reopening without ?lang keeps Russian.
  await page.goto("./");
  await mapReady(page);
  await expect(page.locator(".ctl-filters")).toContainText("Фильтры");
});

test("search works in Russian and in English on the Russian map", async ({ page }) => {
  await page.goto("./?lang=ru");
  await mapReady(page);
  await openPanel(page);
  const q = page.locator("#q");
  await q.fill("сейфы");
  await expect(page.locator("#results [role=group][aria-label=Категории] [role=option]").first()).toContainText(
    "Сейфы",
  );
  await q.fill("safes");
  await expect(page.locator("#results [role=group][aria-label=Категории] [role=option]").first()).toContainText(
    "Сейфы",
  );
  await q.fill("ritz");
  await expect(page.locator("#results [role=option]", { hasText: "Vice Regal" })).toBeVisible();
});

test("the language menu switches and reloads", async ({ page }) => {
  await page.goto("./?lang=ru");
  await mapReady(page);
  await openPanel(page);
  await page.locator("select.lang").selectOption("de");
  await mapReady(page);
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  await expect(page.locator(".ctl-filters")).toContainText("Filter");
});

test("spoilers wait behind a button unless spoilers are on", async ({ page }) => {
  await page.goto("./?id=hidden-package-018");
  await mapReady(page);
  const button = popup(page).locator(".spoiler-btn");
  await expect(button).toBeVisible();
  await expect(popup(page).locator(".spoiler")).toBeHidden();
  await button.click();
  await expect(popup(page).locator(".spoiler")).toBeVisible();
  await expect(popup(page).locator(".spoiler img")).toBeAttached();

  await page.goto("./?spoilers=1&id=hidden-package-018");
  await mapReady(page);
  await expect(popup(page).locator(".pop-body")).toBeVisible();
  await expect(popup(page).locator(".spoiler-btn")).toHaveCount(0);
});

test("hiding unverified locations is a filter and goes into the link", async ({ page }) => {
  await page.goto("./");
  await mapReady(page);
  await openPanel(page);
  await page.locator(".chip", { hasText: "Hide unverified" }).click();
  await expect(page).toHaveURL(/verified=1/);
});

test("a mark added from the map stays after a reload, and can be renamed and deleted", async ({ page, isMobile }) => {
  test.skip(isMobile, "right-click is a desktop gesture; phones use long-press");
  await page.goto("./?view=3/505/480");
  await mapReady(page);
  await page.locator("#map").click({ button: "right", position: { x: 700, y: 400 } });
  await popup(page).locator("[data-mark]").click();
  const dialog = page.locator("dialog[open]");
  await dialog.locator("input[name=title]").fill("<b>Stash</b>");
  await dialog.locator("textarea[name=note]").fill("Behind the shed");
  await dialog.locator("button[type=submit]").click();
  await expect(page.locator(".user-mark")).toHaveCount(1);

  await page.reload();
  await mapReady(page);
  await expect(page.locator(".user-mark")).toHaveCount(1);
  await page.locator(".user-mark").click();
  // What the player typed is shown as text, never as markup.
  await expect(popup(page).locator("h3")).toHaveText("<b>Stash</b>");
  await expect(popup(page).locator(".pop-note")).toHaveText("Behind the shed");

  await popup(page).locator(".pop-actions button").click();
  await page.locator("dialog[open] .btn.danger").click();
  await expect(page.locator(".user-mark")).toHaveCount(0);
});

test("marks move between devices as copied text", async ({ page }) => {
  await page.goto("./");
  await mapReady(page);
  await openPanel(page);
  await page.locator(".marks summary").click();
  await page.locator(".marks .marks-io .btn").click(); // Import
  await page
    .locator(".marks textarea[name=marks]")
    .fill(JSON.stringify([{ id: "mark-test", x: 505, y: 480, title: "From my phone", note: "", ts: 1 }]));
  await page.locator(".marks > .btn.primary").click();
  await expect(page.locator(".marks [role=status]")).toContainText("Added 1");
  await expect(page.locator(".marks li")).toHaveText(/From my phone/);
  await expect(page.locator(".user-mark")).toHaveCount(1);
});

test("installs to the home screen with a short name and real icons", async ({ page, request }) => {
  await page.goto("./");
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute("content", "Leonida");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  type Manifest = { short_name: string; display: string; start_url: string; icons: { src: string }[] };
  const manifest = (await (await request.get(new URL(href!, page.url()).href)).json()) as Manifest;
  expect(manifest).toMatchObject({ short_name: "Leonida", display: "standalone", start_url: "./" });
  const base = new URL(href!, page.url());
  for (const src of [...manifest.icons.map((i) => i.src), "apple-touch-icon.png"]) {
    const r = await request.get(new URL(src, base).href);
    expect(r.ok(), src).toBe(true);
    expect(r.headers()["content-type"]).toBe("image/png");
  }
});
