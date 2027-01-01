import fs from "node:fs";
import { chromium } from "playwright";
const read = (f) => JSON.parse(fs.readFileSync(f));
const config = read("config.json"),
  old = fs.existsSync("catalog.json") ? read("catalog.json") : [];
const list = [];
for (let page = 1; ; page++) {
  const r = await fetch(
    "https://api.github.com/users/SandovalJon/repos?per_page=100&page=" + page,
  );
  if (!r.ok) throw Error(r.status);
  const data = await r.json();
  for (const {
    name,
    description,
    created_at,
    pushed_at,
    private: secret,
    has_pages,
  } of data) {
    if (
      !secret &&
      has_pages &&
      !config.exclude.includes(name) &&
      (config.show?.includes(name) || !/privad[ao]/i.test(description || ""))
    )
      list.push({ name, description, created_at, pushed_at });
  }
  if (data.length < 100) break;
}
if (!list.length) throw Error("Sin datos");
fs.mkdirSync("covers", { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
  args: ["--enable-unsafe-swiftshader", "--mute-audio"],
});
const queue = [...list];
async function worker() {
  while (queue.length) {
    const item = queue.shift(),
      { name } = item,
      prev = old.find((x) => x.name === name);
    if (name !== "mis-paginas") {
      if (prev?.pushed_at === item.pushed_at && prev.revision)
        item.revision = prev.revision;
      else
        try {
          const revision = await fetch(
            "https://api.github.com/repos/SandovalJon/" +
              name +
              "/commits/HEAD",
            { signal: AbortSignal.timeout(10000) },
          );
          if (revision.ok)
            item.revision = (await revision.json()).sha.slice(0, 7);
        } catch {}
    }
    const file = "covers/" + name + ".jpg",
      url = "https://sandovaljon.github.io/" + name + "/";
    const page = await browser.newPage({
      locale: "es-ES",
      viewport: { width: 1024, height: 576 },
      serviceWorkers: "block",
    });
    try {
      const resp = await page.goto(url, {
        waitUntil: "domcontentloaded",
        timeout: 25000,
      });
      item.status = resp.status();
      if (resp.ok()) {
        const version = (await resp.text()).match(
          /(?:GAME_VERSION|APP_VERSION)\s*=\s*['"]v?([0-9.]+)|class="version"[^>]*>v?([0-9.]+)/i,
        );
        if (version) item.version = "v" + (version[1] || version[2]);
        const label = (await page.title()).match(/\bv(\d+(?:\.\d+)*)\b/i);
        if (label) item.version = "v" + label[1];
        try {
          const response = await fetch(url + "version.json", {
            signal: AbortSignal.timeout(5000),
          });
          if (response.ok) {
            const json = await response.json();
            const published = String(json.version ?? json.v ?? "");
            if (/^v?\d+(?:\.\d+){0,4}$/i.test(published))
              item.version = "v" + published.replace(/^v/i, "");
          }
        } catch {}
        if (name === "mis-paginas" && prev) {
          item.pushed_at = prev.pushed_at;
        }
        if (
          config.show?.includes(name) ||
          config.projects[name]?.restricted ||
          name === "mis-paginas"
        ) {
          // Pide cuenta y se muestra a propósito: portada manual, sin captura
          item.title = (await page.title()).slice(0, 120);
          continue;
        }
        if (
          /acceso privado|continuar con google|entrar con google|visor 3d . privado/i.test(
            await page.locator("body").innerText(),
          )
        ) {
          item.hidden = true;
          continue;
        }
        item.title = (await page.title()).slice(0, 120);
        if (
          prev?.pushed_at !== item.pushed_at ||
          !fs.existsSync(file) ||
          process.env.RECAPTURE === name
        ) {
          await page.waitForTimeout(3300);
          if (
            /acceso privado|continuar con google|entrar con google|visor 3d . privado|[\w.+-]+@[\w.-]+\.\w+/i.test(
              await page.locator("body").innerText(),
            )
          ) {
            item.hidden = true;
            continue;
          }
          await page.screenshot({ path: file, quality: 80, timeout: 12000 });
        }
      }
    } catch (e) {
      item.status ??= 0;
      console.log(e.message.slice(0, 95));
    } finally {
      await page.close().catch(() => {});
    }
    item.cover = fs.existsSync(file);
    item.title ??= prev?.title || "";
    console.log(item.status, name, item.title);
  }
}
await Promise.all([worker(), worker(), worker()]);
await browser.close();
for (const [i, item] of list.entries())
  if (item.hidden) list[i] = { name: item.name, hidden: true };
for (const file of fs.readdirSync("covers"))
  if (
    file.endsWith(".jpg") &&
    !list.some((x) => !x.hidden && x.name + ".jpg" === file)
  )
    fs.unlinkSync("covers/" + file);
fs.writeFileSync("catalog.json", JSON.stringify(list, null, 2) + "\n");
