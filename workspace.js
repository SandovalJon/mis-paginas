"use strict";
const stages43 = ["Sin estado", "En desarrollo", "Terminado", "En pausa"];
const floating43 = [
  ["top41", "Volver arriba"],
  ["add43", "Añadir enlace"],
  ["filters41", "Filtrar"],
  ["settings", "Ajustes"],
  ["random", "Aleatorio"],
  ["commands44", "Acciones rápidas"],
];
const fonts43 = {
  system: "system-ui",
  book: "Georgia,serif",
  code: "Consolas,monospace",
  round: '"Trebuchet MS",sans-serif',
};
let folderState = {},
  restored43 = false,
  progressTimer;
const validName43 = (n) =>
  typeof n === "string" &&
  /^[a-zA-Z0-9_.-]{1,100}$/.test(n) &&
  !Object.hasOwn(Object.prototype, n);
const space43 = () => pref.spaces?.find((s) => s.id === pref.space);
const external43 = (n) => pref.external?.find((x) => x.name === n);
function webURL(value) {
  const x = new URL(value.trim());
  if (
    !["https:", "http:"].includes(x.protocol) ||
    x.username ||
    x.password ||
    x.href.length > 2048
  )
    throw Error();
  return x.href;
}
function validate43(x, out) {
  Object.assign(out, clone(workspaceDefaults));
  for (const k of [
    "power",
    "hideCovers",
    "blurLock",
    "oneHand",
    "hints",
    "autoColor",
    "trim",
    "motion",
    "depth",
    "welcome",
  ])
    if (typeof x[k] === "boolean") out[k] = x[k];
  for (const k of ["external", "spaces"])
    if (x[k] && !Array.isArray(x[k])) throw Error();
  for (const e of x.external || []) {
    if (
      !/^ext-[a-f0-9-]{36}$/.test(e.name) ||
      !Number.isFinite(Date.parse(e.created_at)) ||
      !Number.isFinite(Date.parse(e.pushed_at))
    )
      throw Error();
    out.external.push({
      name: e.name,
      title: String(e.title).slice(0, 64),
      description: String(e.description || "").slice(0, 240),
      href: webURL(e.href),
      category: Object.hasOwn(cats, e.category) ? e.category : "Herramientas",
      created_at: e.created_at,
      pushed_at: e.pushed_at,
    });
  }
  for (const s of x.spaces || [])
    if (validName43(s.id))
      out.spaces.push({
        id: s.id,
        title: String(s.title).slice(0, 45),
        names: [...new Set(s.names.filter(validName43))],
      });
  if (out.spaces.some((s) => s.id === x.space)) out.space = x.space;
  for (const [n, e] of Object.entries(x.labels43 || {}))
    if (validName43(n))
      out.labels43[n] = {
        state: int42(e.state, 0, 3, 0),
        rating: int42(e.rating, 0, 5, 0),
        log: (e.log || [])
          .map((r) => ({
            date: String(r.date).slice(0, 25),
            text: String(r.text).slice(0, 500),
          }))
          .slice(0, 100),
      };
  for (const [id, g] of Object.entries(x.guards || {}))
    if (
      validName43(id) &&
      typeof g?.salt === "string" &&
      typeof g.hash === "string"
    )
      out.guards[id] = g;
  if (imageData(x.logo)) out.logo = x.logo;
  if (x.brand) out.brand = String(x.brand).slice(0, 32);
  if (Object.hasOwn(fonts43, x.font)) out.font = x.font;
  if (["round", "square", "frame"].includes(x.edge)) out.edge = x.edge;
  if (floating43.some(([v]) => v === x.floating)) out.floating = x.floating;
  out.scale = int42(x.scale, 85, 125, 100);
  out.columns = int42(x.columns, 1, 3, x.two ? 2 : 1);
  return validate44(x, out);
}
function clearSearch43() {
  category = "Todos";
  filter41 = {};
  globalMode = false;
  $("search").value = "";
  selected.clear();
  selecting = false;
  render();
  scrollTo(0, 0);
}
function folderSwitch43(id) {
  clearTimeout(searchTimer);
  if (!openedFolders.has(id) && pref.guards[id]) {
    dialog(
      "Carpeta protegida",
      secretField("folderUnlock", "PIN de carpeta", true) +
        action("openGuard43", "lock-open", "Desbloquear", id),
    );
    return;
  }
  if (tab === "Carpetas" && folderId && !globalMode && !closed43(folderId))
    folderState[folderId] = {
      q: $("search").value,
      c: category,
      f: clone(filter41),
    };
  folderId = id;
  globalMode = false;
  selected.clear();
  selecting = false;
  const s = folderState[id] || {};
  $("search").value = s.q || "";
  category = s.c || "Todos";
  filter41 = s.f || {};
  render();
}
function generated43(n, title) {
  const hue = [...String(n)].reduce(
    (v, c) => (v * 31 + c.charCodeAt(0)) % 360,
    0,
  );
  const letters = String(title)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((t) => t[0] || "")
    .join("")
    .toUpperCase();
  return (
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 420"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="hsl(${hue},65%,22%)"/><stop offset="1" stop-color="hsl(${(hue + 55) % 360},80%,50%)"/></linearGradient></defs><rect width="840" height="420" fill="url(#g)"/><g fill="none" stroke="white" opacity=".22">${Array.from({ length: 14 }, (_, i) => '<ellipse cx="420" cy="210" rx="' + (128 + i * 21) + '" ry="' + (110 + i * 9) + '" transform="rotate(' + i * 7 + ' 420 210)"/>').join("")}</g><text x="420" y="254" text-anchor="middle" font-family="sans-serif" font-size="124" font-weight="bold" fill="white">${esc(letters)}</text></svg>`,
    )
  );
}
function add43(id = "") {
  const x = external43(id);
  dialog(
    x ? "Editar enlace" : "Añadir página",
    '<label>Dirección web<input id="uri43" type="url" placeholder="https://ejemplo.com" value="' +
      esc(x?.href) +
      '"></label><label>Nombre<input id="label43" maxlength="64" placeholder="Usar el dominio" value="' +
      esc(x?.title) +
      '"></label><label>Descripción<textarea id="desc43" rows="2" maxlength="240">' +
      esc(x?.description) +
      "</textarea></label>" +
      field(
        "Categoría",
        "type43",
        opts(
          Object.keys(palette).map((n) => [n, n]),
          x?.category || "Herramientas",
        ),
      ) +
      tip(
        "Este acceso se guarda en tu perfil. La portada se genera en el dispositivo.",
      ) +
      action("saveLink43", "check", "Guardar página", id) +
      (x ? action("deleteLink43", "trash", "Eliminar acceso", id) : ""),
  );
  $("uri43").focus();
}
function saveLink43(id) {
  let href;
  try {
    href = webURL($("uri43").value);
  } catch {
    return alert("Introduce una URL completa http o https sin credenciales.");
  }
  if (items.some((p) => p.name !== id && url(p.name) === href))
    return alert("Ya tienes un acceso a esta URL.");
  const now = new Date().toISOString(),
    n = id || "ext-" + crypto.randomUUID(),
    existing = external43(n);
  const x = {
    name: n,
    href,
    title: $("label43").value.trim() || new URL(href).hostname.slice(0, 64),
    description: $("desc43").value.trim(),
    category: $("type43").value,
    pushed_at: now,
    created_at: existing?.created_at || now,
  };
  if (existing) {
    Object.assign(existing, x);
    if (pref.edits[n]) pref.edits[n].title = x.title;
  } else {
    pref.external.push(x);
    if (space43()) space43().names.push(n);
    goTab("Biblioteca");
    $("search").value = "";
    category = "Todos";
    filter41 = {};
  }
  updateUI();
  notice("Acceso guardado");
}
function profile43() {
  dialog(
    "Perfiles locales",
    tip(
      "Cada perfil conserva sus propios ajustes, copias y datos en este navegador. Los proyectos públicos se comparten.",
    ) +
      controls(
        ...profileList().map((p) =>
          button("switch43", "user", p.name, p.id, p.id === profileId, true),
        ),
      ) +
      '<label>Nuevo perfil<input id="profileName" maxlength="32"></label>' +
      action("manage44", "user-gear", "Administrar este perfil") +
      action("create43", "user-plus", "Crear y abrir"),
  );
}
async function switch43(id) {
  if (guest || !profileList().some((p) => p.id === id)) return;
  sessionEnd();
  await vaultQueue;
  sessionStorage.setItem("profile43", id);
  location.reload();
}
function spaceEditor43(id) {
  const space = pref.spaces.find((s) => s.id === id);
  dialog(
    "Espacio de trabajo",
    '<label>Nombre<input id="spaceTitle" maxlength="45" value="' +
      esc(space?.title) +
      '"></label>' +
      tip(
        "Elige los proyectos de este espacio. Podrás volver a la biblioteca completa desde la barra lateral.",
      ) +
      '<div class="checks">' +
      items
        .filter((p) => !pref.hidden.includes(p.name) && !private41(p.name))
        .map(
          (p) =>
            '<label><input type="checkbox" value="' +
            p.name +
            '" ' +
            (space?.names.includes(p.name) ? "checked" : "") +
            ">" +
            esc(p.title) +
            "</label>",
        )
        .join("") +
      "</div>" +
      action("saveSpace43", "check", "Guardar y abrir", id || "") +
      (space ? action("removeSpace43", "trash", "Eliminar espacio", id) : ""),
  );
}
function project43(id) {
  const p = items.find((p) => p.name === id),
    meta = pref.labels43[id] || {};
  dialog(
    p.title,
    field(
      "Estado",
      "stage43",
      opts(
        stages43.map((v, i) => [String(i), v]),
        String(meta.state || 0),
      ),
    ) +
      field(
        "Valoración",
        "stars43",
        opts(
          Array.from({ length: 6 }, (_, i) => [
            String(i),
            i ? "★".repeat(i) : "Sin valorar",
          ]),
          String(meta.rating || 0),
        ),
      ) +
      '<label>Nuevo cambio<textarea maxlength="500" rows="3" id="entry43" placeholder="¿Qué cambió en este proyecto?"></textarea></label>' +
      action("saveDetails43", "check", "Guardar", id) +
      "<h3>Registro de cambios</h3>" +
      ((meta.log || [])
        .map((r) => tip(esc(date(r.date)) + " · " + esc(r.text)))
        .join("") || tip("Sin anotaciones todavía.")),
  );
}
function state43(n) {
  const v = pref.labels43[n];
  return v
    ? '<div class="project43">' +
        (v.state ? stages43[v.state] : "") +
        ' <span aria-label="' +
        v.rating +
        ' de 5">' +
        "★".repeat(v.rating || 0) +
        "</span></div>"
    : "";
}
function sidebar43() {
  const profile =
    profileList().find((p) => p.id === profileId)?.name || "Principal";
  dialog(
    "Mi biblioteca",
    guest
      ? action("exitGuest", "user", "Salir de invitado")
      : '<div class="drawerItems">' +
          action("profiles43", "circle-user", profile) +
          action("commands44", "wand-magic-sparkles", "Acciones rápidas") +
          action("admin43", "gauge", "Administración") +
          action("style44", "palette", "Diseño y sugerencias") +
          action("transfer44", "cloud", "Copias y sincronización") +
          smartList44() +
          action("add43", "plus", "Añadir página") +
          "<h3>Espacios</h3>" +
          button(
            "space43",
            "layer-group",
            "Todos los proyectos",
            "",
            !pref.space,
            true,
          ) +
          pref.spaces
            .map(
              (s) =>
                '<div class="row">' +
                button(
                  "space43",
                  "briefcase",
                  s.title,
                  s.id,
                  s.id === pref.space,
                  true,
                ) +
                button("editSpace43", "pen", "Editar espacio", s.id) +
                "</div>",
            )
            .join("") +
          action("editSpace43", "plus", "Nuevo espacio") +
          "<h3>Carpetas</h3>" +
          pref.folders
            .map((f) =>
              action(
                "jump43",
                pref.guards[f.id] ? "lock" : f.icon || "folder",
                path42(f),
                f.id,
              ),
            )
            .join("") +
          action("makeFolder43", "folder-plus", "Nueva carpeta") +
          action("settings", "gear", "Ajustes") +
          "</div>",
  );
  $("modal").classList.add("drawer43");
}
function logo43() {
  const brand = document.querySelector(".brand");
  const text =
    pref.brand === "SandovalJon" ? "Sandoval<span>Jon</span>" : esc(pref.brand);
  if (
    brand.dataset.current !== pref.brand ||
    brand.querySelector("img")?.getAttribute("src") !==
      (pref.logo || "icon-192.png")
  ) {
    brand.dataset.current = pref.brand;
    brand.innerHTML =
      '<img src="' +
      (pref.logo || "icon-192.png") +
      '" width="38" height="38" alt="">' +
      text;
  }
}
function look43() {
  dialog(
    "Identidad y efectos",
    '<label>Nombre de la biblioteca<input id="brand43" maxlength="32" value="' +
      esc(pref.brand) +
      '"></label><label>Logotipo<input type="file" id="logo43" accept="image/png,image/jpeg,image/webp"></label>' +
      checkbox("resetLogo", "Usar logotipo original", false) +
      field(
        "Tipografía",
        "font43",
        opts(
          [
            ["system", "Sistema"],
            ["book", "Serif"],
            ["code", "Monoespaciada"],
            ["round", "Redondeada"],
          ],
          pref.font,
        ),
      ) +
      slider42("Texto (%)", "scale43", 85, 125, pref.scale) +
      field(
        "Portadas",
        "edge43",
        opts(
          [
            ["round", "Redondeadas"],
            ["square", "Rectas"],
            ["frame", "Con marco"],
          ],
          pref.edge,
        ),
      ) +
      checkbox("autoColor", "Extraer colores de las portadas", pref.autoColor) +
      checkbox("trim", "Solo títulos y portadas", pref.trim) +
      checkbox("motion", "Fondo animado", pref.motion) +
      checkbox("depth", "Profundidad al mover el cursor", pref.depth) +
      checkbox("welcome", "Pantalla de bienvenida", pref.welcome) +
      action("saveLook43", "check", "Aplicar"),
  );
}
async function compressed43(file, width = 840, height = 420) {
  const img = await file42(file),
    canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw42(canvas, img);
  img.close();
  return canvas.toDataURL("image/webp", 0.78);
}
async function importDrop43(n, file) {
  try {
    const image = await compressed43(file);
    pref.edits[n] = {
      image,
      title: items.find((p) => p.name === n).title.slice(0, 64),
    };
    updateUI();
    notice("Portada cambiada. Puedes deshacerlo.");
  } catch {
    notice("Usa una imagen PNG, JPEG o WebP de hasta 16 MB.");
  }
}
$("grid").addEventListener(
  "drop",
  (e) => {
    const n = e.target.closest("article")?.dataset.name;
    if (!n || !e.dataTransfer.files.length) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (guest) return;
    document
      .querySelectorAll(".target42")
      .forEach((el) => el.classList.remove("target42"));
    importDrop43(n, e.dataTransfer.files[0]);
  },
  true,
);
$("grid").addEventListener("dragover", (e) => {
  if (e.dataTransfer.types.includes("Files")) {
    e.preventDefault();
    e.target.closest("article")?.classList.add("target42");
  }
});
$("grid").addEventListener("dragleave", (e) =>
  e.target.closest("article")?.classList.remove("target42"),
);
function extract43(img) {
  if (!pref.autoColor || pref.power || !img.naturalWidth) return;
  const el = img.closest("article");
  if (!el || pref.accentMap[el.dataset.name]) return;
  try {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 10;
    const c = cv.getContext("2d");
    c.drawImage(img, 0, 0, 10, 10);
    const d = c.getImageData(0, 0, 10, 10).data;
    let best = -1,
      color;
    for (let i = 0; i < d.length; i += 4) {
      const rgb = [d[i], d[i + 1], d[i + 2]],
        score = Math.max(...rgb) - Math.min(...rgb) + Math.max(...rgb) / 4;
      if (score > best) {
        best = score;
        color =
          "rgb(" + rgb.map((x) => Math.round(80 + x * 0.68)).join(",") + ")";
      }
    }
    el.dataset.color43 = color;
    el.style.setProperty("--tone", color);
    el.style.borderLeftColor = color;
  } catch {}
}
document.addEventListener(
  "load",
  (e) => {
    if (e.target.matches?.("article img")) extract43(e.target);
  },
  true,
);
$("grid").addEventListener("pointermove", (e) => {
  if (
    !pref.depth ||
    pref.power ||
    e.pointerType !== "mouse" ||
    dragging ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const el = e.target.closest("article");
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.transform =
    "perspective(900px) rotateX(" +
    (3 - (6 * (e.clientY - r.top)) / r.height) +
    "deg) rotateY(" +
    (-3 + (6 * (e.clientX - r.left)) / r.width) +
    "deg)";
});
$("grid").addEventListener("pointerout", (e) => {
  const a = e.target.closest("article");
  if (a && !a.contains(e.relatedTarget)) a.style.transform = "";
});

const closed43 = (id) => !!pref.guards?.[id] && !openedFolders.has(id);
async function digest43({ parts, preferences }) {
  return encode42(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        bytes42(JSON.stringify({ parts, preferences })),
      ),
    ),
  );
}
function progress43(step) {
  const el = $("progress43");
  clearTimeout(progressTimer);
  el.hidden = false;
  el.value = step;
  if (step === 3) progressTimer = setTimeout(() => (el.hidden = true), 500);
}
function changes43(before, after) {
  const prev = new Map(before.map((p) => [p.name, p.pushed_at])),
    names = new Set(after.map((p) => p.name));
  const added = after.filter((p) => !prev.has(p.name)).length,
    changed = after.filter(
      (p) => prev.has(p.name) && prev.get(p.name) !== p.pushed_at,
    ).length,
    removed = before.filter((p) => !names.has(p.name) && !p.hidden).length;
  if (added + changed + removed)
    save(
      "changes43",
      date(new Date()) +
        " · " +
        added +
        " nuevos · " +
        changed +
        " modificados · " +
        removed +
        " retirados",
    );
}
function admin43() {
  const broken = items.filter((p) => p.bad && !p.locked),
    missing = [
      ...new Set(
        [...pref.folders, ...pref.spaces]
          .flatMap((f) => f.names)
          .filter((n) => !items.some((p) => p.name === n)),
      ),
    ];
  const size = (new Blob([JSON.stringify(pref)]).size / 1048576).toFixed(2);
  dialog(
    "Administración",
    '<div class="meters43">' +
      [
        [items.filter(visible41).length, "Visibles"],
        [items.filter((p) => p.locked).length, "Restringidos"],
        [pref.hidden.length, "Ocultos"],
        [pref.external.length, "Enlaces"],
        [items.filter((p) => p.fresh).length, "Novedades"],
        [size, "MB de datos"],
      ]
        .map(([n, k]) => "<div><b>" + n + "</b>" + k + "</div>")
        .join("") +
      "</div>" +
      tip(esc($("status").textContent)) +
      tip(esc(read("changes43", "Sin cambios registrados en el catálogo."))) +
      "<h3>Revisión del catálogo</h3>" +
      tip(
        (broken.map((p) => esc(p.title)).join(" · ") ||
          "Sin fallos públicos registrados") +
          " · " +
          missing.length +
          " referencias sin proyecto. Los enlaces personales no se comprueban automáticamente.",
      ) +
      controls(
        action("health44", "heart-pulse", "Diagnóstico y limpieza"),
        action("timeline44", "calendar", "Calendario y clasificación"),
        action("inbox44", "bell", "Notificaciones"),
        action("stats", "chart-simple", "Actividad"),
        action("storage41", "database", "Almacenamiento"),
        action("duplicates", "clone", "Duplicados"),
        action("repair43", "wrench", "Reparar biblioteca"),
        action("security43", "shield", "Privacidad y cifrado"),
        action("mobile43", "mobile", "Móvil y rendimiento"),
        action("look43", "palette", "Identidad y efectos"),
        action("profiles43", "user", "Perfiles"),
      ),
  );
}
function repair43() {
  const next = validatePrefs(clone(pref));
  for (const f of next.folders)
    if (f.parent && !next.folders.some((x) => x.id === f.parent)) f.parent = "";
  if (!same42(pref, next)) {
    Object.assign(pref, next);
    updateUI();
  } else $("modal").close();
  compactAssets();
  notice(
    "Revisión completa. Se conservan las referencias a proyectos ausentes.",
  );
}
function security43() {
  dialog(
    "Privacidad y cifrado",
    controls(
      action("privacy42", "lock", "PIN de la biblioteca"),
      action("protected44", "shield", "Proyectos bloqueados"),
      action("policy44", "clock", "Bloqueo y papelera"),
      vaultKey ? action("resetKey44", "key", "Cambiar contraseña") : "",
      action(
        "encryption43",
        "key",
        vaultKey ? "Gestionar cifrado" : "Cifrar perfil",
      ),
    ) +
      checkbox(
        "mask44",
        "Ocultar por completo las fichas restringidas",
        pref.discreet,
      ) +
      checkbox(
        "hideCovers",
        "Usar diseños abstractos en las portadas restringidas",
        pref.hideCovers,
      ) +
      checkbox(
        "blurLock",
        "Bloquear al ocultar la pestaña con PIN o cifrado",
        pref.blurLock,
      ) +
      action("saveSecurity43", "check", "Aplicar") +
      "<h3>PIN por carpeta</h3>" +
      tip(
        "El PIN bloquea la vista de la carpeta. Sus proyectos siguen disponibles en otras secciones. Solo las copias completas cifradas incluyen la configuración del PIN de carpeta.",
      ) +
      pref.folders
        .map((f) =>
          action(
            "guard43",
            pref.guards[f.id] ? "lock" : "folder",
            path42(f),
            f.id,
          ),
        )
        .join(""),
  );
}
function mobile43() {
  dialog(
    "Móvil y rendimiento",
    field(
      "Columnas en el móvil",
      "columns43",
      opts(
        [
          ["1", "Una"],
          ["2", "Dos"],
          ["3", "Tres"],
        ],
        String(pref.columns),
      ),
    ) +
      field("Botón flotante", "floating43", opts(floating43, pref.floating)) +
      gestureFields44() +
      checkbox("oneHand", "Acercar los menús al pulgar", pref.oneHand) +
      checkbox("hints", "Mostrar ayuda de gestos", pref.hints) +
      checkbox("power", "Ahorro de energía", pref.power) +
      tip(
        "El ahorro reduce las animaciones y las consultas en segundo plano y desactiva la precarga.",
      ) +
      action("saveMobile43", "check", "Aplicar"),
  );
}
function visual43() {
  visual44();
  logo43();
  const root = document.documentElement;
  for (const k of ["edge", "trim", "power", "oneHand", "columns", "motion"])
    root.dataset[k] = String(pref[k]);
  root.style.setProperty("--font43", fonts43[pref.font]);
  root.style.setProperty("--scale43", pref.scale / 100);
  const choice = floating43.find(([v]) => v === pref.floating) || floating43[0];
  shortcutButton(
    $("up41"),
    choice[0],
    ["arrow-up", "plus", "sliders", "gear", "shuffle", "bolt"][
      floating43.indexOf(choice)
    ],
    choice[1],
  );
  $("up41").hidden = choice[0] === "top41" && scrollY < 480;
  $("context43").innerHTML =
    (space43()
      ? button("space43", "xmark", space43().title, "", true, true)
      : "") +
    (tab === "Carpetas" && closed43(folderId)
      ? action("folder", "lock", "Desbloquear carpeta", folderId)
      : "") +
    (pref.hints &&
    read("learned44", 0) < 3 &&
    matchMedia("(pointer:coarse)").matches
      ? "<small>Mantén pulsado para mover · Desliza para cambiar de sección</small>" +
        button("dismiss43", "xmark", "Ocultar ayuda")
      : "");
  if (pref.welcome && !restored43 && !guest && !$("modal").open) {
    restored43 = true;
    dialog(
      pref.brand,
      tip(
        "Tienes " +
          items.filter(visible41).length +
          " proyectos en esta vista.",
      ) + action("close", "arrow-right", "Entrar"),
    );
  }
}
document.addEventListener("visibilitychange", () => {
  if (!booted || locked || guest || !document.hidden) return;
  if (openedProjects44.size) {
    openedProjects44.clear();
    $("modal").close();
    $("stage").close();
    redraw41();
  }
  if (openedFolders.size) {
    openedFolders.clear();
    $("modal").close();
    render();
  }
  if (pref.blurLock) {
    if (vaultKey) {
      document.body.classList.add("locked42");
      vaultQueue.finally(() => location.reload());
    } else if (pinConfig()) lock42();
  }
});
async function actions43(act, id) {
  if (guest && act !== "sidebar43" && act !== "dismiss43")
    return notice("Sal del modo invitado para editar.");
  const get = (k) => $(k).value.trim();
  function ticks(...names) {
    for (const k of names) pref[k] = $(k).checked;
  }
  switch (act) {
    case "sidebar43":
      return sidebar43();
    case "admin43":
      return admin43();
    case "repair43":
      return repair43();
    case "profiles43":
      return profile43();
    case "switch43":
      return switch43(id);
    case "create43": {
      const name = get("profileName");
      if (!name) return;
      const list = profileList();
      if (list.some((p) => norm(p.name) === norm(name)))
        return alert("Ese nombre ya existe.");
      const key = crypto.randomUUID();
      list.push({ name, id: key });
      local43.set("sj43-profiles", JSON.stringify(list));
      return switch43(key);
    }
    case "add43":
      return add43(id);
    case "saveLink43":
      return saveLink43(id);
    case "deleteLink43":
      if (!confirm("¿Eliminar este acceso del perfil?")) return;
      pref.external = pref.external.filter((x) => x.name !== id);
      for (const f of [...pref.spaces, ...pref.folders])
        f.names = f.names.filter((n) => n !== id);
      for (const k of ["fav", "pins", "order", "hidden"])
        pref[k] = pref[k].filter((n) => n !== id);
      break;
    case "editSpace43":
      return spaceEditor43(id);
    case "saveSpace43": {
      const title = get("spaceTitle");
      if (!title) return;
      const kept =
        pref.spaces
          .find((s) => s.id === id)
          ?.names.filter(
            (n) =>
              !items.some((p) => p.name === n) ||
              pref.hidden.includes(n) ||
              private41(n),
          ) || [];
      const entry = {
        id: id || crypto.randomUUID(),
        title,
        names: [...checked(), ...kept],
      };
      if (id)
        Object.assign(
          pref.spaces.find((s) => s.id === id),
          entry,
        );
      else pref.spaces.push(entry);
      id = entry.id;
      return actions43("space43", id);
    }
    case "removeSpace43":
      pref.spaces = pref.spaces.filter((s) => s.id !== id);
      if (pref.space === id) pref.space = "";
      break;
    case "space43":
      pref.space = id || "";
      goTab("Biblioteca");
      clearSearch43();
      break;
    case "jump43":
      $("modal").close();
      if (tab !== "Carpetas") goTab("Carpetas");
      return folderSwitch43(id);
    case "makeFolder43":
      return folderDialog();
    case "project43":
      return project43(id);
    case "saveDetails43": {
      const log = pref.labels43[id]?.log || [];
      if (get("entry43"))
        log.unshift({ date: new Date().toISOString(), text: get("entry43") });
      pref.labels43[id] = {
        rating: +get("stars43"),
        state: +get("stage43"),
        log: log.slice(0, 100),
      };
      break;
    }
    case "look43":
      return look43();
    case "saveLook43": {
      const file = $("logo43").files[0];
      if (file) pref.logo = await compressed43(file, 160, 160);
      else if ($("resetLogo").checked) pref.logo = "";
      pref.brand = get("brand43") || "SandovalJon";
      pref.font = get("font43");
      pref.scale = +get("scale43");
      pref.edge = get("edge43");
      ticks("welcome", "trim", "motion", "depth", "autoColor");
      restored43 = true;
      break;
    }
    case "security43":
      return security43();
    case "saveSecurity43":
      pref.discreet = $("mask44").checked;
      ticks("hideCovers", "blurLock");
      break;
    case "guard43":
      return dialog(
        "PIN de carpeta",
        (pref.guards[id] ? secretField("old43", "PIN actual", true) : "") +
          secretField(
            "new43",
            "Nuevo PIN de 4 a 12 dígitos. Vacío para eliminar",
            true,
          ) +
          action("saveGuard43", "lock", "Guardar", id),
      );
    case "openGuard43":
    case "saveGuard43": {
      const g = pref.guards[id];
      if (
        g &&
        encode42(
          await derive42(
            get(act === "openGuard43" ? "folderUnlock" : "old43"),
            decode42(g.salt),
          ),
        ) !== g.hash
      )
        return alert("PIN incorrecto.");
      if (act === "openGuard43") {
        openedFolders.add(id);
        $("modal").close();
        return folderSwitch43(id);
      }
      const code = get("new43");
      if (!code) delete pref.guards[id];
      else {
        if (!/^\d{4,12}$/.test(code)) return alert("Usa entre 4 y 12 dígitos.");
        const salt = random42(16);
        pref.guards[id] = {
          salt: encode42(salt),
          hash: encode42(await derive42(code, salt)),
        };
      }
      openedFolders.delete(id);
      break;
    }
    case "encryption43":
      return encryption43();
    case "seal43":
      return prepare43();
    case "confirmSeal":
      return convert43(true);
    case "unseal43":
      return convert43(false);
    case "mobile43":
      return mobile43();
    case "saveMobile43":
      pref.columns = +get("columns43");
      pref.two = pref.columns >= 2;
      pref.floating = get("floating43");
      ticks(
        "power",
        "oneHand",
        "hints",
        "swipe44",
        "hold44",
        "pinch44",
        "collapse44",
        "vibrate",
      );
      save("learned44", 0);
      reschedule42();
      break;
    case "dismiss43":
      pref.hints = false;
      break;
    case "restoreMany": {
      const names = checked();
      if (!names.length) return notice("Selecciona páginas para restaurar");
      pref.hidden = pref.hidden.filter((n) => !names.includes(n));
      break;
    }
    case "openMany": {
      const names = [...selected].filter(
        (n) =>
          n !== selfName && items.some((p) => p.name === n && visible41(p)),
      );
      if (
        !confirm(
          "¿Abrir " +
            names.length +
            " páginas? El navegador puede bloquear ventanas adicionales.",
        )
      )
        return;
      for (const n of names)
        window.open(url(n), "_blank", "noopener,noreferrer");
      return $("modal").close();
    }
    default:
      return;
  }
  updateUI();
}
