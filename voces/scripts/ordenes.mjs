import { escapar, normalizar, parrafos, partes } from "./texto.mjs";

export const ID = "mushoku-voces";

/** Error con un aviso para quien escribe; no se publica nada. */
export class Aviso extends Error {}

const ajuste = (clave) => game.settings.get(ID, clave);
const idsDM = () => game.users.filter(u => u.isGM).map(u => u.id);
const voz = (alias) => ({ scene: null, actor: null, token: null, alias });
const exigir = (texto, uso) => { if (!texto) throw new Aviso(`Falta el texto. Se usa así: ${uso}`); };

/** Usuarios con un token propio que esté a la distancia de voz baja de quien habla. */
function quienOye(speaker) {
  const emisor = canvas?.ready && speaker.token ? canvas.tokens.get(speaker.token) : null;
  if (!emisor) throw new Aviso("Para hablar en voz baja necesitas un token en esta escena: selecciónalo primero.");
  const alcance = ajuste("distanciaVozBaja");
  const cerca = canvas.tokens.placeables.filter(t => t.actor && (t !== emisor)
    && (canvas.grid.measurePath([emisor.center, t.center]).distance <= alcance));
  return game.users.filter(u => !u.isGM && (u.id !== game.user.id)
    && cerca.some(t => t.actor.testUserPermission(u, "OWNER"))).map(u => u.id);
}

/** Elemento de un encantamiento, por las palabras que lleva. */
const ELEMENTOS = {
  fuego: /\b(fuego|llamas?|llamarada|igne[ao]|ardiente|incendi\w*|brasas?|explosion|sol)\b/,
  agua: /\b(agua|hielo|helad[ao]|escarcha|nieve|niebla|lluvia|olas?|mar|rio|cero absoluto|cumulonimbo)\b/,
  viento: /\b(viento|aire|brisa|tornado|rafaga|vendaval|sonic[ao]|tormenta|rayos?|truenos?|relampagos?)\b/,
  tierra: /\b(tierra|piedra|roca|lodo|lodazal|barro|arena|montana)\b/,
  sanacion: /\b(cura|curar|curacion|curativ[ao]|sana|sanar|sanacion|sanador[a]?|desintoxica\w*|milagro|bendicion|sagrad[ao]|heridas?)\b/,
  invocacion: /\b(invoc\w*|espiritus?|bestia|sello|sellado|teletransport\w*|gravedad)\b/
};
function elemento(texto) {
  const t = normalizar(texto);
  let mejor = null, sitio = Infinity;
  for (const [nombre, patron] of Object.entries(ELEMENTOS)) {
    const i = t.search(patron);
    if (i >= 0 && i < sitio) [mejor, sitio] = [nombre, i];
  }
  return mejor;
}

/** Jugadores que reciben un sueño, por el nombre de su personaje o el suyo. */
function quienSuena(nombre) {
  const q = normalizar(nombre);
  const candidatos = game.users.filter(u => !u.isGM).flatMap(u =>
    [u.name, ...game.actors.filter(a => a.type === "character" && a.testUserPermission(u, "OWNER")).map(a => a.name)]
      .map(n => ({ id: u.id, nombre: n, clave: normalizar(n) })));
  const exactos = candidatos.filter(c => c.clave === q);
  const hallados = exactos.length ? exactos : candidatos.filter(c => c.clave.split(/\s+/).includes(q) || c.clave.startsWith(q));
  const nombres = [...new Set(hallados.map(c => c.nombre))];
  if (!nombres.length) throw new Aviso(`No encuentro a «${nombre}» entre los jugadores ni entre sus personajes.`);
  if (nombres.length > 1) throw new Aviso(`«${nombre}» puede ser ${nombres.join(" o ")}. Escribe el nombre completo.`);
  return hallados.map(c => c.id);
}

/**
 * Cada orden: nombres (el primero es el principal), uso, ayuda, icono y crear().
 * crear() devuelve los datos del mensaje. Campos propios:
 *   voz: true     → se dice en personaje: lleva bocadillo y Polyglot puede cifrarlo.
 *   privado: true → los destinatarios ya están fijados; no se aplica el modo del chat.
 */
export const ORDENES = [
  {
    nombres: ["gritar", "grito"], uso: "/gritar texto", icono: "fa-bullhorn", grupo: "Voz",
    ayuda: "Grita. Todo el mundo lo oye.",
    crear: ({ html }) => ({ voz: true, content: html })
  },
  {
    nombres: ["bajo", "murmurar"], uso: "/bajo texto", icono: "fa-ear-listen", grupo: "Voz",
    ayuda: "Habla en voz baja. Solo lo leen los personajes que estén cerca, y el DM.",
    crear: ({ html, speaker }) => ({
      voz: true, privado: true, content: html,
      whisper: [...new Set([game.user.id, ...idsDM(), ...quienOye(speaker)])]
    })
  },
  {
    nombres: ["cantar", "cancion"], uso: "/cantar texto", icono: "fa-music", grupo: "Voz",
    ayuda: "Canta o recita. Mayús+Intro separa los versos.",
    crear: ({ html }) => ({ voz: true, content: html })
  },
  {
    nombres: ["rezar", "plegaria"], uso: "/rezar texto", icono: "fa-hands-praying", grupo: "Voz",
    ayuda: "Reza en voz alta, a Santo Milis o a quien toque.",
    crear: ({ html }) => ({ voz: true, content: html })
  },
  {
    nombres: ["recitar", "encantamiento"], uso: "/recitar hechizo | encantamiento", icono: "fa-wand-sparkles", grupo: "Voz",
    ayuda: "Recita un encantamiento. El círculo toma el color del elemento: fuego, agua, viento, tierra…",
    crear: ({ texto }) => {
      const p = partes(texto);
      const [hechizo, verso] = p.length === 1 ? ["", p[0]] : [p[0], p.slice(1).join(" | ")];
      exigir(hechizo || verso, "/recitar hechizo | encantamiento");
      return {
        content: `<div class="mvo-circulo mvo-${elemento(hechizo) ?? elemento(verso) ?? "mana"}"></div>`
          + (verso ? `<div class="mvo-verso">${parrafos(verso)}</div>` : "")
          + (hechizo ? `<p class="mvo-hechizo">¡${escapar(hechizo.replace(/^¡|!$/g, ""))}!</p>` : "")
      };
    }
  },
  {
    nombres: ["mentir", "mentira"], uso: "/mentir texto", icono: "fa-masks-theater", grupo: "Voz",
    ayuda: "Sale como una frase normal, y el DM recibe aparte el aviso de que mientes.",
    crear: ({ html, texto, speaker }) => [
      { voz: true, tipo: null, content: html },
      {
        privado: true, whisper: idsDM(), speaker: voz(speaker.alias),
        content: `<p><strong>${escapar(speaker.alias ?? game.user.name)}</strong> miente al decir: «${escapar(texto)}»</p>`
      }
    ]
  },
  {
    nombres: ["pensar", "pienso"], uso: "/pensar texto", icono: "fa-cloud", grupo: "Personaje",
    ayuda: "Muestra lo que piensa el personaje.",
    crear: ({ html }) => ajuste("pensamientosPrivados")
      ? { content: html, privado: true, whisper: [...new Set([game.user.id, ...idsDM()])] }
      : { content: html }
  },
  {
    nombres: ["recordar", "recuerdo"], uso: "/recordar texto", icono: "fa-hourglass-half", grupo: "Personaje",
    ayuda: "Cuenta un recuerdo del personaje.",
    crear: ({ html }) => ({ content: html })
  },
  {
    nombres: ["hacer", "estado"], uso: "/hacer texto", icono: "fa-eye", grupo: "Personaje",
    ayuda: "Describe algo que los demás pueden ver: «Hay sangre en la manga de su abrigo».",
    crear: ({ html }) => ({ content: html })
  },
  {
    nombres: ["carta", "nota"], uso: "/carta título | texto | firma", icono: "fa-envelope-open-text", grupo: "Personaje",
    ayuda: "Una carta manuscrita. El título y la firma son opcionales.",
    crear: ({ texto }) => {
      const p = partes(texto);
      const [titulo, cuerpo, firma] = p.length === 1 ? ["", p[0], ""] : p;
      exigir(cuerpo, "/carta título | texto | firma");
      return {
        content: (titulo ? `<h3 class="mvo-titulo">${escapar(titulo)}</h3>` : "") + parrafos(cuerpo)
          + (firma ? `<p class="mvo-firma">${escapar(firma)}</p>` : "")
      };
    }
  },
  {
    nombres: ["moneda", "asura"], uso: "/moneda", icono: "fa-coins", grupo: "Personaje", sinTexto: true,
    ayuda: "Lanza un Asura de oro al aire. Puedes añadir qué te juegas.",
    crear: async ({ texto }) => {
      const cara = (await new Roll("1d2").evaluate()).total === 1;
      return {
        content: `<div class="mvo-asura ${cara ? "mvo-cara" : "mvo-cruz"}"></div>`
          + `<p class="mvo-resultado">${cara ? "Cara: la corona" : "Cruz: las Seis Caras"}</p>`
          + (texto ? `<p class="mvo-apuesta">${escapar(texto)}</p>` : "")
      };
    }
  },
  {
    nombres: ["narrar", "narrador"], uso: "/narrar texto", icono: "fa-feather-pointed", grupo: "Narración", dm: true,
    ayuda: "Texto de narrador, sin nombre ni retrato.",
    crear: ({ texto }) => ({ speaker: voz("Narrador"), content: parrafos(texto) })
  },
  {
    nombres: ["escena", "acto"], uso: "/escena título | subtítulo", icono: "fa-clapperboard", grupo: "Narración", dm: true,
    ayuda: "Rótulo de escena. También aparece en grande en la pantalla de todos.",
    crear: ({ texto }) => {
      const [titulo, subtitulo] = partes(texto);
      exigir(titulo, "/escena título | subtítulo");
      return {
        speaker: voz("Escena"), datos: { titulo, subtitulo: subtitulo ?? "" },
        content: `<h2 class="mvo-titulo">${escapar(titulo)}</h2>`
          + (subtitulo ? `<p class="mvo-subtitulo">${escapar(subtitulo)}</p>` : "")
      };
    }
  },
  {
    nombres: ["tiempo", "pasa"], uso: "/tiempo tres horas después", icono: "fa-hourglass", grupo: "Narración", dm: true,
    ayuda: "Separador para marcar que pasa el tiempo.",
    crear: ({ texto }) => ({ speaker: voz("Tiempo"), content: `<p>${escapar(texto)}</p>` })
  },
  {
    nombres: ["ambiente", "sonido"], uso: "/ambiente texto", icono: "fa-wind", grupo: "Narración", dm: true,
    ayuda: "Un sonido, un olor o un detalle del lugar.",
    crear: ({ texto }) => ({ speaker: voz("Ambiente"), content: parrafos(texto) })
  },
  {
    nombres: ["rumor", "rumores"], uso: "/rumor texto", icono: "fa-beer-mug-empty", grupo: "Narración", dm: true,
    ayuda: "Algo que se cuenta en la taberna del gremio.",
    crear: ({ texto }) => ({ speaker: voz("Se rumorea"), content: parrafos(texto) })
  },
  {
    nombres: ["como", "pnj"], uso: "/como nombre | texto", icono: "fa-user-tag", grupo: "Narración", dm: true,
    ayuda: "Habla como un PNJ. Si existe un actor con ese nombre exacto, usa su retrato.",
    crear: ({ texto }) => {
      const [nombre, ...resto] = partes(texto);
      const frase = resto.join(" | ");
      exigir(nombre && frase, "/como nombre | texto");
      const token = canvas?.ready ? canvas.tokens.placeables.find(t => t.document.name === nombre) : null;
      const actor = token?.actor ?? game.actors.getName(nombre);
      return {
        voz: true, anonimo: !actor, content: escapar(frase).replaceAll("\n", "<br>"),
        speaker: {
          scene: token ? canvas.scene.id : null, token: token?.id ?? null, actor: actor?.id ?? null, alias: nombre
        }
      };
    }
  },
  {
    nombres: ["sueno", "vision"], uso: "/sueño personaje | texto", icono: "fa-moon", grupo: "Narración", dm: true,
    ayuda: "Un sueño que solo lee ese jugador. Con «todos» lo lee la mesa entera.",
    crear: ({ texto }) => {
      const [quien, ...resto] = partes(texto);
      const sueno = resto.join(" | ");
      exigir(quien && sueno, "/sueño personaje | texto");
      const mensaje = { speaker: voz("Sueño"), content: parrafos(sueno) };
      if (normalizar(quien) === "todos") return mensaje;
      return { ...mensaje, privado: true, whisper: [...new Set([game.user.id, ...idsDM(), ...quienSuena(quien)])] };
    }
  },
  {
    nombres: ["encargo", "mision"], uso: "/encargo título | detalle | rango | recompensa", icono: "fa-scroll", grupo: "Narración", dm: true,
    ayuda: "Hoja del tablón del Gremio de Aventureros. El rango va de F a S; solo el título es obligatorio.",
    crear: ({ texto }) => {
      const uso = "/encargo título | detalle | rango | recompensa";
      const [titulo, detalle, rango, recompensa] = partes(texto);
      exigir(titulo, uso);
      const letra = (rango ?? "").replace(/^rango\s+/i, "").toUpperCase();
      if (letra && !/^[SABCDEF]$/.test(letra)) throw new Aviso(`El rango tiene que ser F, E, D, C, B, A o S. Se usa así: ${uso}`);
      return {
        speaker: voz("Gremio de Aventureros"),
        content: `<p class="mvo-epigrafe">Gremio de Aventureros</p><h3 class="mvo-titulo">${escapar(titulo)}</h3>`
          + (detalle ? `<p class="mvo-detalle">${escapar(detalle)}</p>` : "")
          + (letra || recompensa ? `<div class="mvo-pie">`
            + (letra ? `<span class="mvo-rango mvo-rango-${letra.toLowerCase()}">${letra}</span>` : "")
            + (recompensa ? `<p class="mvo-recompensa"><span>Recompensa</span> ${escapar(recompensa)}</p>` : "") + "</div>" : "")
      };
    }
  },
  {
    nombres: ["rol", "comandos"], uso: "/rol", icono: "fa-circle-question", grupo: "Ayuda", sinTexto: true, tipo: "ayuda",
    ayuda: "Muestra esta lista. Solo la ves tú.",
    crear: () => ({
      privado: true, whisper: [game.user.id], speaker: voz("Comandos de rol"), content: contenidoAyuda()
    })
  }
];

/** Órdenes propias de Foundry que conviene ver en la lista de sugerencias. */
export const NATIVAS = [
  { nombres: ["ic"], uso: "/ic texto", ayuda: "Habla en personaje." },
  { nombres: ["me"], uso: "/me texto", ayuda: "Un gesto o una acción de tu personaje." },
  { nombres: ["ooc"], uso: "/ooc texto", ayuda: "Habla fuera de personaje." },
  { nombres: ["w"], uso: "/w [nombre] texto", ayuda: "Susurra a un jugador, a «gm» o a «players»." },
  { nombres: ["roll"], uso: "/roll 1d20+5", ayuda: "Tira dados a la vista de todos." },
  { nombres: ["gmroll"], uso: "/gmroll 1d20", ayuda: "Tirada que solo veis tú y el DM." },
  { nombres: ["blindroll"], uso: "/blindroll 1d20", ayuda: "Tirada que solo ve el DM." },
  { nombres: ["selfroll"], uso: "/selfroll 1d20", ayuda: "Tirada que solo ves tú." }
].map(o => ({ ...o, icono: o.nombres[0].includes("roll") ? "fa-dice-d20" : "fa-comment", grupo: "Foundry" }));

export const puedeUsar = (o) => !o.dm || game.user.isGM || ajuste("jugadoresNarran");

function contenidoAyuda() {
  const grupos = Map.groupBy([...ORDENES, ...NATIVAS].filter(puedeUsar), o => o.grupo);
  return [...grupos].map(([grupo, lista]) => `<h4 class="mvo-grupo">${grupo}</h4>` + lista.map(o =>
    `<p class="mvo-entrada"><code>${escapar(o.uso)}</code><br>${escapar(o.ayuda)}</p>`).join("")).join("")
    + '<h4 class="mvo-grupo">Al escribir</h4><p class="mvo-entrada">Lo que pongas entre <code>*asteriscos*</code> sale como acción.</p>';
}

const POR_NOMBRE = new Map(ORDENES.flatMap(o => o.nombres.map(n => [n, o])));
export const buscarOrden = (nombre) => POR_NOMBRE.get(nombre);

/** Publica el mensaje (o los mensajes) de una orden. */
export async function ejecutar(orden, { texto, html }, speaker) {
  if (!puedeUsar(orden)) throw new Aviso(`Solo el DM puede usar /${orden.nombres[0]}.`);
  if (!orden.sinTexto) exigir(texto, orden.uso);
  const { IC, OTHER } = CONST.CHAT_MESSAGE_STYLES;
  // Si el chat está en modo privado (solo DM, a ciegas, solo yo), se respeta.
  const modo = game.settings.get("core", "messageMode");
  const modoPrivado = ["gm", "blind", "self"].includes(modo) ? modo : null;

  for (const m of [await orden.crear({ texto, html, speaker })].flat()) {
    const { voz: hablado, privado, anonimo, tipo = orden.tipo ?? orden.nombres[0], datos, ...mensaje } = m;
    const opciones = { chatBubble: Boolean(hablado && !privado && !modoPrivado) };
    if (modoPrivado && !privado) opciones.messageMode = modoPrivado;
    const flags = tipo ? { [ID]: { tipo, ...(anonimo && { anonimo }), ...(datos && { datos }) } } : {};
    await ChatMessage.implementation.create(
      { speaker, style: hablado ? IC : OTHER, ...mensaje, flags }, opciones);
  }
}
