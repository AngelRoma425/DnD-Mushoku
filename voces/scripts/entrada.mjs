// El cuadro de texto del chat: lista de sugerencias al escribir «/» y escritura de borradores.
import { ID, NATIVAS, ORDENES, buscarOrden, puedeUsar } from "./ordenes.mjs";
import { normalizar } from "./texto.mjs";

/** El elemento donde se escribe: un área de texto o el editor que lleva dentro. */
function campo() {
  const base = document.getElementById("chat-message");
  if (!base) return null;
  if (base.matches("textarea, [contenteditable=true]")) return base;
  return base.querySelector("[contenteditable=true], textarea");
}

const leer = (el) => (el.value ?? el.innerText).replaceAll("\u00a0", " ").replace(/\n$/, "");

/** Sustituye todo el texto del chat y deja el cursor al final. */
export function escribir(texto) {
  const el = campo();
  if (!el) return;
  el.focus();
  if (el.matches("textarea")) {
    el.select();
  } else {
    const rango = document.createRange();
    rango.selectNodeContents(el);
    const seleccion = getSelection();
    seleccion.removeAllRanges();
    seleccion.addRange(rango);
  }
  // Así el editor recibe el cambio como si se hubiera tecleado, y conserva el deshacer.
  document.execCommand("insertText", false, texto);
}

/** Devuelve al chat un texto que no se pudo enviar, si nadie ha escrito nada entretanto. */
export function devolver(texto) {
  const el = campo();
  if (el && !leer(el).trim()) escribir(texto);
}

let panel, opciones = [], elegida = 0, movida = false, cerradaCon = null;

const cerrar = () => { panel?.remove(); panel = null; opciones = []; };

function completar(i) {
  const o = opciones[i];
  cerrar();
  escribir(`/${o.nombres[0]} `);
  actualizar();
}

function fila(o, i) {
  const el = document.createElement("div");
  el.className = "mvo-opcion";
  el.classList.toggle("mvo-elegida", i === elegida);
  const icono = document.createElement("i");
  icono.className = `fa-solid ${o.icono} fa-fw`;
  const uso = document.createElement("b");
  uso.textContent = o.uso;
  const ayuda = document.createElement("span");
  ayuda.textContent = o.ayuda;
  el.append(icono, uso, ayuda);
  return el;
}

function pintar(el, lista, interactiva) {
  panel ??= document.body.appendChild(Object.assign(document.createElement("div"), { id: "mvo-sugerencias" }));
  panel.classList.toggle("mvo-pista", !interactiva);
  panel.replaceChildren(...lista.map((o, i) => {
    const f = fila(o, interactiva ? i : -1);
    if (!interactiva) f.classList.remove("mvo-elegida");
    // mousedown y no click, para que el chat no pierda el foco antes de tiempo.
    else f.addEventListener("mousedown", (ev) => { ev.preventDefault(); completar(i); });
    return f;
  }));
  const caja = (document.getElementById("chat-message") ?? el).getBoundingClientRect();
  const ancho = Math.max(caja.width, 280);
  panel.style.width = `${ancho}px`;
  panel.style.left = `${Math.max(4, Math.min(caja.left, innerWidth - ancho - 4))}px`;
  panel.style.bottom = `${innerHeight - caja.top + 6}px`;
  panel.style.maxHeight = `${Math.max(120, Math.min(360, caja.top - 16))}px`;
  panel.querySelector(".mvo-elegida")?.scrollIntoView({ block: "nearest" });
}

function actualizar() {
  const el = campo();
  if (!el || !game.settings.get(ID, "sugerencias")) return cerrar();
  const texto = leer(el);
  if (texto === cerradaCon) return cerrar();
  cerradaCon = null;

  const buscando = texto.match(/^\/([\p{L}-]*)$/u);
  if (buscando) {
    const q = normalizar(buscando[1]);
    const lista = [...ORDENES, ...NATIVAS].filter(o => puedeUsar(o) && o.nombres.some(n => n.startsWith(q)));
    if (!lista.length) return cerrar();
    if (lista.length !== opciones.length || lista.some((o, i) => o !== opciones[i])) { elegida = 0; movida = false; }
    opciones = lista;
    return pintar(el, lista, true);
  }
  // Con la orden ya escrita, queda visible cómo se usa.
  const orden = buscarOrden(normalizar(texto.match(/^\/([\p{L}-]+)\s/u)?.[1] ?? ""));
  opciones = [];
  if (orden && puedeUsar(orden)) pintar(el, [orden], false);
  else cerrar();
}

function alPulsar(ev) {
  if (!panel || ev.isComposing || !ev.target.closest?.("#chat-message")) return;
  const n = opciones.length;
  if (ev.key === "Escape") { cerradaCon = leer(campo()); cerrar(); }
  else if (!n) return;
  else if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
    elegida = (elegida + (ev.key === "ArrowDown" ? 1 : n - 1)) % n;
    movida = true;
    pintar(campo(), opciones, true);
  }
  // Intro solo completa si se eligió con las flechas; si no, envía como siempre.
  else if ((ev.key === "Tab" && !ev.shiftKey) || (ev.key === "Enter" && !ev.shiftKey && movida)) completar(elegida);
  else return;
  ev.preventDefault();
  ev.stopImmediatePropagation();
}

export function activarEntrada() {
  const enChat = (ev) => { if (ev.target.closest?.("#chat-message")) actualizar(); };
  window.addEventListener("keydown", alPulsar, { capture: true });
  // En captura, por si el editor del chat corta la propagación.
  document.addEventListener("input", enChat, true);
  document.addEventListener("focusin", enChat, true);
  document.addEventListener("keyup", (ev) => {
    if (!["ArrowUp", "ArrowDown", "Escape", "Tab", "Shift"].includes(ev.key)) enChat(ev);
  }, true);
  document.addEventListener("focusout", (ev) => { if (ev.target.closest?.("#chat-message")) cerrar(); }, true);
}
