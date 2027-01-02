"use strict";
const build44 = document.querySelector("meta[name=build]").content,
  mobile44 = matchMedia("(max-width:760px)"),
  openedProjects44 = new Set();
let lastVersion44 = 0,
  previousScroll44 = 0;
const view44 = () => (mobile44.matches && pref.mobileView) || pref.view;
const concealed44 = (n) =>
  pref.excluded44?.includes(n) ||
  (!!pref.locks44?.[n] && !openedProjects44.has(n));
const schemes44 = {
  default: ["Personalizado", "", "", ""],
  amoled: ["AMOLED", "#000000", "#0d0d11", "#a78bfa"],
  crystal: ["Cristal", "#0e1e2b", "#183242", "#55cbe7"],
  graphite: ["Grafito", "#111315", "#202326", "#a2b6ca"],
  lavender: ["Lavanda", "#171224", "#271f3b", "#be97ff"],
  night: ["Azul nocturno", "#081325", "#102342", "#699eff"],
};
const value44 = (id) => $(id).value.trim(),
  choice44 = (label, id, list, val) =>
    field(
      label,
      id,
      opts(
        list.map(([k, v]) => [String(k), v]),
        String(val),
      ),
    );
function validate44(x, out) {
  for (const k of [
    "rail44",
    "smart44",
    "swipe44",
    "pinch44",
    "hold44",
    "collapse44",
  ])
    out[k] = typeof x[k] === "boolean" ? x[k] : workspaceDefaults[k];
  out.mobileView = ["list", "compact", "grid"].includes(x.mobileView)
    ? x.mobileView
    : "";
  out.radius44 = int42(x.radius44, 0, 32, 18);
  out.scheme44 = Object.hasOwn(schemes44, x.scheme44) ? x.scheme44 : "default";
  for (const [k, values] of Object.entries({
    trash44: [7, 30, 90],
    auto44: [1, 6, 24, 168],
    idle44: [1, 5, 15, 30, 60],
  }))
    out[k] = values.includes(x[k]) ? x[k] : 0;
  out.locks44 = {};
  for (const [n, v] of Object.entries(x.locks44 || {}))
    if (
      validName43(n) &&
      typeof v?.hash === "string" &&
      typeof v.salt === "string"
    )
      out.locks44[n] = {
        hash: v.hash,
        salt: v.salt,
        alias: String(v.alias || "Proyecto").slice(0, 48),
      };
  out.excluded44 = (x.excluded44 || []).filter(validName43);
  out.saved44 = (x.saved44 || [])
    .filter((s) => validName43(s.id))
    .map((s) => ({
      id: s.id,
      title: String(s.title).slice(0, 48),
      q: String(s.q || "").slice(0, 200),
      category: Object.hasOwn(cats, s.category) ? s.category : "Todos",
      filter: Object.fromEntries(
        ["pin", "star", "tag", "days", "stage", "rating", "type"].map((k) => [
          k,
          typeof s.filter?.[k] === "string"
            ? s.filter[k].slice(0, 100)
            : !!s.filter?.[k],
        ]),
      ),
    }));
  out.events44 = (x.events44 || [])
    .slice(0, 60)
    .map((e) => String(e).slice(0, 200));
  return out;
}
function fuzzy44(a, b) {
  if (a.length < 7 || Math.abs(a.length - b.length) > 2 || b.length > 80)
    return false;
  let line = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next.push(
        Math.min(
          line[j] + 1,
          next[j - 1] + 1,
          line[j - 1] + Number(a[i - 1] !== b[j - 1]),
        ),
      );
    if (Math.min(...next) > 2) return false;
    line = next;
  }
  return line[b.length] <= 2;
}
function cover44(n) {
  const seed = [...n].reduce((v, c) => (v * 31 + c.charCodeAt(0)) % 997, 0);
  const hue = (seed * 47) % 360;
  const art = Array.from(
    { length: 14 },
    (_, i) =>
      '<ellipse cx="' +
      (seed % 2 ? 80 : 720) +
      '" cy="230" rx="' +
      (130 + i * 29) +
      '" ry="' +
      (65 + i * 18) +
      '" transform="rotate(' +
      i * (2 + (seed % 5)) +
      ' 400 200)" fill="none" stroke="white" stroke-opacity=".14" stroke-width="2"/>',
  ).join("");
  return (
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="hsl(' +
        hue +
        ',53%,34%)"/><stop offset="1" stop-color="#111424"/></linearGradient></defs><rect width="800" height="400" fill="url(#g)"/>' +
        art +
        '<circle cx="400" cy="200" r="72" fill="#101021" fill-opacity=".44" stroke="#ffffff55"/><g stroke="#fff" fill="none" stroke-width="6"><path d="M379 192v-14a21 21 0 0 1 42 0v14"/><rect x="366" y="191" width="68" height="49" rx="12"/><path d="M400 210v12"/></g></svg>',
    )
  );
}
function advanced44(f) {
  return (
    choice44(
      "Categoría",
      "cat44",
      Object.keys(cats).map((k) => [k, k]),
      category,
    ) +
    choice44(
      "Progreso",
      "stage44",
      [["", "Todos"], ...stages43.map((s, i) => [i, s])],
      f.stage || "",
    ) +
    choice44(
      "Valoración mínima",
      "rating44",
      [["", "Cualquiera"], ...[1, 2, 3, 4, 5].map((n) => [n, "★".repeat(n)])],
      f.rating || "",
    )
  );
}
const smartList44 = () =>
  !pref.saved44.length
    ? ""
    : "<h3>Colecciones dinámicas</h3>" +
      pref.saved44
        .map(
          (s) =>
            '<div class="row">' +
            action("query44", "bookmark", s.title, s.id) +
            button("removeQuery44", "trash", "Eliminar colección", s.id) +
            "</div>",
        )
        .join("");
const gestureFields44 = () =>
  checkbox("swipe44", "Deslizar para navegar", pref.swipe44) +
  checkbox("hold44", "Mantener pulsado para mover", pref.hold44) +
  checkbox("pinch44", "Pellizcar para ajustar columnas", pref.pinch44) +
  checkbox("vibrate", "Vibración si está disponible", pref.vibrate) +
  checkbox("collapse44", "Recoger barras al bajar", pref.collapse44);
function applyDesign44(scheme = pref.scheme44, radius = pref.radius44) {
  const root = document.documentElement,
    palette = schemes44[scheme] || schemes44.default;
  root.style.setProperty("--radius44", radius + "px");
  root.dataset.scheme = scheme;
  for (const [k, i] of [
    ["--bg", 1],
    ["--panel", 2],
    ["--accent", 3],
  ]) {
    if (palette[i]) root.style.setProperty(k, palette[i]);
    else if (i === 3) root.style.setProperty(k, pref.color);
    else root.style.removeProperty(k);
  }
}
function design44() {
  dialog(
    "Diseño y sugerencias",
    '<div class="swatches44">' +
      Object.entries(schemes44)
        .map(
          ([k, v]) =>
            '<button data-do="scheme44" data-id="' +
            k +
            '" aria-pressed="' +
            (pref.scheme44 === k) +
            '" style="--swatch:' +
            (v[3] || pref.color) +
            '">' +
            esc(v[0]) +
            "</button>",
        )
        .join("") +
      '</div><input type="hidden" id="scheme44" value="' +
      pref.scheme44 +
      '">' +
      slider42("Redondeado", "radius44", 0, 32, pref.radius44) +
      choice44(
        "Vista de escritorio",
        "desk44",
        [
          ["grid", "Cuadrícula"],
          ["list", "Lista"],
          ["compact", "Compacta"],
        ],
        pref.view,
      ) +
      choice44(
        "Vista de móvil",
        "phone44",
        [
          ["", "Igual que en escritorio"],
          ["grid", "Cuadrícula"],
          ["list", "Lista"],
          ["compact", "Compacta"],
        ],
        pref.mobileView,
      ) +
      checkbox(
        "rail44on",
        "Barra lateral fija en pantallas amplias",
        pref.rail44,
      ) +
      checkbox(
        "smart44on",
        "Mostrar frecuentes y sugerencias locales",
        pref.smart44,
      ) +
      action("applyDesign44", "check", "Guardar diseño") +
      action("look43", "palette", "Tipografía, marca y efectos") +
      action("mobile43", "mobile", "Gestos y columnas"),
  );
  $("radius44").oninput = () =>
    applyDesign44(value44("scheme44"), value44("radius44"));
}
$("modal").addEventListener("close", () => {
  if (booted) applyDesign44();
});
function commands44() {
  dialog(
    "Acciones rápidas",
    '<input id="command44" placeholder="Buscar acciones o proyectos…" aria-label="Buscar acciones o proyectos"><div id="results44" class="drawerItems"></div>',
  );
  const list = [
    ["filters41", "sliders", "Buscar y filtrar"],
    ["add43", "plus", "Añadir página"],
    ["compare44", "scale-balanced", "Comparar proyectos"],
    ["inbox44", "bell", "Notificaciones"],
    ["admin43", "gauge", "Administración"],
    ["timeline44", "calendar", "Actividad"],
    ["style44", "palette", "Diseño y sugerencias"],
    ["transfer44", "cloud", "Copias y sincronización"],
    ["security43", "lock", "Privacidad"],
    ["settings", "gear", "Ajustes"],
  ];
  const input = $("command44");
  input.oninput = () => {
    const q = norm(input.value.trim());
    $("results44").innerHTML =
      list
        .filter((a) => norm(a[2]).includes(q))
        .map((a) => action(...a))
        .join("") +
        items
          .filter((p) => visible41(p) && matches(p, q))
          .slice(0, 12)
          .map((p) =>
            action("detail", "arrow-up-right-from-square", p.title, p.name),
          )
          .join("") || tip("Sin coincidencias");
  };
  input.oninput();
  input.onkeydown = (e) => {
    if (["Enter", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      $("results44")
        .querySelector("button")
        ?.[e.key === "Enter" ? "click" : "focus"]();
    }
  };
  input.focus();
}
function compare44(id) {
  const list = items.filter(visible41),
    pairs = list.map((p) => [p.name, p.title]);
  if (list.length < 2) return alert("Necesitas dos proyectos visibles.");
  const first = list.find((p) => p.name === id) || list[0];
  dialog(
    "Comparar proyectos",
    choice44("Primero", "left44", pairs, first.name) +
      choice44(
        "Segundo",
        "right44",
        pairs,
        list.find((p) => p !== first).name,
      ) +
      '<div id="facts44"></div>',
  );
  const show = () => {
    const chosen = ["left44", "right44"].map((k) =>
      list.find((p) => p.name === value44(k)),
    );
    $("facts44").innerHTML =
      chosen[0] === chosen[1]
        ? tip("Selecciona dos proyectos distintos.")
        : '<div class="compare44">' +
          chosen
            .map((p) => {
              const v = pref.labels43[p.name] || {};
              return (
                "<section>" +
                cover(p, false) +
                "<h3>" +
                esc(p.title) +
                "</h3>" +
                tip(esc(p.g.join(" · "))) +
                tip(esc(p.version) + " · " + date(p.pushed_at)) +
                tip(stages43[v.state || 0] + " " + "★".repeat(v.rating || 0)) +
                tip(hits(p) + " visitas") +
                link(p, "Abrir ↗") +
                "</section>"
              );
            })
            .join("") +
          "</div>";
  };
  $("left44").onchange = $("right44").onchange = show;
  show();
}
function visual44() {
  applyDesign44();
  const root = document.documentElement;
  root.classList.toggle("rail44", !!pref.rail44 && !guest);
  if (!pref.collapse44) root.classList.remove("down44");
  const rail = $("rail44");
  if (!rail.children.length && !guest)
    rail.innerHTML =
      "<h3>Mi biblioteca</h3>" +
      [
        ["commands44", "bolt", "Acciones"],
        ["add43", "plus", "Añadir"],
        ["filters41", "sliders", "Filtros"],
        ["timeline44", "chart-simple", "Actividad"],
        ["inbox44", "bell", "Avisos"],
        ["transfer44", "cloud", "Copias"],
        ["admin43", "gauge", "Administrar"],
        ["settings", "gear", "Ajustes"],
      ]
        .map((a) => action(...a))
        .join("");
  let html = "";
  if (
    pref.smart44 &&
    !guest &&
    !pref.discreet &&
    tab === "Biblioteca" &&
    !globalMode &&
    !$("search").value &&
    category === "Todos" &&
    !Object.values(filter41).some(Boolean)
  ) {
    const ranked = filtered
      .filter((p) => !p.locked && hits(p))
      .sort((a, b) => hits(b) - hits(a))
      .slice(0, 3);
    if (ranked.length) {
      const scores = (p) =>
          ranked.reduce(
            (acc, r) =>
              acc + r.g.filter((g) => p.g.includes(g)).length * hits(r),
            0,
          ),
        suggested = filtered
          .filter((p) => !p.locked && !ranked.includes(p) && scores(p))
          .sort((a, b) => scores(b) - scores(a))[0];
      html =
        "<span>Frecuentes</span>" +
        ranked.map((p) => action("detail", "clock", p.title, p.name)).join("") +
        (suggested
          ? action(
              "detail",
              "wand-magic-sparkles",
              "Sugerencia · " + suggested.title,
              suggested.name,
            )
          : "");
    }
  }
  $("picks44").innerHTML = html;
}
mobile44.addEventListener("change", () => {
  if (booted && !locked) render();
});
addEventListener(
  "scroll",
  () => {
    if (!booted || locked) return;
    const y = scrollY;
    if (Math.abs(y - previousScroll44) > 10 || y < 20) {
      document.documentElement.classList.toggle(
        "down44",
        pref.collapse44 &&
          y > 170 &&
          y > previousScroll44 &&
          y + innerHeight < document.documentElement.scrollHeight - 40,
      );
      previousScroll44 = y;
    }
  },
  { passive: true },
);
addEventListener(
  "touchend",
  () => {
    if (booted && !locked && !guest && pref.hints && read("learned44", 0) < 3) {
      save("learned44", read("learned44", 0) + 1);
      if (read("learned44", 0) === 3)
        $("context43")
          .querySelectorAll("small,[data-do=dismiss43]")
          .forEach((el) => el.remove());
    }
  },
  { passive: true },
);
function action44(act, id, btn) {
  switch (act) {
    case "commands44":
      return commands44();
    case "compare44":
      return compare44(id);
    case "style44":
      return design44();
    case "scheme44":
      $("scheme44").value = id;
      document
        .querySelectorAll(".swatches44 button")
        .forEach((b) => b.setAttribute("aria-pressed", b === btn));
      return applyDesign44(id, value44("radius44"));
    case "applyDesign44":
      Object.assign(pref, {
        scheme44: value44("scheme44"),
        radius44: +value44("radius44"),
        mobileView: value44("phone44"),
        view: value44("desk44"),
        rail44: $("rail44on").checked,
        smart44: $("smart44on").checked,
      });
      return updateUI();
    case "saveQuery44": {
      const title = prompt("Nombre de la colección dinámica");
      if (!title?.trim()) return;
      pref.saved44.push({
        id: crypto.randomUUID(),
        title: title.trim().slice(0, 48),
        q: value44("words41"),
        category: value44("cat44"),
        filter: {
          tag: value44("tag41"),
          stage: value44("stage44"),
          rating: value44("rating44"),
          days: value44("days41"),
          type: value44("type41"),
          pin: $("pin41").checked,
          star: $("star41").checked,
        },
      });
      save41();
      return action44("query44", pref.saved44.at(-1).id);
    }
    case "query44": {
      const s = pref.saved44.find((s) => s.id === id);
      goTab("Biblioteca");
      globalMode = false;
      filter41 = clone(s.filter);
      category = s.category;
      $("search").value = s.q;
      $("modal").close();
      return render();
    }
    case "removeQuery44":
      pref.saved44 = pref.saved44.filter((s) => s.id !== id);
      save41();
      return sidebar43();
    default:
      return custody44(act, id, btn);
  }
}
