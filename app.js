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
const selfName = "mis-paginas";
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
const savePrefs = () => save("prefs", pref);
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
  button("menu", "bars", "Menú");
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
        pref.edits[p.name]?.title ||
        c.title ||
        b?.title ||
        p.name.replaceAll("-", " ").replace(/^./, (s) => s.toUpperCase());
      return {
        ...p,
        title,
        g,
        locked: !!c.restricted,
        version:
          p.name === selfName
            ? "v4.0"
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
          pref.edits[p.name]?.image ||
          c.cover ||
          (b?.cover ? "covers/" + p.name + ".jpg" : ""),
        bad: b && !(b.status >= 200 && b.status < 400),
        fresh: Date.parse(p.pushed_at) > previous && previous !== start,
      };
    });
  render();
}
function imageUrl(p) {
  const src = new URL(p.image, document.baseURI);
  if (src.origin === location.origin)
    src.searchParams.set("v", [p.pushed_at, coverRevision].join("-"));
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
  const text = norm([p.name, p.title, p.desc, ...p.g].join(" "));
  const words = text.split(/[^a-z0-9]+/);
  return q
    .split(/\s+/)
    .every(
      (token) => text.includes(token) || words.some((w) => near(token, w)),
    );
}
function action(act, ico, label, id = "") {
  return button(act, ico, label, id, false, true);
}
const folder = () => pref.folders.find((f) => f.id === folderId);
function currentItems() {
  return items.filter(
    (p) =>
      !pref.hidden.includes(p.name) &&
      (tab === "Biblioteca" ||
        (tab === "Carpetas" && folder()?.names.includes(p.name)) ||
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
 <div class="preview">${link(p, cover(p) + '<span class="sr">Abrir ' + esc(p.title) + "</span>")}
 <span class="badge">${icon(p.ico)} ${p.g[0]}</span>
 ${button("fav", "star", f ? "Quitar de favoritos" : "Añadir a favoritos", n, f)}
 ${pin ? '<span class="pinned">' + icon("thumbtack") + " Fijado</span>" : ""}</div>
 <div class="info"><h3>${p.locked ? '<span title="Acceso restringido" aria-label="Acceso restringido">' + icon("lock") + "</span> " : ""}${link(p, esc(p.title))}</h3>
 <p>${esc(p.desc)}</p><div class="meta"><span title="${date(p.pushed_at)}">${p.bad ? "⚠ Revisar enlace" : p.fresh ? "● Nuevo cambio" : tab === "Historial" ? "Visto " + date(pref.visits[n].last) : esc(p.version) + " · " + date(p.pushed_at)}</span>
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
      p,
      pref.pins.includes(p.name),
      pref.fav.includes(p.name),
      tab,
      tab === "Historial" && pref.visits[p.name],
      coverRevision,
    ]);
    if (el?.signature !== signature) {
      const tpl = document.createElement("template");
      tpl.innerHTML = card(p);
      const next = tpl.content.firstElementChild;
      next.signature = signature;
      el?.replaceWith(next);
      el = next;
    }
    if (grid.children[i] !== el)
      grid.insertBefore(el, grid.children[i] || null);
  });
}
function render() {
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
  const current = currentItems(),
    q = norm($("search").value.trim());
  const available = Object.entries(cats)
    .map(([k, i]) => [
      k,
      i,
      current.filter((p) => k === "Todos" || p.g.includes(k)).length,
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
  $("folderBar").innerHTML =
    tab === "Carpetas"
      ? pref.folders
          .map((f) =>
            button("folder", "folder", f.title, f.id, folderId === f.id, true),
          )
          .join("") +
        action("newFolder", "plus", "Nueva carpeta") +
        (folder() ? action("editFolder", "pen", "Editar carpeta") : "")
      : "";
  const byTime = (a, b) => b.pushed_at.localeCompare(a.pushed_at),
    byName = (a, b) => a.title.localeCompare(b.title, "es");
  const rank = (p) =>
    pref.order.includes(p.name) ? pref.order.indexOf(p.name) : Infinity;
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
  filtered = current
    .filter(
      (p) => (category === "Todos" || p.g.includes(category)) && matches(p, q),
    )
    .sort((a, b) =>
      tab === "Historial"
        ? pref.visits[b.name].last - pref.visits[a.name].last
        : Number(pref.pins.includes(b.name)) -
            Number(pref.pins.includes(a.name)) || order[pref.sort](a, b),
    );
  $("suggestions").innerHTML = q
    ? filtered
        .slice(0, 5)
        .map((p) => '<option value="' + esc(p.title) + '"></option>')
        .join("")
    : "";
  $("sort").hidden = tab === "Historial";
  $("sort").value = pref.sort;
  $("heading").textContent = tab === "Biblioteca" ? "Mis proyectos" : tab;
  const total = items.filter((p) => !pref.hidden.includes(p.name)).length;
  $("count").textContent =
    filtered.length === total ? total : filtered.length + " de " + total;
  $("grid").className = pref.view + (pref.two ? " two" : "");
  $("grid").style.setProperty("--card", pref.size + "px");
  $("size").value = pref.size;
  $("grid").classList.toggle("manual", pref.sort === "manual");
  paintGrid();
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
    `<div class="choices">${action("detail", "expand", "Vista previa y QR", n)}
 ${n === selfName ? "" : action("full", "maximize", "Pantalla completa", n)}
 ${action("edit", "pen", "Nombre, portada y carpetas", n)}
 ${action("history", "code-compare", "Comparar versiones", n)}
 ${action("fav", "star", pref.fav.includes(n) ? "Quitar de favoritos" : "Añadir a favoritos", n)}
 ${action("pins", "thumbtack", pref.pins.includes(n) ? "Desfijar" : "Fijar", n)}
 ${action("copy", "link", "Copiar enlace", n)}
 ${tab === "Historial" ? "" : (idx > 0 ? action("up", "arrow-up", "Mover antes", n) : "") + (idx < filtered.length - 1 ? action("down", "arrow-down", "Mover después", n) : "")}
 ${action("hide", "eye-slash", "Ocultar en este navegador", n)}</div><p>${p.locked ? "Este proyecto requiere autorización. " : ""}Puedes arrastrar las tarjetas para ordenarlas. Los proyectos fijados permanecen al principio.</p>`,
  );
}
function moveCard(n, target) {
  if (!target || target === n || tab === "Historial") return;
  if (pref.pins.includes(n) !== pref.pins.includes(target))
    return notice("Fija o desfija la tarjeta antes de cambiarla de grupo.");
  const list = filtered.map((p) => p.name),
    a = list.indexOf(n),
    b = list.indexOf(target);
  if (a < 0 || b < 0) return;
  list.splice(a, 1);
  list.splice(b, 0, n);
  const rest = [
    ...new Set([...pref.order, ...items.map((p) => p.name)]),
  ].filter((id) => !list.includes(id));
  pref.order = list.concat(rest);
  pref.sort = "manual";
  savePrefs();
  render();
  notice("Orden manual guardado");
}
let dragging;
$("grid").addEventListener("dragstart", (e) => {
  const card = e.target.closest("article");
  if (!card || tab === "Historial") return e.preventDefault();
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
 <p>Selecciona los proyectos</p><div class="checks">${items
   .filter((p) => !pref.hidden.includes(p.name))
   .map(
     (p) =>
       `<label><input type="checkbox" value="${p.name}" ${f?.names.includes(p.name) ? "checked" : ""}> ${esc(p.title)}</label>`,
   )
   .join("")}</div>
 ${action("saveFolder", "check", "Guardar carpeta")}${f ? action("deleteFolder", "trash", "Eliminar carpeta") : ""}`,
  );
  $("folderName").focus();
  $("folderName").dataset.id = f?.id || "";
}
function edit(p) {
  const n = p.name;
  dialog(
    "Personalizar proyecto",
    `<p>Estos cambios se guardan en este navegador.</p>
 <label>Nombre<input id="customName" maxlength="64" value="${esc(p.title)}"></label>
 <label>Imagen de portada<input type="file" id="upload" accept="image/png,image/jpeg,image/webp"></label>
 <div class="big" id="sample">${cover(p, false)}</div>
 <p>Carpetas</p><div class="checks">${pref.folders.map((f) => `<label><input type="checkbox" value="${f.id}" ${f.names.includes(n) ? "checked" : ""}> ${esc(f.title)}</label>`).join("")}</div>
 <input id="extraFolder" maxlength="36" placeholder="Nueva carpeta (opcional)" aria-label="Nueva carpeta">
 ${action("apply", "check", "Guardar", n)}${action("original", "rotate-left", "Restaurar nombre y portada", n)}`,
  );
  $("upload").onchange = async (e) => {
    const file = e.target.files[0],
      sample = $("sample"),
      submit = document.querySelector("[data-do=apply]");
    if (!file) return;
    submit.disabled = true;
    try {
      if (file.size > 12000000) throw Error();
      const bitmap = await createImageBitmap(file),
        canvas = document.createElement("canvas");
      canvas.width = 720;
      canvas.height = 378;
      const scale = Math.max(720 / bitmap.width, 378 / bitmap.height);
      canvas
        .getContext("2d")
        .drawImage(
          bitmap,
          (720 - bitmap.width * scale) / 2,
          (378 - bitmap.height * scale) / 2,
          bitmap.width * scale,
          bitmap.height * scale,
        );
      bitmap.close();
      const img = new Image();
      img.src = canvas.toDataURL("image/webp", 0.78);
      sample.replaceChildren(img);
      sample.dataset.new = "yes";
    } catch {
      sample.textContent = "Elige una imagen válida de hasta 12 MB.";
      delete sample.dataset.new;
    } finally {
      submit.disabled = false;
    }
  };
}
function createFolder(title, names) {
  return { title, names, id: crypto.randomUUID() };
}
function checked() {
  return [...$("modal").querySelectorAll("input:checked")].map((i) => i.value);
}
function hiddenDialog() {
  dialog(
    "Proyectos ocultos",
    items
      .filter((p) => pref.hidden.includes(p.name))
      .map((p) => action("restore", "eye", "Mostrar " + p.title, p.name))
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
  return out;
}
async function importPrefs(file) {
  if (!file) return;
  try {
    if (file.size > 5500000) throw Error();
    const payload = JSON.parse(await file.text());
    if (payload.format !== "sandoval-4") throw Error();
    const next = validatePrefs(payload.preferences);
    if (
      !confirm(
        "¿Reemplazar tus preferencias, carpetas, portadas e historial locales por los del archivo?",
      )
    )
      return;
    Object.assign(pref, next);
    updateUI();
  } catch {
    alert("El archivo no es una copia válida de Mis páginas 4.0.");
  }
}
function exportPrefs() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ format: "sandoval-4", preferences: pref })], {
      type: "application/json",
    }),
  );
  a.download = "Mis-paginas-preferencias.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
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
}
$("stage").onclose = () => {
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
  pref.visits[n] = {
    count: (pref.visits[n]?.count || 0) + 1,
    last: Date.now(),
  };
  savePrefs();
  if (tab === "Historial" || pref.sort === "hits") setTimeout(render, 100);
}

function dialog(title, body) {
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
  dialog(
    "Personalizar",
    `<p>Tema</p><div class="row">${["dark", "light", "auto"].map((k, i) => button("theme", ["moon", "sun", "desktop"][i], ["Oscuro", "Claro", "Sistema"][i], k, pref.theme === k, true)).join("")}</div><p>Color de acento</p><input aria-label="Color de acento" type="color" id="color" value="${pref.color}"> ${button("default", "rotate-left", "Restablecer color", "", false, true)}<p>Los favoritos, el historial y las estadísticas se guardan en este navegador.</p>${button("clear", "trash", "Borrar historial y estadísticas", "", false, true)}${button("install", "download", "Instalar app", "", false, true)}<div class="choices">${action("two", "table-cells", pref.two ? "Usar una columna en móvil" : "Usar dos columnas en móvil")}${action("hidden", "eye-slash", "Ocultos (" + pref.hidden.length + ")")}${action("export", "file-export", "Exportar preferencias")}${action("import", "file-import", "Importar preferencias")}${action("cache", "rotate", "Renovar caché sin perder preferencias")}</div><input id="backup" type="file" accept=".json" hidden><p>La copia incluye imágenes e historial. Guárdala en un lugar privado.</p><p>Mis páginas · v4.0</p>`,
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
    recordVisit(n);
    return;
  }
  const b = e.target.closest("button");
  if (!b) return;
  const { do: act, id } = b.dataset;
  switch (act) {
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
      pref.edits[id] = {
        title,
        image: $("sample").dataset.new
          ? $("sample").querySelector("img").src
          : pref.edits[id]?.image || "",
      };
      const selected = checked();
      for (const f of pref.folders) {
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
      pref.hidden.push(id);
      updateUI();
      notice("Oculto. Puedes recuperarlo en Ajustes.");
      return;
    case "hidden":
      return hiddenDialog();
    case "restore":
      pref.hidden = pref.hidden.filter((n) => n !== id);
      updateUI();
      return;
    case "folder":
      folderId = id;
      category = "Todos";
      break;
    case "newFolder":
      return folderDialog();
    case "editFolder":
      return folderDialog(folder());
    case "saveFolder": {
      const title = $("folderName").value.trim();
      if (!title) return $("folderName").focus();
      if ($("folderName").dataset.id)
        Object.assign(folder(), { title, names: checked() });
      else {
        const f = createFolder(title, checked());
        pref.folders.push(f);
        folderId = f.id;
      }
      category = "Todos";
      return updateUI();
    }
    case "deleteFolder":
      if (confirm("¿Eliminar esta carpeta? Los proyectos se conservan.")) {
        pref.folders = pref.folders.filter((f) => f.id !== folderId);
        updateUI();
      }
      return;
    case "export":
      return exportPrefs();
    case "import":
      $("backup").value = "";
      return $("backup").click();
    case "cache":
      return clearCache();
    case "two":
      pref.two = !pref.two;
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
    case "tab":
      tab = id || "Biblioteca";
      window.scrollTo(0, 0);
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
  if (["pins", "fav", "view", "clear"].includes(act)) savePrefs();
  if (["fav", "pins"].includes(act)) $("modal").close();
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
  syncStatus(false, "Actualizando…");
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

    const changed = key !== sourceKey;
    cfg = config;
    base = catalog;
    sourceKey = key;
    const cached = read("snapshot", null);
    const fallback =
      cached?.key === key ? cached.rows : base.filter((p) => !p.hidden);
    if (changed) data(fallback);
    if (local) throw Error();
    if (limited())
      return syncStatus(false, "Catálogo guardado · " + limitMessage());
    if (!manual && cached?.key === key && Date.now() - cached.time < 120000) {
      if (renderedRows !== JSON.stringify(cached.rows)) data(cached.rows);
      return syncStatus(
        true,
        "GitHub · " + new Date(cached.time).toLocaleTimeString("es"),
        cached.time,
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
    if (JSON.stringify(rows) !== renderedRows) data(rows);
    save("snapshot", { key: sourceKey, rows, time: Date.now() });
    save("last", start);
    syncStatus(true, "Actualizado a las " + clock() + " · GitHub");
  } catch {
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
document.addEventListener("change", (e) => {
  if (e.target.id === "backup") importPrefs(e.target.files[0]);
});
$("size").oninput = (e) => {
  pref.size = Number(e.target.value);
  $("grid").style.setProperty("--card", pref.size + "px");
  savePrefs();
};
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
  if (!e.newValue) return;
  try {
    if (e.key === "sj3-prefs") {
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
refresh();

document.addEventListener(
  "load",
  (e) => {
    if (e.target.tagName === "IMG") e.target.classList.add("loaded");
  },
  true,
);
