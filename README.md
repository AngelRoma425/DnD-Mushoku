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

En `fluidez/` hay un tercer módulo independiente (`mushoku-fluidez`) que quita los tirones al mover tokens, abrir fichas o tirar dados. Los causan reglas de estilo `:has()` de Foundry, dnd5e y varios módulos, que juntas obligan al navegador a recalcular media página con cada cambio; cuantos más mensajes hay en el chat, peor. El módulo anula en pantalla las 21 reglas culpables al cargar, en cada jugador; no toca los archivos de esos módulos ni los datos del mundo.

Para instalarlo, en **Add-on Modules → Install Module** pega en *Manifest URL*:

```
https://raw.githubusercontent.com/AngelRoma425/DnD-Mushoku/claude/admiring-pascal-8r225y/fluidez/module.json
```

A cambio pueden cambiar detalles visuales menores: algunos iconos de Tidy 5e Sheets y de su barra de pestañas, los colores de la bandeja de dados con la interfaz clara y el aspecto de las opciones desmarcadas en el editor de Tokenizer.

La lista de reglas está en `fluidez/scripts/fluidez.mjs` y depende del texto exacto de cada selector: si un módulo se actualiza y lo cambia, esa regla deja de anularse. El módulo mide el coste a los 5 segundos de cargar y avisa al DM si Foundry vuelve a ir lento. Tras editarlo, sube `version` en `fluidez/module.json` y ejecuta `npm run package:fluidez`.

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
