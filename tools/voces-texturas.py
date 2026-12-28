"""Genera las texturas de Voces de las Seis Caras. Uso: python3 tools/voces-texturas.py (numpy, scipy, pillow)."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as gauss

SALIDA = Path(__file__).parents[1] / "voces" / "texturas"
SALIDA.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(612)


def ruido(h, w, caida, ax=1.0, ay=1.0):
    """Ruido fractal que encaja consigo mismo al repetirse; ax/ay lo estiran."""
    fy, fx = np.fft.fftfreq(h)[:, None] * h * ay, np.fft.fftfreq(w)[None] * w * ax
    f = np.hypot(fx, fy)
    f[0, 0] = np.inf
    r = np.fft.ifft2(np.fft.fft2(rng.normal(size=(h, w))) / f ** caida).real
    return (r - r.mean()) / r.std()


def suave(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def luz(altura, fuerza):
    """Luz rasante desde arriba a la izquierda."""
    gy, gx = np.gradient(altura * fuerza)
    return (gx + gy + 1.1) / np.sqrt(gx**2 + gy**2 + 1) / 1.1


def guardar(nombre, rgb, alfa=None, q=82):
    datos = np.clip(rgb, 0, 255)
    if alfa is not None:
        datos = np.dstack([datos, np.clip(alfa, 0, 1) * 255])
    Image.fromarray(datos.astype("uint8")).save(SALIDA / nombre, quality=q, method=6)


def pergamino(n=512):
    nubes, medio, grano = ruido(n, n, 1.8), ruido(n, n, 1), ruido(n, n, .2)
    tono = luz(medio * .4 + grano * .25, .13) * (1 + nubes * .022)
    rgb = np.array([236, 224, 196.]) * tono[..., None]
    rgb -= suave(.6, 2.8, nubes)[..., None] * [14, 22, 34]
    guardar("pergamino.webp", rgb)


def noche(n=512):
    """Azul de noche pintado a la acuarela, con motas de maná."""
    nubes, medio, grano = ruido(n, n, 1.9), ruido(n, n, 1.2), ruido(n, n, .2)
    rgb = np.array([22, 34, 58.]) * (1 + nubes * .2 + medio * .06 + grano * .025)[..., None]
    rgb += suave(.3, 2.4, nubes)[..., None] * [4, 20, 26]
    for cuantas, tam, brillo in ((130, .7, 120), (26, 1.5, 420)):
        motas = np.zeros((n, n))
        motas[rng.integers(0, n, cuantas), rng.integers(0, n, cuantas)] = rng.uniform(.3, 1, cuantas)
        rgb += gauss(motas, tam, mode="wrap")[..., None] * brillo * np.array([.62, .92, 1.])
    guardar("noche.webp", rgb + rng.normal(0, 1.6, (n, n, 1)), q=94)


def aguada(nombre, claro, oscuro, h=420, w=1500):
    """Mancha de acuarela: borde irregular donde se acumula el pigmento y centro liso para el texto."""
    y, x = np.mgrid[0:h, 0:w]
    dist = np.minimum(np.minimum(x, w - 1 - x) * .8, np.minimum(y, h - 1 - y)) / (h / 2)
    borde = ruido(h, w, 1.55) * .055 + ruido(h, w, .9) * .014
    # Las esquinas se redondean para que no parezca un rectángulo.
    esquina = np.hypot(np.clip(130 - np.minimum(x, w - 1 - x), 0, None), np.clip(130 - np.minimum(y, h - 1 - y), 0, None))
    d = dist - .17 - borde - np.clip(esquina - 95, 0, None) / 260
    alfa = suave(-.012, .02, d)
    filo = np.exp(-((d - .02) / .03)**2)
    flor = ruido(h, w, 1.7)
    peso = np.clip(.62 + flor * .1 + filo * .5 + ruido(h, w, .3) * .03, 0, 1)[..., None]
    rgb = np.array(claro, float) * (1 - peso) + np.array(oscuro, float) * peso + rng.normal(0, 1.6, (h, w, 1))
    # Salpicaduras sueltas alrededor.
    gotas = Image.new("L", (w, h))
    g = ImageDraw.Draw(gotas)
    for _ in range(46):
        gx, gy, r = rng.uniform(20, w - 20), rng.choice([rng.uniform(6, 60), rng.uniform(h - 60, h - 6)]), rng.exponential(3.2) + 1
        g.ellipse([gx - r, gy - r, gx + r, gy + r], fill=int(rng.uniform(110, 230)))
    alfa = np.maximum(alfa * (.93 + .07 * filo), gauss(np.asarray(gotas, float) / 255, .8))
    guardar(nombre, rgb, alfa, 88)


def dibujo(n, trazar):
    im = Image.new("L", (n * 2, n * 2))
    trazar(ImageDraw.Draw(im), lambda *p: [(a * 2 * n, b * 2 * n) for a, b in p], n * 2)
    return np.asarray(im.resize((n, n), Image.LANCZOS), float) / 255


def corona(d, p, s):
    d.polygon(p((.27, .62), (.22, .36), (.36, .48), (.5, .27), (.64, .48), (.78, .36), (.73, .62)), fill=255)
    d.rectangle(p((.27, .66), (.73, .73)), fill=230)
    for x, y in ((.22, .335), (.5, .245), (.78, .335)):
        r = .03
        d.ellipse(p((x - r, y - r), (x + r, y + r)), fill=255)
    for x in (.36, .5, .64):
        d.polygon(p((x, .665), (x + .022, .695), (x, .725), (x - .022, .695)), fill=60)


def seis_caras(d, p, s):
    """Un cubo visto de esquina: el Mundo de las Seis Caras."""
    v = [(.5 + .27 * np.cos(np.radians(a)), .5 + .27 * np.sin(np.radians(a))) for a in range(-90, 270, 60)]
    c = (.5, .5)
    for cara, tono in (((v[0], v[1], c, v[5]), 255), ((v[1], v[2], v[3], c), 150), ((v[5], c, v[3], v[4]), 200)):
        d.polygon(p(*cara), fill=tono)
    for a, b in ((c, v[1]), (c, v[3]), (c, v[5])):
        d.line(p(a, b), fill=0, width=int(s * .014))


def moneda(nombre, trazar, n=320):
    y, x = (np.mgrid[0:n, 0:n] - n / 2 + .5) / (n / 2)
    ang = np.arctan2(y, x)
    r = np.hypot(x, y) / (.94 + .006 * np.cos(3 * ang + 1) + .004 * np.cos(5 * ang))
    alt = suave(.85, .89, r) * suave(1.0, .96, r) * 5
    alt += np.exp(-((r - .77) / .02)**2) * (np.cos(ang * 48) * .5 + .5)**2 * 4
    alt += gauss(dibujo(n, trazar), 1.8) * 8
    alt = alt * (.75 + .25 * suave(-1.6, 1.2, ruido(n, n, 1.5))) + ruido(n, n, 1.6) * .5 + ruido(n, n, 1.05) * .14
    alt = gauss(alt, .7)
    hueco = np.clip((gauss(alt, 9) - alt) / 4, -1, 1)
    tono = np.clip(luz(alt, .6), .15, None) * (1 - hueco * .3) * (1 - suave(.9, 1.0, r) * .3)
    sombra = suave(.05, .85, hueco)[..., None] * .6
    rgb = (np.array([208, 164, 78.]) * (1 - sombra) + np.array([92, 58, 26.]) * sombra) * tono[..., None] ** 1.15
    guardar(nombre, rgb, suave(1.0, .985, r), 88)


def circulo():
    """Círculo mágico en SVG. Se usa como máscara: el color lo pone la hoja de estilos."""
    def en(rad, grados):
        a = np.radians(grados)
        return f"{200 + rad * np.cos(a):.1f} {200 + rad * np.sin(a):.1f}"
    t = [f'<circle cx="200" cy="200" r="{r}" stroke-width="{g}"/>' for r, g in ((194, 4), (184, 1.5), (150, 2.5), (74, 2), (66, 1))]
    for giro in (-90, 90):  # dos triángulos: seis puntas
        t.append(f'<path d="M{en(149, giro)}L{en(149, giro + 120)}L{en(149, giro + 240)}Z" stroke-width="2.5"/>')
    for k in range(6):
        t.append(f'<circle cx="{en(112, k * 60 - 60).split()[0]}" cy="{en(112, k * 60 - 60).split()[1]}" r="11" stroke-width="1.8"/>')
    # Runas inventadas entre los dos anillos.
    for k in range(36):
        palos = ["M0 -9V9"]
        for _ in range(rng.integers(1, 4)):
            y0, y1, lado = rng.integers(-9, 9), rng.integers(-9, 9), rng.choice([-6, 6])
            palos.append(f"M0 {y0}L{lado} {y1}")
        t.append(f'<path transform="rotate({k * 10} 200 200) translate(200 33)" d="{"".join(palos)}" stroke-width="2"/>')
    # El cubo del centro.
    v = [en(40, a) for a in range(-90, 270, 60)]
    t.append(f'<path d="M{"L".join(v)}ZM200 200L{v[1]}M200 200L{v[3]}M200 200L{v[5]}" stroke-width="2.5"/>')
    (SALIDA / "circulo.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" fill="none" stroke="#000" '
                                        'stroke-linecap="round" stroke-linejoin="round">' + "".join(t) + "</svg>\n")


if __name__ == "__main__":
    pergamino(); noche()
    aguada("aguada-azul.webp", [44, 78, 112], [16, 32, 58])
    aguada("aguada-fuego.webp", [196, 74, 36], [118, 26, 20])
    moneda("asura-corona.webp", corona); moneda("asura-caras.webp", seis_caras)
    circulo()
