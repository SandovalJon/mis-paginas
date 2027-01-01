"use strict";
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const norm = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[-_]/g, " ");
const icon = (i) =>
  '<i aria-hidden="true" class="fa-solid fa-' + esc(i) + '"></i>';
const url = (n) =>
  "https://sandovaljon.github.io/" + encodeURIComponent(n) + "/";
const selfName = location.pathname.split("/").filter(Boolean)[0] || "";
function button(action, i, label, id = "", active = false, show = false) {
  return `<button data-do="${action}" data-id="${esc(id)}" title="${esc(label)}" aria-label="${esc(label)}" class="${active ? "on" : ""}">${icon(i)}${show ? esc(label) : ""}</button>`;
}
function read(k, f) {
  try {
    return JSON.parse(localStorage.getItem("sj3-" + k)) ?? f;
  } catch {
    return f;
  }
}
function save(k, v) {
  try {
    localStorage.setItem("sj3-" + k, JSON.stringify(v));
  } catch {
    notice("No se pudieron guardar los cambios en este navegador.");
  }
}
const pref = read("prefs", {
  fav: [],
  pins: [],
  visits: {},
  view: "grid",
  sort: "recent",
  theme: "dark",
  color: "#9475ff",
});
const savePrefs = () => save("prefs", pref);
let cfg,
  base,
  items = [],
  filtered = [],
  category = "Todos",
  tab = "Biblioteca",
  slide = 0,
  installEvent,
  timer,
  busy = false;
const start = Date.now(),
  previous = read("last", start);
const tabs = {
  Biblioteca: "layer-group",
  Favoritos: "star",
  Historial: "clock-rotate-left",
  Novedades: "bell",
};
const cats = {
  Todos: "shapes",
  Juegos: "gamepad",
  "3D": "cube",
  Herramientas: "screwdriver-wrench",
  Audio: "music",
  Historias: "book-open",
  Experimentos: "flask",
};
function notice(msg) {
  $("toast").textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").textContent = ""), 3200);
}
function theme() {
  document.documentElement.dataset.theme = pref.theme;
  document.documentElement.style.setProperty("--accent", pref.color);
}
theme();
$("sort").value = pref.sort;
$("tools").innerHTML =
  button("random", "shuffle", "Aleatorio", "", false, true) +
  button("refresh", "rotate", "Actualizar página y proyectos") +
  button("stats", "chart-simple", "Estadísticas") +
  button("settings", "gear", "Ajustes") +
  button("install", "download", "Instalar app");
function groups(p) {
  const t = norm(p.name + " " + (p.description || ""));
  const g = Object.keys(cats)
    .slice(1)
    .filter((_, i) =>
      [
        /juego|game|rpg|runner/,
        /3d|three.js|babylon/,
        /herramienta|generador|editor|convertidor/,
        /musica|audio|mp3|wav|sonido/,
        /historia|relato/,
        /experimento|demo|comparativa/,
      ][i].test(t),
    );
  return g.length ? g : ["Experimentos"];
}
function data(rows) {
  renderedRows = JSON.stringify(rows);
  items = rows
    .filter(
      (p) =>
        !cfg.exclude.includes(p.name) &&
        (cfg.show?.includes(p.name) ||
          (!base.some((x) => x.name === p.name && x.hidden) &&
            !/privad[ao]/i.test(p.description || ""))),
    )
    .map((p) => {
      const c = cfg.projects[p.name] || {},
        b = base.find((r) => r.name === p.name),
        g = c.categories || groups(p);
      const title =
        c.title ||
        b?.title ||
        p.name.replaceAll("-", " ").replace(/^./, (s) => s.toUpperCase());
      return {
        ...p,
        title,
        g,
        version: b?.version,
        desc:
          c.description ||
          p.description ||
          "Explora " + title + " en el navegador.",
        ico: c.icon || cats[g[0]] || "globe",
        image: c.cover || (b?.cover ? "covers/" + p.name + ".jpg" : ""),
        bad: b && !(b.status >= 200 && b.status < 400),
        fresh: Date.parse(p.pushed_at) > previous && previous !== start,
      };
    });
  render();
}
function imageUrl(p) {
  const src = new URL(p.image, document.baseURI);
  if (src.origin === location.origin)
    src.searchParams.set("v", coverRevision || p.pushed_at);
  return src.href;
}
function cover(p, lazy = true) {
  return p.image
    ? `<img ${lazy ? 'loading="lazy"' : ""} alt="" src="${esc(imageUrl(p))}">`
    : icon(p.ico);
}
function link(p, label) {
  return p.name === selfName
    ? `<span class="selfLink" aria-disabled="true">${label}</span>`
    : `<a data-visit="${p.name}" href="${url(p.name)}" target="_blank" rel="noopener">${label}</a>`;
}
function hero() {
  if (!cfg) return;
  const group = cfg.featured
    .map((n) => items.find((p) => p.name === n))
    .filter(Boolean);
  const el = $("hero");
  el.hidden =
    tab !== "Biblioteca" ||
    category !== "Todos" ||
    !!$("search").value ||
    !group.length;
  if (el.hidden) return;
  slide = (slide + group.length) % group.length;
  const p = group[slide];
  el.innerHTML = `<div class="scene">${cover(p, false)}</div><div class="feature"><small>${icon("star")} DESTACADO &nbsp; / &nbsp; ${p.g[0]}</small><h2>${esc(p.title)}</h2><p>${esc(p.desc)}</p>${link(p, icon("play") + " Abrir proyecto")}${button("detail", "circle-info", "Detalles", p.name)}</div>
 <div class="slider">${group.map((q, i) => button("slide", "minus", q.title, i, i === slide)).join("")}${button("prev", "chevron-left", "Anterior")}${button("next", "chevron-right", "Siguiente")}</div>`;
}
const date = (d) =>
  new Date(d).toLocaleDateString("es", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const hits = (p) => pref.visits[p.name]?.count || 0;
function card(p) {
  const n = p.name,
    f = pref.fav.includes(n),
    pin = pref.pins.includes(n);
  return `<article><div class="preview">${link(p, cover(p) + '<span class="sr">Abrir ' + esc(p.title) + "</span>")}
 <span class="badge">${icon(p.ico)} ${esc(p.g[0])}</span>
 ${button("fav", "star", f ? "Quitar de favoritos" : "Añadir a favoritos", n, f)}</div>
 <div class="info"><h3>${link(p, esc(p.title))}</h3><p>${esc(p.desc)}</p>
 <div class="meta"><span>${p.bad ? "⚠ Revisar enlace" : p.fresh ? "● Nuevo cambio" : tab === "Historial" ? "Visto " + date(pref.visits[n].last) : date(p.pushed_at)}</span>
 ${button("pins", "thumbtack", pin ? "Desfijar" : "Fijar", n, pin)}${button("copy", "link", "Copiar enlace", n)}${button("detail", "expand", "Vista previa y QR", n)}</div></div></article>`;
}
function render() {
  hero();
  $("tabs").innerHTML = Object.entries(tabs)
    .map(([label, i]) => button("tab", i, label, label, tab === label, true))
    .join("");
  $("views").innerHTML = ["grid", "list", "compact"]
    .map((v, i) =>
      button(
        "view",
        ["table-cells-large", "list", "bars"][i],
        ["Cuadrícula", "Lista", "Compacta"][i],
        v,
        v === pref.view,
      ),
    )
    .join("");
  $("categories").innerHTML = Object.entries(cats)
    .map(([k, i]) => button("category", i, k, k, category === k, true))
    .join("");
  const q = norm($("search").value.trim());
  const byTime = (a, b) => b.pushed_at.localeCompare(a.pushed_at),
    byName = (a, b) => a.title.localeCompare(b.title, "es");
  const order = {
    recent: byTime,
    old: (a, b) => byTime(b, a),
    az: byName,
    za: (a, b) => byName(b, a),
    new: (a, b) => b.created_at.localeCompare(a.created_at),
    first: (a, b) => a.created_at.localeCompare(b.created_at),
    hits: (a, b) => hits(b) - hits(a),
  };
  filtered = items
    .filter(
      (p) =>
        (category === "Todos" || p.g.includes(category)) &&
        norm([p.name, p.title, p.desc, ...p.g].join(" ")).includes(q) &&
        (tab === "Biblioteca" ||
          (tab === "Favoritos" && pref.fav.includes(p.name)) ||
          (tab === "Historial" && hits(p)) ||
          (tab === "Novedades" && p.fresh)),
    )
    .sort((a, b) =>
      tab === "Historial"
        ? pref.visits[b.name].last - pref.visits[a.name].last
        : Number(pref.pins.includes(b.name)) -
            Number(pref.pins.includes(a.name)) || order[pref.sort](a, b),
    );
  $("sort").hidden = tab === "Historial";
  $("heading").textContent = tab === "Biblioteca" ? "Mis proyectos" : tab;
  $("count").textContent =
    filtered.length === items.length
      ? items.length
      : filtered.length + " de " + items.length;
  $("grid").className = pref.view;
  $("grid").innerHTML =
    filtered.map(card).join("") ||
    '<div class="empty">' +
      (q || category !== "Todos"
        ? "Sin resultados para estos filtros."
        : {
            Novedades: "No hay cambios desde tu última visita.",
            Historial: "Aquí aparecerán los proyectos que abras.",
            Favoritos: "Marca una estrella para guardar un proyecto aquí.",
          }[tab] || "Sin proyectos disponibles.") +
      button("reset", "arrow-left", "Ver todos", "", false, true) +
      "</div>";
}
function dialog(title, body) {
  $("modal").innerHTML =
    '<div class="dialogHead"><h2>' +
    esc(title) +
    "</h2>" +
    button("close", "xmark", "Cerrar") +
    "</div>" +
    body;
  if (!$("modal").open) $("modal").showModal();
}
function detail(p) {
  dialog(
    p.title,
    `<div class="big">${cover(p, false)}</div><p>${esc(p.desc)}</p><p>${p.version ? esc(p.version) + " · " : ""}${p.g.join(" · ")} · Creado el ${date(p.created_at)} · Actualizado el ${date(p.pushed_at)}</p>${
      p.name === selfName
        ? `<p class="selfNote">${icon("location-dot")} No se puede abrir desde aquí: esta ficha es la propia Mis Páginas, la página en la que ya estás.</p>`
        : `<div class="share"><canvas aria-label="Código QR del proyecto"></canvas><div>${link(p, "Abrir proyecto ↗")}${button("copy", "link", "Copiar enlace", p.name, false, true)}<a target="_blank" rel="noopener" href="https://github.com/SandovalJon/${p.name}">Ver repositorio ↗</a></div></div>`
    }`,
  );
  if (p.name !== selfName)
    QRCode.toCanvas($("modal").querySelector("canvas"), url(p.name), {
      width: 144,
    });
}
function settings() {
  dialog(
    "Personalizar",
    `<p>Tema</p><div class="row">${["dark", "light", "auto"].map((k, i) => button("theme", ["moon", "sun", "desktop"][i], ["Oscuro", "Claro", "Sistema"][i], k, pref.theme === k, true)).join("")}</div><p>Color de acento</p><input aria-label="Color de acento" type="color" id="color" value="${pref.color}"> ${button("default", "rotate-left", "Restablecer color", "", false, true)}<p>Los favoritos, el historial y las estadísticas se guardan en este navegador.</p>${button("clear", "trash", "Borrar historial y estadísticas", "", false, true)}${button("install", "download", "Instalar app", "", false, true)}<p>Mis páginas · v3.3</p>`,
  );
}
function stats() {
  const quantity = (n, one, many) => n + " " + (n === 1 ? one : many);
  const seen = items.filter(hits).sort((a, b) => hits(b) - hits(a));
  dialog(
    "Estadísticas locales",
    `<p>${quantity(
      seen.reduce((n, p) => n + hits(p), 0),
      "apertura",
      "aperturas",
    )} · ${quantity(seen.length, "proyecto visitado", "proyectos visitados")} · ${quantity(items.filter((p) => pref.fav.includes(p.name)).length, "favorito", "favoritos")}</p><h3>Más visitados</h3>${
      seen
        .slice(0, 8)
        .map((p) => "<p>" + esc(p.title) + " · " + hits(p) + "</p>")
        .join("") || "<p>Abre un proyecto para empezar.</p>"
    }<h3>Enlaces por revisar</h3><p>${
      items
        .filter((p) => p.bad)
        .map((p) => esc(p.title))
        .join(", ") || "Sin incidencias registradas en el catálogo."
    }</p>`,
  );
}
document.addEventListener(
  "error",
  (e) => {
    if (
      e.target.tagName === "IMG" &&
      e.target.closest(".preview,.scene,.big")
    ) {
      const fallback = document.createElement("i");
      fallback.className = "fa-solid fa-layer-group";
      e.target.replaceWith(fallback);
    }
  },
  true,
);
document.addEventListener("click", async (e) => {
  const a = e.target.closest("[data-visit]");
  if (a) {
    const n = a.dataset.visit;
    pref.visits[n] = {
      count: (pref.visits[n]?.count || 0) + 1,
      last: Date.now(),
    };
    savePrefs();
    if (tab === "Historial" || pref.sort === "hits") setTimeout(render, 100);
    return;
  }
  const b = e.target.closest("button");
  if (!b) return;
  const { do: act, id } = b.dataset;
  switch (act) {
    case "reset":
    case "tab":
      tab = id || "Biblioteca";
      category = "Todos";
      $("search").value = "";
      break;
    case "category":
      category = id;
      break;
    case "view":
      pref.view = id;
      break;
    case "fav":
    case "pins": {
      const arr = pref[act];
      if (arr.includes(id)) arr.splice(arr.indexOf(id), 1);
      else arr.push(id);
      notice(
        act === "fav"
          ? arr.includes(id)
            ? "Guardado en favoritos"
            : "Eliminado de favoritos"
          : arr.includes(id)
            ? "Proyecto fijado"
            : "Proyecto desfijado",
      );
      break;
    }
    case "prev":
    case "next":
    case "slide":
      slide = act === "slide" ? Number(id) : slide + (act === "prev" ? -1 : 1);
      hero();
      return;
    case "copy":
      try {
        await navigator.clipboard.writeText(url(id));
        notice("Enlace copiado");
        if ($("modal").open) b.textContent = "¡Copiado!";
      } catch {
        prompt("Copia el enlace", url(id));
      }
      return;
    case "detail":
      return detail(items.find((p) => p.name === id));
    case "close":
      return $("modal").close();
    case "stats":
      return stats();
    case "settings":
      return settings();
    case "theme":
    case "default":
      if (act === "theme") pref.theme = id;
      else pref.color = "#9475ff";
      theme();
      savePrefs();
      return settings();
    case "clear":
      if (confirm("¿Borrar las visitas y estadísticas de este navegador?"))
        pref.visits = {};
      $("modal").close();
      break;
    case "refresh":
      return refresh(true);
    case "random":
      const pool = filtered.filter((p) => p.name !== selfName);
      if (!pool.length) return notice("No hay proyectos en esta selección.");
      {
        const p = pool[Math.floor(Math.random() * pool.length)];
        const a = document.createElement("a");
        a.href = url(p.name);
        a.dataset.visit = p.name;
        a.target = "_blank";
        a.rel = "noopener";
        document.body.append(a);
        a.click();
        a.remove();
      }
      return;
    case "install":
      if (installEvent) {
        await installEvent.prompt();
        installEvent = null;
      } else
        dialog(
          "Instalar app",
          "<p>En Android o escritorio, abre el menú del navegador y elige Instalar o Añadir a pantalla de inicio. En Safari para iPhone, usa Compartir y Añadir a pantalla de inicio.</p><p>Sin conexión podrás consultar la biblioteca guardada. Los proyectos externos pueden necesitar internet.</p>",
        );
      return;
  }
  savePrefs();
  render();
  document
    .querySelector(`button[data-do="${act}"][data-id="${CSS.escape(id)}"]`)
    ?.focus({ preventScroll: true });
});
document.addEventListener("input", (e) => {
  if (e.target.id === "color") {
    pref.color = e.target.value;
    theme();
    savePrefs();
  }
});
$("sort").onchange = (e) => {
  pref.sort = e.target.value;
  savePrefs();
  render();
};
$("search").oninput = render;
window.addEventListener("keydown", (e) => {
  if (
    e.key === "/" &&
    !$("modal").open &&
    document.activeElement !== $("search")
  ) {
    e.preventDefault();
    $("search").focus();
  }
});
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installEvent = e;
});
let renderedRows,
  lastCheck = 0,
  pendingManual = false,
  coverRevision = "",
  sourceKey;
const version = document.querySelector('meta[name="app-version"]')?.content;
const clock = () =>
  new Date().toLocaleTimeString("es", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
async function fresh(path, stamp) {
  const res = await fetch(path + "?sync=" + stamp, {
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw Error(path);
  return res;
}
async function checkVersion(stamp) {
  const res = await fresh("index.html", stamp);
  if (res.headers.has("X-Offline")) return;
  const html = new DOMParser().parseFromString(await res.text(), "text/html");
  const next = html.querySelector('meta[name="app-version"]')?.content;
  if (next && next !== version) {
    const dest = new URL(location.href);
    if (dest.searchParams.get("update") !== next) {
      dest.searchParams.set("update", next);
      location.replace(dest.href);
    }
  }
}
async function refresh(manual = false) {
  if (busy) {
    pendingManual ||= manual;
    return;
  }
  busy = true;
  const stamp = (lastCheck = Date.now());
  const btn = document.querySelector("[data-do=refresh]");
  btn.classList.add("spin");
  btn.setAttribute("aria-busy", "true");
  $("status").textContent = "Actualizando…";
  let local = false;
  if (cfg || manual) checkVersion(stamp).catch(() => {});
  if (manual) {
    notice("Buscando cambios…");
    navigator.serviceWorker
      ?.getRegistration()
      .then((r) => r?.update())
      .catch(() => {});
  }
  try {
    const responses = await Promise.all(
      ["config.json", "catalog.json"].map((path) => fresh(path, stamp)),
    );
    local = responses.some((r) => r.headers.has("X-Offline"));
    const [config, catalog] = await Promise.all(responses.map((r) => r.json()));
    if (
      !config.projects ||
      !Array.isArray(config.exclude) ||
      !Array.isArray(catalog)
    )
      throw Error();
    const key = JSON.stringify([config, catalog]);
    if (manual || (sourceKey && key !== sourceKey)) coverRevision = stamp;
    const changed = key !== sourceKey;
    cfg = config;
    base = catalog;
    sourceKey = key;
    const cached = read("snapshot", null);
    const fallback =
      cached?.key === key ? cached.rows : base.filter((p) => !p.hidden);
    if (changed || manual) data(fallback);
    if (local) throw Error();
    const rows = [];
    for (let i = 1; ; i++) {
      const res = await fetch(
        "https://api.github.com/users/SandovalJon/repos?per_page=100&page=" + i,
        { cache: "no-store", signal: AbortSignal.timeout(9000) },
      );
      if (!res.ok) throw Error();
      const page = await res.json();
      for (const {
        name,
        private: secret,
        has_pages,
        description,
        created_at,
        pushed_at,
      } of page)
        if (
          has_pages &&
          !secret &&
          !cfg.exclude.includes(name) &&
          (cfg.show?.includes(name) || !/privad[ao]/i.test(description || ""))
        )
          rows.push({ name, description, created_at, pushed_at });
      if (page.length < 100) break;
    }
    if (!rows.length) throw Error();
    if (JSON.stringify(rows) !== renderedRows) data(rows);
    save("snapshot", { key: sourceKey, rows });
    save("last", start);
    $("status").textContent = "Actualizado a las " + clock() + " · GitHub";
  } catch {
    $("status").textContent = !cfg
      ? "No se pudo cargar la biblioteca. Pulsa Actualizar para reintentar."
      : local || !navigator.onLine
        ? "Sin conexión · Mostrando la copia guardada"
        : "Actualización incompleta · Mostrando los últimos datos disponibles";
  } finally {
    busy = false;
    btn.classList.remove("spin");
    btn.removeAttribute("aria-busy");
    if (manual) notice($("status").textContent);
    if (pendingManual) {
      pendingManual = false;
      refresh(true);
    }
  }
}
function resume() {
  if (!document.hidden && Date.now() - lastCheck > 30000) refresh();
}
document.addEventListener("visibilitychange", resume);
window.addEventListener("focus", resume);
window.addEventListener("pageshow", (e) => {
  if (e.persisted) refresh();
});
window.addEventListener("online", () => refresh());
setInterval(() => {
  if (!document.hidden && Date.now() - lastCheck >= 300000) refresh();
}, 300000);
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .catch(() => notice("Modo sin conexión no disponible"));
refresh();
