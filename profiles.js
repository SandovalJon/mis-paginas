"use strict";
const local43 = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    localStorage.setItem(k, v);
  },
};
const profileList = () =>
  JSON.parse(
    local43.get("sj43-profiles") || '[{"id":"home","name":"Principal"}]',
  );
const profileId =
  profileList().find((p) => p.id === sessionStorage.getItem("profile43"))?.id ||
  "home";
const prefix43 = profileId === "home" ? "sj3-" : "sj43-" + profileId + "-";
const database43 =
  profileId === "home" ? "sandoval-library-41" : "sj43-" + profileId;
const sessionKey43 = profileId === "home" ? "sj42-last" : prefix43 + "session";
const scoped43 = (k) =>
  ["lastOk", "snapshot", "retry", "checked42", "data"].includes(k)
    ? "sj3-" + k
    : prefix43 + k;
const workspaceDefaults = {
  mobileView: "",
  scheme44: "default",
  radius44: 18,
  rail44: false,
  smart44: false,
  swipe44: true,
  pinch44: true,
  hold44: true,
  collapse44: true,
  saved44: [],
  locks44: {},
  events44: [],
  idle44: 0,
  trash44: 0,
  auto44: 0,
  excluded44: [],
  external: [],
  labels43: {},
  spaces: [],
  space: "",
  guards: {},
  power: false,
  hideCovers: true,
  blurLock: false,
  oneHand: false,
  columns: 1,
  floating: "top41",
  hints: true,
  autoColor: false,
  brand: "SandovalJon",
  logo: "",
  font: "system",
  scale: 100,
  trim: false,
  motion: false,
  depth: false,
  edge: "round",
  welcome: false,
  fastRefresh: 10,
};
let vaultKey = null,
  vaultMeta = null,
  vaultQueue = Promise.resolve(),
  vaultBusy = false;
const openedFolders = new Set();
function profileDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(database43, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("library");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
const req43 = (r) =>
  new Promise((ok, fail) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
const tx43 = (t) =>
  new Promise((ok, fail) => {
    t.oncomplete = ok;
    t.onabort = () => fail(t.error);
  });
async function encrypted43(obj, key = vaultKey) {
  const iv = random42(12),
    data = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      bytes42(JSON.stringify(obj)),
    );
  return { iv: encode42(iv), data: encode42(new Uint8Array(data)) };
}
async function plain43(record, key = vaultKey) {
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: decode42(record.iv) },
    key,
    decode42(record.data),
  );
  return JSON.parse(new TextDecoder().decode(decrypted));
}
const importMaster = (s) =>
  crypto.subtle.importKey("raw", decode42(s), "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
async function get43(db, name) {
  return req43(db.transaction("library").objectStore("library").get(name));
}
async function write43(db, changes, remove, expected) {
  const tx = db.transaction("library", "readwrite"),
    s = tx.objectStore("library");
  // No reemplazar cambios hechos en otra pestaña durante la conversión.
  const check = s.get("current");
  check.onsuccess = () => {
    if (!same42(check.result, expected)) {
      tx.abort();
      return;
    }
    for (const k of remove) s.delete(k);
    for (const [k, v] of changes) s.put(v, k);
  };
  return tx43(tx);
}
function exclusive43(run) {
  return navigator.locks
    ? navigator.locks.request(database43 + "-vault", run)
    : run();
}
async function entries43(db) {
  const store = db.transaction("library").objectStore("library");
  const [keys, values] = await Promise.all([
    req43(store.getAllKeys()),
    req43(store.getAll()),
  ]);
  return keys.map((k, i) => [k, values[i]]);
}
function secureSave(next, old, baseline) {
  vaultQueue = vaultQueue
    .then(() =>
      exclusive43(async () => {
        const prev = await get43(db41, "current");
        if (!prev?.iv) throw Error();
        const existing = await plain43(prev);
        const state = baseline ? delta42(existing, baseline, next) : next;
        const changes = [["current", await encrypted43(state)]],
          remove = [];
        if (old) {
          const keys = await req43(
            db41.transaction("library").objectStore("library").getAllKeys(),
          );
          remove.push(
            ...keys
              .filter((k) => k.startsWith("backup-"))
              .sort()
              .reverse()
              .slice(5),
          );
          changes.push([
            "backup-" + Date.now() + "-" + crypto.randomUUID(),
            prev,
          ]);
        }
        await write43(db41, changes, remove, prev);
        save("changed", crypto.randomUUID());
      }),
    )
    .catch(() =>
      notice("No se pudo guardar el cambio cifrado. Comprueba el espacio."),
    );
  return true;
}
async function begin43() {
  if (sessionStorage.getItem("guest42")) return startGuest();
  try {
    const db = await profileDB();
    vaultMeta = await get43(db, "vault43");
    db.close();
  } catch {
    if (local43.get(prefix43 + "vault"))
      return alert("No se pudo abrir el perfil cifrado.");
  }
  if (!vaultMeta) return start42();
  const gate = $("gate");
  gate.hidden = false;
  const original = gate.innerHTML;
  gate.innerHTML =
    "<h1>Perfil cifrado</h1>" +
    secretField("vaultPass", "Contraseña o clave de recuperación") +
    '<p id="error43"></p><button type="submit">Descifrar</button><button type="button" id="switch43">Cambiar perfil</button>';
  const others = profileList().filter((p) => p.id !== profileId);
  $("switch43").hidden = !others.length;
  $("switch43").onclick = () => {
    for (const p of others) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = p.name;
      btn.onclick = () => {
        sessionStorage.setItem("profile43", p.id);
        location.reload();
      };
      gate.append(btn);
    }
    $("switch43").hidden = true;
  };
  gate.onsubmit = async (e) => {
    e.preventDefault();
    const pass = $("vaultPass").value;
    const recovery = pass.startsWith("SJ43-") && pass.length === 49;
    const btn = gate.querySelector("[type=submit]");
    btn.disabled = true;
    try {
      const raw = await backupCrypt(
        recovery ? vaultMeta.recovery : vaultMeta.secret,
        pass,
        true,
      );
      vaultKey = await importMaster(raw);
      const test = await profileDB();
      await plain43(await get43(test, "current"));
      test.close();
      gate.innerHTML = original;
      gate.hidden = true;
      start42();
    } catch {
      $("error43").textContent =
        "Contraseña o clave incorrecta. Comprueba los datos.";
      btn.disabled = false;
    }
  };
}
function encryption43() {
  if (!db41) return alert("El cifrado local requiere IndexedDB.");
  dialog(
    "Cifrado del perfil",
    tip(
      "Protege tus preferencias, imágenes, enlaces personales, notas, estadísticas y copias locales. El catálogo público, los archivos descargados y los nombres de perfil quedan fuera. Cierra las demás pestañas de este perfil antes de continuar.",
    ) +
      (vaultKey
        ? secretField("oldSecret", "Contraseña o clave de recuperación") +
          action("unseal43", "lock-open", "Desactivar cifrado")
        : secretField("secret43", "Contraseña de al menos 12 caracteres") +
          secretField("again43", "Repetir contraseña") +
          tip(
            "Guarda la clave de recuperación fuera del navegador. Si pierdes las dos claves no podrás recuperar estos datos.",
          ) +
          action("seal43", "lock", "Generar clave de recuperación")),
  );
}
let preparation43;
async function prepare43() {
  const pass = $("secret43").value;
  if (
    pass.length < 12 ||
    pass !== $("again43").value ||
    pass.startsWith("SJ43-")
  )
    return alert(
      "Usa una contraseña de al menos 12 caracteres, sin el prefijo SJ43-, y repítela.",
    );
  const raw = encode42(random42(32)),
    key = await importMaster(raw),
    rescue = "SJ43-" + encode42(random42(32));
  preparation43 = {
    key,
    meta: {
      secret: await backupCrypt(raw, pass),
      recovery: await backupCrypt(raw, rescue),
    },
  };
  dialog(
    "Guarda esta clave",
    tip(
      "Cópiala ahora. Permite abrir todo el perfil. No se incluye en el ZIP ni se guarda en texto legible.",
    ) +
      '<textarea readonly id="rescue43">' +
      rescue +
      "</textarea>" +
      checkbox("got43", "He guardado la clave de recuperación", false) +
      action("confirmSeal", "lock", "Activar cifrado"),
  );
}
async function convert43(seal) {
  if (seal && !$("got43").checked)
    return alert("Guarda la clave antes de continuar.");
  const pass = $("oldSecret")?.value;
  if (!seal)
    await backupCrypt(
      pass.startsWith("SJ43-") ? vaultMeta.recovery : vaultMeta.secret,
      pass,
      true,
    );
  vaultBusy = true;
  await vaultQueue;
  await exclusive43(async () => {
    if (seal) await loadAssets();
    const entries = await entries43(db41),
      changes = [],
      remove = [];
    if (
      !entries.some(([k]) => k === "current") ||
      entries.some(([k]) => k === "vault43") === seal
    )
      throw Error();
    const expected = clone(entries.find(([k]) => k === "current")[1]);
    for (const [k, v] of entries) if (k.startsWith("asset:")) assets.set(k, v);
    for (const [k, v] of entries) {
      if (k.startsWith("asset:")) remove.push(k);
      if (k === "current" || k.startsWith("backup-")) {
        changes.push([
          k,
          seal
            ? await encrypted43(expand42(v), preparation43.key)
            : await plain43(v),
        ]);
      }
    }
    if (seal) changes.push(["vault43", preparation43.meta]);
    else remove.push("vault43");
    await write43(db41, changes, remove, expected);
  });
  try {
    localStorage.removeItem(prefix43 + "prefs");
    localStorage.removeItem(sessionKey43);
    sessionStorage.removeItem(lastView);
    if (profileId === "home") {
      localStorage.removeItem("sj42-last");
      sessionStorage.removeItem("sj42-view");
    }
    localStorage.setItem(prefix43 + "vault", seal ? "1" : "");
    save("vaultChange", crypto.randomUUID());
  } finally {
    location.reload();
  }
}
window.addEventListener("storage", (e) => {
  if (e.key === prefix43 + "vaultChange") location.reload();
});
