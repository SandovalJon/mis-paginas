"use strict";
const shortcutDefaults = {
  search: "Ctrl+K",
  undo: "Ctrl+Z",
  refresh: "Alt+R",
  favorites: "Alt+F",
  open: "Enter",
  next: "ArrowDown",
  prev: "ArrowUp",
  close: "Escape",
};
const shortcutLabels = {
  search: "Paleta de comandos",
  undo: "Deshacer",
  refresh: "Actualizar",
  favorites: "Favoritos",
  open: "Abrir resultado",
  next: "Siguiente",
  prev: "Anterior",
  close: "Cerrar",
};
const icons41 = [
  "folder",
  "heart",
  "music",
  "gamepad",
  "cube",
  "star",
  "book",
  "code",
  "bolt",
  "flask",
];
const palette = {
  Juegos: "#f277a7",
  "3D": "#70baff",
  Herramientas: "#c3a6ff",
  Audio: "#56daba",
  Experimentos: "#ffba6a",
  Historias: "#f7aeed",
};
const extras = {
  annotations: {},
  colors: {},
  keys: {},
  seen: {},
  prefetch: true,
  noPrivate: true,
  discreet: false,
  hideDate: false,
  hideVersion: false,
  hideDescription: false,
  wall: "aurora",
  background: "",
  queries: [],
};
const groups41 = {
  display: [
    "mobileView",
    "radius44",
    "scheme44",
    "rail44",
    "smart44",
    "swipe44",
    "hold44",
    "pinch44",
    "collapse44",
    "brand",
    "logo",
    "font",
    "scale",
    "edge",
    "power",
    "welcome",
    "depth",
    "motion",
    "autoColor",
    "trim",
    "hints",
    "oneHand",
    "floating",
    "columns",
    "design",
    "glass",
    "shadow",
    "effects",
    "interval",
    "vibrate",
    "freeze",
    "resume",
    "nav",
    "theme",
    "color",
    "view",
    "sort",
    "size",
    "two",
    "colors",
    "keys",
    "wall",
    "background",
    "discreet",
    "noPrivate",
    "prefetch",
    "hideDate",
    "hideVersion",
    "hideDescription",
  ],
  org: [
    "saved44",
    "spaces",
    "external",
    "hiddenAt",
    "order",
    "pins",
    "fav",
    "folders",
    "hidden",
  ],
  images: ["edits", "accentMap"],
  notes: ["annotations", "labels43"],
  activity: ["stats42", "visits", "queries", "seen"],
};
const groupNames = {
  display: "Apariencia, fondo y atajos",
  org: "Favoritos, orden y carpetas",
  images: "Nombres y portadas",
  notes: "Notas y etiquetas",
  activity: "Visitas, búsquedas y novedades",
};
const validHex = (x) => /^#[a-f0-9]{6}$/i.test(x);
const imageData = (x) =>
  typeof x === "string" &&
  /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(x);
function extraPrefs(x, out, key, names) {
  Object.assign(out, structuredClone(extras));
  for (const k of [
    "prefetch",
    "noPrivate",
    "discreet",
    "hideDate",
    "hideDescription",
    "hideVersion",
  ])
    if (typeof x[k] === "boolean") out[k] = x[k];
  if (["aurora", "plain", "ocean", "sunset", "custom"].includes(x.wall))
    out.wall = x.wall;
  if (imageData(x.background)) out.background = x.background;
  for (const k in palette)
    if (validHex(x.colors?.[k])) out.colors[k] = x.colors[k];
  for (const k in shortcutDefaults)
    if (typeof x.keys?.[k] === "string" && x.keys[k].length < 45)
      out.keys[k] = x.keys[k];
  for (const [n, v] of Object.entries(x.annotations || {}))
    if (key(n))
      out.annotations[n] = {
        note: String(v.note || "").slice(0, 3000),
        tags: v.tags.map((t) => String(t).slice(0, 36)).slice(0, 24),
      };
  for (const [n, v] of Object.entries(x.seen || {}))
    if (key(n) && typeof v === "string") out.seen[n] = v;
  out.queries = (x.queries || [])
    .slice(0, 12)
    .map((t) => String(t).slice(0, 100));
  out.folders.forEach((f, i) => {
    const orig = x.folders[i];
    f.icon = icons41.includes(orig.icon) ? orig.icon : "folder";
    f.color = validHex(orig.color) ? orig.color : "#ad95ff";
    f.order = names(orig.order || []);
    f.manual = !!orig.manual;
  });
  return validate42(x, out, key, names);
}
let db41,
  committed,
  undoStack = [],
  selected = new Set(),
  selecting = false,
  filter41 = {},
  cursor41 = -1,
  backupList = [],
  booted = false,
  restorePosition = true;
const clone = structuredClone.bind(window);
async function readState() {
  if (vaultKey) return plain43(await get43(db41, "current"));
  await loadAssets();
  return new Promise((resolve, reject) => {
    const req = db41
      .transaction("library")
      .objectStore("library")
      .get("current");
    req.onsuccess = () => {
      if (req.result?.iv) {
        location.reload();
        return;
      }
      resolve(expand42(req.result));
    };
    req.onerror = () => reject(req.error);
  });
}
function persist41(next, old) {
  if (vaultBusy) return false;
  if (vaultKey) return secureSave(next, old, committed);
  return persist42(next, old);
}
function save41(remember = true) {
  if (booted && remember && !guest) log44();
  const next = clone(pref);
  if (!booted) return false;
  if (remember && committed) {
    redoStack.length = 0;
    undoStack.push({ before: committed, after: next });
    if (undoStack.length > 12) undoStack.shift();
  }
  const result = persist41(next, remember ? committed : null);
  if (result) committed = next;
  updateHistoryButtons();
  return result;
}
function redraw41() {
  folderId = folder()?.id || pref.folders[0]?.id;
  theme();
  if (renderedRows) data(JSON.parse(renderedRows));
  else render();
}
function undo41() {
  stepHistory(false);
}
async function boot41() {
  Object.assign(
    pref,
    clone(extras),
    clone(defaults42),
    clone(workspaceDefaults),
  );
  if (!read("start41", null)) save("start41", new Date(previous).toISOString());
  try {
    db41 = await new Promise((resolve, reject) => {
      const r = indexedDB.open(database43, 1);
      r.onupgradeneeded = () => r.result.createObjectStore("library");
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    const existing = await readState();
    if (existing) Object.assign(pref, validatePrefs(existing));
    else {
      const old = read("prefs", null);
      if (old) Object.assign(pref, validatePrefs({ ...pref, ...old }));
      persist41(clone(pref), old ? clone(pref) : null);
    }
  } catch {
    if (vaultKey || vaultMeta)
      return alert("No se pudo leer el perfil cifrado.");
    db41 = null;
    try {
      const old = read("prefs", null);
      if (old) Object.assign(pref, validatePrefs({ ...pref, ...old }));
    } catch {}
    notice("Almacenamiento limitado. Se usará la memoria local del navegador.");
  }
  committed = clone(pref);
  booted = true;
  folderId = pref.folders[0]?.id;
  theme();
  $("undo41").disabled = true;
  remember42();
  historyReady = true;
  reschedule42();
  await refresh();
  start44();
}
async function sync41() {
  if (guest || locked || !db41 || !booted) return;
  const state = await readState();
  if (!state) return;
  Object.assign(pref, validatePrefs(state));
  committed = clone(pref);
  reschedule42();
  $("undo41").disabled = true;
  redraw41();
}
const visible41 = (p) =>
  (globalMode || !space43() || space43().names.includes(p.name)) &&
  !concealed44(p.name) &&
  !pref.hidden.includes(p.name) &&
  !(pref.discreet && p.locked);
const private41 = (n) =>
  pref.discreet && items.some((p) => p.name === n && p.locked);
const notes41 = (n) => pref.annotations[n] || { tags: [], note: "" };
const tags41 = (v) =>
  [
    ...new Set(
      v
        .split(",")
        .map((t) => t.trim().slice(0, 36))
        .filter(Boolean),
    ),
  ].slice(0, 24);
const activeFolder = () =>
  !closed43(folderId) && !globalMode && tab === "Carpetas" ? folder() : null;
const ordering = () =>
  activeFolder()?.sort || (activeFolder()?.manual ? "manual" : pref.sort);
function sort41(names) {
  const f = activeFolder();
  const prior = f ? f.order || [] : pref.order;
  const all = [...new Set([...prior, ...items.map((p) => p.name)])];
  const group = new Set(names);
  let i = 0;
  const result = all.map((n) => (group.has(n) ? names[i++] : n));
  if (f) {
    f.manual = true;
    f.sort = "manual";
    f.order = result;
  } else {
    pref.order = result;
    pref.sort = "manual";
  }
}
function markSeen(names) {
  items
    .filter((p) => names.includes(p.name))
    .forEach((p) => (pref.seen[p.name] = p.pushed_at));
  updateUI();
  notice("Novedades marcadas como vistas");
}
function searchFilter(p) {
  const f = filter41;
  return (
    (!f.stage || String(pref.labels43[p.name]?.state || 0) === f.stage) &&
    (!f.rating || (pref.labels43[p.name]?.rating || 0) >= Number(f.rating)) &&
    (!f.star || pref.fav.includes(p.name)) &&
    (!f.pin || pref.pins.includes(p.name)) &&
    (!f.tag || notes41(p.name).tags.some((t) => norm(t) === norm(f.tag))) &&
    (!f.type ||
      (f.type === "private"
        ? p.locked
        : f.type === "public"
          ? !p.locked
          : f.type === "bad"
            ? p.bad
            : p.fresh)) &&
    (!f.days ||
      Date.now() - Date.parse(p.pushed_at) <= Number(f.days) * 86400000)
  );
}
function checkbox(k, label, on) {
  return (
    '<label class="tick"><input id="' +
    k +
    '" type="checkbox" ' +
    (on ? "checked" : "") +
    ">" +
    esc(label) +
    "</label>"
  );
}
const opts = (pairs, v) =>
  pairs
    .map(
      ([key, label]) =>
        '<option value="' +
        esc(key) +
        '" ' +
        (key === v ? "selected" : "") +
        ">" +
        esc(label) +
        "</option>",
    )
    .join("");
function rememberQuery() {
  const q = $("search").value.trim().slice(0, 100);
  if (!guest && q && !pref.discreet && pref.queries[0] !== q) {
    pref.queries = [q, ...pref.queries.filter((v) => v !== q)].slice(0, 12);
    save41(false);
  }
}
function filters41() {
  const tags = [
    ...new Set(items.filter(visible41).flatMap((p) => notes41(p.name).tags)),
  ];
  const f = filter41;
  dialog(
    "Buscar y filtrar",
    `<label>Palabras clave<input id="words41" value="${esc($("search").value)}" placeholder="Título, nota o etiqueta"></label>
 <label>Etiqueta<select id="tag41">${opts([["", "Todas"], ...tags.map((t) => [t, t])], f.tag)}</select></label>
 ${advanced44(f)}<label>Visibilidad<select id="type41">${opts(
   [
     ["", "Todos"],
     ["public", "Públicos"],
     ["private", "Privados"],
     ["bad", "Enlaces por revisar"],
     ["new", "Novedades"],
   ],
   f.type,
 )}</select></label>
 <label>Actualizados<select id="days41">${opts(
   [
     ["", "Cualquier fecha"],
     ["7", "Últimos 7 días"],
     ["30", "Últimos 30 días"],
     ["90", "Últimos 90 días"],
   ],
   f.days,
 )}</select></label>
 ${checkbox("star41", "Solo favoritos", f.star)}${checkbox("pin41", "Solo fijados", f.pin)}
 ${action("saveQuery44", "bookmark", "Guardar colección")}${action("applyFilters", "check", "Aplicar")}${action("clearFilters", "rotate-left", "Limpiar filtros")}
 ${!pref.discreet && pref.queries.length ? "<h3>Búsquedas recientes</h3>" + pref.queries.map((q, i) => action("query41", "clock", q, i)).join("") + action("clearQueries", "trash", "Borrar búsquedas") : ""}`,
  );
}
function metadata41(p) {
  const info = notes41(p.name);
  return (
    (info.tags.length
      ? '<div class="tags41">' +
        info.tags.map((t) => "<span>" + esc(t) + "</span>").join("") +
        "</div>"
      : "") +
    (info.note
      ? '<div class="note41">' +
        icon("note-sticky") +
        " " +
        esc(info.note) +
        "</div>"
      : "")
  );
}
function badges41(p) {
  return (
    '<div class="flags">' +
    (p.fresh
      ? '<span class="new41">' +
        (p.newProject ? "Nuevo" : "Actualizado") +
        "</span>"
      : "") +
    (p.locked ? "<span>" + icon("lock") + " Privado</span>" : "") +
    "</div>"
  );
}
function date41(p) {
  if (p.bad) return "⚠ Revisar enlace";
  if (tab === "Historial" && !globalMode)
    return pref.hideDate ? "" : "Visto " + date(pref.visits[p.name].last);
  return [
    !pref.hideVersion && p.version.startsWith("v") ? esc(p.version) : "",
    pref.hideDate ? "" : date(p.pushed_at),
  ]
    .filter(Boolean)
    .join(" · ");
}
function decorate41() {
  document.body.dataset.wall = pref.wall;
  document.body.style.setProperty(
    "--wall",
    pref.wall === "custom" && imageData(pref.background)
      ? 'url("' + pref.background + '")'
      : "none",
  );
  document.body.classList.toggle("short41", pref.hideDescription);
  document.body.classList.toggle("selecting", selecting);
  for (const el of document.querySelectorAll(
    "article[data-cat],#categories button",
  )) {
    const k = el.dataset.cat || el.dataset.id;
    if (k in palette)
      el.style.setProperty("--tone", pref.colors[k] || palette[k]);
  }
  for (const f of pref.folders) {
    const btn = $("folderBar").querySelector(
      '[data-id="' + CSS.escape(f.id) + '"]',
    );
    if (btn) btn.style.setProperty("--folder", f.color || "#ad95ff");
  }
  for (const el of $("grid").querySelectorAll("article")) {
    el.classList.toggle("selected41", selected.has(el.dataset.name));
    if (selecting) {
      el.setAttribute("aria-selected", String(selected.has(el.dataset.name)));
      el.tabIndex = 0;
    } else {
      el.removeAttribute("aria-selected");
      el.removeAttribute("tabindex");
    }
  }
  const has = Object.values(filter41).some(Boolean);
  $("filter41").classList.toggle("on", has);
  $("select41").classList.toggle("on", selecting);
  const fresh = items.filter((p) => visible41(p) && p.fresh).length;
  if (fresh)
    $("tabs")
      .querySelector("[data-id=Novedades]")
      .setAttribute("data-count", fresh);
  $("batch41").innerHTML =
    (has ? action("clearFilters", "xmark", "Quitar filtros") : "") +
    (pref.discreet && !guest
      ? action("discreet", "eye-slash", "Modo discreto")
      : "") +
    (tab === "Novedades" && filtered.length
      ? action("seen41", "check-double", "Marcar visibles como vistas")
      : "") +
    (selecting
      ? "<b>" +
        selected.size +
        " seleccionados</b>" +
        action("chooseAll", "check-double", "Seleccionar visibles") +
        (selected.size ? action("batchMenu", "layer-group", "Acciones") : "") +
        action("stopSelect", "xmark", "Salir")
      : "");
  extraRender42();
  if (restorePosition && items.length) {
    restorePosition = false;
    try {
      const y = Number(sessionStorage.getItem("sj-scroll-" + tab));
      if (y) requestAnimationFrame(() => scrollTo(0, y));
    } catch {}
  }
}
function batchMenu() {
  dialog(
    "Selección · " + selected.size,
    `<div class="choices">${action("openMany", "arrow-up-right-from-square", "Abrir selección")}${action("mass", "star", "Añadir a favoritos", "fav")}${action("mass", "minus", "Quitar de favoritos", "unfav")}${action("mass", "thumbtack", "Fijar", "pins")}${action("mass", "thumbtack", "Desfijar", "unpins")}${action("mass", "eye-slash", "Ocultar", "hide")}${action("mass", "check", "Marcar como vistos", "seen")}</div>
 <label>Carpeta<select id="batchFolder">${opts([["", "Nueva carpeta"], ...pref.folders.filter((f) => !closed43(f.id) && !f.rule).map((f) => [f.id, path42(f)])], "")}</select></label><input id="batchName" placeholder="Nombre si es nueva" maxlength="36">${action("mass", "folder-plus", "Añadir a carpeta", "folder")}
 <input id="batchTag" maxlength="150" placeholder="Etiquetas separadas por comas">${action("mass", "tags", "Añadir etiquetas", "tag")}`,
  );
}
function mass(op) {
  const names = [...selected],
    add = (arr) => [...new Set([...arr, ...names])],
    remove = (arr) => arr.filter((n) => !selected.has(n));
  if (op === "fav" || op === "pins") pref[op] = add(pref[op]);
  if (op === "unfav" || op === "unpins")
    pref[op.slice(2)] = remove(pref[op.slice(2)]);
  if (op === "hide") {
    for (const n of names) pref.hiddenAt[n] = Date.now();
    pref.hidden = add(pref.hidden);
  }
  if (op === "folder") {
    const f = pref.folders.find((f) => f.id === $("batchFolder").value);
    if (f) f.names = add(f.names);
    else if ($("batchName").value.trim())
      pref.folders.push(createFolder($("batchName").value.trim(), names));
    else return $("batchName").focus();
  }
  if (op === "tag") {
    const tags = tags41($("batchTag").value);
    if (!tags.length) return $("batchTag").focus();
    for (const n of names)
      pref.annotations[n] = {
        ...notes41(n),
        tags: [...new Set([...notes41(n).tags, ...tags])].slice(0, 24),
      };
  }
  selected.clear();
  selecting = false;
  if (op === "seen") return markSeen(names);
  updateUI();
  notice("Cambios aplicados a " + names.length + " proyectos");
}

function look() {
  dialog(
    "Apariencia",
    `<label>Fondo<select id="wall41">${opts(
      [
        ["aurora", "Aurora violeta"],
        ["ocean", "Océano"],
        ["sunset", "Atardecer"],
        ["plain", "Liso"],
        ["custom", "Imagen personal"],
      ],
      pref.wall,
    )}</select></label>
 <label>Subir imagen de fondo<input type="file" id="bgFile" accept="image/jpeg,image/png,image/webp"></label>
 ${checkbox("removeBg", "Eliminar imagen guardada", false)}
 <h3>Tarjetas</h3>${checkbox("hideDate", "Ocultar fechas", pref.hideDate)}${checkbox("hideVersion", "Ocultar versiones", pref.hideVersion)}${checkbox("hideDescription", "Ocultar descripciones", pref.hideDescription)}
 <h3>Colores de categorías</h3><div class="checks">${Object.keys(palette)
   .map(
     (k) =>
       '<label><input type="color" data-tone="' +
       k +
       '" value="' +
       (pref.colors[k] || palette[k]) +
       '">' +
       k +
       "</label>",
   )
   .join("")}</div>
 ${action("applyLook", "check", "Aplicar apariencia")}${action("resetLook", "rotate-left", "Restaurar colores")}`,
  );
  $("bgFile").onchange = () => {
    $("wall41").value = "custom";
    $("removeBg").checked = false;
  };
}
async function applyLook(b) {
  const file = $("bgFile").files[0];
  let bg = $("removeBg").checked ? "" : pref.background;
  if (file) {
    b.disabled = true;
    try {
      if (file.size > 16000000) throw Error();
      const image = await createImageBitmap(file),
        scale = Math.min(1, 1800 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = image.width * scale;
      canvas.height = image.height * scale;
      canvas
        .getContext("2d")
        .drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close();
      bg = canvas.toDataURL("image/webp", 0.8);
    } catch {
      return alert("Selecciona una imagen válida de hasta 16 MB.");
    } finally {
      b.disabled = false;
    }
  }
  if (!b.isConnected) return;
  if (!bg && $("wall41").value === "custom" && !$("removeBg").checked)
    return alert("Selecciona primero una imagen.");
  pref.wall =
    !bg && $("wall41").value === "custom" ? "plain" : $("wall41").value;
  pref.background = bg;
  for (const el of document.querySelectorAll("[data-tone]"))
    pref.colors[el.dataset.tone] = el.value;
  for (const k of ["hideDate", "hideVersion", "hideDescription"])
    pref[k] = $(k).checked;
  updateUI();
}
function exportOptions() {
  dialog(
    "Exportación selectiva",
    "<p>Incluye solo los datos que elijas. Las notas y el historial pueden contener información personal.</p>" +
      Object.keys(groups41)
        .map((k) => checkbox("include" + k, groupNames[k], true))
        .join("") +
      secretField(
        "pass42",
        "Contraseña opcional para cifrar (mínimo 10 caracteres)",
      ) +
      secretField("passAgain42", "Repetir contraseña") +
      tip(
        "Guárdala por separado. Sin ella no se puede abrir una copia cifrada.",
      ) +
      action("download41", "download", "Descargar copia"),
  );
}
async function download41() {
  const parts = Object.keys(groups41).filter((k) => $("include" + k).checked);
  if (!parts.length) return alert("Selecciona al menos una sección.");
  const preferences = Object.fromEntries(
    parts.flatMap((k) => groups41[k]).map((k) => [k, pref[k]]),
  );
  const pass = $("pass42").value;
  if (pass !== $("passAgain42").value || (pass && pass.length < 10))
    return alert(
      "Las contraseñas deben coincidir y tener al menos 10 caracteres.",
    );
  const payload = { format: "sandoval-4.4", parts, preferences };
  payload.digest = await digest43(payload);
  const blob = pass ? await backupCrypt(payload, pass) : payload;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(blob)], { type: "application/json" }),
  );
  a.download = "Mis-paginas-4.4" + (pass ? "-cifrada" : "") + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function storage41() {
  dialog("Espacio y copias", '<p id="usage41">Calculando…</p>');
  const marker = $("usage41");
  const rows = items.filter(
    (p) =>
      p.image &&
      !private41(p.name) &&
      !(p.locked && pref.hideCovers) &&
      !p.image.startsWith("data:image/svg"),
  );
  let saved = [],
    cacheSize = 0;
  if (db41) {
    const tx = db41.transaction("library"),
      store = tx.objectStore("library");
    const keys = store.getAllKeys(),
      values = store.getAll();
    await new Promise((r) => {
      tx.oncomplete = r;
      tx.onabort = r;
    });
    saved = keys.result
      .map((k, i) => [k, values.result[i]])
      .filter(([k]) => k.startsWith("backup-"))
      .reverse();
  }
  const bytes = (x) => new Blob([JSON.stringify(x)]).size;
  const pretty = (n) =>
    n < 1024 * 1024
      ? Math.ceil(n / 1024) + " KB"
      : (n / 1048576).toFixed(1) + " MB";
  try {
    for (const key of (await caches.keys()).filter((k) =>
      k.startsWith("mis-paginas-"),
    )) {
      const cache = await caches.open(key);
      for (const response of await cache.matchAll())
        cacheSize += (await response.blob()).size;
    }
  } catch {}
  if (!marker.isConnected) return;
  const backupBytes = bytes(saved);
  if (vaultKey)
    saved = await Promise.all(
      saved.map(async ([k, v]) => [k, await plain43(v)]),
    );
  backupList = saved.map(([k, v]) => [k, expand42(v)]);
  const other = Object.keys(localStorage)
    .filter((k) => k.startsWith(prefix43))
    .reduce((v, k) => v + bytes(localStorage.getItem(k)), 0);
  dialog(
    "Espacio y copias",
    `<p>Uso aproximado de la biblioteca en este navegador</p>
 <h3>${pretty(bytes(pref) + bytes(saved) + other + cacheSize)}</h3>
 <p>Preferencias e imágenes · ${pretty(bytes(pref))}<br>Copias · ${pretty(backupBytes)}<br>Caché y datos temporales · ${pretty(other + cacheSize)}</p>
 ${action("cache", "rotate", "Renovar caché")} ${action("backupNow", "floppy-disk", "Crear copia local")}
 <h3>Restaurar preferencias</h3><p>Se conservan hasta seis copias locales anteriores, incluidas notas, imágenes e historial.</p>
 ${saved.map(([k], i) => "<div>" + action("compareBackup44", "scale-balanced", "Comparar", i) + action("recover", "clock-rotate-left", new Date(Number(k.split("-")[1])).toLocaleString("es"), i) + action("part42", "puzzle-piece", "Por elemento", i) + "</div>").join("") || "Aún no hay copias."}
 ${saved.length ? action("deleteBackups", "trash", "Eliminar copias locales") : ""}
 <h3>Portadas</h3>${rows.map((p) => '<div class="asset41"><span>' + esc(p.title) + (pref.edits[p.name]?.image ? " · " + pretty(bytes(pref.edits[p.name].image)) : "") + "</span>" + button("edit", "pen", "Editar portada", p.name) + (pref.edits[p.name]?.image ? button("dropCover", "trash", "Restaurar portada", p.name) : button("reloadCover", "rotate", "Recargar portada", p.name)) + "</div>").join("")}`,
  );
}
function duplicates() {
  const seen = new Map();
  for (const p of items.filter(visible41)) {
    const k = norm(p.title).replace(/[^a-z0-9]/g, "");
    if (!k) continue;
    if (!seen.has(k)) seen.set(k, []);
    seen.get(k).push(p);
  }
  const groups = [...seen.values()].filter((a) => a.length > 1);
  dialog(
    "Posibles duplicados",
    "<p>Comparación por nombre, sin distinguir tildes, mayúsculas ni signos. No se elimina nada.</p>" +
      (groups
        .map(
          (arr) =>
            "<h3>" +
            esc(arr[0].title) +
            "</h3>" +
            arr.map((p) => action("edit", "pen", p.name, p.name)).join(""),
        )
        .join("") || "<p>No hay nombres repetidos.</p>"),
  );
}
function charts41(mode = "project") {
  const list = items.filter(visible41);
  const pairs =
    mode === "project"
      ? list.map((p) => [p.title, hits(p), p.name])
      : Object.keys(palette).map((k) => [
          k,
          list.filter((p) => p.g.includes(k)).reduce((a, p) => a + hits(p), 0),
          k,
        ]);
  const values = pairs.filter((p) => p[1]).sort((a, b) => b[1] - a[1]);
  return (
    '<div class="row">' +
    button(
      "chart",
      "chart-bar",
      "Por proyecto",
      "project",
      mode === "project",
      true,
    ) +
    button(
      "chart",
      "chart-pie",
      "Por categoría",
      "group",
      mode === "group",
      true,
    ) +
    "</div>" +
    (values
      .map(
        ([label, n, id]) =>
          '<button class="bar41" data-do="chartItem" data-id="' +
          esc(id) +
          '" data-kind="' +
          mode +
          '" style="--amount:' +
          (100 * n) / values[0][1] +
          '%"><span>' +
          esc(label) +
          "</span><strong>" +
          n +
          "</strong></button>",
      )
      .join("") ||
      "<p>Abre un proyecto para registrar tu primera visita.</p>") +
    (mode === "group"
      ? "<p>Un proyecto puede pertenecer a varias categorías.</p>"
      : "")
  );
}
function log41() {
  dialog(
    "Historial de versiones",
    '<h3>4.4 · Biblioteca inteligente</h3><p>Control + K, colecciones dinámicas, temas, privacidad por proyecto, diagnóstico y transferencia cifrada.</p><h3>4.3 · Biblioteca personal</h3><p>Perfiles, espacios, enlaces, estados, personalización y cifrado local opcional.</p><h3>4.2 · Espacio de trabajo</h3><p>Carpetas inteligentes, edición de portadas, comparación, copias cifradas y sesiones.</p><h3>4.1 · Organización y privacidad</h3><p>Orden independiente por carpeta, selección múltiple, notas, etiquetas, gestos y copias locales.</p><h3>4.0 · Biblioteca personal</h3><p>Carpetas, edición de tarjetas y comparación de versiones.</p><h3>3.3 · Actualización</h3><p>Actualización al recuperar la conexión y al volver a la pestaña.</p><h3>3.0 · Biblioteca visual</h3><p>Portadas, favoritos, filtros y modo sin conexión.</p><a target="_blank" rel="noopener" href="https://github.com/SandovalJon/mis-paginas/commits/master">Cambios en GitHub ↗</a>',
  );
}
function keyName(e) {
  const main = e.key.length === 1 ? e.key.toUpperCase() : e.key;
  return [
    e.ctrlKey ? "Ctrl" : "",
    e.altKey ? "Alt" : "",
    e.shiftKey ? "Shift" : "",
    e.metaKey ? "Meta" : "",
    main,
  ]
    .filter(Boolean)
    .join("+");
}
function shortcuts() {
  dialog(
    "Atajos de teclado",
    "<p>Selecciona un campo y pulsa la combinación deseada. Algunos atajos están reservados por el navegador.</p>" +
      Object.entries(shortcutLabels)
        .map(
          ([k, v]) =>
            '<label class="hotkey">' +
            v +
            '<input readonly data-key="' +
            k +
            '" value="' +
            esc(pref.keys[k] || shortcutDefaults[k]) +
            '"></label>',
        )
        .join("") +
      action("saveKeys", "check", "Guardar atajos") +
      action("defaultKeys", "rotate-left", "Restablecer"),
  );
}
function press41(e) {
  if (!booted) return;
  if (e.target.dataset?.key) {
    if (["Control", "Alt", "Shift", "Meta", "Tab"].includes(e.key)) return;
    e.preventDefault();
    e.target.value = keyName(e);
    return;
  }
  const key = keyName(e),
    command = Object.keys(shortcutDefaults).find(
      (k) => (pref.keys[k] || shortcutDefaults[k]) === key,
    );
  if (e.isComposing) return;
  if (command === "close") {
    if (document.querySelector("dialog[open]")) {
      e.preventDefault();
      document.querySelector("dialog[open]").close();
      return;
    }
    if (selecting) {
      selected.clear();
      selecting = false;
    } else {
      $("search").value = "";
      filter41 = {};
      $("search").blur();
    }
    cursor41 = -1;
    render();
    return;
  }
  if (document.querySelector("dialog[open]")) return;
  const input = e.target.matches("input,textarea,select,[contenteditable]");
  if (command === "search" && !guest) {
    e.preventDefault();
    return commands44();
  }
  if (command === "search" || (!input && e.key === "/")) {
    e.preventDefault();
    $("search").focus();
    $("search").select();
    return;
  }
  if (input && e.target !== $("search")) return;
  if (input && command === "undo") return;
  if (command === "undo") {
    e.preventDefault();
    undo41();
  }
  if (command === "refresh") {
    e.preventDefault();
    refresh(true);
  }
  if (command === "favorites") {
    e.preventDefault();
    document.querySelector("[data-do=tab][data-id=Favoritos]").click();
  }
  if (
    selecting &&
    e.target.matches("article") &&
    ["Enter", " "].includes(e.key)
  ) {
    e.preventDefault();
    toggleSelect(e.target.dataset.name);
    return;
  }
  if (e.target.closest("a,button") || !filtered.length) return;
  if (command === "prev" || command === "next") {
    e.preventDefault();
    cursor41 =
      cursor41 === -1
        ? command === "next"
          ? 0
          : filtered.length - 1
        : (cursor41 + (command === "next" ? 1 : -1) + filtered.length) %
          filtered.length;
    document
      .querySelectorAll(".cursor41")
      .forEach((el) => el.classList.remove("cursor41"));
    const el = $("grid").children[cursor41];
    el.classList.add("cursor41");
    el.scrollIntoView({ block: "nearest" });
  }
  if (command === "open" && (input || cursor41 >= 0)) {
    e.preventDefault();
    rememberQuery();
    const el = $("grid").children[Math.max(0, cursor41)];
    (
      el?.querySelector("h3 a") || el?.querySelector("[data-do=detail]")
    )?.click();
  }
}
function toggleSelect(n) {
  if (selected.has(n)) selected.delete(n);
  else selected.add(n);
  decorate41();
}
function goTab(to) {
  clearTimeout(searchTimer);
  saveSession();
  tab = to;
  scrollTo(0, 0);
  selected.clear();
  selecting = false;
  restoreView(to);
}
function changing41() {
  if (pref.power || matchMedia("(prefers-reduced-motion:reduce)").matches)
    return () => {};
  const rects = new Map(
    [...$("grid").querySelectorAll("article")].map((el) => [
      el.dataset.name,
      el.getBoundingClientRect(),
    ]),
  );
  return () => {
    for (const el of $("grid").querySelectorAll("article")) {
      const from = rects.get(el.dataset.name),
        to = el.getBoundingClientRect();
      if (!from)
        el.animate(
          [
            { opacity: 0.72, transform: "translateY(8px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 205 },
        );
      else if (from.left !== to.left || from.top !== to.top)
        el.animate(
          [
            {
              transform:
                "translate(" +
                (from.left - to.left) +
                "px," +
                (from.top - to.top) +
                "px)",
            },
            { transform: "none" },
          ],
          { duration: 210, easing: "ease-out" },
        );
    }
  };
}

document.addEventListener("keydown", press41);
document.addEventListener("change", (e) => {
  if (e.target.id === "warm41") {
    pref.prefetch = e.target.checked;
    savePrefs();
    if (pref.prefetch) warmFavorites();
  }
  if (e.target.id === "randomPrivate") {
    pref.noPrivate = e.target.checked;
    savePrefs();
  }
});
document.addEventListener("contextmenu", context42);
let touch41,
  ignoreUntil = 0;
function distance41(t) {
  return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
}
function finish41() {
  clearTimeout(touch41?.timer);
  touch41 = null;
  document
    .querySelectorAll(".touch41,.drop41")
    .forEach((el) => el.classList.remove("touch41", "drop41"));
}
document.addEventListener(
  "touchstart",
  (e) => {
    if (
      document.querySelector("dialog[open]") ||
      e.target.closest("input,button,select,textarea")
    )
      return;
    finish41();
    const card = e.target.closest("article"),
      { clientX: x, clientY: y } = e.touches[0];
    if (
      e.touches.length === 2 &&
      view44() === "grid" &&
      pref.pinch44 &&
      e.target.closest("#grid")
    ) {
      touch41 = {
        pinch: distance41(e.touches),
        size: pref.size,
        columns: pref.columns,
      };
      pullY = null;
      return;
    }
    touch41 = { x, y, card };
    if (card && pref.hold44)
      touch41.timer = setTimeout(() => {
        if (!touch41) return;
        buzz();
        touch41.held = true;
        card.classList.add("touch41");
        pullY = null;
      }, 420);
  },
  { passive: true },
);
document.addEventListener(
  "touchmove",
  (e) => {
    const t = touch41;
    if (!t) return;
    if (t.pinch && e.touches.length === 2) {
      if (e.cancelable) e.preventDefault();
      const scale = distance41(e.touches) / t.pinch;
      if (innerWidth <= 760) {
        if (scale < 0.88 || scale > 1.12) {
          pref.columns = Math.min(
            3,
            Math.max(1, t.columns + (scale < 0.88 ? 1 : -1)),
          );
          pref.two = pref.columns > 1;
          document.documentElement.dataset.columns = String(pref.columns);
        }
        $("grid").classList.toggle("two", pref.two);
      } else {
        pref.size = Math.max(
          235,
          Math.min(440, Math.round((scale * t.size) / 5) * 5),
        );
        $("grid").style.setProperty("--card", pref.size + "px");
        $("size").value = pref.size;
      }
      return;
    }
    const { clientX: x, clientY: y } = e.touches[0];
    if (Math.hypot(x - t.x, y - t.y) > 9) clearTimeout(t.timer);
    if (t.held) {
      if (e.cancelable) e.preventDefault();
      pullY = null;
      const target = document.elementFromPoint(x, y)?.closest("article");
      document.querySelector(".drop41")?.classList.remove("drop41");
      if (target && target !== t.card) target.classList.add("drop41");
      if (y < 60 || y > innerHeight - 90) scrollBy(0, y < 60 ? -12 : 12);
    } else if (
      Math.abs(x - t.x) > Math.abs(y - t.y) * 1.6 &&
      Math.abs(x - t.x) > 22
    )
      pullY = null;
  },
  { passive: false },
);
document.addEventListener("touchend", (e) => {
  const t = touch41;
  if (!t) return;
  const { clientX: x, clientY: y } = e.changedTouches[0];
  if (t.pinch) {
    savePrefs();
    ignoreUntil = Date.now() + 400;
  } else if (t.held) {
    ignoreUntil = Date.now() + 450;
    const toFolder = document
      .elementFromPoint(x, y)
      ?.closest("[data-do=folder]");
    if (toFolder && !pref.freeze) {
      folderDrop(t.card.dataset.name, toFolder.dataset.id);
      finish41();
      return;
    }
    const dest = document.elementFromPoint(x, y)?.closest("article");
    if (dest && dest !== t.card)
      moveCard(t.card.dataset.name, dest.dataset.name);
    else more(items.find((p) => p.name === t.card.dataset.name));
  } else if (
    pref.swipe44 &&
    innerWidth <= 950 &&
    Math.abs(x - t.x) > 78 &&
    Math.abs(y - t.y) < 50
  ) {
    if (t.card && x < t.x && t.x - x < 150) {
      ignoreUntil = Date.now() + 400;
      buzz();
      more(items.find((p) => p.name === t.card.dataset.name));
      finish41();
      return;
    }
    const tabs41 = pref.nav,
      next = tabs41[tabs41.indexOf(tab) + (x < t.x ? 1 : -1)];
    if (next) {
      ignoreUntil = Date.now() + 350;
      goTab(next);
      render();
    }
  }
  finish41();
});
document.addEventListener("touchcancel", finish41);
document.addEventListener(
  "click",
  (e) => {
    const el = e.target.closest("article");
    if (Date.now() < ignoreUntil && e.detail && el) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    if (selecting && el) {
      e.preventDefault();
      e.stopImmediatePropagation();
      toggleSelect(el.dataset.name);
      return;
    }
    if (el && e.target.closest("a")) rememberQuery();
  },
  true,
);
window.addEventListener(
  "scroll",
  () => {
    $("up41").hidden = pref.floating === "top41" && scrollY < 480;
  },
  { passive: true },
);
window.addEventListener("pagehide", () => {
  try {
    sessionStorage.setItem("sj-scroll-" + tab, scrollY);
  } catch {}
});
const warmed = new Set();
function warmFavorites() {
  if (
    pref.power ||
    !pref.prefetch ||
    !navigator.onLine ||
    navigator.connection?.saveData
  )
    return;
  for (const p of items
    .filter(
      (p) =>
        pref.fav.includes(p.name) &&
        visible41(p) &&
        !external43(p.name) &&
        !p.locked &&
        p.name !== selfName,
    )
    .slice(0, 3)) {
    if (warmed.has(p.name)) continue;
    warmed.add(p.name);
    const hint = document.createElement("link");
    hint.rel = "prefetch";
    hint.as = "document";
    hint.href = url(p.name);
    document.head.append(hint);
  }

  for (const p of items
    .filter(
      (p) =>
        pref.fav.includes(p.name) &&
        visible41(p) &&
        !external43(p.name) &&
        !p.locked &&
        p.image &&
        !p.image.startsWith("data:"),
    )
    .slice(0, 12)) {
    const img = new Image();
    img.fetchPriority = "low";
    img.src = imageUrl(p);
  }
}
function shortcutButton(el, act, ico, label) {
  el.innerHTML = icon(ico);
  el.dataset.do = act;
  el.title = label;
  el.setAttribute("aria-label", label);
}
for (const [id, act, i, label] of [
  ["filter41", "filters41", "sliders", "Filtros avanzados"],
  ["undo41", "undo41", "rotate-left", "Deshacer"],
  ["select41", "select41", "square-check", "Selección múltiple"],
  ["up41", "top41", "arrow-up", "Volver arriba"],
])
  shortcutButton($(id), act, i, label);
