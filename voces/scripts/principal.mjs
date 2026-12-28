// Voces de las Seis Caras · comandos de rol para el chat de Foundry. Versión de «Voces del Óbolo» para Mushoku Tensei.
import { Aviso, ID, buscarOrden, ejecutar } from "./ordenes.mjs";
import { activarEntrada, devolver, escribir } from "./entrada.mjs";
import { decorar, leerOrden } from "./texto.mjs";

const ajuste = (clave) => game.settings.get(ID, clave);

Hooks.once("init", () => {
  const registrar = (clave, name, hint, scope, type, valor, extra = {}) =>
    game.settings.register(ID, clave, { name, hint, scope, config: true, type, default: valor, ...extra });

  registrar("distanciaVozBaja", "Alcance de la voz baja",
    "Hasta qué distancia se oye /bajo, en las unidades de la escena (normalmente, pies). No tiene en cuenta los muros.",
    "world", Number, 10);
  registrar("pensamientosPrivados", "Pensamientos solo para el DM",
    "Si se activa, lo escrito con /pensar solo lo ven su autor y el DM.", "world", Boolean, false);
  registrar("jugadoresNarran", "Los jugadores pueden narrar",
    "Permite a los jugadores usar los comandos de narración: /narrar, /escena, /tiempo, /ambiente, /rumor, /como, /sueño y /encargo.",
    "world", Boolean, false);
  registrar("mejorarNativos", "Mejorar los mensajes de Foundry",
    "Da estilo a los mensajes en personaje, los gestos (/me), lo dicho fuera de personaje y los susurros.",
    "client", Boolean, true, { requiresReload: true });
  registrar("rotulos", "Rótulos de escena en pantalla",
    "Muestra en grande el título de /escena cuando el DM lo publica.", "client", Boolean, true);
  registrar("sugerencias", "Sugerencias al escribir «/»",
    "Muestra la lista de comandos encima del chat mientras escribes.", "client", Boolean, true);
});

Hooks.once("ready", activarEntrada);

/* ---- Envío ---- */

Hooks.on("chatMessage", (_chat, mensaje, datos) => {
  const leido = leerOrden(mensaje);
  const orden = leido && buscarOrden(leido.orden);
  if (!orden) return;
  ejecutar(orden, leido, datos?.speaker ?? ChatMessage.implementation.getSpeaker()).catch(e => {
    if (e instanceof Aviso) {
      ui.notifications.warn(e.message);
      // Foundry vacía el chat al enviar: se devuelve el texto para poder corregirlo.
      setTimeout(() => devolver(`/${leido.orden} ${leido.texto}`), 50);
    } else {
      console.error(`${ID} |`, e);
      ui.notifications.error("No se pudo publicar el mensaje de rol. El detalle está en la consola (F12).");
    }
  });
  return false;
});

/* ---- Aspecto ---- */

/** Clase para los mensajes escritos a mano con las órdenes de Foundry; null para todo lo demás. */
function tipoNativo(m) {
  const { IC, EMOTE, OOC } = CONST.CHAT_MESSAGE_STYLES;
  // Fuera tiradas, tarjetas del sistema y mensajes con HTML de otros módulos.
  if (m.type !== "base" || m.rolls.length || !m.content || /\sclass=/.test(m.content)) return null;
  if (m.whisper.length) return "nativo-susurro";
  return { [IC]: "nativo-voz", [EMOTE]: "nativo-gesto", [OOC]: "nativo-fuera" }[m.style] ?? null;
}

Hooks.on("renderChatMessageHTML", (m, html) => {
  if (!m.isContentVisible) return;
  const datos = m.flags?.[ID];
  const tipo = datos?.tipo ?? (ajuste("mejorarNativos") ? tipoNativo(m) : null);
  if (!tipo) return;

  html.classList.add("mvo", `mvo-${tipo}`);
  if (datos?.anonimo) html.classList.add("mvo-anonimo");
  const color = m.author?.color?.css ?? m.author?.color;
  if (color) html.style.setProperty("--mvo-jugador", String(color));

  // Una clase en vez de un :has() en los estilos: esas reglas eran las que daban tirones.
  if (html.querySelector(".message-sender .avatar")) html.classList.add("mvo-con-retrato");

  const contenido = html.querySelector(".message-content");
  if (!contenido) return;

  if (tipo === "bajo") {
    // Quién lo ha oído solo lo sabe el DM: podría delatar a alguien escondido.
    const para = html.querySelector(".whisper-to");
    if (para && !game.user.isGM) para.textContent = "en voz baja";
  }
  if (tipo === "sueno" && !game.user.isGM) html.querySelector(".whisper-to")?.remove();
  if (tipo === "nativo-susurro" && !m.isAuthor && m.author) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "mvo-responder";
    boton.innerHTML = '<i class="fa-solid fa-reply"></i> Responder';
    boton.addEventListener("click", () => escribir(`/w [${m.author.name}] `));
    contenido.append(boton);
  }
  // Si Polyglot ya ha cifrado el texto, no se toca.
  const conFormato = tipo.startsWith("nativo-") || ["gritar", "bajo", "cantar", "rezar", "como", "pensar", "recordar", "hacer"].includes(tipo);
  if (conFormato && !contenido.querySelector(".polyglot-original-text")) {
    decorar(contenido, { dialogos: tipo === "nativo-gesto" });
  }
});

/* ---- Rótulo de escena ---- */

Hooks.on("createChatMessage", (m) => {
  const datos = m.flags?.[ID];
  if (datos?.tipo !== "escena" || !m.visible || !ajuste("rotulos")) return;
  document.getElementById("mvo-rotulo")?.remove();
  const rotulo = Object.assign(document.createElement("div"), { id: "mvo-rotulo" });
  const titulo = document.createElement("h1");
  titulo.textContent = datos.datos.titulo;
  rotulo.append(titulo);
  if (datos.datos.subtitulo) {
    const sub = document.createElement("p");
    sub.textContent = datos.datos.subtitulo;
    rotulo.append(sub);
  }
  document.body.append(rotulo);
  setTimeout(() => rotulo.remove(), 5500);
});
