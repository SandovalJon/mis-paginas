"use strict";
const defaults42 = {
  design: "classic",
  glass: 65,
  shadow: 45,
  effects: 75,
  accentMap: {},
  hiddenAt: {},
  interval: 10,
  vibrate: false,
  freeze: false,
  nav: Object.keys(tabs),
  resume: true,
  stats42: {},
};
const tabState = {},
  redoStack = [],
  assets = new Map(),
  assetKeys = new Map();
let guest = false,
  locked = true,
  globalMode = false,
  hoverTimer,
  dragged42,
  historyReady = false,
  tabSwitch = false,
  liveSync,
  delaySave,
  activeMenu = "Apariencia";
const allKeys = Object.keys(tabs),
  lastView = profileId === "home" ? "sj42-view" : prefix43 + "view";
const html42 = (id, body) => {
  $(id).innerHTML = body;
};
const controls = (...children) =>
  '<div class="choices">' + children.join("") + "</div>";
const field = (title, id, content) =>
  "<label>" +
  title +
  '<select id="' +
  id +
  '">' +
  content +
  "</select></label>";
const tip = (t) => '<p class="tip42">' + t + "</p>";
const int42 = (n, min, max, d) =>
  Number.isFinite(Number(n))
    ? Math.min(max, Math.max(min, Math.round(Number(n))))
    : d;
function validate42(x, out, key, names) {
  Object.assign(out, clone(defaults42));
  for (const k of ["resume", "vibrate", "freeze"])
    if (typeof x[k] === "boolean") out[k] = x[k];
  for (const k of ["glass", "shadow", "effects"])
    if (k in x) out[k] = int42(x[k], 0, 100, 50);
  if (["classic", "amoled", "crystal", "minimal"].includes(x.design))
    out.design = x.design;
  if ([0, 5, 10, 15, 30, 60].includes(x.interval)) out.interval = x.interval;
  if (Array.isArray(x.nav))
    out.nav = [
      ...new Set([...x.nav.filter((k) => allKeys.includes(k)), ...allKeys]),
    ];
  for (const [n, v] of Object.entries(x.accentMap || {}))
    if (key(n) && validHex(v)) out.accentMap[n] = v;
  for (const [n, v] of Object.entries(x.hiddenAt || {}))
    if (key(n) && Number.isSafeInteger(v) && v > 0 && v < 9e12)
      out.hiddenAt[n] = v;
  for (const [day, entries] of Object.entries(x.stats42 || {})) {
    if (!/^\d{4}-\d\d-\d\d$/.test(day)) continue;
    out.stats42[day] = {};
    for (const [n, r] of Object.entries(entries))
      if (key(n))
        out.stats42[day][n] = {
          hits: int42(r.hits, 0, 1e7, 0),
          seconds: int42(r.seconds, 0, 1e7, 0),
        };
  }
  out.folders.forEach((f, i) => {
    const v = x.folders[i];
    f.parent = out.folders.some((a) => a.id === v.parent && a.id !== f.id)
      ? v.parent
      : "";
    f.rule = ["fav", "recent", "unseen", "tag", "category", "unused"].includes(
      v.rule,
    )
      ? v.rule
      : "";
    f.term = String(v.term || "").slice(0, 64);
    f.sort = [...$("sort").options].some((o) => o.value === v.sort)
      ? v.sort
      : f.manual
        ? "manual"
        : "recent";
  });
  return validate43(x, out);
}
// Guardar cada imagen una vez. Las copias guardan referencias internas.
function pack42(state, store) {
  const copy = clone(state);
  function ref(data) {
    if (!imageData(data)) return "";
    let id = assetKeys.get(data);
    if (!id) {
      id = "asset:" + crypto.randomUUID();
      assetKeys.set(data, id);
      assets.set(id, data);
      store.put(data, id);
    }
    return id;
  }
  for (const e of Object.values(copy.edits)) e.image = ref(e.image);
  copy.background = ref(copy.background);
  return copy;
}
function expand42(copy) {
  if (!copy) return copy;
  for (const e of Object.values(copy.edits || {}))
    e.image = assets.get(e.image) || e.image || "";
  copy.background = assets.get(copy.background) || copy.background || "";
  return copy;
}
async function loadAssets() {
  const tx = db41.transaction("library"),
    st = tx.objectStore("library"),
    range = IDBKeyRange.bound("asset:", "asset;"),
    k = st.getAllKeys(range),
    v = st.getAll(range);
  await new Promise((res, rej) => {
    tx.oncomplete = res;
    tx.onabort = rej;
  });
  k.result.forEach((id, i) => {
    assets.set(id, v.result[i]);
    assetKeys.set(v.result[i], id);
  });
}
function compactAssets() {
  if (vaultKey) return;
  if (!db41 || guest) return;
  const st = db41.transaction("library", "readwrite").objectStore("library"),
    refs = new Set(),
    keys = st.getAllKeys(),
    cur = st.openCursor(IDBKeyRange.lowerBound("backup-"));
  cur.onsuccess = () => {
    const c = cur.result;
    if (c) {
      const v = c.value;
      refs.add(v.background);
      for (const edit of Object.values(v.edits || {})) refs.add(edit.image);
      c.continue();
      return;
    }
    for (const id of keys.result)
      if (id.startsWith("asset:") && !refs.has(id)) {
        st.delete(id);
        assetKeys.delete(assets.get(id));
        assets.delete(id);
      }
  };
}
function updateHistoryButtons() {
  $("undo41").disabled = !undoStack.length;
  $("redo42").disabled = !redoStack.length;
}
function same42(a, b) {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}
// Fusionar cambios diferentes sin reemplazar el resto del estado.
function delta42(current, from, to) {
  const next = clone(current);
  for (const k of Object.keys(to)) {
    if (same42(from[k], to[k])) continue;
    if (["fav", "pins", "hidden"].includes(k)) {
      next[k] = [
        ...new Set([
          ...next[k].filter((n) => !from[k].includes(n) || to[k].includes(n)),
          ...to[k].filter((n) => !from[k].includes(n)),
        ]),
      ];
    } else if (["folders", "external", "spaces", "saved44"].includes(k)) {
      const byId = (a = []) =>
        Object.fromEntries(a.map((f) => [f.id || f.name, f]));
      next[k] = Object.values(
        merge42(byId(next[k]), byId(from[k]), byId(to[k])),
      );
    } else if (to[k] && typeof to[k] === "object" && !Array.isArray(to[k]))
      next[k] = merge42(next[k], from[k], to[k]);
    else next[k] = clone(to[k]);
  }
  return next;
}
function merge42(target = {}, before = {}, after = {}) {
  const result = { ...target };
  for (const k of Object.keys(before))
    if (!Object.hasOwn(after, k)) delete result[k];
  for (const [k, v] of Object.entries(after))
    if (!same42(v, before[k])) result[k] = clone(v);
  return result;
}
function stepHistory(redo = false) {
  const source = redo ? redoStack : undoStack,
    entry = source.pop();
  if (!entry) return;
  (redo ? undoStack : redoStack).push(entry);
  Object.assign(
    pref,
    delta42(
      pref,
      redo ? entry.before : entry.after,
      redo ? entry.after : entry.before,
    ),
  );
  save41(false);
  redraw41();
  updateHistoryButtons();
  notice(redo ? "Cambio rehecho" : "Cambio deshecho");
}
function persist42(next, old) {
  if (guest) return true;
  if (!db41) return save("prefs", next);
  const previousState = committed;
  const tx = db41.transaction("library", "readwrite"),
    store = tx.objectStore("library"),
    get = store.get("current");
  get.onsuccess = () => {
    const prior = get.result;
    if (prior?.iv) {
      store.transaction.abort();
      location.reload();
      return;
    }
    const packed = pack42(next, store);
    const current =
      prior && previousState
        ? delta42(
            { ...pack42(previousState, store), ...prior },
            pack42(previousState, store),
            packed,
          )
        : packed;
    store.put(current, "current");
    if (old) {
      store.put(
        prior || pack42(old, store),
        "backup-" + Date.now() + "-" + crypto.randomUUID(),
      );
      const keys = store.getAllKeys();
      keys.onsuccess = () =>
        keys.result
          .filter((k) => k.startsWith("backup-"))
          .sort()
          .reverse()
          .slice(6)
          .forEach((k) => store.delete(k));
    }
  };
  tx.oncomplete = () => {
    save("changed", crypto.randomUUID());
    try {
      localStorage.removeItem(prefix43 + "prefs");
    } catch {}
    if (old) {
      clearTimeout(delaySave);
      delaySave = setTimeout(compactAssets, 3000);
    }
  };
  tx.onabort = () => {
    assets.clear();
    assetKeys.clear();
    sync41();
    notice("No hay espacio para guardar este cambio.");
  };
  return true;
}
function saveSession() {
  if (guest || locked || !historyReady) return;
  tabState[tab] = {
    q: $("search").value,
    category,
    filter: clone(filter41),
    y: scrollY,
    global: globalMode,
  };
  if (vaultKey) return;
  try {
    sessionStorage.setItem(
      lastView,
      JSON.stringify({ tab, folderId, tabState }),
    );
  } catch {}
}
function restoreView(to) {
  const state = tabState[to] || {};
  $("search").value = state.q || "";
  category = state.category || "Todos";
  filter41 = state.filter || {};
  globalMode = !!state.global;
  restorePosition = true;
  try {
    sessionStorage.setItem("sj-scroll-" + to, Number(state.y) || 0);
  } catch {}
}
function remember42() {
  if (vaultKey) return;
  if (guest || !pref.resume) return;
  try {
    const state = JSON.parse(
      sessionStorage.getItem(lastView) ||
        localStorage.getItem(sessionKey43) ||
        "null",
    );
    if (!state || !allKeys.includes(state.tab)) return;
    Object.assign(tabState, state.tabState);
    tab = state.tab;
    folderId = state.folderId || folderId;
    restoreView(tab);
  } catch {}
}
function sessionEnd() {
  if (vaultKey) return;
  if (guest || locked || !historyReady) return;
  saveSession();
  try {
    if (pref.resume && !pref.discreet)
      localStorage.setItem(sessionKey43, sessionStorage.getItem(lastView));
    else localStorage.removeItem(sessionKey43);
  } catch {}
}
function folderHas(f, p) {
  if (closed43(f?.id)) return false;
  if (!f) return false;
  switch (f.rule) {
    case "tag":
      return notes41(p.name).tags.some((t) => norm(t) === norm(f.term));
    case "category":
      return p.g.includes(f.term);
    case "fav":
      return pref.fav.includes(p.name);
    case "recent":
      return Date.now() - Date.parse(p.pushed_at) < 30 * 86400000;
    case "unseen":
      return p.fresh;
    case "unused":
      return !hits(p);
    default:
      return f.names.includes(p.name);
  }
}
function path42(f) {
  const titles = [],
    seen = new Set();
  while (f && !seen.has(f.id)) {
    seen.add(f.id);
    titles.unshift(f.title);
    f = pref.folders.find((x) => x.id === f.parent);
  }
  return titles.join(" / ");
}
function folderFields(f) {
  const pairs = pref.folders
    .filter((a) => {
      let x = a;
      const seen = new Set();
      while (x && !seen.has(x.id)) {
        if (x === f) return false;
        seen.add(x.id);
        x = pref.folders.find((b) => b.id === x.parent);
      }
      return true;
    })
    .map((a) => [a.id, path42(a)]);
  return (
    field(
      "Dentro de",
      "parent42",
      opts([["", "Nivel principal"], ...pairs], f?.parent || ""),
    ) +
    field(
      "Contenido",
      "rule42",
      opts(
        [
          ["", "Selección manual"],
          ["fav", "Favoritos"],
          ["recent", "Actualizados en 30 días"],
          ["unseen", "Novedades pendientes"],
          ["unused", "Sin abrir"],
          ["tag", "Con una etiqueta"],
          ["category", "De una categoría"],
        ],
        f?.rule || "",
      ),
    ) +
    '<label id="termBox">Etiqueta<input maxlength="36" id="term42" value="' +
    esc(f?.term) +
    '"></label><div id="catBox">' +
    field(
      "Categoría",
      "cat42",
      opts(
        Object.keys(palette).map((v) => [v, v]),
        f?.term,
      ),
    ) +
    "</div>"
  );
}
function ruleVisibility() {
  const rule = $("rule42").value;
  $("termBox").hidden = rule !== "tag";
  $("catBox").hidden = rule !== "category";
  $("modal").querySelector(".checks").hidden = !!rule;
}
function folderDrop(n, id) {
  if (closed43(id)) return notice("Desbloquea la carpeta primero.");
  const f = pref.folders.find((f) => f.id === id);
  if (!f || f === folder()) return;
  if (f.rule) return notice("Esta carpeta se llena automáticamente.");
  if (activeFolder() && !folder().rule)
    folder().names = folder().names.filter((x) => x !== n);
  if (!f.names.includes(n)) f.names.push(n);
  savePrefs();
  render();
  buzz();
  notice("Movido a " + f.title);
}
function folderBar42() {
  return (
    [...pref.folders]
      .sort((a, b) => path42(a).localeCompare(path42(b), "es"))
      .map((f) =>
        button(
          "folder",
          f.rule ? "wand-magic-sparkles" : f.icon || "folder",
          path42(f),
          f.id,
          folderId === f.id,
          true,
        ),
      )
      .join("") +
    action("newFolder", "plus", "Nueva carpeta") +
    (folder()
      ? action("editFolder", "pen", "Editar") +
        action("duplicate42", "clone", "Duplicar")
      : "")
  );
}
function restoreOne(index) {
  const state = validatePrefs(backupList[index][1]);
  dialog(
    "Recuperar elementos",
    tip(
      "Recupera la configuración de un proyecto o una carpeta sin reemplazar las demás preferencias.",
    ) +
      field(
        "Proyecto",
        "oneProject",
        opts(items.filter(visible41).map((p) => [p.name, p.title])),
      ) +
      action("getProject", "rotate-left", "Restaurar proyecto", index) +
      (state.folders.length
        ? field(
            "Carpeta",
            "oneFolder",
            opts(state.folders.map((f) => [f.id, f.title])),
          ) + action("getFolder", "folder", "Restaurar carpeta", index)
        : ""),
  );
}
function projectRestore(index) {
  const state = validatePrefs(backupList[index][1]),
    n = $("oneProject").value;
  if (!n) return;
  for (const k of [
    "edits",
    "annotations",
    "accentMap",
    "seen",
    "visits",
    "hiddenAt",
  ])
    if (state[k][n]) pref[k][n] = state[k][n];
    else delete pref[k][n];
  for (const k of ["fav", "pins", "hidden"]) {
    pref[k] = pref[k].filter((v) => v !== n);
    if (state[k].includes(n)) pref[k].push(n);
  }
  for (const f of pref.folders) {
    const old = state.folders.find((a) => a.id === f.id);
    if (!old) continue;
    f.names = f.names.filter((v) => v !== n);
    if (old.names.includes(n)) f.names.push(n);
  }
  updateUI();
}

const bytes42 = (s) => new TextEncoder().encode(s);
const encode42 = (arr) => {
  let s = "";
  for (let i = 0; i < arr.length; i += 16384)
    s += String.fromCharCode(...arr.subarray(i, i + 16384));
  return btoa(s);
};
const decode42 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const random42 = (n) => crypto.getRandomValues(new Uint8Array(n));
async function derive42(password, salt) {
  const base = await crypto.subtle.importKey(
    "raw",
    bytes42(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt },
      base,
      256,
    ),
  );
}
async function backupCrypt(payload, pass, decrypt = false) {
  const salt = decrypt ? decode42(payload.salt) : random42(16),
    iv = decrypt ? decode42(payload.iv) : random42(12);
  if (salt.length !== 16 || iv.length !== 12) throw Error();
  const key = await crypto.subtle.importKey(
    "raw",
    await derive42(pass, salt),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
  const params = { name: "AES-GCM", iv };
  if (decrypt)
    return JSON.parse(
      new TextDecoder().decode(
        await crypto.subtle.decrypt(params, key, decode42(payload.data)),
      ),
    );
  const result = await crypto.subtle.encrypt(
    params,
    key,
    bytes42(JSON.stringify(payload)),
  );
  return {
    format: "sj42-aes-gcm",
    salt: encode42(salt),
    iv: encode42(iv),
    data: encode42(new Uint8Array(result)),
  };
}
function secretField(id, label, pin = false) {
  return (
    "<label>" +
    label +
    '<input type="password" autocomplete="off" ' +
    (pin ? 'inputmode="numeric" maxlength="12"' : 'maxlength="256"') +
    ' id="' +
    id +
    '"></label>'
  );
}
async function decrypt42(payload) {
  if (payload.format !== "sj42-aes-gcm") return payload;
  dialog(
    "Copia cifrada",
    secretField("decrypt42", "Contraseña de la copia") +
      '<button id="decryptBtn">Descifrar</button>',
  );
  const pass = await new Promise((resolve) => {
    $("decryptBtn").onclick = () => resolve($("decrypt42").value);
    $("modal").addEventListener("close", () => resolve(null), { once: true });
  });
  if (!pass) return null;
  const decoded = await backupCrypt(payload, pass, true);
  $("modal").close();
  return decoded;
}
let lastActive = Date.now(),
  failures = 0,
  blockedUntil = 0;
const pinConfig = () => read("guard42", null);
async function verifyPin(value) {
  const cfg = pinConfig();
  if (!cfg) return true;
  if (Date.now() < blockedUntil) return false;
  const ok = encode42(await derive42(value, decode42(cfg.salt))) === cfg.hash;
  if (!ok && ++failures >= 5) {
    blockedUntil = Date.now() + 30000;
    failures = 0;
  }
  if (ok) failures = 0;
  return ok;
}
function privacy42() {
  const cfg = pinConfig();
  dialog(
    "Privacidad",
    tip(
      "El PIN bloquea esta interfaz en este navegador. Los archivos locales y los enlaces públicos conservan su acceso habitual.",
    ) +
      checkbox(
        "randomPrivate",
        "Excluir privados del botón aleatorio",
        pref.noPrivate,
      ) +
      action(
        "discreet",
        "eye-slash",
        pref.discreet ? "Salir del modo discreto" : "Modo discreto",
      ) +
      (cfg ? action("lock42", "lock", "Bloquear ahora") : "") +
      action("guest42", "user", "Entrar como invitado") +
      tip(
        "El invitado usa una biblioteca temporal sin preferencias personales ni historial. Al salir, se vuelve a cargar la biblioteca principal.",
      ) +
      (cfg ? secretField("currentPin", "PIN actual", true) : "") +
      secretField("newPin", "Nuevo PIN de 4 a 12 cifras", true) +
      secretField("repeatPin", "Repetir PIN", true) +
      field(
        "Bloqueo por inactividad",
        "idle42",
        opts(
          [
            ["0", "Solo manual"],
            ["1", "1 minuto"],
            ["5", "5 minutos"],
            ["15", "15 minutos"],
            ["30", "30 minutos"],
          ],
          String(cfg?.minutes ?? 5),
        ),
      ) +
      action("setPin", "lock", "Guardar bloqueo") +
      (cfg ? action("removePin", "lock-open", "Quitar PIN") : "") +
      tip("Guarda tu PIN. No hay recuperación por correo."),
  );
}
async function setPin42(remove) {
  const current = $("currentPin")?.value,
    code = $("newPin").value,
    repeat = $("repeatPin").value,
    minutes = Number($("idle42").value);
  if (!(await verifyPin(current)))
    return alert("PIN incorrecto o demasiados intentos.");
  if (remove) {
    localStorage.removeItem(prefix43 + "guard42");
    $("modal").close();
    return;
  }
  if (!code && current) {
    save("guard42", { ...pinConfig(), minutes });
    $("modal").close();
    return;
  }
  if (!/^\d{4,12}$/.test(code) || code !== repeat)
    return alert("Los dos PIN deben coincidir y tener de 4 a 12 cifras.");
  const salt = random42(16),
    hash = encode42(await derive42(code, salt));
  if (!save("guard42", { salt: encode42(salt), hash, minutes }))
    return alert("No se ha podido guardar el PIN.");
  $("modal").close();
  lastActive = Date.now();
  notice("Bloqueo activado");
}
function lock42() {
  openedProjects44.clear();
  openedFolders.clear();
  if (guest || !pinConfig()) return;
  locked = true;
  stopViewer();
  $("stage").close();
  $("modal").close();
  $("preview42").hidden = true;
  document.body.classList.add("locked42");
  $("gate").hidden = false;
  $("pin42").value = "";
  $("pin42").focus();
}
async function unlock42() {
  $("unlock42").disabled = true;
  try {
    if (!(await verifyPin($("pin42").value))) {
      $("pinError").textContent =
        Date.now() < blockedUntil
          ? "Espera 30 segundos antes de volver a intentarlo."
          : "PIN incorrecto";
      return;
    }
    $("pinError").textContent = "";
    $("pin42").value = "";
    lastActive = Date.now();
    $("gate").hidden = true;
    document.body.classList.remove("locked42");
    locked = false;
    if (!booted) await boot41();
    else await sync41();
  } finally {
    $("unlock42").disabled = false;
  }
}
function startGuest() {
  if (booted) {
    sessionEnd();
    sessionStorage.setItem("guest42", "1");
    location.reload();
    return;
  }
  guest = true;
  locked = false;
  document.body.classList.remove("locked42");
  $("gate").hidden = true;
  document.body.classList.add("guest42");
  Object.assign(
    pref,
    clone(extras),
    clone(defaults42),
    clone(workspaceDefaults),
    {
      fav: [],
      hidden: [],
      folders: [],
      visits: {},
      edits: {},
      pins: [],
      order: [],
      size: 300,
      color: "#9475ff",
      theme: "dark",
      view: "grid",
      two: false,
      sort: "recent",
      discreet: true,
      resume: false,
    },
  );
  folderId = null;
  committed = clone(pref);
  booted = true;
  theme();
  refresh();
}
function start42() {
  $("gate").onsubmit = (e) => {
    e.preventDefault();
    unlock42();
  };
  $("guestLogin").onclick = startGuest;
  if (sessionStorage.getItem("guest42")) return startGuest();
  if (pinConfig()) return lock42();
  locked = false;
  document.body.classList.remove("locked42");
  boot41();
}
for (const event of ["pointerdown", "keydown", "pointermove", "wheel"])
  window.addEventListener(
    event,
    () => {
      if (!locked) lastActive = Date.now();
    },
    { passive: true },
  );
function idleCheck() {
  if (
    vaultKey &&
    pref.idle44 &&
    !locked &&
    Date.now() - lastActive > pref.idle44 * 60000
  ) {
    locked = true;
    document.body.classList.add("locked42");
    vaultQueue.finally(() => location.reload());
    return;
  }
  const mins = pinConfig()?.minutes;
  if (!guest && !locked && mins && Date.now() - lastActive >= mins * 60000)
    lock42();
}
document.addEventListener("visibilitychange", idleCheck);
setInterval(idleCheck, 5000);
window.addEventListener("storage", (e) => {
  if (e.key === prefix43 + "guard42" && !guest) {
    if (e.newValue) lock42();
    else if (locked) location.reload();
  }
});
window.addEventListener(
  "keydown",
  (e) => {
    if (locked) {
      e.stopImmediatePropagation();
      return;
    }
    if (
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === "y" &&
      !e.target.matches("input,textarea,[contenteditable]") &&
      !document.querySelector("dialog[open]")
    ) {
      e.preventDefault();
      stepHistory(true);
    }
  },
  true,
);
function localDay(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function logVisit(n, seconds = 0) {
  if (guest || locked) return;
  const entries = (pref.stats42[localDay()] ??= {});
  const r = (entries[n] ??= { hits: 0, seconds: 0 });
  if (seconds) r.seconds += seconds;
  else r.hits++;
}
let viewer = null;
function tickViewer() {
  if (!viewer) return;
  const now = performance.now(),
    delta = Math.floor((now - viewer.last) / 1000);
  if (delta > 0 && !viewer.paused && !locked && !guest) {
    for (const n of viewer.names) logVisit(n, Math.min(delta, 65));
    save41(false);
  }
  viewer.last = now;
  viewer.paused = document.hidden;
}
function stopViewer() {
  tickViewer();
  viewer = null;
}
function startViewer(names) {
  viewer = { names, last: performance.now(), paused: document.hidden };
}
document.addEventListener("visibilitychange", tickViewer);
setInterval(tickViewer, 60000);
window.addEventListener("pagehide", () => {
  stopViewer();
  sessionEnd();
});
function split42(p) {
  const others = items.filter(
    (q) =>
      visible41(q) &&
      !external43(q.name) &&
      q.name !== p.name &&
      q.name !== selfName,
  );
  dialog(
    "Comparar proyectos",
    tip("Junto a " + esc(p.title)) +
      field(
        "Segundo proyecto",
        "pair42",
        opts(others.map((q) => [q.name, q.title])),
      ) +
      action("showPair", "columns", "Abrir ambos", p.name),
  );
}
function showPair(n) {
  const ids = [n, $("pair42").value];
  if (!ids[1]) return;
  $("modal").close();
  const stage = $("stage");
  stage.classList.add("split42");
  stage.innerHTML =
    "<div>" +
    action("leave", "xmark", "Cerrar") +
    ids
      .map((id) =>
        link(
          items.find((p) => p.name === id),
          esc(items.find((p) => p.name === id).title) + " ↗",
        ),
      )
      .join("") +
    "</div>" +
    ids
      .map(
        (id) =>
          '<iframe title="' +
          esc(items.find((p) => p.name === id).title) +
          '" allow="fullscreen" src="' +
          url(id) +
          '"></iframe>',
      )
      .join("");
  stage.showModal();
  ids.forEach(recordVisit);
  startViewer(ids);
}
function statsTable() {
  const rows = [];
  for (const [d, values] of Object.entries(pref.stats42))
    for (const [n, v] of Object.entries(values)) {
      const p = items.find((p) => p.name === n && visible41(p));
      if (p) rows.push({ d, p, ...v });
    }
  return rows;
}
function report42(unit = "day") {
  const rows = statsTable(),
    days = {},
    groups = {};
  for (const r of rows) {
    days[r.d] = (days[r.d] || 0) + r.hits;
    const dt = new Date(r.d + "T12:00:00");
    dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
    const key =
      unit === "month" ? r.d.slice(0, 7) : unit === "week" ? localDay(dt) : r.d;
    const g = (groups[key] ??= { hits: 0, seconds: 0 });
    g.hits += r.hits;
    g.seconds += r.seconds;
  }
  const max = Math.max(1, ...Object.values(groups).map((g) => g.hits));
  const bars = Object.keys(groups)
    .sort()
    .reverse()
    .slice(0, 12)
    .map(
      (k) =>
        '<div class="bar41" style="--amount:' +
        (100 * groups[k].hits) / max +
        '%"><span>' +
        k +
        "</span><b>" +
        groups[k].hits +
        " visitas · " +
        groups[k].seconds +
        " s</b></div>",
    )
    .join("");
  const calendar = Array.from({ length: 112 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i - 111);
    const date = localDay(d),
      v = days[date] || 0;
    return (
      '<span title="' +
      date +
      " · " +
      v +
      ' visitas" style="--level:' +
      Math.min(100, v ? 30 + v * 14 : 0) +
      '%"></span>'
    );
  }).join("");
  const unused = items.filter(
    (p) =>
      visible41(p) &&
      Date.now() - (pref.visits[p.name]?.last || 0) > 30 * 86400000,
  );
  return (
    '<div class="row">' +
    [
      ["day", "Día"],
      ["week", "Semana"],
      ["month", "Mes"],
    ]
      .map(([k, l]) => button("period42", "calendar", l, k, k === unit, true))
      .join("") +
    "</div>" +
    (bars || tip("Los registros por fecha empiezan con la versión 4.2.")) +
    '<h3>Últimas 16 semanas</h3><div class="calendar42">' +
    calendar +
    "</div>" +
    tip(
      "Un color más intenso indica más aperturas. El tiempo cuenta segundos en el visor visible para cada proyecto abierto.",
    ) +
    items
      .filter(visible41)
      .map((p) => [
        p.title,
        rows.filter((r) => r.p === p).reduce((s, r) => s + r.seconds, 0),
      ])
      .filter((a) => a[1])
      .map(([name, s]) => "<p>" + esc(name) + " · " + s + " s</p>")
      .join("") +
    "<h3>Sin abrir en 30 días</h3>" +
    tip(unused.map((p) => esc(p.title)).join(" · ") || "Ninguno") +
    action("csv42", "download", "Exportar CSV")
  );
}
function csv42() {
  const safe = (v) =>
    '"' +
    String(v)
      .replace(/^([\s]*[=+@-])/, "'$1")
      .replaceAll('"', '""') +
    '"';
  const rows = [
    ["Fecha", "Proyecto", "Aperturas", "Segundos en visor"],
    ...statsTable().map((r) => [r.d, r.p.title, r.hits, r.seconds]),
  ];
  const a = document.createElement("a");
  a.download = "actividad.csv";
  a.href = URL.createObjectURL(
    new Blob(
      ["\ufeff" + rows.map((row) => row.map(safe).join(";")).join("\r\n")],
      { type: "text/csv;charset=utf-8" },
    ),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

function slider42(label, id, min, max, value) {
  return (
    '<label class="range42">' +
    label +
    '<input id="' +
    id +
    '" type="range" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    value +
    '"></label>'
  );
}
function cropWidget(p) {
  return (
    '<div class="crop42"><canvas id="crop42" width="840" height="420" aria-label="Arrastra para encuadrar"></canvas>' +
    slider42("Zoom", "zoom42", 100, 350, 100) +
    slider42("Horizontal", "x42", -100, 100, 0) +
    slider42("Vertical", "y42", -100, 100, 0) +
    '</div><label>Color del proyecto <input type="color" id="projectColor" value="' +
    (pref.accentMap[p.name] || palette[p.g[0]] || pref.color) +
    '"></label>' +
    checkbox("customColor", "Aplicar color propio", !!pref.accentMap[p.name])
  );
}
function draw42(canvas, img, z = 1, x = 0, y = 0) {
  const w = canvas.width,
    h = canvas.height;
  const ratio = Math.max(w / img.width, h / img.height) * z,
    dw = img.width * ratio,
    dh = img.height * ratio;
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, w, h);
  context.drawImage(
    img,
    ((w - dw) * (1 - x)) / 2,
    ((h - dh) * (1 - y)) / 2,
    dw,
    dh,
  );
  return [dw - w, dh - h];
}
async function file42(file) {
  if (
    !file ||
    file.size > 16000000 ||
    !/^image\/(jpeg|png|webp)$/.test(file.type)
  )
    throw Error();
  return createImageBitmap(file);
}
function enableCrop(p) {
  const canvas = $("crop42"),
    apply = document.querySelector('[data-do="apply"]');
  let img = null,
    offset = [0, 0],
    point,
    sequence = 0;
  function paint(change = true) {
    if (!img || !canvas.isConnected) return;
    offset = draw42(
      canvas,
      img,
      Number($("zoom42").value) / 100,
      Number($("x42").value) / 100,
      Number($("y42").value) / 100,
    );
    if (change) canvas.dataset.edited = "1";
  }
  async function load(file) {
    const token = ++sequence;
    apply.disabled = true;
    try {
      let src = file;
      if (!src) {
        if (!p.image) {
          canvas.parentNode.hidden = true;
          return;
        }
        const res = await fetch(imageUrl(p), {
          signal: AbortSignal.timeout(6500),
        });
        if (!res.ok) throw Error();
        src = await res.blob();
      }
      const next = file
        ? await file42(src)
        : await createImageBitmap(src).catch(async () => {
            const image = new Image();
            image.src = imageUrl(p);
            await image.decode();
            return image;
          });
      if (!canvas.isConnected || token !== sequence) {
        next.close?.();
        return;
      }
      img?.close?.();
      img = next;
      canvas.parentNode.hidden = false;
      $("zoom42").value = 100;
      $("x42").value = $("y42").value = 0;
      paint(!!file);
    } catch {
      if (token === sequence) {
        if (!img) canvas.parentNode.hidden = true;
        if (file) alert("Elige una imagen PNG, JPEG o WebP de hasta 16 MB.");
      }
    } finally {
      if (token === sequence) apply.disabled = false;
    }
  }
  $("upload").onchange = (e) => load(e.target.files[0]);
  $("projectColor").oninput = () => ($("customColor").checked = true);
  for (const k of ["zoom42", "x42", "y42"]) $(k).oninput = () => paint();
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    point = [e.clientX, e.clientY, +$("x42").value, +$("y42").value];
  };
  canvas.onpointermove = (e) => {
    if (!point) return;
    const scale = canvas.width / canvas.clientWidth;
    if (offset[0] > 1)
      $("x42").value =
        point[2] + (200 * (e.clientX - point[0]) * scale) / offset[0];
    if (offset[1] > 1)
      $("y42").value =
        point[3] + (200 * (e.clientY - point[1]) * scale) / offset[1];
    paint();
  };
  canvas.onlostpointercapture = () => (point = null);
  load();
}
let batchFiles = [];
function filePicker42(files) {
  batchFiles = [...files].slice(0, 40);
  if (!batchFiles.length) return;
  const list = items.filter(visible41);
  dialog(
    "Importar portadas",
    tip(
      "Asigna cada archivo a un proyecto. Se comprimirán en este dispositivo. Máximo 40 imágenes por lote.",
    ) +
      batchFiles
        .map((file, i) => {
          const stem = norm(file.name.replace(/\.[^.]+$/, ""));
          const target = list.find((p) =>
            [norm(p.title), norm(p.name)].includes(stem),
          );
          return field(
            esc(file.name),
            "image" + i,
            opts(
              [["", "Omitir"], ...list.map((p) => [p.name, p.title])],
              target?.name || "",
            ),
          );
        })
        .join("") +
      action("saveFiles", "check", "Guardar portadas"),
  );
}
async function saveFiles(b) {
  const pairs = batchFiles
    .map((file, i) => [file, $("image" + i).value])
    .filter((a) => a[1]);
  if (!pairs.length) return alert("Selecciona al menos un proyecto.");
  if (new Set(pairs.map((a) => a[1])).size !== pairs.length)
    return alert("Selecciona proyectos distintos.");
  b.disabled = true;
  try {
    const edits = {};
    for (const [file, n] of pairs) {
      const bitmap = await file42(file),
        canvas = document.createElement("canvas");
      canvas.width = 840;
      canvas.height = 420;
      draw42(canvas, bitmap);
      bitmap.close();
      edits[n] = {
        title: items.find((p) => p.name === n).title,
        image: canvas.toDataURL("image/webp", 0.8),
      };
    }
    if (!b.isConnected) return;
    Object.assign(pref.edits, edits);
    batchFiles = [];
    updateUI();
    notice("Portadas importadas");
  } catch {
    alert(
      "Revisa el tamaño y el formato de las imágenes. No se aplicaron cambios.",
    );
  } finally {
    b.disabled = false;
  }
}
const pageNames = [
  "Apariencia",
  "Biblioteca",
  "Sincronización",
  "Privacidad",
  "Almacenamiento",
  "Avanzado",
];
const pageIcons = [
  "palette",
  "layer-group",
  "rotate",
  "lock",
  "database",
  "sliders",
];
function menu42(i = 0) {
  if (guest)
    return dialog(
      "Modo invitado",
      tip("Los cambios de esta sesión no se guardan.") +
        action("exitGuest", "right-from-bracket", "Salir del modo invitado"),
    );
  activeMenu = pageNames[i];
  const pages = [
    () =>
      field(
        "Tema",
        "theme42",
        opts(
          [
            ["dark", "Oscuro"],
            ["light", "Claro"],
            ["auto", "Sistema"],
          ],
          pref.theme,
        ),
      ) +
      field(
        "Estilo",
        "design42",
        opts(
          [
            ["classic", "Clásico"],
            ["amoled", "AMOLED"],
            ["crystal", "Cristal"],
            ["minimal", "Minimalista"],
          ],
          pref.design,
        ),
      ) +
      '<label>Color de acento <input id="color" type="color" value="' +
      pref.color +
      '"></label>' +
      action("default", "rotate-left", "Restablecer color") +
      slider42("Transparencia", "glass", 0, 100, pref.glass) +
      slider42("Sombras", "shadow", 0, 100, pref.shadow) +
      slider42("Efectos", "effects", 0, 100, pref.effects) +
      controls(
        action("style44", "swatchbook", "Temas y distribución") +
          action("look43", "palette", "Identidad y efectos") +
          action("mobile43", "mobile", "Móvil y rendimiento") +
          action("admin43", "gauge", "Administración") +
          action("look", "image", "Fondos y tarjetas"),
        action("importImages", "images", "Importar portadas"),
        action(
          "two",
          "table-cells",
          pref.two ? "Una columna móvil" : "Dos columnas móviles",
        ),
      ),
    () =>
      checkbox("freeze", "Bloquear orden de tarjetas", pref.freeze) +
      checkbox("resume", "Recuperar última sesión", pref.resume) +
      checkbox("vibrate", "Vibración táctil si está disponible", pref.vibrate) +
      controls(
        action("newFolder", "folder-plus", "Nueva carpeta"),
        action("hidden", "eye-slash", "Papelera (" + pref.hidden.length + ")"),
        action("duplicates", "clone", "Posibles duplicados"),
        action("stats", "chart-simple", "Estadísticas"),
      ) +
      "<h3>Orden de navegación</h3>" +
      pref.nav
        .map(
          (label, j) =>
            '<div class="asset41"><span>' +
            label +
            "</span>" +
            (j ? button("navUp", "arrow-up", "Subir " + label, label) : "") +
            (j < 4
              ? button("navDown", "arrow-down", "Bajar " + label, label)
              : "") +
            "</div>",
        )
        .join(""),
    () =>
      field(
        "Consulta automática",
        "interval42",
        opts(
          [
            ["0", "Solo manual"],
            ...[5, 10, 15, 30, 60].map((n) => [String(n), n + " minutos"]),
          ],
          String(pref.interval),
        ),
      ) +
      checkbox("warm41", "Precargar favoritos públicos", pref.prefetch) +
      diagnostics42() +
      action("cache", "rotate", "Renovar caché"),
    () =>
      action("security43", "shield", "Carpetas y cifrado") +
      tip("La privacidad se configura por navegador.") +
      controls(
        action("privacy42", "lock", "PIN, bloqueo e invitado"),
        action(
          "discreet",
          "eye-slash",
          pref.discreet ? "Salir del modo discreto" : "Modo discreto",
        ),
        action("clear", "trash", "Borrar visitas y estadísticas"),
        action("clearQueries", "clock", "Borrar búsquedas"),
      ),
    () =>
      controls(
        action("storage41", "database", "Espacio y recuperación"),
        action("backupNow", "floppy-disk", "Crear copia local"),
        action("export", "download", "Exportar copia"),
        action("import", "upload", "Importar copia"),
      ) +
      tip(
        "Las copias locales incluyen los datos personales y se guardan en este navegador. Para cifrar una copia descargable, elige Exportar.",
      ) +
      '<input type="file" accept=".json" id="backup" hidden>',
    () =>
      controls(
        action("keys41", "keyboard", "Atajos"),
        action("log41", "clock", "Historial de versiones"),
        action("install", "download", "Instalar aplicación"),
      ) + diagnostics42(),
  ];
  dialog(
    "Ajustes",
    '<div class="set42"><div class="side42">' +
      pageNames
        .map((n, j) => button("menu42", pageIcons[j], n, j, i === j, true))
        .join("") +
      '</div><div class="page42"><h3>' +
      activeMenu +
      "</h3>" +
      pages[i]() +
      "</div></div><p>Mis páginas · 4.4</p>",
  );
  $("modal").classList.add("wide42");
  if (matchMedia("(max-width:760px)").matches) {
    const nav = document.querySelector(".side42");
    nav.innerHTML = field(
      "Sección",
      "menu43",
      opts(
        pageNames.map((v, j) => [String(j), v]),
        String(i),
      ),
    );
    $("menu43").onchange = (e) => menu42(+e.target.value);
  }
  for (const k of [
    "freeze",
    "resume",
    "vibrate",
    "theme42",
    "design42",
    "interval42",
    "glass",
    "shadow",
    "effects",
  ]) {
    const el = $(k);
    if (!el) continue;
    const prop = k.replace(/42$/, "");
    const adjust = () => {
      if (k === "theme42" || k === "design42") {
        pref.scheme44 = "default";
        applyDesign44();
      }
      pref[prop] =
        el.type === "checkbox"
          ? el.checked
          : typeof pref[prop] === "number"
            ? Number(el.value)
            : el.value;
      theme();
      visual42();
    };
    if (el.type === "range") el.oninput = adjust;
    el.onchange = () => {
      adjust();
      savePrefs();
      if (k === "interval42") reschedule42();
      if (!pref.resume) localStorage.removeItem(sessionKey43);
    };
  }
}
const problems = [];
function diagnostics42() {
  const last = read("lastOk", read("snapshot", {})?.time);
  return (
    "<h3>Diagnóstico</h3>" +
    tip(
      "Última consulta correcta · " +
        (last ? new Date(last).toLocaleString("es") : "Sin registro"),
    ) +
    '<p id="quota42"></p>' +
    tip(
      (navigator.onLine ? "Con conexión" : "Sin conexión") +
        " · " +
        (db41 ? "IndexedDB" : "Almacenamiento básico") +
        " · " +
        items.length +
        " proyectos",
    ) +
    tip(esc($("status").textContent)) +
    tip(
      esc(
        [
          ...problems,
          ...items
            .filter((p) => p.bad && visible41(p))
            .map((p) => "Revisar " + p.title),
        ]
          .slice(-6)
          .join(" · ") || "Sin errores registrados en esta sesión.",
      ),
    )
  );
}
setInterval(() => {
  if ($("quota42"))
    $("quota42").textContent = limited()
      ? "Cuota agotada. Nuevo intento en " +
        Math.ceil((read("retry", 0) - Date.now()) / 60000) +
        " min."
      : "Sin espera por cuota.";
}, 1000);
let schedule;
function reschedule42() {
  clearInterval(schedule);
  if (pref.interval && !guest)
    schedule = setInterval(
      () => {
        if (!locked && !document.hidden) refresh();
      },
      Math.max(pref.power ? 60 : 0, pref.interval) * 60000,
    );
}
async function refresh(manual = false) {
  if (!booted || locked) return;
  const run = async () => refreshCore(manual);
  if (navigator.locks)
    return navigator.locks.request("mis-paginas-refresh", run);
  return run();
}
function buzz() {
  if (pref.vibrate && navigator.vibrate) navigator.vibrate(9);
}
function visual42() {
  const root = document.documentElement;
  root.dataset.design = pref.design;
  root.style.setProperty(
    "--glass42",
    Math.round(100 - pref.glass * 0.56) + "%",
  );
  root.style.setProperty("--shade42", pref.shadow / 165);
  root.style.setProperty("--motion42", pref.effects * 3 + "ms");
  root.style.setProperty("--zoom42", 1 + pref.effects / 1600);
}
function extraRender42() {
  visual42();
  clearPreview();
  for (const el of $("grid").querySelectorAll("article")) {
    const n = el.dataset.name,
      c = pref.accentMap[n];
    if (c) el.style.setProperty("--tone", c);
    el.style.borderLeftColor = c || el.dataset.color43 || "";
    el.draggable = !pref.freeze && tab !== "Historial";
  }
  visual43();
  const invisible = [...selected].filter(
    (n) => !filtered.some((p) => p.name === n),
  );
  if (selecting && invisible.length)
    $("batch41").insertAdjacentHTML(
      "beforeend",
      action(
        "unselectHidden",
        "eye-slash",
        "Deseleccionar " + invisible.length + " fuera de vista",
      ),
    );
  if (guest)
    $("batch41").insertAdjacentHTML(
      "afterbegin",
      action("exitGuest", "right-from-bracket", "Salir de invitado"),
    );
  if (globalMode)
    $("batch41").insertAdjacentHTML(
      "afterbegin",
      action("global42", "globe", "Salir de búsqueda global"),
    );
  $("global42").classList.toggle("on", globalMode);
  if (
    tab === "Biblioteca" &&
    !$("search").value &&
    !selecting &&
    !globalMode &&
    category === "Todos"
  ) {
    const recents = items
      .filter((p) => visible41(p) && hits(p))
      .sort((a, b) => pref.visits[b.name].last - pref.visits[a.name].last)
      .slice(0, 4);
    if (recents.length)
      $("batch41").insertAdjacentHTML(
        "beforeend",
        "<span>Recientes</span>" +
          recents
            .map((p) => link(p, icon("clock") + " " + esc(p.title)))
            .join(""),
      );
  }
  updateHistoryButtons();
}
function clearPreview() {
  clearTimeout(hoverTimer);
  $("preview42").hidden = true;
}
document.addEventListener("pointerover", (e) => {
  const el = e.target.closest(".preview");
  if (
    !el ||
    e.pointerType !== "mouse" ||
    el.contains(e.relatedTarget) ||
    selecting ||
    locked ||
    pref.power ||
    !pref.effects ||
    innerWidth < 900
  )
    return;
  clearPreview();
  const n = el.parentNode.dataset.name;
  hoverTimer = setTimeout(() => {
    const p = items.find((p) => p.name === n);
    if (
      !p?.image ||
      !el.isConnected ||
      !el.matches(":hover") ||
      document.querySelector("dialog[open]") ||
      dragging
    )
      return;
    const box = $("preview42"),
      r = el.getBoundingClientRect();
    box.innerHTML = cover(p, false) + "<b>" + esc(p.title) + "</b>";
    box.hidden = false;
    box.style.left =
      (r.right + 440 < innerWidth ? r.right + 12 : Math.max(10, r.left - 430)) +
      "px";
    box.style.top =
      Math.min(innerHeight - 300, Math.max(10, r.top - 20)) + "px";
  }, 750);
});
document.addEventListener("pointerout", (e) => {
  const el = e.target.closest(".preview");
  if (el && !el.contains(e.relatedTarget)) clearPreview();
});
window.addEventListener("scroll", clearPreview, true);
document.addEventListener("dragstart", clearPreview);
$("files42").onchange = (e) => filePicker42(e.target.files);
document.addEventListener(
  "click",
  (e) => {
    if (guest && e.target.closest('button[data-do="discreet"]')) {
      e.stopImmediatePropagation();
      notice("Modo invitado activo");
    }
  },
  true,
);

function context42(e) {
  const el = e.target.closest("article");
  if (!el) return;
  e.preventDefault();
  if (touch41?.held) return;
  more(items.find((p) => p.name === el.dataset.name));
  if (innerWidth < 761) return;
  const d = $("modal");
  d.classList.add("context42");
  d.style.left =
    Math.max(6, Math.min(e.clientX, innerWidth - d.offsetWidth - 8)) + "px";
  d.style.top =
    Math.max(6, Math.min(e.clientY, innerHeight - d.offsetHeight - 8)) + "px";
}
$("modal").addEventListener("click", (e) => {
  if (e.target === $("modal") && e.target.classList.contains("context42"))
    e.target.close();
});
document.addEventListener("dragover", (e) => {
  if (!dragging) return;
  const el = e.target.closest("article,[data-do=folder]");
  document
    .querySelectorAll(".target42")
    .forEach((x) => x.classList.remove("target42"));
  if (el) {
    e.preventDefault();
    el.classList.add("target42");
  }
});
document.addEventListener("drop", (e) => {
  const f = e.target.closest("[data-do=folder]");
  if (f && dragging) {
    e.preventDefault();
    folderDrop(dragging, f.dataset.id);
  }
});
document.addEventListener("dragend", () =>
  document
    .querySelectorAll(".target42")
    .forEach((x) => x.classList.remove("target42")),
);
