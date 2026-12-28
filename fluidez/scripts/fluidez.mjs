// Anula las reglas de estilo :has() que obligan al navegador a recalcular media página con cada cambio.
// Medido en la mesa (Foundry 14.370, dnd5e 6.1.1, 47 módulos): de 194,7 ms por cambio a 13,2 ms.

/** Selectores culpables, tal como los devuelve el navegador, agrupados por el paquete del que vienen. */
export const REGLAS = {
  foundry: [
    `.standard-form label.icon:has(> input) > i`,
    `.prosemirror.collaborating:has(code-mirror[disabled]) menu [data-action="save"], prose-mirror.collaborating:has(code-mirror[disabled]) menu [data-action="save"]`
  ],
  dnd5e: [
    `copyable-text:hover button, copyable-text:has(:focus-visible) button`,
    `.dialog label:has(input[type="checkbox"]) > input[type="checkbox"]`
  ],
  betterinv: [
    `.betterinv-trade-window:has(.betterinv-trade-invitation) .dialog-buttons button`
  ],
  "dnd-monster-manual": [
    `& ul.word-list, & :is(p, h4):has(+ ul), & h4 + ul`
  ],
  "find-the-culprit": [
    `:is(div, dialog).find-the-culprit-app.application button:not(:has(span)) i`
  ],
  "tidy5e-sheet": [
    `.tidy5e-sheet:where(.application) :is(button, .button).button-toggle:has(.toggle:checked) :where(i)`,
    `.tidy5e-sheet:where(.application) :is(button, .button).button-toggle:has(.toggle:checked):hover :where(i)`,
    `.tidy5e-sheet:where(.application) .sheet-pin .pin-name-container:has(.edit-name-button) .edit-name-button i`,
    `.tidy5e-sheet:where(.application.npc) .challenge-rating:has(.challenge-rating-input) .label`,
    `.tidy5e-sheet:where(.application.actor) .tidy-tabs.actor-tabs:has(> :nth-child(8)) > .tab-option i`,
    `.tidy5e-sheet:where(.application.actor) .tidy-tabs.actor-tabs:has(> :nth-child(7)) > .tab-option i`,
    `.tidy5e-sheet:where(.application.actor) .spellbook-footer.compact > .spellcasting-cards:has(:nth-child(2))`
  ],
  "tokenizer-2": [
    `.token-image-editor .tie-fx-section:not(:has(> .tie-fx-header input[type="checkbox"]:checked)) > :not(.tie-fx-header)`,
    `.tie-save-dialog .tie-save-row:has(> .tie-save-row__header input[data-row]:not(:checked)) > :not(.tie-save-row__header)`
  ],
  "dice-calculator": [
    `body.theme-dark:not(:has(#interface.theme-light)) .dice-tray-row-settings .sidebar-preview .dice-tray button:not(:hover), body.theme-dark:not(:has(#interface.theme-light)) .dice-tray-row-settings .sidebar-preview .dice-tray input:not(:hover)`,
    `body:has(#interface.theme-light) .application .dice-tray button`,
    `body:has(#interface.theme-light) .application .dice-tray button:hover`,
    `body:has(#interface.theme-light) .application .dice-tray input[type="text"]`,
    `body:has(#interface.theme-light) .application .dice-tray input[type="text"]:hover`
  ]
};

const NADA = "x-regla-anulada"; // etiqueta que no existe: la regla deja de aplicarse a nada
const AVISO_MS = 50;            // si un cambio mínimo sigue costando más que esto, se avisa al DM
const normal = (s) => s.replace(/\s+/g, " ").trim();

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

/** Recorre todas las reglas de una hoja, incluidas las importadas y las anidadas. */
function recorrer(hoja, fn) {
  let reglas;
  try { reglas = [...(hoja?.cssRules ?? [])]; } catch { return; } // hojas de otro dominio: el navegador no deja leerlas
  for (const r of reglas) {
    if (r.selectorText) fn(r);
    if (r.styleSheet) recorrer(r.styleSheet, fn);
    else if (r.cssRules?.length) recorrer(r, fn);
  }
}

/** Anula las reglas culpables que estén cargadas. Se puede llamar varias veces. Devuelve los selectores anulados. */
export function aplicar() {
  const culpables = new Set(Object.values(REGLAS).flat().map(normal));
  const hechas = new Set();
  for (const hoja of [...document.styleSheets, ...document.adoptedStyleSheets]) recorrer(hoja, (r) => {
    const s = normal(r.selectorText);
    if (!culpables.has(s)) return;
    r.selectorText = sinHas(r.selectorText);
    hechas.add(s);
  });
  return hechas;
}

/** Milisegundos que tarda la página en asimilar un cambio mínimo. */
export function medir() {
  const t = [];
  document.body.offsetHeight;
  for (let i = 0; i < 5; i++) {
    const d = document.createElement("div");
    d.className = "waypoint-label";
    const a = performance.now();
    (document.getElementById("hud") ?? document.body).append(d);
    document.body.offsetHeight;
    d.remove();
    document.body.offsetHeight;
    t.push(performance.now() - a);
  }
  return t.sort((x, y) => x - y)[2];
}

Hooks.once("ready", () => {
  const hechas = aplicar();
  // Algunos módulos cargan sus estilos más tarde: se repasa a los pocos segundos y se comprueba el resultado.
  setTimeout(() => {
    for (const s of aplicar()) hechas.add(s);
    const activo = (id) => id === "foundry" || id === game.system.id || game.modules.get(id)?.active;
    const faltan = Object.entries(REGLAS).filter(([id]) => activo(id))
      .flatMap(([id, lista]) => lista.filter((s) => !hechas.has(normal(s))).map((s) => `[${id}] ${s}`));
    const coste = medir();
    console.log(`Fluidez | ${hechas.size} reglas anuladas, ${coste.toFixed(1)} ms por cambio.`);
    if (faltan.length) console.log(`Fluidez | No encontradas (el módulo pudo actualizarse):\n${faltan.join("\n")}`);
    if (coste > AVISO_MS && game.user.isGM)
      ui.notifications.warn(`Fluidez: Foundry vuelve a ir lento (${Math.round(coste)} ms por cambio). Puede que un módulo nuevo o actualizado traiga otra regla de estilo pesada.`);
  }, 5000);
});
