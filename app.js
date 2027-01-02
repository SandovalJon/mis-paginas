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
  external43(n)?.href ||
  "https://sandovaljon.github.io/" + encodeURIComponent(n) + "/";
const selfName = "mis-paginas";
function button(action, i, label, id = "", active = false, show = false) {
  return `<button data-do="${action}" data-id="${esc(id)}" title="${esc(label)}" aria-label="${esc(label)}" class="${active ? "on" : ""}">${icon(i)}${show ? esc(label) : ""}</button>`;
}
function read(k, f) {
  try {
    return JSON.parse(localStorage.getItem(scoped43(k))) ?? f;
  } catch {
    return f;
  }
}
function save(k, v) {
  try {
    localStorage.setItem(scoped43(k), JSON.stringify(v));
    return true;
  } catch {
    if (k === "prefs") {
      Object.assign(pref, read("prefs", {}));
      alert(
        "Falta espacio para guardar los cambios. Prueba con una portada más pequeña.",
      );
    }
    return false;
  }
}
const pref = {
  hidden: [],
  edits: {},
  folders: [],
  order: [],
  size: 300,
  two: false,
  fav: [],
  pins: [],
  visits: {},
  view: "grid",
  sort: "recent",
  theme: "dark",
  color: "#9475ff",
  ...read("prefs", {}),
};
let folderId = pref.folders[0]?.id;
const savePrefs = () => save41();
let cfg,
  base,
  items = [],
  filtered = [],
  category = "Todos",
  tab = "Biblioteca",
  installEvent,
  timer,
  busy = false;
const start = Date.now(),
  previous = read("last", start);
const tabs = {
  Biblioteca: "layer-group",
  Favoritos: "star",
  Carpetas: "folder",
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
  button("install", "download", "Instalar app") +
  button("menu", "ellipsis", "Menú");
document
  .querySelector("[data-do=refresh]")
  .insertAdjacentHTML("afterend", '<span id="sync" role="status">…</span>');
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
  items = [...rows, ...pref.external]
    .filter(
      (p) =>
        p.name !== selfName &&
        !concealed44(p.name) &&
        (!!external43(p.name) ||
          (!cfg.exclude.includes(p.name) &&
            (cfg.show?.includes(p.name) ||
              (!base.some((x) => x.name === p.name && x.hidden) &&
                !/privad[ao]/i.test(p.description || ""))))),
    )
    .map((p) => {
      const c = cfg.projects[p.name] || {},
        b = base.find((r) => r.name === p.name),
        g = p.category ? [p.category] : c.categories || groups(p);
      const title =
        pref.edits[p.name]?.title ||
        c.title ||
        p.title ||
        b?.title ||
        p.name.replaceAll("-", " ").replace(/^./, (s) => s.toUpperCase());
      return {
        ...p,
        title,
        g,
        locked: !!c.restricted,
        version:
          p.name === selfName
            ? "v4.4"
            : c.version ||
              b?.version ||
              (b?.revision
                ? "rev. " + b.revision
                : "rev. " + p.pushed_at.slice(0, 10)),
        desc:
          c.description ||
          p.description ||
          "Explora " + title + " en el navegador.",
        ico: c.icon || cats[g[0]] || "globe",
        image:
          c.restricted && pref.hideCovers
            ? cover44(p.name)
            : pref.edits[p.name]?.image ||
              c.cover ||
              (b?.cover
                ? "covers/" + p.name + ".jpg"
                : generated43(p.name, title)),
        bad: b && !(b.status >= 200 && b.status < 400),
        fresh:
          Date.parse(p.pushed_at) >
          Date.parse(
            pref.seen[p.name] || read("start41", new Date(start).toISOString()),
          ),
        newProject:
          Date.parse(p.created_at) >
          Date.parse(read("start41", new Date(start).toISOString())),
      };
    });
  render();
  if (!navigator.connection?.saveData) warmFavorites();
}
function imageUrl(p) {
  const src = new URL(p.image, document.baseURI);
  if (src.origin === location.origin)
    src.searchParams.set(
      "v",
      [p.pushed_at, p.reload || coverRevision].join("-"),
    );
  return src.href;
}
function cover(p, lazy = true) {
  return p.image
    ? `<img ${lazy ? 'loading="lazy" decoding="async"' : ""} alt="" src="${esc(imageUrl(p))}">`
    : icon(p.ico);
}
function link(p, label) {
  return p.name === selfName
    ? `<span class="selfLink" aria-disabled="true">${label}</span>`
    : `<a data-visit="${p.name}" href="${esc(url(p.name))}" target="_blank" rel="noopener">${label}</a>`;
}
const date = (d) =>
  new Date(d).toLocaleDateString("es", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const hits = (p) => pref.visits[p.name]?.count || 0;
function near(a, b) {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    const diff = [...a]
      .map((v, i) => (v !== b[i] ? i : -1))
      .filter((i) => i >= 0);
    return (
      diff.length <= 1 ||
      (diff.length === 2 &&
        diff[1] === diff[0] + 1 &&
        a[diff[0]] === b[diff[1]] &&
        a[diff[1]] === b[diff[0]])
    );
  }
  if (a.length < b.length) [a, b] = [b, a];
  let i = 0;
  while (i < b.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i);
}
function matches(p, q) {
  const text = norm(
    [
      p.name,
      p.title,
      p.desc,
      ...p.g,
      notes41(p.name).note,
      ...notes41(p.name).tags,
    ].join(" "),
  );
  const words = text.split(/[^a-z0-9]+/);
  return q
    .split(/\s+/)
    .every(
      (token) =>
        text.includes(token) ||
        words.some((w) => near(token, w) || fuzzy44(token, w)),
    );
}
function action(act, ico, label, id = "") {
  return button(act, ico, label, id, false, true);
}
const folder = () => pref.folders.find((f) => f.id === folderId);
function currentItems() {
  return items.filter(
    (p) =>
      visible41(p) &&
      (tab === "Biblioteca" ||
        (tab === "Carpetas" && folderHas(folder(), p)) ||
        (tab === "Favoritos" && pref.fav.includes(p.name)) ||
        (tab === "Historial" && hits(p)) ||
        (tab === "Novedades" && p.fresh)),
  );
}
function card(p) {
  const n = p.name,
    f = pref.fav.includes(n),
    pin = pref.pins.includes(n);
  return `<article data-name="${n}" data-cat="${p.g[0]}" draggable="${tab !== "Historial"}">
 <div class="preview">${badges41(p)}${link(p, cover(p) + '<span class="sr">Abrir ' + esc(p.title) + "</span>")}
 <span class="badge">${icon(p.ico)} ${p.g[0]}</span>
 ${button("fav", "star", f ? "Quitar de favoritos" : "Añadir a favoritos", n, f)}
 ${pin ? '<span class="pinned">' + icon("thumbtack") + " Fijado</span>" : ""}</div>
 <div class="info"><h3>${p.locked ? '<span title="Acceso restringido" aria-label="Acceso restringido">' + icon("lock") + "</span> " : ""}${link(p, esc(p.title))}</h3>
 <p>${esc(p.desc)}</p>${state43(n)}${metadata41(p)}<div class="meta"><span title="${date(p.pushed_at)}">${date41(p)}</span>
 ${button("pins", "thumbtack", pin ? "Desfijar" : "Fijar", n, pin)}${button("copy", "link", "Copiar enlace", n)}${button("detail", "expand", "Vista previa y QR", n)}${button("more", "ellipsis", "Opciones de " + p.title, n)}</div></div></article>`;
}
// Preservar las tarjetas intactas evita recargar todas las miniaturas.
function paintGrid() {
  const grid = $("grid");
  const old = new Map(
    [...grid.querySelectorAll("article")].map((el) => [el.dataset.name, el]),
  );
  grid.querySelector(".empty")?.remove();
  const keep = new Set(filtered.map((p) => p.name));
  for (const [id, node] of old) if (!keep.has(id)) node.remove();
  filtered.forEach((p, i) => {
    let el = old.get(p.name);
    const signature = JSON.stringify([
      notes41(p.name),
      pref.labels43[p.name],
      pref.autoColor,
      pref.power,
      pref.hideDate,
      pref.hideVersion,
      { ...p, image: undefined },
      pref.pins.includes(p.name),
      pref.fav.includes(p.name),
      tab,
      !globalMode && tab === "Historial" && pref.visits[p.name],
      coverRevision,
    ]);
    if (el?.signature !== signature || el.cover44 !== p.image) {
      const tpl = document.createElement("template");
      tpl.innerHTML = card(p);
      const next = tpl.content.firstElementChild;
      next.signature = signature;
      next.cover44 = p.image;
      el?.replaceWith(next);
      el = next;
    }
    if (grid.children[i] !== el)
      grid.insertBefore(el, grid.children[i] || null);
  });
}
function render() {
  const animate = changing41();
  $("grid").querySelector(".skeleton44")?.remove();
  cursor41 = -1;
  $("tabs").innerHTML = pref.nav
    .map((k) => [k, tabs[k]])
    .map(([label, i]) => button("tab", i, label, label, tab === label, true))
    .join("");
  $("views").innerHTML = ["grid", "list", "compact"]
    .map((v, i) =>
      button(
        "view",
        ["table-cells-large", "list", "bars"][i],
        ["Cuadrícula", "Lista", "Compacta"][i],
        v,
        v === view44(),
      ),
    )
    .join("");
  const current = globalMode ? items.filter(visible41) : currentItems(),
    q = norm($("search").value.trim());
  const matches41 = current.filter((p) => matches(p, q) && searchFilter(p));
  const available = Object.entries(cats)
    .map(([k, i]) => [
      k,
      i,
      matches41.filter((p) => k === "Todos" || p.g.includes(k)).length,
    ])
    .filter(([k, i, n]) => n || k === "Todos");
  if (!available.some(([k]) => k === category)) category = "Todos";
  $("categories").innerHTML = available
    .map(([k, i, n]) =>
      button("category", i, k + " · " + n, k, k === category, true),
    )
    .join("");
  $("mobileCats").innerHTML = available
    .map(
      ([k, i, n]) =>
        "<option " +
        (k === category ? "selected" : "") +
        ' value="' +
        k +
        '">' +
        k +
        " · " +
        n +
        "</option>",
    )
    .join("");
  $("folderBar").innerHTML = tab === "Carpetas" ? folderBar42() : "";
  const byTime = (a, b) => b.pushed_at.localeCompare(a.pushed_at),
    byName = (a, b) => a.title.localeCompare(b.title, "es");
  const manualOrder = activeFolder()?.order || pref.order;
  const rank = (p) =>
    manualOrder.includes(p.name) ? manualOrder.indexOf(p.name) : Infinity;
  const order = {
    recent: byTime,
    old: (a, b) => byTime(b, a),
    az: byName,
    za: (a, b) => byName(b, a),
    new: (a, b) => b.created_at.localeCompare(a.created_at),
    first: (a, b) => a.created_at.localeCompare(b.created_at),
    hits: (a, b) => hits(b) - hits(a),
    manual: (a, b) => rank(a) - rank(b) || byTime(a, b),
  };
  filtered = matches41
    .filter((p) => category === "Todos" || p.g.includes(category))
    .sort((a, b) =>
      !globalMode && tab === "Historial"
        ? pref.visits[b.name].last - pref.visits[a.name].last
        : Number(pref.pins.includes(b.name)) -
            Number(pref.pins.includes(a.name)) || order[ordering()](a, b),
    );
  $("suggestions").innerHTML = q
    ? [...filtered]
        .sort(
          (a, b) =>
            Number(norm(b.title).startsWith(q)) -
            Number(norm(a.title).startsWith(q)),
        )
        .slice(0, 7)
        .map((p) => '<option value="' + esc(p.title) + '"></option>')
        .join("")
    : "";
  $("sort").hidden = tab === "Historial";
  $("sort").value = ordering();
  $("heading").textContent = globalMode
    ? "Búsqueda global"
    : tab === "Biblioteca"
      ? "Mis proyectos"
      : tab;
  const total = items.filter((p) => visible41(p)).length;
  $("count").textContent =
    filtered.length === total ? total : filtered.length + " de " + total;
  $("grid").className = view44() + (pref.two ? " two" : "");
  $("grid").style.setProperty("--card", pref.size + "px");
  $("size").value = pref.size;
  $("grid").classList.toggle("manual", ordering() === "manual");
  paintGrid();
  decorate41();
  animate();
  if (!filtered.length)
    $("grid").innerHTML =
      '<div class="empty">' +
      (q || category !== "Todos"
        ? "Sin resultados para estos filtros."
        : {
            Carpetas: "Crea o edita una carpeta para agrupar tus proyectos.",
            Novedades: "No hay cambios desde tu última visita.",
            Historial: "Aquí aparecerán los proyectos que abras.",
            Favoritos: "Marca una estrella para guardar un proyecto aquí.",
          }[tab] || "Sin proyectos visibles.") +
      action("reset", "arrow-left", "Ver todos") +
      "</div>";
}

function more(p) {
  const n = p.name,
    idx = filtered.indexOf(p);
  dialog(
    p.title,
    `<div class="choices">${p.fresh ? action("seen41", "check", "Marcar como visto", n) : ""}${action("detail", "expand", "Vista previa y QR", n)}
 ${n === selfName || external43(n) ? "" : action("full", "maximize", "Pantalla completa", n) + action("split42", "table-columns", "Pantalla dividida", n)}
 ${action("edit", "pen", "Nombre, portada, notas y etiquetas", n)}
 ${action("guardProject44", "lock", "PIN del proyecto", n)}${action("compare44", "scale-balanced", "Comparar fichas", n)}${action("project43", "star", "Estado, estrellas y cambios", n)}${external43(n) ? action("add43", "link", "Editar acceso", n) : action("history", "code-compare", "Comparar versiones", n)}
 ${action("fav", "star", pref.fav.includes(n) ? "Quitar de favoritos" : "Añadir a favoritos", n)}
 ${action("pins", "thumbtack", pref.pins.includes(n) ? "Desfijar" : "Fijar", n)}
 ${action("copy", "link", "Copiar enlace", n)}
 ${tab === "Historial" ? "" : (idx > 0 ? action("up", "arrow-up", "Mover antes", n) : "") + (idx < filtered.length - 1 ? action("down", "arrow-down", "Mover después", n) : "")}
 ${action("hide", "eye-slash", "Ocultar en este navegador", n)}</div><p>${p.locked ? "Este proyecto requiere autorización. " : ""}Puedes arrastrar las tarjetas para ordenarlas. Los proyectos fijados permanecen al principio.</p>`,
  );
}
function moveCard(n, target) {
  if (pref.freeze) return notice("Orden bloqueado en Ajustes");
  if (!target || target === n || tab === "Historial") return;
  if (pref.pins.includes(n) !== pref.pins.includes(target))
    return notice("Fija o desfija la tarjeta antes de cambiarla de grupo.");
  const list = filtered.map((p) => p.name),
    a = list.indexOf(n),
    b = list.indexOf(target);
  if (a < 0 || b < 0) return;
  list.splice(a, 1);
  list.splice(b, 0, n);
  sort41(list);
  savePrefs();
  render();
  notice("Orden manual guardado");
}
let dragging;
$("grid").addEventListener("dragstart", (e) => {
  const card = e.target.closest("article");
  if (pref.freeze || !card || tab === "Historial") return e.preventDefault();
  dragging = card.dataset.name;
  e.dataTransfer.setData("text/plain", dragging);
  e.dataTransfer.effectAllowed = "move";
  card.classList.add("moving");
});
$("grid").addEventListener("dragover", (e) => {
  if (dragging) e.preventDefault();
});
$("grid").addEventListener("drop", (e) => {
  if (!dragging) return;
  e.preventDefault();
  moveCard(dragging, e.target.closest("article")?.dataset.name);
});
document.addEventListener("dragend", () => {
  dragging = null;
  document.querySelector(".moving")?.classList.remove("moving");
});
function updateUI() {
  if (!savePrefs()) return;
  $("modal").close();
  theme();
  folderId = folder()?.id || pref.folders[0]?.id;
  if (renderedRows) data(JSON.parse(renderedRows));
  else render();
}
function folderDialog(f) {
  dialog(
    f ? "Editar carpeta" : "Nueva carpeta",
    `<label>Nombre<input id="folderName" maxlength="36" value="${esc(f?.title)}" placeholder="Mi colección"></label>
 <label>Icono<select id="fIcon">${opts(
   icons41.map((v, i) => [
     v,
     [
       "Carpeta",
       "Corazón",
       "Música",
       "Juego",
       "Cubo",
       "Estrella",
       "Libro",
       "Código",
       "Rayo",
       "Laboratorio",
     ][i],
   ]),
   f?.icon,
 )}</select></label><label>Color <input id="fColor" type="color" value="${f?.color || "#ad95ff"}"></label>${folderFields(f)}<p>Selecciona los proyectos</p><div class="checks">${items
   .filter((p) => visible41(p))
   .map(
     (p) =>
       `<label><input type="checkbox" value="${p.name}" ${f?.names.includes(p.name) ? "checked" : ""}> ${esc(p.title)}</label>`,
   )
   .join("")}</div>
 ${action("saveFolder", "check", "Guardar carpeta")}${f ? action("deleteFolder", "trash", "Eliminar carpeta") : ""}`,
  );
  $("rule42").onchange = ruleVisibility;
  ruleVisibility();
  $("folderName").focus();
  $("folderName").dataset.id = f?.id || "";
}
function edit(p) {
  const n = p.name;
  dialog(
    "Personalizar proyecto",
    `<p>Estos cambios se guardan en este navegador.</p>
 <label>Nombre<input id="customName" maxlength="64" value="${esc(p.title)}"></label>
 <label>Etiquetas<input id="tagsInput" value="${esc(notes41(n).tags.join(", "))}" placeholder="Trabajo, ideas, para probar"></label><label>Nota personal<textarea id="noteInput" maxlength="3000" rows="3">${esc(notes41(n).note)}</textarea></label><label>Imagen de portada<input type="file" id="upload" accept="image/png,image/jpeg,image/webp"></label>
 ${cropWidget(p)}
 <p>Carpetas</p><div class="checks">${pref.folders
   .filter((f) => !f.rule && !closed43(f.id))
   .map(
     (f) =>
       `<label><input type="checkbox" value="${f.id}" ${f.names.includes(n) ? "checked" : ""}> ${esc(f.title)}</label>`,
   )
   .join("")}</div>
 <input id="extraFolder" maxlength="36" placeholder="Nueva carpeta (opcional)" aria-label="Nueva carpeta">
 ${action("apply", "check", "Guardar", n)}${action("original", "rotate-left", "Restaurar nombre y portada", n)}`,
  );
  enableCrop(p);
}
function createFolder(title, names) {
  return { title, names, id: crypto.randomUUID() };
}
function checked() {
  return [...$("modal").querySelectorAll("input:checked")].map((i) => i.value);
}
function hiddenDialog() {
  dialog(
    "Papelera · Ocultos",
    (items.some((p) => pref.hidden.includes(p.name) && !private41(p.name))
      ? action("restoreMany", "check", "Restaurar selección") +
        action("restoreAll", "rotate-left", "Restaurar todos")
      : "") +
      items
        .filter((p) => pref.hidden.includes(p.name) && !private41(p.name))
        .map(
          (p) =>
            '<input type="checkbox" aria-label="Seleccionar ' +
            esc(p.title) +
            '" value="' +
            esc(p.name) +
            '">' +
            action(
              "restore",
              "eye",
              "Mostrar " +
                p.title +
                (pref.hiddenAt[p.name]
                  ? " · " + date(pref.hiddenAt[p.name])
                  : ""),
              p.name,
            ),
        )
        .join("") || "<p>No hay proyectos ocultos.</p>",
  );
}
function validatePrefs(x) {
  if (
    !x ||
    !["dark", "light", "auto"].includes(x.theme) ||
    !/^#[a-f0-9]{6}$/i.test(x.color) ||
    !["grid", "list", "compact"].includes(x.view) ||
    ![...$("sort").options].some((o) => o.value === x.sort)
  )
    throw Error();
  const key = (k) =>
    typeof k === "string" &&
    /^[a-z0-9_.-]{1,110}$/i.test(k) &&
    !["__proto__", "constructor", "prototype"].includes(k);
  const names = (a) => {
    if (!Array.isArray(a) || !a.every(key)) throw Error();
    return [...new Set(a)];
  };
  const label = (t) => {
    if (typeof t !== "string" || !t.trim() || t.length > 64) throw Error();
    return t;
  };
  const out = {
    theme: x.theme,
    color: x.color,
    view: x.view,
    sort: x.sort,
    size: Math.min(440, Math.max(235, Number(x.size) || 300)),
    two: x.two === true,
    visits: {},
    edits: {},
    folders: [],
  };
  for (const k of ["fav", "pins", "hidden", "order"]) out[k] = names(x[k]);
  for (const [n, v] of Object.entries(x.visits)) {
    if (
      !key(n) ||
      !Number.isSafeInteger(v.count) ||
      v.count < 0 ||
      !Number.isFinite(v.last)
    )
      throw Error();
    out.visits[n] = { count: v.count, last: v.last };
  }
  for (const [n, v] of Object.entries(x.edits)) {
    if (
      !key(n) ||
      (v.image &&
        !/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(v.image))
    )
      throw Error();
    out.edits[n] = { title: label(v.title), image: v.image || "" };
  }
  for (const f of x.folders) {
    if (!key(f.id)) throw Error();
    out.folders.push({
      id: f.id,
      title: label(f.title),
      names: names(f.names),
    });
  }
  return extraPrefs(x, out, key, names);
}
async function importPrefs(file) {
  if (!file) return;
  try {
    if (file.size > 64000000) throw Error();
    const payload = await decrypt42(JSON.parse(await file.text()));
    if (!payload) return;
    if (
      ["sandoval-4.3", "sandoval-4.4"].includes(payload.format) &&
      payload.digest !== (await digest43(payload))
    )
      throw Error();
    if (locked) return;
    if (payload.format === "sj-profile-44")
      return preview44(checkBundle44(payload), "file");
    let next;
    if (payload.format === "sandoval-4")
      next = validatePrefs(payload.preferences);
    else if (
      ["sandoval-4.1", "sandoval-4.2", "sandoval-4.3", "sandoval-4.4"].includes(
        payload.format,
      )
    ) {
      const merged = clone(pref);
      for (const part of payload.parts) {
        if (!Object.hasOwn(groups41, part)) throw Error();
        for (const k of groups41[part])
          if (Object.hasOwn(payload.preferences, k))
            merged[k] = payload.preferences[k];
      }
      next = validatePrefs(merged);
    } else throw Error();
    preview44(next, "file");
  } catch {
    alert("Revisa la contraseña y el archivo de copia de Mis páginas.");
  }
}
function fullscreen(p) {
  const stage = $("stage");
  stage.innerHTML =
    "<div>" +
    action("leave", "xmark", "Cerrar") +
    link(p, "Abrir en otra pestaña ↗") +
    '</div><iframe title="' +
    esc(p.title) +
    '" allow="fullscreen" src="' +
    url(p.name) +
    '"></iframe>';
  stage.showModal();
  stage.requestFullscreen?.().catch(() => {});
  recordVisit(p.name);
  startViewer([p.name]);
}
$("stage").onclose = () => {
  stopViewer();
  $("stage").classList.remove("split42");
  if (document.fullscreenElement === $("stage"))
    document.exitFullscreen().catch(() => {});
  $("stage").replaceChildren();
};
async function historyDialog(p) {
  const repo = "SandovalJon/" + p.name,
    github = "https://github.com/" + repo;
  dialog(
    "Comparar versiones",
    '<p id="historyLoading">Cargando revisiones de GitHub…</p>',
  );
  const target = $("historyLoading");
  try {
    let commits;
    try {
      const saved = await (
        await fetch("revisions.json", { cache: "no-cache" })
      ).json();
      commits = saved[p.name]?.commits.map((c) => ({
        sha: c.sha,
        commit: { author: { date: c.date }, message: "" },
      }));
    } catch {}
    if (!commits || (!limited() && navigator.onLine)) {
      try {
        const r = await fetch(
          "https://api.github.com/repos/" + repo + "/commits?per_page=20",
          { signal: AbortSignal.timeout(6000) },
        );
        checkResponse(r);
        commits = await r.json();
      } catch {
        if (!commits) throw Error();
      }
    }
    if (!target.isConnected) return;
    if (commits.length < 2) {
      target.textContent = "Todavía no hay dos revisiones para comparar.";
      return;
    }
    const options = commits
      .map(
        (c) =>
          '<option value="' +
          c.sha +
          '">' +
          date(c.commit.author.date) +
          " · " +
          c.sha.slice(0, 7) +
          (c.commit.message
            ? " · " + esc(c.commit.message.split("\n")[0].slice(0, 70))
            : "") +
          "</option>",
      )
      .join("");
    dialog(
      p.title,
      '<p>Compara dos de las últimas 20 revisiones del repositorio.</p><label>Desde<select id="from">' +
        options +
        '</select></label><label>Hasta<select id="to">' +
        options +
        '</select></label><div id="diff"></div>',
    );
    $("from").selectedIndex = 1;
    let seq = 0;
    async function compare() {
      const token = ++seq,
        box = $("diff"),
        a = $("from").value,
        b = $("to").value;
      if (a === b) {
        box.textContent = "Selecciona dos revisiones distintas.";
        return;
      }
      const path = "/compare/" + a + "..." + b;
      const jump =
        '<a target="_blank" rel="noopener" href="' +
        github +
        path +
        '">Ver diferencias en GitHub ↗</a>';
      box.innerHTML = "<p>Consultando cambios…</p>" + jump;
      try {
        if (limited()) throw Error();
        const res = await fetch("https://api.github.com/repos/" + repo + path, {
          signal: AbortSignal.timeout(10000),
        });
        checkResponse(res);
        const v = await res.json();
        if (token !== seq) return;
        box.innerHTML =
          "<p>" +
          v.total_commits +
          (v.total_commits === 1
            ? " cambio confirmado · "
            : " cambios confirmados · ") +
          v.files.length +
          (v.files.length === 1
            ? " archivo en la comparación</p>"
            : " archivos en la comparación</p>") +
          v.files
            .slice(0, 10)
            .map(
              (f) =>
                "<div>" +
                esc(f.filename) +
                " <b>+" +
                f.additions +
                " / −" +
                f.deletions +
                "</b></div>",
            )
            .join("") +
          jump;
      } catch {
        if (token === seq)
          box.innerHTML =
            "<p>" +
            (limited() ? limitMessage() : "No se pudo cargar el resumen.") +
            "</p>" +
            jump;
      }
    }
    $("from").onchange = $("to").onchange = compare;
    compare();
  } catch {
    target.innerHTML =
      'No se pudo consultar la API. <a target="_blank" rel="noopener" href="' +
      github +
      '/commits">Ver historial en GitHub ↗</a>';
  }
}
async function clearCache() {
  if (!navigator.onLine) return alert("Conéctate antes de renovar la caché.");
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (!reg?.active) throw Error();
    const channel = new MessageChannel();
    const done = new Promise((resolve, reject) => {
      const t = setTimeout(reject, 25000);
      channel.port1.onmessage = (e) => {
        clearTimeout(t);
        e.data ? resolve() : reject();
      };
    });
    reg.active.postMessage("renew", [channel.port2]);
    await done;
    localStorage.removeItem("sj3-snapshot");
    localStorage.removeItem("sj3-data");
    $("modal").close();
    coverRevision = Date.now();
    sourceKey = null;
    await refresh(true);
  } catch {
    alert(
      "No se pudo renovar la caché. Comprueba la conexión y vuelve a intentarlo.",
    );
  }
}
function recordVisit(n) {
  if (guest || locked) return;
  logVisit(n);
  pref.visits[n] = {
    count: (pref.visits[n]?.count || 0) + 1,
    last: Date.now(),
  };
  save41(false);
  if (tab === "Historial" || pref.sort === "hits") setTimeout(render, 100);
}

function dialog(title, body) {
  if ($("scheme44")) applyDesign44();
  clearPreview();
  $("modal").classList.remove("wide42", "context42", "drawer43");
  $("modal").style.left = $("modal").style.top = "";
  $("modal").innerHTML =
    '<div class="dialogHead"><h2>' +
    esc(title) +
    "</h2>" +
    button("close", "xmark", "Cerrar") +
    "</div>" +
    body;
  $("modal").scrollTop = 0;
  if (!$("modal").open) $("modal").showModal();
}
function detail(p) {
  if (external43(p.name)) {
    dialog(
      p.title,
      tip(esc(url(p.name))) +
        '<div class="share"><canvas aria-label="Código QR"></canvas>' +
        link(p, "Abrir página ↗") +
        "</div>" +
        action("copy", "link", "Copiar enlace", p.name) +
        action("more", "ellipsis", "Opciones", p.name),
    );
    return QRCode.toCanvas($("modal").querySelector("canvas"), url(p.name), {
      width: 144,
    }).catch(() => {
      $("modal").querySelector("canvas")?.remove();
    });
  }
  dialog(
    p.title,
    `<div class="big">${cover(p, false)}</div><p>${esc(p.desc)}</p><p>${p.version ? esc(p.version) + " · " : ""}${p.g.join(" · ")} · Creado el ${date(p.created_at)} · Actualizado el ${date(p.pushed_at)}</p>${
      p.name === selfName
        ? `<p class="selfNote">${icon("location-dot")} No se puede abrir desde aquí: esta ficha es la propia Mis Páginas, la página en la que ya estás.</p>`
        : `${action("full", "maximize", "Pantalla completa", p.name)}<div class="share"><canvas aria-label="Código QR del proyecto"></canvas><div>${link(p, "Abrir proyecto ↗")}${button("copy", "link", "Copiar enlace", p.name, false, true)}<a target="_blank" rel="noopener" href="https://github.com/SandovalJon/${p.name}">Ver repositorio ↗</a></div></div>`
    }`,
  );
  if (p.name !== selfName)
    QRCode.toCanvas($("modal").querySelector("canvas"), url(p.name), {
      width: 144,
    });
}
function settings() {
  menu42();
}
function stats() {
  const quantity = (n, one, many) => n + " " + (n === 1 ? one : many);
  const seen = items
    .filter(visible41)
    .filter(hits)
    .sort((a, b) => hits(b) - hits(a));
  dialog(
    "Estadísticas locales",
    `<p>${quantity(
      seen.reduce((n, p) => n + hits(p), 0),
      "apertura",
      "aperturas",
    )} · ${quantity(seen.length, "proyecto visitado", "proyectos visitados")} · ${quantity(items.filter((p) => visible41(p) && pref.fav.includes(p.name)).length, "favorito", "favoritos")}</p><div id="report42">${report42()}</div><div id="charts41">${charts41()}</div><h3>Enlaces por revisar</h3><p>${
      items
        .filter((p) => visible41(p) && p.bad)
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
      const img = e.target;
      if (
        !img.dataset.retried &&
        navigator.onLine &&
        img.src.startsWith(new URL("./", document.baseURI).href)
      ) {
        img.dataset.retried = "1";
        const source = new URL(img.src);
        source.searchParams.set("repair", Date.now());
        img.src = source.href;
        return;
      }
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
    recordVisit(n);
    return;
  }
  const b = e.target.closest("button");
  if (!b) return;
  const { do: act, id } = b.dataset;
  if (locked) return;
  if (act?.endsWith("44")) {
    if (!guest)
      try {
        await action44(act, id, b);
      } catch (err) {
        alert(err.message || "No se completó la operación.");
      }
    return;
  }
  if (["fav", "pins", "select41"].includes(act)) buzz();
  if (
    ["editFolder", "duplicate42", "deleteFolder"].includes(act) &&
    closed43(folderId)
  )
    return folderSwitch43(folderId);
  if (
    act?.endsWith("43") ||
    ["confirmSeal", "restoreMany", "openMany"].includes(act)
  ) {
    try {
      await actions43(act, id);
    } catch (err) {
      vaultBusy = false;
      notice(
        "No se completó la operación. Revisa los datos y el espacio disponible.",
      );
      console.error(err);
    }
    return;
  }
  switch (act) {
    case "menu42":
      return menu42(+id);
    case "redo42":
      return stepHistory(true);
    case "exitGuest":
      sessionStorage.removeItem("guest42");
      location.reload();
      return;
    case "guest42":
      return startGuest();
    case "privacy42":
      return privacy42();
    case "setPin":
      return setPin42(false);
    case "removePin":
      return setPin42(true);
    case "lock42":
      return lock42();
    case "global42":
      if (tab === "Carpetas" && !globalMode && folderId)
        folderState[folderId] = {
          q: $("search").value,
          c: category,
          f: clone(filter41),
        };
      globalMode = !globalMode;
      category = "Todos";
      filter41 = {};
      $("search").focus();
      return render();
    case "unselectHidden":
      selected = new Set(
        filtered.map((p) => p.name).filter((n) => selected.has(n)),
      );
      return decorate41();
    case "duplicate42": {
      const f = clone(folder());
      f.id = crypto.randomUUID();
      f.title = f.title.slice(0, 50) + " · copia";
      pref.folders.push(f);
      folderId = f.id;
      return updateUI();
    }
    case "navUp":
    case "navDown": {
      const at = pref.nav.indexOf(id),
        to = at + (act === "navUp" ? -1 : 1);
      if (to >= 0 && to < pref.nav.length) {
        pref.nav.splice(at, 1);
        pref.nav.splice(to, 0, id);
        savePrefs();
        render();
        menu42(1);
      }
      return;
    }
    case "split42":
      return split42(items.find((p) => p.name === id));
    case "showPair":
      return showPair(id);
    case "importImages":
      $("files42").value = "";
      $("files42").click();
      return;
    case "saveFiles":
      return saveFiles(b);
    case "part42":
      return restoreOne(id);
    case "getProject":
      return projectRestore(id);
    case "getFolder": {
      const f = validatePrefs(backupList[id][1]).folders.find(
        (f) => f.id === $("oneFolder").value,
      );
      if (!f) return;
      const match = pref.folders.find((a) => a.id === f.id);
      if (match) Object.assign(match, f);
      else pref.folders.push(f);
      if (!pref.folders.some((a) => a.id === f.parent)) f.parent = "";
      return updateUI();
    }
    case "period42":
      return html42("report42", report42(id));
    case "csv42":
      return csv42();
    case "quick42":
      return more(items.find((p) => p.name === id));

    case "filters41":
      return filters41();
    case "clearFilters":
      filter41 = {};
      category = "Todos";
      $("search").value = "";
      $("modal").close();
      return render();
    case "applyFilters":
      category = $("cat44").value;
      filter41 = {
        stage: $("stage44").value,
        rating: $("rating44").value,
        star: $("star41").checked,
        pin: $("pin41").checked,
        type: $("type41").value,
        days: $("days41").value,
        tag: $("tag41").value,
      };
      $("search").value = $("words41").value;
      rememberQuery();
      $("modal").close();
      return render();
    case "query41":
      $("search").value = pref.queries[Number(id)];
      $("modal").close();
      return render();
    case "clearQueries":
      pref.queries = [];
      save41(false);
      return filters41();
    case "select41":
    case "stopSelect":
      selecting = !selecting;
      selected.clear();
      return decorate41();
    case "chooseAll":
      filtered.forEach((p) => selected.add(p.name));
      return decorate41();
    case "batchMenu":
      return batchMenu();
    case "mass":
      return mass(id);
    case "undo41":
      return undo41();
    case "top41":
      return window.scrollTo({
        top: 0,
        behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
          ? "instant"
          : "smooth",
      });
    case "seen41":
      return markSeen(id ? [id] : filtered.map((p) => p.name));
    case "look":
      return look();
    case "applyLook":
      return applyLook(b);
    case "resetLook":
      for (const el of document.querySelectorAll("[data-tone]"))
        el.value = palette[el.dataset.tone];
      return;
    case "discreet":
      pref.discreet = !pref.discreet;
      filter41 = {};
      selected.clear();
      $("search").value = "";
      return updateUI();
    case "duplicates":
      return duplicates();
    case "storage41":
      return storage41();
    case "keys41":
      return shortcuts();
    case "saveKeys": {
      const keys = Object.fromEntries(
        [...document.querySelectorAll("[data-key]")].map((el) => [
          el.dataset.key,
          el.value,
        ]),
      );
      if (new Set(Object.values(keys)).size !== Object.keys(keys).length)
        return alert("Elige una combinación diferente para cada atajo.");
      pref.keys = keys;
      return updateUI();
    }
    case "defaultKeys":
      pref.keys = {};
      savePrefs();
      return shortcuts();
    case "log41":
      return log41();
    case "download41":
      return download41();
    case "chart":
      $("charts41").innerHTML = charts41(id);
      return;
    case "chartItem":
      if (b.dataset.kind === "project")
        return detail(items.find((p) => p.name === id));
      goTab("Biblioteca");
      category = id;
      $("modal").close();
      return render();
    case "backupNow":
      if (!db41) return alert("IndexedDB no está disponible.");
      persist41(clone(pref), clone(pref));
      await vaultQueue;
      return storage41();
    case "deleteBackups": {
      if (
        !db41 ||
        !confirm(
          "¿Eliminar las copias locales anteriores? Tus preferencias actuales se conservarán.",
        )
      )
        return;
      const tx = db41.transaction("library", "readwrite");
      for (const [k] of backupList) tx.objectStore("library").delete(k);
      tx.oncomplete = storage41;
      return;
    }
    case "recover":
      if (
        confirm(
          "¿Restaurar estas preferencias y guardar una copia de las actuales?",
        )
      ) {
        Object.assign(pref, validatePrefs(backupList[id][1]));
        return updateUI();
      }
      return;
    case "dropCover":
      pref.edits[id].image = "";
      return updateUI();
    case "reloadCover": {
      const p = items.find((p) => p.name === id);
      b.disabled = true;
      try {
        const url = new URL(imageUrl(p));
        url.searchParams.set("v", Date.now());
        const res = await fetch(url, { cache: "reload" });
        if (!res.ok || !res.headers.get("content-type")?.includes("image"))
          throw Error();
        p.reload = Date.now();
        $("modal").close();
        render();
        notice("Portada recargada");
      } catch {
        alert("No se pudo actualizar la portada.");
      } finally {
        b.disabled = false;
      }
      return;
    }
    case "restoreAll":
      pref.hidden = pref.hidden.filter(private41);
      return updateUI();

    case "more":
      return more(items.find((p) => p.name === id));
    case "full":
      $("modal").close();
      return fullscreen(items.find((p) => p.name === id));
    case "leave":
      return $("stage").close();
    case "edit":
      return edit(items.find((p) => p.name === id));
    case "history":
      return historyDialog(items.find((p) => p.name === id));
    case "up":
    case "down":
      $("modal").close();
      return moveCard(
        id,
        filtered[
          filtered.findIndex((p) => p.name === id) + (act === "up" ? -1 : 1)
        ]?.name,
      );
    case "apply": {
      const title = $("customName").value.trim();
      if (!title) return $("customName").focus();
      pref.annotations[id] = {
        note: $("noteInput").value.trim(),
        tags: tags41($("tagsInput").value),
      };
      pref.edits[id] = {
        title,
        image: $("crop42").dataset.edited
          ? $("crop42").toDataURL("image/webp", 0.8)
          : pref.edits[id]?.image || "",
      };
      if ($("customColor").checked)
        pref.accentMap[id] = $("projectColor").value;
      else delete pref.accentMap[id];
      const selected = checked();
      for (const f of pref.folders) {
        if (closed43(f.id) || f.rule) continue;
        f.names = f.names.filter((n) => n !== id);
        if (selected.includes(f.id)) f.names.push(id);
      }
      const extra = $("extraFolder").value.trim();
      if (extra) pref.folders.push(createFolder(extra, [id]));
      return updateUI();
    }
    case "original":
      delete pref.edits[id];
      return updateUI();
    case "hide":
      pref.hiddenAt[id] = Date.now();
      pref.hidden.push(id);
      updateUI();
      notice("Oculto. Puedes recuperarlo en Ajustes.");
      return;
    case "hidden":
      return hiddenDialog();
    case "restore":
      delete pref.hiddenAt[id];
      pref.hidden = pref.hidden.filter((n) => n !== id);
      updateUI();
      return;
    case "folder":
      return folderSwitch43(id);
    case "newFolder":
      return folderDialog();
    case "editFolder":
      return folderDialog(folder());
    case "saveFolder": {
      const title = $("folderName").value.trim();
      if (!title) return ($("rule42").onchange = ruleVisibility);
      ruleVisibility();
      $("folderName").focus();
      const rule = $("rule42").value,
        term =
          rule === "category" ? $("cat42").value : $("term42").value.trim(),
        parent = $("parent42").value;
      if (rule === "tag" && !term) return $("term42").focus();
      if ($("folderName").dataset.id)
        Object.assign(folder(), {
          parent,
          rule,
          term,
          title,
          icon: $("fIcon").value,
          color: $("fColor").value,
          names: [
            ...new Set([
              ...checked(),
              ...folder().names.filter(
                (n) => !items.some((p) => p.name === n && visible41(p)),
              ),
            ]),
          ],
        });
      else {
        const f = createFolder(title, checked());
        Object.assign(f, { parent, rule, term, sort: "recent" });
        f.icon = $("fIcon").value;
        f.color = $("fColor").value;
        pref.folders.push(f);
        folderSwitch43(f.id);
      }
      category = "Todos";
      return updateUI();
    }
    case "deleteFolder":
      if (confirm("¿Eliminar esta carpeta? Los proyectos se conservan.")) {
        for (const f of pref.folders) if (f.parent === folderId) f.parent = "";
        delete pref.guards[folderId];
        pref.folders = pref.folders.filter((f) => f.id !== folderId);
        updateUI();
      }
      return;
    case "export":
      return exportOptions();
    case "import":
      $("backup").value = "";
      return $("backup").click();
    case "cache":
      return clearCache();
    case "two":
      pref.two = !pref.two;
      pref.columns = pref.two ? 2 : 1;
      savePrefs();
      render();
      return settings();
    case "menu":
      return dialog(
        "Menú",
        '<div class="choices">' +
          action("settings", "gear", "Ajustes") +
          action("stats", "chart-simple", "Estadísticas") +
          action("install", "download", "Instalar app") +
          action("shuffleNow", "shuffle", "Aleatorio") +
          "</div>",
      );
    case "shuffleNow":
      $("modal").close();
      document.querySelector("[data-do=random]").click();
      return;

    case "reset":
      if (pref.space) {
        pref.space = "";
        save41(false);
      }
      goTab("Biblioteca");
      return clearSearch43();
    case "tab":
      goTab(id || "Biblioteca");
      break;
    case "category":
      category = id;
      break;
    case "view":
      if (mobile44.matches) pref.mobileView = id;
      else pref.view = id;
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
      if (confirm("¿Borrar las visitas y estadísticas de este navegador?")) {
        pref.visits = {};
        pref.stats42 = {};
      }
      $("modal").close();
      break;
    case "refresh":
      return refresh(true);
    case "random":
      const pool = filtered.filter(
        (p) => p.name !== selfName && (!pref.noPrivate || !p.locked),
      );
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
  if (["pins", "fav", "view", "clear"].includes(act)) savePrefs();
  if (act === "fav") warmFavorites();
  if (["fav", "pins"].includes(act)) $("modal").close();
  render();
  document
    .querySelector(`button[data-do="${act}"][data-id="${CSS.escape(id)}"]`)
    ?.focus({ preventScroll: true });
});
document.addEventListener("input", (e) => {
  if (e.target.id === "color") {
    pref.scheme44 = "default";
    applyDesign44();
    pref.color = e.target.value;
    theme();
  }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "color") savePrefs();
});
$("sort").onchange = (e) => {
  if (activeFolder()) {
    activeFolder().sort = e.target.value;
    activeFolder().manual = e.target.value === "manual";
  } else pref.sort = e.target.value;
  savePrefs();
  render();
};
$("search").oninput = () => {
  render();
  clearTimeout(searchTimer);
  searchTimer = setTimeout(rememberQuery, 1200);
};
let searchTimer;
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
  lastVersion44 = Date.now();
  const res = await fresh("index.html", stamp);
  if (res.headers.has("X-Offline")) return;
  const html = new DOMParser().parseFromString(await res.text(), "text/html");
  const next = html.querySelector('meta[name="app-version"]')?.content;
  const revision = html.querySelector('meta[name="build"]')?.content;
  if (
    next &&
    (next.localeCompare(version, "en", { numeric: true }) > 0 ||
      (next === version &&
        revision &&
        revision.localeCompare(build44, "en", { numeric: true }) > 0)) &&
    /^\d+\.\d+$/.test(next)
  ) {
    const el = $("release41");
    el.hidden = false;
    el.textContent = "Versión " + next + " disponible · Actualizar";
    el.onclick = () => {
      const url = new URL(location.href);
      url.searchParams.set("update", revision || next);
      location.replace(url.href);
    };
  }
}
const limited = () => read("retry", 0) > Date.now();
const limitMessage = () =>
  "Límite de GitHub · Próxima consulta a partir de " +
  new Date(read("retry", 0)).toLocaleTimeString("es");
function checkResponse(res) {
  if (res.ok) return;
  if (
    res.status === 429 ||
    (res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0")
  ) {
    const until = Number(res.headers.get("x-ratelimit-reset")) * 1000;
    save("retry", until > Date.now() ? until + 1500 : Date.now() + 60000);
  }
  throw Error("GitHub " + res.status);
}
async function refreshCore(manual = false) {
  if (!booted) return;
  if (busy) {
    pendingManual ||= manual;
    return;
  }
  busy = true;
  progress43(0);
  const stamp = (lastCheck = Date.now());
  const btn = document.querySelector("[data-do=refresh]");
  btn.classList.add("spin");
  btn.setAttribute("aria-busy", "true");
  syncStatus(false, "Actualizando…");
  let local = false;
  checkVersion(stamp).catch(() => {});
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
    progress43(1);
    local = responses.some((r) => r.headers.has("X-Offline"));
    const [config, catalog] = await Promise.all(responses.map((r) => r.json()));
    if (
      !config.projects ||
      !Array.isArray(config.exclude) ||
      !Array.isArray(catalog)
    )
      throw Error();
    const key = JSON.stringify([config, catalog]);

    const changed = key !== sourceKey;
    cfg = config;
    base = catalog;
    sourceKey = key;
    const cached = read("snapshot", null);
    const fallback =
      cached?.key === key ? cached.rows : base.filter((p) => !p.hidden);
    if (changed && cached?.key !== key && cached?.rows)
      changes43(cached.rows, fallback);
    if (changed) data(fallback);
    progress43(2);
    if (local) throw Error();
    if (limited())
      return syncStatus(false, "Catálogo guardado · " + limitMessage());
    if (
      !manual &&
      cached?.key === key &&
      Date.now() - Math.max(cached.time, read("lastOk", 0)) <
        Math.max(pref.power ? 7200000 : 1800000, pref.interval * 60000)
    ) {
      if (renderedRows !== JSON.stringify(cached.rows)) data(cached.rows);
      return syncStatus(
        true,
        "GitHub · " + new Date(cached.time).toLocaleTimeString("es"),
        Math.max(cached.time, read("lastOk", 0)),
      );
    }
    const rows = [];
    for (let i = 1; ; i++) {
      const res = await fetch(
        "https://api.github.com/users/SandovalJon/repos?per_page=100&page=" + i,
        { cache: "no-store", signal: AbortSignal.timeout(9000) },
      );
      checkResponse(res);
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
    if (JSON.stringify(rows) !== renderedRows) {
      changes43(cached?.rows || base, rows);
      data(rows);
    }
    save("lastOk", Date.now());
    if (
      cached?.key !== sourceKey ||
      JSON.stringify(rows) !== JSON.stringify(cached.rows)
    )
      save("snapshot", { key: sourceKey, rows, time: Date.now() });
    else save("checked42", Date.now());
    save("last", start);
    syncStatus(true, "Actualizado a las " + clock() + " · GitHub");
  } catch {
    problems.push(
      new Date().toLocaleTimeString() +
        " · " +
        (local ? "Sin conexión" : "Consulta incompleta"),
    );
    $("status").textContent = !cfg
      ? "No se pudo cargar la biblioteca. Pulsa Actualizar para reintentar."
      : local || !navigator.onLine
        ? "Sin conexión · Mostrando la copia guardada"
        : "Actualización incompleta · Mostrando los últimos datos disponibles";
    syncStatus(
      false,
      !local && navigator.onLine && limited()
        ? "Catálogo guardado · " + limitMessage()
        : $("status").textContent,
    );
  } finally {
    busy = false;
    progress43(3);
    btn.classList.remove("spin");
    btn.removeAttribute("aria-busy");
    if (!cfg) $("grid").querySelector(".skeleton44")?.remove();
    if (manual && navigator.onLine) repairFiles44().catch(() => {});
    if (manual) notice($("status").textContent);
    if (pendingManual) {
      pendingManual = false;
      refresh(true);
    }
  }
}
function resume() {
  if (
    booted &&
    !locked &&
    !document.hidden &&
    Date.now() - lastVersion44 > 15000
  )
    checkVersion(Date.now()).catch(() => {});
  if (
    pref.interval &&
    !document.hidden &&
    Date.now() - lastCheck > pref.interval * 60000
  )
    refresh();
}
document.addEventListener("visibilitychange", resume);
window.addEventListener("focus", resume);
window.addEventListener("pageshow", (e) => {
  if (e.persisted) refresh();
});
window.addEventListener("online", () => refresh());
document.addEventListener("change", (e) => {
  if (e.target.id === "backup") importPrefs(e.target.files[0]);
});
$("size").oninput = (e) => {
  pref.size = Number(e.target.value);
  $("grid").style.setProperty("--card", pref.size + "px");
};
$("size").onchange = () => savePrefs();
$("mobileCats").onchange = (e) => {
  category = e.target.value;
  render();
};
function syncStatus(ok, text, time) {
  $("status").textContent = text;
  $("sync").textContent = ok
    ? time
      ? new Date(time).toLocaleTimeString("es")
      : clock()
    : busy && text === "Actualizando…"
      ? "…"
      : "Local";
  $("sync").title = text;
  $("sync").classList.toggle("ok", ok);
}
window.addEventListener("storage", (e) => {
  if (guest || locked || !e.newValue) return;
  try {
    if (e.key === "sj3-checked42")
      return syncStatus(true, "Comprobado en otra pestaña");
    if (e.key === prefix43 + "changed") return sync41();
    if (e.key === prefix43 + "prefs" && !db41) {
      Object.assign(pref, validatePrefs(JSON.parse(e.newValue)));
      theme();
      folderId = folder()?.id || pref.folders[0]?.id;
      if (renderedRows) data(JSON.parse(renderedRows));
    } else if (e.key === "sj3-snapshot" && !busy) {
      const s = JSON.parse(e.newValue);
      if (s.key !== sourceKey) {
        refresh();
        return;
      }
      if (JSON.stringify(s.rows) !== renderedRows) data(s.rows);
      syncStatus(true, "Sincronizado con otra pestaña · " + clock());
    }
  } catch {}
});
let pullY = null;
window.addEventListener(
  "touchstart",
  (e) => {
    pullY =
      window.scrollY <= 0 &&
      !document.querySelector("dialog[open]") &&
      e.touches.length === 1
        ? e.touches[0].clientY
        : null;
  },
  { passive: true },
);
window.addEventListener(
  "touchmove",
  (e) => {
    if (pullY === null) return;
    const delta = e.touches[0].clientY - pullY;
    $("pull").style.setProperty("--pull", Math.min(100, delta) + "%");
    $("pull").textContent =
      delta > 90
        ? "Suelta para actualizar"
        : delta > 30
          ? "Desliza para actualizar"
          : "";
  },
  { passive: true },
);
window.addEventListener("touchend", (e) => {
  if (
    pullY !== null &&
    e.changedTouches[0].clientY - pullY > 90 &&
    window.scrollY <= 0
  )
    refresh(true);
  pullY = null;
  $("pull").textContent = "";
});
window.addEventListener("touchcancel", () => {
  pullY = null;
  $("pull").textContent = "";
});

if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .catch(() => notice("Modo sin conexión no disponible"));
document.addEventListener(
  "load",
  (e) => {
    if (e.target.tagName === "IMG") e.target.classList.add("loaded");
  },
  true,
);
