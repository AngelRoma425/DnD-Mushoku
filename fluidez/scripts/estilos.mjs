// Utilidades comunes: recorrer las reglas de estilo de la página, quitarles la parte :has() y medir el coste.

export const NADA = "x-regla-anulada"; // etiqueta que no existe: la regla deja de aplicarse a nada
export const normal = (s) => s.replace(/\s+/g, " ").trim();

/** Quita de una lista de selectores solo las partes con :has() y conserva las demás. */
export function sinHas(selector) {
  const partes = [];
  let nivel = 0, comilla = "", inicio = 0;
  for (let i = 0; i < selector.length; i++) {
    const c = selector[i];
    if (c === "\\") i++;
    else if (comilla) { if (c === comilla) comilla = ""; }
    else if (c === '"' || c === "'") comilla = c;
    else if (c === "(" || c === "[") nivel++;
    else if (c === ")" || c === "]") nivel--;
    else if (c === "," && !nivel) { partes.push(selector.slice(inicio, i)); inicio = i + 1; }
  }
  partes.push(selector.slice(inicio));
  return partes.filter((p) => !p.includes(":has(")).map((p) => p.trim()).join(", ") || NADA;
}

/** Paquete del que viene una hoja de estilos, según su dirección. */
const paquete = (url) => /\/(?:modules|systems)\/([^/]+)/.exec(url ?? "")?.[1];

/** Recorre todas las reglas de la página, incluidas las importadas y las anidadas. Llama a fn(regla, idDelPaquete). */
export function recorrer(fn) {
  const andar = (hoja, id) => {
    let reglas;
    try { reglas = [...(hoja?.cssRules ?? [])]; } catch { return; } // hojas de otro dominio: el navegador no deja leerlas
    for (const r of reglas) {
      if (r.selectorText) fn(r, id);
      if (r.styleSheet) andar(r.styleSheet, paquete(r.styleSheet.href ?? r.href) ?? id);
      else if (r.cssRules?.length) andar(r, id);
    }
  };
  for (const h of [...document.styleSheets, ...document.adoptedStyleSheets])
    andar(h, paquete(h.href) ?? (h.href ? "foundry" : "sin identificar"));
}

/** Milisegundos que tarda la página en asimilar un cambio mínimo (la mediana de n intentos). */
export function medir(n = 5) {
  const t = [];
  document.body.offsetHeight;
  for (let i = 0; i < n; i++) {
    const d = document.createElement("div");
    d.className = "waypoint-label";
    const a = performance.now();
    (document.getElementById("hud") ?? document.body).append(d);
    document.body.offsetHeight;
    d.remove();
    document.body.offsetHeight;
    t.push(performance.now() - a);
  }
  return t.sort((x, y) => x - y)[n >> 1];
}
