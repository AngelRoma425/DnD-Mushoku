// Anula las reglas de estilo :has() que obligan al navegador a recalcular media página con cada cambio.
// Medido en la mesa (Foundry 14.370, dnd5e 6.1.1, 47 módulos): de 194,7 ms por cambio a 13,2 ms.
// Si un módulo nuevo trae otra regla pesada, el DM puede buscarla desde Foundry; se guarda en el mundo y vale para todos.
import { buscar } from "./buscador.mjs";
import { medir, normal, recorrer, sinHas } from "./estilos.mjs";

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

const ID = "mushoku-fluidez";
const AVISO_MS = 15; // si un cambio mínimo cuesta más que esto, se avisa al DM: cada clic provoca varios y con 16,5 ya se notaba
const cifra = (x) => x.toFixed(1).replace(".", ",");
const nombre = (id) => game.modules.get(id)?.title ?? (id === game.system.id ? game.system.title : id);
const encontradas = () => game.settings.get(ID, "encontradas");

/** Anula las reglas culpables que estén cargadas. Se puede llamar varias veces. Devuelve los selectores anulados. */
export function aplicar() {
  const culpables = new Set([...Object.values(REGLAS).flat(), ...encontradas().map((x) => x.sel)].map(normal));
  const hechas = new Set();
  recorrer((r) => {
    const s = normal(r.selectorText);
    if (!culpables.has(s)) return;
    r.selectorText = sinHas(r.selectorText);
    hechas.add(s);
  });
  return hechas;
}

/* ---- Búsqueda desde Foundry (solo DM) ---- */

let buscando = false;

async function buscarYGuardar() {
  if (buscando) return;
  buscando = true;
  const barra = ui.notifications.info("Fluidez: buscando las reglas pesadas. Foundry puede congelarse a ratos; no toques nada.", { progress: true });
  let r;
  try {
    await new Promise((listo) => setTimeout(listo, 300)); // deja que se cierre la ventana y se vea la barra
    r = await buscar((pct) => barra.update({ pct }));
    await game.settings.set(ID, "ultimoCoste", r.despues);
    if (r.culpables.length) {
      const porTexto = new Map([...encontradas(), ...r.culpables].map((x) => [normal(x.sel), x])); // sin repetidas
      await game.settings.set(ID, "encontradas", [...porTexto.values()]);
    }
  } catch (e) {
    console.error("Fluidez |", e);
    ui.notifications.error("Fluidez: la búsqueda falló y no se ha cambiado nada. El detalle está en la consola (F12).");
    return;
  } finally {
    buscando = false;
  }
  await mostrar(r);
}

function mostrar(r) {
  const cuenta = {};
  for (const x of r.culpables) if (x.ms !== null) cuenta[x.id] = (cuenta[x.id] ?? 0) + 1;
  const informe = [
    `Fluidez ${game.modules.get(ID)?.version} | Foundry ${game.version} | ${game.system.id} ${game.system.version} | ${game.modules.filter((m) => m.active).length} módulos | ${document.querySelectorAll("#chat .chat-message").length} mensajes en el chat`,
    `Antes: ${cifra(r.antes)} ms | después: ${cifra(r.despues)} ms | sin ninguna regla :has(): ${cifra(r.suelo)} ms | ${r.total} reglas revisadas${r.sinComprobar ? `, ${r.sinComprobar} sin comprobar por tiempo` : ""}`,
    ...r.culpables.map((x) => `[${x.id}] ${x.ms === null ? "?" : cifra(x.ms)}  ${normal(x.sel)}`),
    `Módulos activos: ${game.modules.filter((m) => m.active).map((m) => `${m.id} ${m.version}`).join(", ")}`
  ].join("\n");
  console.log(`Fluidez | Búsqueda\n${informe}`);

  let texto;
  if (r.culpables.length) {
    const lista = Object.entries(cuenta).sort((a, b) => b[1] - a[1])
      .map(([id, n]) => `<li>${foundry.utils.escapeHTML(nombre(id))}: ${n}</li>`).join("");
    texto = `<p><strong>De ${cifra(r.antes)} a ${cifra(r.despues)} ms por cambio.</strong> Ya está aplicado y guardado para toda la mesa. ${lista ? `Las reglas eran de:</p><ul>${lista}</ul>` : "</p>"}`;
    if (r.sinComprobar) texto += `<p>Se acabó el tiempo y ${r.sinComprobar} reglas se anularon sin comprobar si hacían falta. Si ves algo con mal aspecto, abre esta herramienta en los ajustes y pulsa «Olvidar las encontradas».</p>`;
    if (r.despues > AVISO_MS) texto += "<p>Aún va lento. Pulsa F5 y busca otra vez; si no baja, envía el informe.</p>";
  } else if (r.antes <= AVISO_MS) {
    texto = `<p>Ahora mismo Foundry responde bien (${cifra(r.antes)} ms por cambio). No se ha cambiado nada.</p>`;
  } else if (r.suelo > r.antes / 2) {
    texto = `<p>Esta vez la causa no son las reglas <code>:has()</code>: sin ninguna, cada cambio sigue costando ${cifra(r.suelo)} ms. No se ha cambiado nada. Prueba a vaciar el chat (expórtalo antes) y envía el informe.</p>`;
  } else {
    texto = "<p>No se encontró un grupo de reglas que lo arregle. No se ha cambiado nada; envía el informe.</p>";
  }
  return foundry.applications.api.DialogV2.prompt({
    window: { title: "Fluidez: resultado" },
    position: { width: 640 },
    content: `${texto}<p>Informe (clic, Ctrl+A y Ctrl+C):</p><textarea rows="8" readonly>${foundry.utils.escapeHTML(informe)}</textarea>`,
    ok: { label: "Cerrar" },
    rejectClose: false
  });
}

/** Ventana del DM: estado actual y acciones. */
async function abrir() {
  if (buscando) return;
  const guardadas = encontradas(), coste = medir();
  const buttons = [{ action: "buscar", icon: "fa-solid fa-magnifying-glass", label: "Buscar y arreglar", default: true }];
  if (guardadas.length) buttons.push({ action: "olvidar", icon: "fa-solid fa-trash", label: "Olvidar las encontradas" });
  buttons.push({ action: "nada", label: "Ahora no" });
  const accion = await foundry.applications.api.DialogV2.wait({
    window: { title: "Fluidez" },
    position: { width: 480 },
    content: `<p>Cada cambio en pantalla cuesta <strong>${cifra(coste)} ms</strong>${coste > AVISO_MS ? ", y eso se nota como tirones. Suele deberse a un módulo nuevo o actualizado" : ": va bien"}.</p>`
      + "<p>La búsqueda localiza las reglas de estilo culpables y las anula, sin desactivar ningún módulo. Suele tardar cerca de un minuto (tres como mucho) y Foundry se congela a ratos: hazla fuera de la partida.</p>"
      + (guardadas.length ? `<p>Reglas encontradas en búsquedas anteriores: ${guardadas.length}.</p>` : ""),
    buttons,
    rejectClose: false
  });
  if (accion === "buscar") return buscarYGuardar();
  if (accion === "olvidar") {
    await game.settings.set(ID, "encontradas", []);
    await game.settings.set(ID, "ultimoCoste", 0);
    ui.notifications.info("Fluidez: reglas olvidadas. Pulsa F5 para que vuelvan a su aspecto original.");
  }
}

Hooks.once("init", () => {
  game.settings.register(ID, "encontradas", { scope: "world", config: false, type: Array, default: [], onChange: () => aplicar() });
  game.settings.register(ID, "ultimoCoste", { scope: "world", config: false, type: Number, default: 0 });
  game.settings.registerMenu(ID, "buscador", {
    name: "Buscar reglas pesadas",
    label: "Abrir",
    hint: "Si Foundry va a tirones después de instalar o actualizar módulos, localiza las reglas de estilo culpables y las anula para toda la mesa.",
    icon: "fa-solid fa-gauge-high",
    // Los ajustes exigen una aplicación; al abrirla solo se lanza la ventana de arriba.
    type: class extends foundry.applications.api.ApplicationV2 { async render() { abrir(); return this; } },
    restricted: true
  });
});

Hooks.once("ready", () => {
  const hechas = aplicar();
  // Algunos módulos cargan sus estilos más tarde: se repasa a los pocos segundos y se comprueba el resultado.
  setTimeout(() => {
    for (const s of aplicar()) hechas.add(s);
    const activo = (id) => id === "foundry" || id === game.system.id || game.modules.get(id)?.active;
    const faltan = [...Object.entries(REGLAS).flatMap(([id, lista]) => lista.map((sel) => ({ id, sel }))), ...encontradas()]
      .filter((x) => activo(x.id) && !hechas.has(normal(x.sel))).map((x) => `[${x.id}] ${normal(x.sel)}`);
    const coste = medir();
    console.log(`Fluidez | ${hechas.size} reglas anuladas, ${coste.toFixed(1)} ms por cambio.`);
    if (faltan.length) console.log(`Fluidez | No encontradas (el módulo pudo actualizarse):\n${faltan.join("\n")}`);
    // Si la última búsqueda no pudo bajar de cierto coste, solo se insiste cuando empeora.
    if (game.user.isGM && coste > Math.max(AVISO_MS, 1.5 * game.settings.get(ID, "ultimoCoste"))) abrir();
  }, 5000);
});
