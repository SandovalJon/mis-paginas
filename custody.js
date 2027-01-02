"use strict";
let candidate44,
  cloud44,
  maintenance44 = false;
const time44 = (t) =>
  new Date(t).toLocaleString("es", { dateStyle: "short", timeStyle: "short" });
const fmt44 = (n) =>
  n < 1024
    ? n + " B"
    : n < 1048576
      ? (n / 1024).toFixed(1) + " KB"
      : (n / 1048576).toFixed(2) + " MB";
const bytesImage44 = (s) =>
  imageData(s)
    ? Math.floor((s.split(",")[1].replace(/=+$/, "").length * 3) / 4)
    : 0;
const sections44 = {
  ...groups41,
  privacy: [
    "guards",
    "locks44",
    "excluded44",
    "hideCovers",
    "blurLock",
    "idle44",
    "trash44",
    "auto44",
    "space",
    "events44",
  ],
};
const sectionName44 = (k) => groupNames[k] || "Privacidad y perfil";
function log44() {
  if (!committed) return;
  const keys = Object.keys(sections44).filter((k) =>
    sections44[k].some(
      (n) => n !== "events44" && !same42(committed[n], pref[n]),
    ),
  );
  if (keys.length)
    pref.events44 = [
      time44(Date.now()) + " · " + keys.map(sectionName44).join(", "),
      ...pref.events44,
    ].slice(0, 60);
}
function timeline44(offset = 0) {
  const today = new Date(),
    month = new Date(today.getFullYear(), today.getMonth() + offset, 1),
    rows = statsTable(),
    days = {},
    rank = {};
  for (const r of rows) {
    if (!r.d.startsWith(localDay(month).slice(0, 7))) continue;
    days[r.d] = (days[r.d] || 0) + r.hits;
    rank[r.p.name] = (rank[r.p.name] || 0) + r.hits;
  }
  const top = Math.max(1, ...Object.values(days)),
    high = Math.max(1, ...Object.values(rank));
  let cells =
    ["L", "M", "X", "J", "V", "S", "D"]
      .map((v) => "<span>" + v + "</span>")
      .join("") + "<i></i>".repeat((month.getDay() + 6) % 7);
  for (
    let d = 1;
    d <= new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    d++
  ) {
    const k = localDay(new Date(month.getFullYear(), month.getMonth(), d)),
      v = days[k] || 0;
    cells +=
      '<button data-do="day44" data-id="' +
      k +
      '" aria-label="' +
      k +
      " · " +
      v +
      ' visitas" style="--level:' +
      Math.round(8 + (v / top) * 65) +
      '%">' +
      d +
      "</button>";
  }
  dialog(
    "Actividad",
    '<div class="month44">' +
      button("timeline44", "chevron-left", "Mes anterior", offset - 1) +
      "<strong>" +
      month.toLocaleDateString("es", { month: "long", year: "numeric" }) +
      "</strong>" +
      (offset < 0
        ? button("timeline44", "chevron-right", "Mes siguiente", offset + 1)
        : "<span></span>") +
      '</div><div class="calendar44">' +
      cells +
      '</div><div id="day44" aria-live="polite">' +
      tip("Selecciona un día para consultar las visitas.") +
      "</div><h3>Más abiertos del mes</h3>" +
      (Object.entries(rank)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(
          ([n, v]) =>
            '<button class="rank44" data-do="project43" data-id="' +
            esc(n) +
            '" style="--level:' +
            Math.round((v / high) * 100) +
            '%">' +
            esc(items.find((p) => p.name === n).title) +
            " · " +
            v +
            "</button>",
        )
        .join("") || tip("Sin actividad registrada en este mes.")) +
      action("stats", "chart-simple", "Informes y CSV"),
  );
}
function inbox44() {
  const list = items.filter(visible41);
  const group = (title, arr) =>
    "<h3>" +
    title +
    " · " +
    arr.length +
    "</h3>" +
    arr
      .map((p) =>
        action("detail", "arrow-up-right-from-square", p.title, p.name),
      )
      .join("");
  dialog(
    "Notificaciones",
    tip(esc(read("changes43", "Sin cambios registrados en el catálogo."))) +
      group(
        "Novedades",
        list.filter((p) => p.fresh),
      ) +
      group(
        "Revisar enlaces",
        list.filter((p) => p.bad),
      ) +
      group(
        "Sin actualizar en 90 días",
        list.filter(
          (p) =>
            !external43(p.name) &&
            Date.parse(p.pushed_at) < Date.now() - 90 * 86400000 &&
            pref.labels43[p.name]?.state !== 2,
        ),
      ) +
      "<h3>Cambios locales</h3>" +
      (pref.events44.map((e) => tip(esc(e))).join("") ||
        tip("Todavía no hay cambios.")) +
      action("changelog44", "clock", "Versiones de la biblioteca"),
  );
}
async function cacheInfo44() {
  const rows = [];
  if (!window.caches) return rows;
  for (const key of (await caches.keys()).filter((k) =>
    k.startsWith("mis-paginas-"),
  )) {
    const cache = await caches.open(key);
    for (const r of await cache.keys()) {
      if (
        !r.url.startsWith(new URL("./", document.baseURI).href) ||
        !/\/(covers|portadas)\//.test(new URL(r.url).pathname)
      )
        continue;
      const res = await cache.match(r);
      if (res) rows.push({ key, url: r.url, size: (await res.blob()).size });
    }
  }
  return rows;
}
async function health44() {
  const list = items.filter(visible41),
    bad = list.filter((p) => p.bad && !p.locked),
    images = Object.values(pref.edits)
      .map((e) => e.image)
      .concat(pref.logo, pref.background),
    size = [...new Set(images)].reduce((n, v) => n + bytesImage44(v), 0);
  const rows = await cacheInfo44(),
    cached = rows.reduce((n, v) => n + v.size, 0);
  if (locked) return;
  const report = {
    version,
    build: build44,
    fecha: new Date().toISOString(),
    conexion: navigator.onLine,
    almacenamiento: !!db41,
    cifrado: !!vaultKey,
    visibles: list.length,
    fallos: bad.length,
    imagenesBytes: size,
    cachePortadasBytes: cached,
    estado: $("status").textContent,
  };
  dialog(
    "Diagnóstico",
    "<h3>" +
      (!navigator.onLine
        ? "Sin conexión"
        : !db41 || bad.length || !$("sync").classList.contains("ok")
          ? "Revisión pendiente"
          : "Sin incidencias detectadas") +
      "</h3>" +
      tip(
        "Versión " +
          version +
          " · compilación " +
          build44 +
          " · " +
          esc(report.estado),
      ) +
      tip(
        "Imágenes personales únicas · " +
          fmt44(size) +
          "<br>Portadas en caché · " +
          fmt44(cached) +
          "<br>Almacenamiento local · " +
          (db41 ? "Disponible" : "Limitado"),
      ) +
      tip(
        "Enlaces públicos con errores en el último catálogo · " +
          bad.length +
          "<br>" +
          bad.map((p) => esc(p.title)).join(" · "),
      ) +
      controls(
        action("check44", "rotate", "Actualizar catálogo"),
        action("repair43", "wrench", "Reparar biblioteca"),
        action("storage41", "database", "Tamaño y copias"),
        action("downloadReport44", "download", "Informe sin títulos"),
      ) +
      "<h3>Limpieza selectiva</h3>" +
      checkbox("cache44", "Portadas descargadas de este sitio", false) +
      checkbox("queries44", "Búsquedas recientes", false) +
      checkbox("events44", "Registro de cambios locales", false) +
      action("clean44", "broom", "Limpiar selección"),
  );
  $("modal").querySelector('[data-do="downloadReport44"]').dataset.report =
    JSON.stringify(report, null, 2);
}
function download44(name, s) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([s], { type: "application/json" }));
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function transfer44() {
  dialog(
    "Copias y sincronización",
    tip(
      "Cada archivo completo contiene un perfil, sus espacios, portadas, historial y ajustes. El PIN general, las claves del dispositivo y las copias anteriores se quedan aquí.",
    ) +
      controls(
        action("storage41", "database", "Comparar copias locales"),
        action("export", "download", "Exportar secciones"),
        action("import44", "upload", "Importar con vista previa") +
          '<input id="backup" hidden type="file" accept=".json">',
        action("policy44", "clock", "Programar copias"),
      ) +
      "<h3>Perfil completo</h3>" +
      secretField(
        "filePass44",
        "Contraseña para el archivo · mínimo 12 caracteres",
      ) +
      secretField("fileAgain44", "Repetir contraseña") +
      action("file44", "file-shield", "Descargar perfil cifrado") +
      "<h3>Entre dispositivos</h3>" +
      tip(
        "Usa un archivo WebDAV privado o lleva la descarga cifrada a otro navegador. Tú eliges cuándo transferir los datos.",
      ) +
      action("dav44", "cloud", "Conectar con WebDAV"),
  );
}
const bundle44 = () => ({
  format: "sj-profile-44",
  time: Date.now(),
  name: profileList().find((p) => p.id === profileId)?.name,
  preferences: clone(pref),
});
function checkBundle44(obj) {
  if (obj?.format !== "sj-profile-44")
    throw Error("Este archivo no es un perfil completo de la 4.4.");
  return validatePrefs(obj.preferences);
}
function diff44(a, b) {
  return (
    Object.entries(sections44)
      .map(([k, keys]) => {
        const changed = keys.filter((key) => !same42(a[key], b[key]));
        if (!changed.length) return "";
        const label = (key) =>
          Array.isArray(a[key])
            ? a[key].length + " → " + (b[key]?.length || 0)
            : typeof a[key] === "object" && a[key]
              ? Object.keys(a[key]).length +
                " → " +
                Object.keys(b[key] || {}).length
              : "";
        const nums = changed
          .map((key) => {
            const name = {
              folders: "Carpetas",
              fav: "Favoritos",
              edits: "Portadas y nombres",
              external: "Enlaces",
              spaces: "Espacios",
              annotations: "Notas",
              visits: "Visitados",
              hidden: "Ocultos",
              saved44: "Colecciones",
              locks44: "Proyectos protegidos",
            }[key];
            return name ? name + " " + label(key) : "";
          })
          .filter(Boolean);
        return (
          '<div class="difference44"><b>' +
          esc(sectionName44(k)) +
          "</b> · " +
          changed.length +
          " cambios" +
          (nums.length ? tip(nums.join(" · ")) : "") +
          "</div>"
        );
      })
      .join("") || tip("No se detectaron diferencias.")
  );
}
function preview44(next, source, second) {
  candidate44 = { next, source, baseline: clone(pref) };
  dialog(
    "Comparar antes de restaurar",
    tip(
      second
        ? "Comparación de las dos copias seleccionadas."
        : "Perfil actual → datos entrantes. Los números muestran cantidades. Reemplazar guardará una copia local previa.",
    ) +
      diff44(second || pref, next) +
      (second
        ? ""
        : controls(
            action("accept44", "check", "Reemplazar datos actuales"),
            source === "cloud"
              ? action(
                  "push44",
                  "cloud-arrow-up",
                  "Conservar los locales y subir",
                )
              : "",
            action("close", "xmark", "Cancelar"),
          )),
  );
}
function dav44() {
  dialog(
    "Sincronización manual",
    tip(
      "Usa una URL HTTPS de archivo propio que admita CORS, GET, PUT condicional y ETag. Usa una contraseña de aplicación exclusiva para el servidor. Se envía solo al destino indicado. No se guardan credenciales.",
    ) +
      '<label>URL del archivo<input type="url" id="remote44" placeholder="https://servidor.example/perfil.sj"></label><label>Usuario WebDAV<input id="user44" autocomplete="off"></label>' +
      secretField("auth44", "Contraseña del servidor") +
      secretField(
        "crypt44",
        "Clave de cifrado independiente · mínimo 12 caracteres",
      ) +
      secretField("confirm44", "Repetir clave si creas un archivo nuevo") +
      action("fetch44", "cloud", "Consultar y comparar"),
  );
}
async function request44(session, options = {}) {
  const headers = { Authorization: session.auth, ...options.headers };
  const res = await fetch(session.url, {
    ...options,
    headers,
    redirect: "error",
    credentials: "omit",
    cache: "no-store",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(25000),
  });
  if (res.status === 412)
    throw Error(
      "El archivo cambió desde la comparación. Vuelve a consultar el servidor.",
    );
  if (!res.ok && !(res.status === 404 && !options.method))
    throw Error(
      "WebDAV devolvió " +
        res.status +
        ". Comprueba la dirección y los permisos.",
    );
  return res;
}
async function fetch44() {
  const url = new URL(value44("remote44")),
    user = value44("user44"),
    pwd = $("auth44").value,
    pass = $("crypt44").value;
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.hash ||
    url.search ||
    url.pathname.endsWith("/") ||
    !user ||
    user.includes(":") ||
    !pwd ||
    pass.length < 12 ||
    pwd === pass
  )
    throw Error("Revisa la URL HTTPS y usa dos contraseñas distintas.");
  if (
    !confirm(
      "¿Consultar " + url.hostname + " con las credenciales WebDAV indicadas?",
    )
  )
    return;
  const session = {
    url: url.href,
    auth: "Basic " + encode42(bytes42(user + ":" + pwd)),
    pass,
  };
  const res = await request44(session);
  if (locked || !$("remote44")?.isConnected || !$("modal").open) return;
  if (res.status === 404) {
    if (pass !== $("confirm44").value)
      throw Error("Repite la clave de cifrado antes de crear el archivo.");
    cloud44 = session;
    dialog(
      "Nuevo archivo",
      tip("Todavía no existe el archivo en " + esc(url.hostname) + ".") +
        action("push44", "cloud-arrow-up", "Crear con mi perfil cifrado"),
    );
    return;
  }
  session.etag = res.headers.get("ETag");
  if (!session.etag || !/^"[^"]+"$/.test(session.etag))
    throw Error(
      "El servidor debe exponer un ETag fuerte para evitar conflictos.",
    );
  if (+res.headers.get("Content-Length") > 64000000)
    throw Error("El archivo supera 64 MB.");
  const raw = await res.text();
  if (raw.length > 64000000)
    throw Error("El archivo supera el límite de transferencia.");
  const encrypted = JSON.parse(raw);
  if (encrypted.format !== "sj42-aes-gcm")
    throw Error("Se requiere un perfil cifrado.");
  const remote = checkBundle44(await backupCrypt(encrypted, pass, true));
  if (locked || !$("modal").open || !$("remote44")) return;
  cloud44 = session;
  preview44(remote, "cloud");
}
async function push44() {
  const session = cloud44;
  if (!session) throw Error("Vuelve a conectar con el servidor.");
  if (
    !confirm(
      "¿Subir el perfil actual cifrado a " +
        new URL(session.url).hostname +
        "?" +
        (session.etag ? " Sustituirá la copia comparada." : ""),
    )
  )
    return;
  const body = JSON.stringify(await backupCrypt(bundle44(), session.pass));
  if (locked || cloud44 !== session) return;
  if (body.length > 64000000)
    throw Error("El perfil supera el límite de transferencia.");
  await request44(session, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...(session.etag
        ? { "If-Match": session.etag }
        : { "If-None-Match": "*" }),
    },
    body,
  });
  $("modal").close();
  notice("Perfil cifrado enviado");
}
$("modal").addEventListener("close", () => {
  if (!$("modal").open) {
    cloud44 = candidate44 = null;
    if ($("rescue43")) {
      $("rescue43").value = "";
      preparation43 = null;
    }
    for (const input of $("modal").querySelectorAll("input[type=password]"))
      input.value = "";
  }
});

function policy44() {
  const off = [0, "Desactivado"];
  dialog(
    "Bloqueo y mantenimiento",
    tip(
      "El bloqueo por inactividad del PIN se configura en PIN de la biblioteca. El siguiente bloqueo requiere cifrado del perfil.",
    ) +
      choice44(
        "Bloquear perfil cifrado",
        "idle44",
        [off, ...[1, 5, 15, 30, 60].map((n) => [n, n + " min"])],
        pref.idle44,
      ) +
      choice44(
        "Copia local mientras la app está abierta",
        "auto44",
        [
          off,
          [1, "Cada hora"],
          [6, "Cada seis horas"],
          [24, "Diaria"],
          [168, "Semanal"],
        ],
        pref.auto44,
      ) +
      tip(
        "Las seis copias locales más recientes comparten espacio con el historial de cambios. Descarga un perfil cifrado para conservarlo fuera del navegador.",
      ) +
      choice44(
        "Vaciar papelera automáticamente",
        "trash44",
        [off, [7, "Tras 7 días"], [30, "Tras 30 días"], [90, "Tras 90 días"]],
        pref.trash44,
      ) +
      tip(
        "Al vencer el plazo se borran las personalizaciones del proyecto y los accesos locales. Los repositorios públicos quedan fuera del catálogo local hasta que los vuelvas a incluir. No se toca GitHub.",
      ) +
      action("savePolicy44", "check", "Aplicar") +
      (pref.excluded44.length
        ? action(
            "include44",
            "rotate-left",
            "Volver a incluir los proyectos públicos eliminados",
          )
        : ""),
  );
}
async function upkeep44() {
  if (!db41 || guest || locked || vaultBusy || maintenance44 || !booted) return;
  maintenance44 = true;
  try {
    const now = Date.now(),
      due =
        pref.auto44 && now - read("scheduled44", 0) >= pref.auto44 * 3600000;
    const expired = pref.hidden.filter(
      (n) =>
        pref.trash44 &&
        pref.hiddenAt[n] &&
        now - pref.hiddenAt[n] >= pref.trash44 * 86400000 &&
        !pref.locks44[n],
    );
    if (expired.length) {
      for (const n of expired) {
        if (!external43(n) && !pref.excluded44.includes(n))
          pref.excluded44.push(n);
        for (const k of ["fav", "hidden", "pins", "order"])
          pref[k] = pref[k].filter((v) => v !== n);
        for (const k of [
          "edits",
          "annotations",
          "visits",
          "seen",
          "labels43",
          "hiddenAt",
          "accentMap",
        ])
          delete pref[k][n];
        for (const day of Object.values(pref.stats42)) delete day[n];
        for (const f of [...pref.folders, ...pref.spaces]) {
          f.names = f.names.filter((v) => v !== n);
          if (f.order) f.order = f.order.filter((v) => v !== n);
        }
        pref.external = pref.external.filter((p) => p.name !== n);
      }
      save41();
      redraw41();
    }
    if (due) {
      await vaultQueue;
      await exclusive43(async () => {
        if (now - read("scheduled44", 0) < pref.auto44 * 3600000) return;
        const tx = db41.transaction("library", "readwrite"),
          store = tx.objectStore("library"),
          get = store.get("current");
        get.onsuccess = () => {
          if (!get.result || !!get.result.iv !== !!vaultKey) return tx.abort();
          store.put(get.result, "backup-" + now + "-" + crypto.randomUUID());
          const keys = store.getAllKeys();
          keys.onsuccess = () =>
            keys.result
              .filter((k) => k.startsWith("backup-"))
              .sort()
              .reverse()
              .slice(6)
              .forEach((k) => store.delete(k));
        };
        await tx43(tx);
        save("scheduled44", now);
      });
    }
  } catch {
    notice("No se pudo completar el mantenimiento local.");
  } finally {
    maintenance44 = false;
  }
}
function start44() {
  upkeep44();
  setInterval(upkeep44, 60000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) upkeep44();
  });
  db41?.addEventListener("versionchange", () => db41.close());
  if (!guest && navigator.onLine && !pref.power)
    repairFiles44().catch(() => {});
}
async function repairFiles44() {
  if (!window.caches || !navigator.serviceWorker?.controller) return;
  const key = (await caches.keys()).find((k) => k === "mis-paginas-v4.4-001");
  if (!key) return;
  const cache = await caches.open(key);
  const files = [
    ...document.querySelectorAll('script[src],link[rel="stylesheet"]'),
  ].map((el) => new URL(el.src || el.href));
  for (const url of files) {
    url.search = "";
    if (url.origin === location.origin && !(await cache.match(url.href)))
      await fetch(url.href, { cache: "reload" });
  }
}
function manage44() {
  const name =
    profileList().find((p) => p.id === profileId)?.name || "Principal";
  dialog(
    "Administrar perfil",
    '<label>Nombre<input id="rename44" maxlength="32" value="' +
      esc(name) +
      '"></label>' +
      action("rename44", "pen", "Renombrar") +
      action("transfer44", "download", "Exportar perfil cifrado") +
      (profileId === "home"
        ? tip("El perfil principal se conserva como punto de entrada.")
        : "<h3>Eliminar perfil local</h3>" +
          tip(
            "Se borrarán su biblioteca y copias de este navegador. Cierra otras pestañas de este perfil y escribe su nombre para confirmar.",
          ) +
          '<input id="confirmProfile44" aria-label="Confirmar nombre">' +
          action("deleteProfile44", "trash", "Eliminar definitivamente")),
  );
}
async function changeKey44() {
  const rescue = value44("rescueKey44"),
    pass = $("newKey44").value;
  if (
    !vaultKey ||
    !rescue.startsWith("SJ43-") ||
    pass.startsWith("SJ43-") ||
    pass.length < 12 ||
    pass !== $("againKey44").value
  )
    throw Error(
      "Revisa la clave y repite la nueva contraseña de al menos 12 caracteres.",
    );
  await exclusive43(async () => {
    const meta = await get43(db41, "vault43"),
      raw = await backupCrypt(meta.recovery, rescue, true);
    await plain43(await get43(db41, "current"), await importMaster(raw));
    meta.secret = await backupCrypt(raw, pass);
    const tx = db41.transaction("library", "readwrite");
    tx.objectStore("library").put(meta, "vault43");
    await tx43(tx);
    vaultMeta = meta;
  });
  $("modal").close();
  notice("Contraseña cambiada. La clave de recuperación sigue vigente.");
}
async function custody44(act, id, btn) {
  switch (act) {
    case "timeline44":
      return timeline44(Number(id) || 0);
    case "day44":
      $("day44").innerHTML = tip(
        esc(date(id + "T12:00:00")) +
          " · " +
          (statsTable()
            .filter((v) => v.d === id)
            .map((v) => esc(v.p.title) + " (" + v.hits + ")")
            .join(" · ") || "Sin visitas"),
      );
      return;
    case "changelog44":
      return log41();
    case "inbox44":
      return inbox44();
    case "health44":
      return health44();
    case "downloadReport44":
      return download44("diagnostico-4.4", btn.dataset.report);
    case "check44":
      $("modal").close();
      await refresh(true);
      if (!locked) return health44();
      return;
    case "clean44": {
      const cache = $("cache44").checked,
        queries = $("queries44").checked,
        events = $("events44").checked;
      if (!cache && !queries && !events) return alert("Elige qué limpiar.");
      if (
        !confirm(
          "¿Limpiar los elementos seleccionados? Las portadas descargadas necesitarán conexión para volver a mostrarse.",
        )
      )
        return;
      if (cache)
        for (const r of await cacheInfo44())
          await (await caches.open(r.key)).delete(r.url);
      if (queries) pref.queries = [];
      if (events) pref.events44 = [];
      save41(false);
      $("modal").close();
      notice("Limpieza completada");
      return;
    }
    case "policy44":
      return policy44();
    case "savePolicy44":
      if (
        +value44("trash44") &&
        pref.trash44 !== +value44("trash44") &&
        !confirm(
          "¿Aplicar el plazo también a los elementos que ya están en la papelera?",
        )
      )
        return;
      for (const k of ["idle44", "auto44", "trash44"]) pref[k] = +value44(k);
      updateUI();
      return upkeep44();
    case "include44":
      pref.excluded44 = [];
      return updateUI();
    case "transfer44":
      return transfer44();
    case "import44":
      $("backup").value = "";
      return $("backup").click();
    case "compareBackup44": {
      const rows = backupList.map(([k], i) => [i, time44(+k.split("-")[1])]);
      dialog(
        "Comparar copias",
        choice44(
          "Origen",
          "baseCopy44",
          [["current", "Datos actuales"], ...rows],
          "current",
        ) +
          choice44("Destino", "targetCopy44", rows, id) +
          action("diff44", "scale-balanced", "Ver diferencias"),
      );
      return;
    }
    case "diff44": {
      const origin = value44("baseCopy44");
      return preview44(
        validatePrefs(backupList[+value44("targetCopy44")][1]),
        "local",
        origin === "current" ? null : validatePrefs(backupList[+origin][1]),
      );
    }
    case "accept44": {
      if (!candidate44 || !same42(pref, candidate44.baseline))
        throw Error("El perfil ha cambiado. Compara los datos otra vez.");
      if (!db41)
        throw Error(
          "No hay almacenamiento suficiente para una copia de seguridad local.",
        );
      if (
        !confirm(
          "¿Reemplazar los datos de este perfil por la selección revisada?",
        )
      )
        return;
      if (
        candidate44.next.trash44 &&
        candidate44.next.trash44 !== pref.trash44 &&
        !confirm(
          "La copia activa la eliminación automática de la papelera tras " +
            candidate44.next.trash44 +
            " días. ¿Restaurar incluyendo esa política?",
        )
      )
        return;
      Object.assign(pref, candidate44.next);
      openedFolders.clear();
      openedProjects44.clear();
      selected.clear();
      updateUI();
      return;
    }
    case "file44": {
      const pass = $("filePass44").value;
      if (pass.length < 12 || pass !== $("fileAgain44").value)
        throw Error("Repite una contraseña de al menos 12 caracteres.");
      const body = JSON.stringify(await backupCrypt(bundle44(), pass));
      if (body.length > 64000000)
        throw Error("El perfil supera 64 MB. Exporta por secciones.");
      download44("Perfil-4.4-" + localDay(), body);
      $("modal").close();
      return;
    }
    case "dav44":
      return dav44();
    case "fetch44":
    case "push44":
      btn.disabled = true;
      try {
        return await (act === "fetch44" ? fetch44() : push44());
      } finally {
        btn.disabled = false;
      }
    case "manage44":
      return manage44();
    case "rename44": {
      const name = value44("rename44"),
        list = profileList();
      if (
        !name ||
        list.some((p) => p.id !== profileId && norm(p.name) === norm(name))
      )
        throw Error("Elige un nombre distinto.");
      list.find((p) => p.id === profileId).name = name;
      local43.set("sj43-profiles", JSON.stringify(list));
      return profile43();
    }
    case "deleteProfile44": {
      if (
        profileId === "home" ||
        value44("confirmProfile44") !==
          profileList().find((p) => p.id === profileId)?.name
      )
        throw Error("El nombre no coincide.");
      if (!confirm("¿Borrar el perfil y todas sus copias locales?")) return;
      vaultBusy = true;
      await vaultQueue;
      db41?.close();
      const req = indexedDB.deleteDatabase(database43);
      req.onblocked = () => alert("Cierra las demás pestañas de este perfil.");
      await req43(req);
      for (const k of Object.keys(localStorage))
        if (k.startsWith(prefix43)) localStorage.removeItem(k);
      sessionStorage.removeItem(lastView);
      sessionStorage.removeItem("profile43");
      local43.set(
        "sj43-profiles",
        JSON.stringify(profileList().filter((p) => p.id !== profileId)),
      );
      location.reload();
      return;
    }
    case "resetKey44":
      return dialog(
        "Nueva contraseña",
        secretField("rescueKey44", "Clave de recuperación SJ43-") +
          secretField("newKey44", "Nueva contraseña") +
          secretField("againKey44", "Repite la contraseña") +
          action("changeKey44", "key", "Cambiar contraseña"),
      );
    case "changeKey44":
      return changeKey44();
    case "protected44":
      return dialog(
        "Proyectos bloqueados",
        tip(
          "El PIN oculta la ficha en esta interfaz. No cambia el acceso a la dirección pública. La ficha se vuelve a ocultar al cambiar de pestaña.",
        ) +
          (Object.entries(pref.locks44)
            .map(([n, g]) => action("guardProject44", "lock", g.alias, n))
            .join("") ||
            tip(
              "Para proteger una ficha entra en sus opciones y elige PIN del proyecto.",
            )),
      );
    case "guardProject44": {
      const lock = pref.locks44[id];
      return dialog(
        "PIN del proyecto",
        tip(
          "Bloqueo local de interfaz. Conserva el PIN. No protege el sitio publicado.",
        ) +
          (lock
            ? secretField("projectPin44", "PIN actual", true) +
              action(
                "unlockProject44",
                "lock-open",
                "Mostrar temporalmente",
                id,
              ) +
              action("removeLock44", "trash", "Quitar PIN", id)
            : '<label>Alias visible en Privacidad<input id="alias44" maxlength="48" value="Proyecto ' +
              (Object.keys(pref.locks44).length + 1) +
              '"></label>' +
              secretField("projectPin44", "PIN de 4 a 12 dígitos", true) +
              secretField("repeatProject44", "Repetir PIN", true) +
              action("setProject44", "lock", "Bloquear y ocultar", id)),
      );
    }
    case "setProject44": {
      const pin = value44("projectPin44"),
        alias = value44("alias44");
      if (
        !alias ||
        !/^\d{4,12}$/.test(pin) ||
        pin !== value44("repeatProject44")
      )
        throw Error("Revisa el alias y repite el PIN de 4 a 12 dígitos.");
      const salt = random42(16);
      pref.locks44[id] = {
        alias,
        salt: encode42(salt),
        hash: encode42(await derive42(pin, salt)),
      };
      selected.delete(id);
      openedProjects44.delete(id);
      updateUI();
      notice("Accede desde Privacidad y cifrado → Proyectos bloqueados");
      return;
    }
    case "unlockProject44":
    case "removeLock44": {
      const g = pref.locks44[id];
      if (Date.now() < blockedUntil) throw Error("Espera 30 segundos.");
      if (
        encode42(await derive42(value44("projectPin44"), decode42(g.salt))) !==
        g.hash
      ) {
        if (++failures >= 5) {
          blockedUntil = Date.now() + 30000;
          failures = 0;
        }
        throw Error("PIN incorrecto.");
      }
      failures = 0;
      if (act === "removeLock44") {
        delete pref.locks44[id];
        return updateUI();
      }
      openedProjects44.add(id);
      $("modal").close();
      redraw41();
      notice("Proyecto desbloqueado en esta pestaña");
      return;
    }
  }
}
begin43();
