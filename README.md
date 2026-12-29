# Mushoku Tensei para D&D 5e (Foundry VTT)

Módulo de Foundry VTT con contenido **homebrew de fans** inspirado en *Mushoku Tensei*, para el sistema **dnd5e** (versión 4.0 o superior; Foundry v12–v13).

## Contenido

Pensado para **Foundry v14** y el sistema dnd5e con **reglas de 2014**, usando la terminología de la campaña (*Filo / Cauce / Nórdico Celestial*, niveles *Básico → Deidad*, idiomas y monedas del mundo).

### Contenido general (visible para los jugadores)

| Compendio | Qué trae |
|---|---|
| **MT · Guía del Mundo** | Mapa del mundo (Fittoa, Asura, Rikarisu, Milis…), niveles de magia → niveles de conjuro, estilos de espada y títulos, razas, equivalencias de idiomas con 5e, Gremio y tabla de monedas. |
| **MT · Hechizos** (21) | Bola de Agua, Bala de Piedra, Cañón de Piedra, Curación, Desintoxicación, Lanza de Hielo, Lodazal, Tornado, Cumulonimbo, Cero Absoluto… |
| **MT · Rasgos y Dotes** (30) | Lanzamiento sin Encantamiento, Estilos Filo/Cauce/Nórdico Celestial, Toki, Ojos Demoníacos y rasgos raciales. |
| **MT · Razas** (8) | Migurd, Superd, Dedorudia, Adorudia, Mirudetto, Orejas Puntiagudas, Mineros de Carbón y Cuerpo de Niño. |
| **MT · Objetos** (20) | Bastones, Piedra Mágica, pergaminos y las 14 monedas de Asura, Milis y el Continente Demoníaco. |
| **MT · Bestiario** (5) | Coyote Pax, Lobo Ácido, mago, Caballero del Templo de Milis, espadachín del Filo Celestial. |

### Módulo aparte: Tutorial de Foundry para Jugadores

En la carpeta `tutorial/` hay un **segundo módulo independiente** (`mushoku-tutorial-foundry`) con un mundo de práctica para enseñar Foundry a los jugadores. No reemplaza ni modifica este módulo ni tu mundo de campaña.

Para instalarlo, en Foundry ve a **Add-on Modules → Install Module** y pega en *Manifest URL*:

```
https://raw.githubusercontent.com/AngelRoma425/DnD-Mushoku/claude/dreamy-lamport-ws0yfn/tutorial/module.json
```

1. Crea un **mundo nuevo** con el sistema **dnd5e** (por ejemplo «Tutorial») y activa el módulo *Tutorial de Foundry para Jugadores*.
2. Abre el compendio **Tutorial de Foundry** y la aventura **Tutorial de Foundry** → **Importar aventura**.
3. Abre el diario **Notas del DM · Tutorial**: explica cómo crear los usuarios, asignar personajes y un plan de sesión de 60–90 minutos.

Incluye 2 escenas (Campo de Entrenamiento y Arena de Combate), 4 personajes pregenerados de nivel 1, muñecos y coyotes de prueba, la **Guía de Foundry para Jugadores** (7 lecciones con retos y una chuleta de atajos) y las notas del DM.

Para editarlo: el contenido está en `src/tutorial.mjs` y `src/tutorial/`; compila con `npm run build:tutorial` y empaqueta con `npm run package:tutorial` (sube antes `version` en `tutorial/module.json`). Los mapas se dibujan con `node tools/tutorial-mapas.mjs` (necesita Playwright) a partir de `src/tutorial/mapas.mjs`, que también define muros, puertas y luces.

### Módulo aparte: Fluidez (arreglo de tirones)

En `fluidez/` hay un tercer módulo independiente (`mushoku-fluidez`) que quita los tirones al mover tokens, abrir fichas o tirar dados. Los causan reglas de estilo `:has()` de Foundry, dnd5e y varios módulos, que juntas obligan al navegador a recalcular media página con cada cambio; cuantos más mensajes hay en el chat, peor. El módulo anula en pantalla las 21 reglas culpables al cargar, en cada jugador; no toca los archivos de esos módulos.

Para instalarlo, en **Add-on Modules → Install Module** pega en *Manifest URL*:

```
https://raw.githubusercontent.com/AngelRoma425/DnD-Mushoku/claude/dreamy-lamport-ws0yfn/fluidez/module.json
```

A cambio pueden cambiar detalles visuales menores: algunos iconos de Tidy 5e Sheets y de su barra de pestañas, los colores de la bandeja de dados con la interfaz clara y el aspecto de las opciones desmarcadas en el editor de Tokenizer.

**Si instalas o actualizas módulos y vuelven los tirones:** Fluidez mide el coste a los 5 segundos de cargar y, si es alto, abre al DM una ventana con el botón **Buscar y arreglar**. La búsqueda localiza las reglas pesadas nuevas, las anula sin desactivar ningún módulo y las guarda en el mundo, así que valen para toda la mesa. También está en *Game Settings → Fluidez → Buscar reglas pesadas*, donde se pueden olvidar las encontradas.

La lista fija de reglas está en `fluidez/scripts/fluidez.mjs`, la búsqueda en `buscador.mjs` y las utilidades comunes en `estilos.mjs`. Las reglas dependen del texto exacto de cada selector: si un módulo se actualiza y lo cambia, esa regla deja de anularse y hay que buscar otra vez. Tras editarlo, sube `version` en `fluidez/module.json` y ejecuta `npm run package:fluidez`.

### Módulo aparte: Voces de las Seis Caras (comandos de rol)

En `voces/` hay un cuarto módulo independiente (`mushoku-voces`, para Foundry v14) que añade comandos de chat para interpretar y mejora el aspecto de los que ya trae Foundry. Al escribir `/` aparece la lista: **Tab** completa y `/rol` muestra la ayuda. Para instalarlo, pega en *Manifest URL*:

```
https://raw.githubusercontent.com/AngelRoma425/DnD-Mushoku/claude/dreamy-lamport-ws0yfn/voces/module.json
```

| Comando | Qué hace | Quién |
| --- | --- | --- |
| `/recitar hechizo \| encantamiento` | Encantamiento sobre un círculo mágico, del color de su elemento | Todos |
| `/gritar`, `/cantar`, `/rezar` | Distintas formas de hablar | Todos |
| `/bajo` | Voz baja: solo lo leen el DM y quien tenga un token a 10 pies o menos | Todos |
| `/mentir` | Sale como una frase normal; el DM recibe aparte el aviso | Todos |
| `/pensar`, `/recordar`, `/hacer` | Pensamientos, recuerdos y cosas que los demás pueden ver | Todos |
| `/carta título \| texto \| firma` | Carta manuscrita | Todos |
| `/moneda` | Lanza un Asura de oro: la corona o las Seis Caras | Todos |
| `/sueño personaje \| texto` | Un sueño que solo lee ese jugador; con `todos`, la mesa entera | DM |
| `/encargo título \| detalle \| rango \| recompensa` | Hoja del tablón del Gremio, con su rango de F a S | DM |
| `/escena título \| subtítulo` | Rótulo de escena, también en grande en la pantalla de todos | DM |
| `/narrar`, `/ambiente`, `/rumor`, `/tiempo` | Narrador, detalles del lugar, rumores y paso del tiempo | DM |
| `/como nombre \| texto` | Habla como un PNJ, con su retrato si existe un actor con ese nombre | DM |

En los ajustes del módulo se cambian el alcance de la voz baja, los pensamientos solo para el DM y si los jugadores pueden narrar; cada usuario puede apagar los estilos, los rótulos o las sugerencias. Con **Polyglot**, lo que se dice en personaje usa el idioma elegido en el chat; los encantamientos no se cifran.

Es la versión para Mushoku Tensei de «Voces del Óbolo». Comparten comandos, así que en cada mundo hay que activar solo uno de los dos. Las texturas se generan con `python3 tools/voces-texturas.py`; tras cualquier cambio, sube `version` en `voces/module.json` y ejecuta `npm run package:voces`. Las fuentes (Philosopher, Alegreya y Fondamento) tienen licencia SIL OFL, incluida en `voces/fuentes/`.

## Instalación

En Foundry: **Add-on Modules → Install Module**, pega esta URL en *Manifest URL* y pulsa **Install**:

```
https://raw.githubusercontent.com/AngelRoma425/DnD-Mushoku/claude/dreamy-lamport-ws0yfn/module.json
```

Después abre un mundo con el sistema **dnd5e** y activa el módulo en *Game Settings → Manage Modules*. Cuando haya una versión nueva, Foundry la mostrará con el botón **Update**.

**Instalación manual:** descomprime `dist/mushoku-tensei-dnd.zip` en `Data/modules/mushoku-tensei-dnd/` (dentro debe quedar `module.json`).

## Exportar fichas de Roll20

La carpeta [`roll20-exporter/`](roll20-exporter/) es una extensión de navegador que descarga las fichas de personaje de una partida de Roll20 como JSON. Las instrucciones están en su [README](roll20-exporter/README.md). Guarda las fichas exportadas fuera de este repositorio público (por ejemplo, en el repositorio privado de la campaña), para no publicar datos de los jugadores.

## Editar o añadir contenido

Todo el contenido está en `src/*.mjs` (texto en HTML, en español). Después de modificarlo:

```bash
npm install
npm run build
```

Esto regenera las carpetas de `packs/`. Para publicar una versión nueva: sube `version` en `module.json` y ejecuta `npm run package` para regenerar el ZIP de `dist/`. **Cierra Foundry (o desactiva el módulo) antes de compilar**, porque Foundry bloquea las bases de datos de los compendios mientras están abiertas.

## Licencias

Las armas, armaduras y munición básicas de las tiendas proceden del **System Reference Document 5.1** de Wizards of the Coast LLC, disponible en https://dnd.wizards.com/resources/systems-reference-document y publicado bajo la licencia Creative Commons Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/legalcode). Sus nombres se tradujeron al español.

Los personajes pregenerados del tutorial (Randal, Riswynn, Zanna y Akra), sus conjuros, rasgos y equipo, la poción de curación y la antorcha proceden de los compendios SRD 5.1 del sistema **dnd5e** de Foundry VTT (misma licencia CC-BY-4.0), extraídos con `tools/extraer-heroes.py`; se tradujeron y resumieron sus textos. Las imágenes de las fichas son las del propio sistema dnd5e.

## Aviso

Proyecto de fans sin ánimo de lucro, para uso en mesa privada. *Mushoku Tensei* pertenece a Rifujin na Magonote y sus editoriales. Las mecánicas y los textos de este módulo son originales.
