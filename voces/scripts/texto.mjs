// Utilidades de texto. No dependen de Foundry.

export const escapar = (t) => String(t)
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const aFragmento = (html) => {
  // Un mensaje de macro llega como texto plano con saltos de línea; el del chat, como HTML.
  const fuente = /<[a-z][^>]*>/i.test(html) ? html : html.replaceAll("\n", "<br>");
  return new DOMParser().parseFromString(fuente, "text/html").body;
};

/** Texto plano de un nodo, con un salto de línea por <br> y por párrafo. */
export function aTexto(nodo) {
  let salida = "";
  const recorrer = (n) => {
    if (n.nodeType === Node.TEXT_NODE) salida += n.data;
    else if (n.nodeName === "BR") salida += "\n";
    else {
      const bloque = /^(P|DIV|LI|H[1-6]|BLOCKQUOTE)$/.test(n.nodeName);
      if (bloque && salida && !salida.endsWith("\n")) salida += "\n";
      n.childNodes.forEach(recorrer);
      if (bloque && !salida.endsWith("\n")) salida += "\n";
    }
  };
  recorrer(nodo);
  return salida.replaceAll("\u00a0", " ").trim();
}

/** Separa «/orden resto». Devuelve null si el mensaje no empieza por una orden. */
export function leerOrden(mensaje) {
  const cuerpo = aFragmento(mensaje);
  const recorrido = document.createTreeWalker(cuerpo, NodeFilter.SHOW_TEXT);
  let primero = recorrido.nextNode();
  while (primero && !primero.data.trim()) primero = recorrido.nextNode();
  const m = primero?.data.match(/^\s*\/([\p{L}-]+)(?=\s|$)\s*/u);
  if (!m) return null;
  primero.data = primero.data.slice(m[0].length);
  const texto = aTexto(cuerpo);
  // Un único párrafo se desenvuelve, para que el bocadillo y Polyglot reciban texto simple.
  const solo = cuerpo.children.length === 1 && cuerpo.childNodes.length === 1 && cuerpo.firstElementChild;
  const html = (solo && solo.nodeName === "P" ? solo : cuerpo).innerHTML.trim();
  return { orden: normalizar(m[1]), texto, html };
}

/** Minúsculas y sin tildes: «/Canción» y «/cancion» son la misma orden. */
export const normalizar = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export const partes = (texto) => texto.split("|").map(p => p.trim());

/** Texto plano a párrafos HTML seguros. */
export const parrafos = (texto) => texto.split(/\n+/).map(l => l.trim()).filter(Boolean)
  .map(l => `<p>${escapar(l)}</p>`).join("");

/**
 * Da formato al texto ya pintado: *acción* en cursiva y, en los gestos, los diálogos
 * entre comillas resaltados. Solo toca nodos de texto, nunca reinterpreta HTML.
 */
export function decorar(raiz, { dialogos = false } = {}) {
  const patron = dialogos
    ? /\*([^*\n]+)\*|(«[^»]+»|“[^”]+”|"[^"\n]+")/g
    : /\*([^*\n]+)\*/g;
  const recorrido = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  const nodos = [];
  while (recorrido.nextNode()) {
    if (!recorrido.currentNode.parentElement.closest("a, button, code, .inline-roll")) nodos.push(recorrido.currentNode);
  }
  for (const nodo of nodos) {
    const trozos = [];
    let fin = 0;
    for (const m of nodo.data.matchAll(patron)) {
      const el = document.createElement(m[1] ? "em" : "span");
      el.className = m[1] ? "mvo-accion" : "mvo-dialogo";
      el.textContent = m[1] ?? m[2];
      trozos.push(nodo.data.slice(fin, m.index), el);
      fin = m.index + m[0].length;
    }
    if (trozos.length) nodo.replaceWith(...trozos, nodo.data.slice(fin));
  }
}
