// Busca qué reglas :has() frenan la página: las apaga todas y las devuelve por grupos; las que vuelven a frenar se quedan apagadas.
import { medir, recorrer, sinHas } from "./estilos.mjs";

const pausa = () => new Promise((r) => setTimeout(r, 30));
const poner = (grupo, activas) => { for (const x of grupo) x.regla.selectorText = activas ? x.sel : x.alt; };

// Reglas que miran la página entera o la posición de los elementos: suelen disparar el problema, así que se prueban al final
// para que carguen ellas con la culpa y no las que solo lo amplifican.
const dispara = (x) => /(^|[\s,(])(body|html|:root|#interface|#ui-|#hud)|:has\([^)]*(:nth|:first|:last|:only|:empty|:not|\*)/.test(x.sel);

/**
 * Al terminar deja anuladas las reglas culpables si con ello se gana algo; si no, lo deja todo como estaba.
 * @param {(avance: number) => void} progreso  recibe un número de 0 a 1
 * @param {number} limite                      milisegundos máximos de cada una de las dos búsquedas
 * @returns {{antes: number, despues: number, suelo: number, total: number, sinComprobar: number, culpables: {id: string, sel: string, ms: number|null}[]}}
 */
export async function buscar(progreso = () => {}, limite = 90000) {
  const reglas = [];
  recorrer((regla, id) => {
    const sel = regla.selectorText;
    if (sel.includes(":has(")) reglas.push({ id, regla, sel, alt: sinHas(sel) });
  });

  const apartadas = [];
  const devolverListas = () => { for (const [marca, e] of apartadas.splice(0)) if (marca.isConnected) marca.replaceWith(e); };
  let terminado = false;
  try {
    const antes = medir(7);
    // Las listas de actores y objetos pueden tener miles de filas y solo alargan la búsqueda. Se apartan si el problema sigue sin ellas.
    for (const e of document.querySelectorAll("#actors .directory-list, #items .directory-list")) {
      const marca = document.createComment("");
      e.replaceWith(marca);
      apartadas.push([marca, e]);
    }
    let todo = medir();
    if (todo < antes / 2) { devolverListas(); todo = medir(); }
    poner(reglas, false);
    const suelo = medir();

    const tope = Math.max(1.5, (todo - suelo) * 0.03);
    const intento = async (orden, desde) => {
      poner(reglas, false);
      const malas = [], fin = performance.now() + limite;
      let ahora = suelo, sinComprobar = 0;
      const probar = (g) => {
        if (!g.length) return;
        if (performance.now() > fin) { sinComprobar += g.length; malas.push(...g.map((x) => ({ ...x, ms: null }))); return; }
        poner(g, true);
        const c = medir(3);
        if (c - ahora <= tope && c - suelo <= tope * 2) { ahora = Math.max(ahora, c); return; }
        poner(g, false);
        if (g.length === 1) { malas.push({ ...g[0], ms: c - ahora }); return; }
        const m = g.length >> 1;
        probar(g.slice(0, m));
        probar(g.slice(m));
      };
      for (let i = 0; i < orden.length; i += 24) {
        probar(orden.slice(i, i + 24));
        progreso(desde + 0.5 * Math.min(1, (i + 24) / orden.length));
        await pausa();
      }
      return { malas, sinComprobar };
    };

    let mejor = { malas: [], sinComprobar: 0 };
    if (todo - suelo > tope) {
      const propia = (x) => x.id === "foundry" || x.id === game.system.id;
      const propias = reglas.filter(propia), ajenas = reglas.filter((x) => !propia(x));
      const no = (f) => (x) => !f(x);
      mejor = await intento([...propias.filter(no(dispara)), ...ajenas.filter(no(dispara)), ...propias.filter(dispara), ...ajenas.filter(dispara)], 0);
      // El orden influye en a quién se culpa: se prueba otro y se elige el que toque menos reglas.
      if (mejor.malas.length > 3) {
        const otro = await intento([...ajenas.filter(no(dispara)).reverse(), ...ajenas.filter(dispara), ...propias.reverse()], 0.5);
        if (otro.malas.length < mejor.malas.length) mejor = otro;
      }
    }

    poner(reglas, true);
    poner(mejor.malas, false);
    devolverListas();
    const despues = medir(7);
    terminado = mejor.malas.length > 0 && despues < antes * 0.8;
    return {
      antes, despues, suelo, total: reglas.length, sinComprobar: mejor.sinComprobar,
      culpables: terminado ? mejor.malas.map(({ id, sel, ms }) => ({ id, sel, ms })) : []
    };
  } finally {
    if (!terminado) poner(reglas, true);
    devolverListas();
    progreso(1);
  }
}
