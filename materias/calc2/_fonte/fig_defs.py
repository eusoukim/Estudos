"""Figuras da apostila de Cálculo II. F = {chave: svg}."""
import math
from figkit import svg, text, rect, arrow, INK, MAT, YEL, RED, BLUE, GRAY, PAPER, SOFT

F = {}
PINK = "#ff8fb1"
GREEN = "#2fae6f"


def line(x1, y1, x2, y2, color=INK, w=2.2, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{color}" stroke-width="{w}"{d} stroke-linecap="round"/>'


def poly(pts, color=INK, w=2.2, fill="none", dash=None, close=False):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    tag = "polygon" if close else "polyline"
    return f'<{tag} points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="{fill}" stroke="{color}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"{d}/>'


def dot(x, y, r=5, fill=INK):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{fill}" stroke="{INK}" stroke-width="2"/>'


def vec(x1, y1, x2, y2, color=INK, w=2.6):
    return arrow([(round(x1, 1), round(y1, 1)), (round(x2, 1), round(y2, 1))], color, w)


class Plano:
    """eixos 2D: mundo [x0,x1]×[y0,y1] → caixa de pixels."""
    def __init__(self, x0, x1, y0, y1, ox, oy, w, h):
        self.x0, self.x1, self.y0, self.y1, self.ox, self.oy, self.w, self.h = x0, x1, y0, y1, ox, oy, w, h

    def p(self, x, y):
        return (self.ox + (x - self.x0) / (self.x1 - self.x0) * self.w, self.oy + self.h - (y - self.y0) / (self.y1 - self.y0) * self.h)

    def eixos(self, lx="x", ly="y"):
        a, b = self.p(self.x0, 0), self.p(self.x1, 0)
        c, d = self.p(0, self.y0), self.p(0, self.y1)
        return (vec(a[0], a[1], b[0] + 8, b[1], GRAY, 1.8) + vec(c[0], c[1], d[0], d[1] - 8, GRAY, 1.8)
                + text(b[0] + 14, b[1], lx, 13, color=GRAY, italic=True) + text(d[0], d[1] - 18, ly, 13, color=GRAY, italic=True))

    def curva(self, f, t0, t1, n=200, **kw):
        pts = []
        for i in range(n + 1):
            t = t0 + (t1 - t0) * i / n
            x, y = f(t)
            pts.append(self.p(x, y))
        return poly(pts, **kw)


class Cena3D:
    def __init__(self, cx, cy, s, az=-35, el=24):
        self.cx, self.cy, self.s = cx, cy, s
        self.a, self.e = math.radians(az), math.radians(el)

    def p(self, x, y, z):
        u = x * math.cos(self.a) - y * math.sin(self.a)
        v = x * math.sin(self.a) + y * math.cos(self.a)
        return (self.cx + self.s * u, self.cy - self.s * (z * math.cos(self.e) + v * math.sin(self.e)))

    def eixos(self, L=1.6, Lz=1.6):
        o = self.p(0, 0, 0)
        s = ""
        for (x, y, z), lab in [((L, 0, 0), "x"), ((0, L, 0), "y"), ((0, 0, Lz), "z")]:
            q = self.p(x, y, z)
            s += vec(o[0], o[1], q[0], q[1], GRAY, 1.6) + text(q[0] + (10 if lab != "z" else 0), q[1] - (0 if lab != "z" else 12), lab, 13, color=GRAY, italic=True)
        return s

    def malha(self, f, xr, yr, n=14, color=INK, w=1.2, dom=None, fill=None):
        s = ""
        for i in range(n + 1):
            for eixo in (0, 1):
                pts = []
                seg = []
                for j in range(61):
                    if eixo == 0:
                        x = xr[0] + (xr[1] - xr[0]) * i / n; y = yr[0] + (yr[1] - yr[0]) * j / 60
                    else:
                        y = yr[0] + (yr[1] - yr[0]) * i / n; x = xr[0] + (xr[1] - xr[0]) * j / 60
                    if dom and not dom(x, y):
                        if len(seg) > 1: pts.append(seg)
                        seg = []; continue
                    seg.append(self.p(x, y, f(x, y)))
                if len(seg) > 1: pts.append(seg)
                for sg in pts:
                    s += poly(sg, color, w)
        return s

    def nivel(self, f, c, xr, yr, z=None, color=RED, w=2.4, n=120):
        """curva de nível f = c desenhada no plano z (default: na altura c, sobre o gráfico)."""
        segs = marching(f, c, xr, yr, n)
        s = ""
        for (x1, y1), (x2, y2) in segs:
            zz = c if z is None else z
            a, b = self.p(x1, y1, zz), self.p(x2, y2, zz)
            s += line(a[0], a[1], b[0], b[1], color, w)
        return s


def marching(f, c, xr, yr, n=120):
    segs = []
    dx, dy = (xr[1] - xr[0]) / n, (yr[1] - yr[0]) / n
    V = [[f(xr[0] + i * dx, yr[0] + j * dy) - c for j in range(n + 1)] for i in range(n + 1)]
    for i in range(n):
        for j in range(n):
            cs = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            pts = []
            for k in range(4):
                (a, b), (p, q) = cs[k], cs[(k + 1) % 4]
                va, vb = V[a][b], V[p][q]
                if (va < 0) != (vb < 0):
                    t = va / (va - vb)
                    pts.append((xr[0] + (a + t * (p - a)) * dx, yr[0] + (b + t * (q - b)) * dy))
            if len(pts) == 2:
                segs.append(tuple(pts))
            elif len(pts) == 4:
                segs += [(pts[0], pts[1]), (pts[2], pts[3])]
    return segs


def niveis2d(P, f, cs, xr, yr, color=BLUE, w=2):
    s = ""
    for c in cs:
        for (x1, y1), (x2, y2) in marching(f, c, xr, yr, 90):
            a, b = P.p(x1, y1), P.p(x2, y2)
            s += line(a[0], a[1], b[0], b[1], color, w)
    return s


# ------------------------------------------------------------ 1. interior, fronteira, exterior
def bolas():
    P = Plano(-2.2, 2.6, -1.8, 1.8, 20, 20, 400, 300)
    c = P.p(0, 0); r = 1.4 / 4.8 * 400
    s = f'<circle cx="{c[0]}" cy="{c[1]}" r="{r}" fill="{MAT}" stroke="{INK}" stroke-width="2.5" stroke-dasharray="7 5"/>'
    s += text(c[0] - 30, c[1] + 30, "A", 18, italic=True)
    for (x, y, lab, col) in [(-0.5, 0.3, "interior", GREEN), (1.4, -0.3, "fronteira", RED), (2.0, 1.2, "exterior", BLUE)]:
        q = P.p(x, y)
        s += f'<circle cx="{q[0]}" cy="{q[1]}" r="28" fill="none" stroke="{col}" stroke-width="2.4"/>' + dot(q[0], q[1], 4.5, col)
        s += text(q[0], q[1] - 40, lab, 13, color=col)
    s += text(220, 335, "A (disco sem a borda) é aberto", 12, sans=True)
    return svg(440, 350, s)


F["bolas"] = bolas()


# ------------------------------------------------------------ 2. velocidade e aceleração na elipse
def curva_vel():
    P = Plano(-2.8, 2.8, -1.6, 1.6, 20, 10, 460, 263)
    s = P.eixos()
    s += P.curva(lambda t: (2 * math.cos(t), math.sin(t)), 0, 2 * math.pi, color=INK, w=3)
    t = 0.9
    x, y = 2 * math.cos(t), math.sin(t)
    vx, vy = -2 * math.sin(t), math.cos(t)
    ax, ay = -x, -y
    p = P.p(x, y)
    q = P.p(x + 0.55 * vx, y + 0.55 * vy)
    a = P.p(x + 0.55 * ax, y + 0.55 * ay)
    s += vec(p[0], p[1], q[0], q[1], RED, 3) + text(q[0] - 8, q[1] - 14, "r′(t)", 14, color=RED)
    s += vec(p[0], p[1], a[0], a[1], BLUE, 3) + text(a[0] - 30, a[1] + 14, "r″(t)", 14, color=BLUE)
    s += dot(p[0], p[1], 6, YEL) + text(p[0] + 34, p[1] - 4, "r(t)", 14)
    s += vec(P.p(1.6, -1.25)[0], P.p(1.6, -1.25)[1], P.p(2.3, -0.75)[0], P.p(2.3, -0.75)[1], INK, 2) + text(P.p(1.6, -1.45)[0], P.p(1.6, -1.45)[1], "sentido (t cresce)", 11, color=GRAY)
    return svg(500, 290, s)


F["curva_vel"] = curva_vel()


# ------------------------------------------------------------ 3. projétil
def projetil():
    v0, th, g = 20, math.radians(30), 10
    T = 2 * v0 * math.sin(th) / g
    R = v0 * math.cos(th) * T
    H = (v0 * math.sin(th)) ** 2 / (2 * g)
    P = Plano(-2, 38, -1, 8, 30, 34, 520, 190)
    s = P.eixos("x (m)", "y (m)")
    s += P.curva(lambda t: (v0 * math.cos(th) * t, v0 * math.sin(th) * t - g * t * t / 2), 0, T, color=INK, w=3)
    o = P.p(0, 0)
    s += vec(o[0], o[1], o[0] + 90 * math.cos(th), o[1] - 90 * math.sin(th) * (200 / 9) / (520 / 40), RED, 3) + text(o[0] + 70, o[1] - 56, "v₀", 15, color=RED)
    top = P.p(R / 2, H)
    s += line(top[0], top[1], top[0], P.p(0, 0)[1], GRAY, 1.6, "5 4") + text(top[0] + 50, top[1] - 4, f"h máx = {H:g} m", 13, color=BLUE)
    e = P.p(R, 0)
    s += dot(e[0], e[1], 5, YEL) + text(e[0], e[1] + 18, f"alcance ≈ {R:.1f} m", 12)
    s += text(290, 262, "v₀ = 20 m/s, θ = π/6, g = 10: tempo de voo 2 s", 12, sans=True)
    return svg(580, 275, s)


F["projetil"] = projetil()


# ------------------------------------------------------------ 4. hipérbole e funções hiperbólicas
def hiperbole():
    P = Plano(-1.6, 3.2, -2.2, 2.2, 20, 10, 400, 330)
    s = P.eixos()
    t0 = 1.1
    pts = [P.p(0, 0)] + [P.p(math.cosh(u), math.sinh(u)) for u in [i * t0 / 40 for i in range(41)]]
    s += poly(pts, INK, 1.5, fill=MAT, close=True)
    s += P.curva(lambda u: (math.cosh(u), math.sinh(u)), -1.5, 1.5, color=INK, w=3)
    s += P.curva(lambda u: (math.cos(u), math.sin(u)), 0, 2 * math.pi, color=GRAY, w=1.5, dash="5 4")
    q = P.p(math.cosh(t0), math.sinh(t0))
    s += dot(q[0], q[1], 6, YEL) + text(q[0] + 70, q[1], "(cosh t, sinh t)", 13)
    b = P.p(math.cosh(t0), 0)
    s += line(q[0], q[1], b[0], b[1], RED, 2, "5 4") + text(b[0], b[1] + 16, "cosh t", 12, color=RED)
    s += text(P.p(1.05, 0.35)[0], P.p(1.05, 0.35)[1], "área t/2", 12, color=INK)
    s += text(P.p(2.2, -1.9)[0], P.p(2.2, -1.9)[1], "x² − y² = 1", 13, color=INK)
    return svg(440, 360, s)


F["hiperbole"] = hiperbole()


# ------------------------------------------------------------ 5. gráficos: plano, paraboloide, cone
def quadricas():
    s = ""
    specs = [("z = 1 − x/2 − y/2 (plano)", lambda x, y: 1 - x / 2 - y / 2, None),
             ("z = x² + y² (paraboloide)", lambda x, y: x * x + y * y, lambda x, y: x * x + y * y <= 1.0001),
             ("z = √(x² + y²) (cone)", lambda x, y: math.hypot(x, y), lambda x, y: x * x + y * y <= 1.0001)]
    for k, (tit, f, dom) in enumerate(specs):
        C = Cena3D(110 + k * 220, 170, 62)
        s += C.eixos(1.5, 1.7)
        s += C.malha(f, (-1, 1), (-1, 1), 10, INK, 1.1, dom)
        if k > 0:
            for c in (0.25, 0.64, 1.0) if k == 1 else (0.4, 0.7, 1.0):
                s += C.nivel(f, c, (-1.05, 1.05), (-1.05, 1.05), color=RED, w=2.4)
        s += text(110 + k * 220, 260, tit, 12, sans=True)
    return svg(660, 275, s)


F["quadricas"] = quadricas()


# ------------------------------------------------------------ 6. mapas de nível
def niveis():
    s = ""
    fs = [("x² + y²", lambda x, y: x * x + y * y, [0.25, 1, 2.25, 4]),
          ("x² − y²", lambda x, y: x * x - y * y, [-3, -1.5, -0.4, 0, 0.4, 1.5, 3]),
          ("xy", lambda x, y: x * y, [-2, -0.8, -0.2, 0.2, 0.8, 2])]
    for k, (nome, f, cs) in enumerate(fs):
        P = Plano(-2.3, 2.3, -2.3, 2.3, 20 + k * 220, 10, 190, 190)
        s += rect(P.ox, P.oy, 190, 190, PAPER, 2, 4)
        s += P.eixos()
        for c in cs:
            col = RED if c > 0 else BLUE if c < 0 else INK
            for (x1, y1), (x2, y2) in marching(f, c, (-2.3, 2.3), (-2.3, 2.3), 80):
                a, b = P.p(x1, y1), P.p(x2, y2)
                s += line(a[0], a[1], b[0], b[1], col, 2.2)
        s += text(P.ox + 95, 222, f"f = {nome}", 13)
    s += text(330, 246, "vermelho: níveis positivos · azul: negativos · preto: nível 0", 12, sans=True)
    return svg(660, 260, s)


F["niveis"] = niveis()


# ------------------------------------------------------------ 7. caminhos até a origem
def caminhos():
    P = Plano(-1.3, 1.3, -1.1, 1.1, 20, 10, 330, 280)
    s = P.eixos()
    for m, col in [(0, BLUE), (1, RED), (-0.6, GREEN)]:
        s += P.curva(lambda t, m=m: (t, m * t), 0.05, 1.2, color=col, w=2.6)
    s += P.curva(lambda t: (t, t * t), -1.0, -0.05, color="#7b4dff", w=2.6)
    s += text(P.p(1.15, 0.08)[0], P.p(1.15, 0.08)[1] - 6, "y = 0: f → 0", 11, color=BLUE, anchor="end")
    s += text(P.p(0.95, 1.02)[0] - 4, P.p(0.95, 1.02)[1], "y = x: f → ½", 11, color=RED, anchor="end")
    s += text(P.p(1.2, -0.72)[0], P.p(1.2, -0.72)[1] + 12, "y = −0,6x: f → −0,44", 11, color=GREEN, anchor="end")
    s += text(P.p(-0.62, 0.95)[0], P.p(-0.62, 0.95)[1], "y = x²", 11, color="#7b4dff")
    s += dot(P.p(0, 0)[0], P.p(0, 0)[1], 6, YEL)
    s += text(180, 305, "xy/(x² + y²): caminhos dão limites diferentes", 12, sans=True)
    return svg(370, 320, s)


F["caminhos"] = caminhos()


# ------------------------------------------------------------ 8. derivada parcial como inclinação de um corte
def cortes():
    f = lambda x, y: 2 - (x * x + y * y) / 2
    C = Cena3D(230, 210, 80, az=-40, el=22)
    s = C.eixos(1.9, 2.5)
    s += C.malha(f, (-1.4, 1.4), (-1.4, 1.4), 12, GRAY, 1)
    b = 0.6
    s += poly([C.p(x, b, f(x, b)) for x in [-1.4 + 2.8 * i / 60 for i in range(61)]], RED, 3.4)
    a = 0.7
    za = f(a, b); m = -a
    p1, p2 = C.p(a - 0.8, b, za - 0.8 * m), C.p(a + 0.8, b, za + 0.8 * m)
    s += line(p1[0], p1[1], p2[0], p2[1], BLUE, 2.8)
    q = C.p(a, b, za)
    s += dot(q[0], q[1], 6, YEL)
    s += text(q[0] - 150, q[1] - 70, "inclinação = fₓ(a, b)", 13, color=BLUE)
    s += text(230, 335, "corte do gráfico pelo plano y = b (curva vermelha)", 12, sans=True)
    return svg(470, 350, s)


F["cortes"] = cortes()


# ------------------------------------------------------------ 9. plano tangente
def plano_tg():
    f = lambda x, y: (x * x + y * y) / 1.6
    C = Cena3D(230, 230, 82, az=-35, el=24)
    s = C.eixos(1.8, 2.2)
    s += C.malha(f, (-1.3, 1.3), (-1.3, 1.3), 12, GRAY, 1)
    a, b = 0.7, 0.5
    fx, fy = 2 * a / 1.6, 2 * b / 1.6
    L = lambda x, y: f(a, b) + fx * (x - a) + fy * (y - b)
    corners = [(a - .55, b - .55), (a + .55, b - .55), (a + .55, b + .55), (a - .55, b + .55)]
    s += poly([C.p(x, y, L(x, y)) for x, y in corners], INK, 2.2, fill=MAT + "cc", close=True)
    q = C.p(a, b, f(a, b))
    s += dot(q[0], q[1], 6, YEL)
    s += text(240, 22, "z = f(P) + fₓ(P)(x − a) + f_y(P)(y − b)", 13, color=BLUE)
    s += text(230, 345, "perto de P, o gráfico é quase o plano tangente", 12, sans=True)
    return svg(480, 360, s)


F["plano_tg"] = plano_tg()


# ------------------------------------------------------------ 10. árvore da regra da cadeia
def arvore_cadeia():
    s = ""
    nodes = {"z": (230, 30), "x": (130, 110), "y": (330, 110), "t": (230, 190)}
    for a, b, lab, col in [("z", "x", "∂z/∂x", INK), ("z", "y", "∂z/∂y", INK), ("x", "t", "dx/dt", BLUE), ("y", "t", "dy/dt", BLUE)]:
        (x1, y1), (x2, y2) = nodes[a], nodes[b]
        s += line(x1, y1 + 16, x2, y2 - 16, col, 2.4)
        s += text((x1 + x2) / 2 + (-38 if x2 < x1 or (a != "z" and x1 < x2) else 38), (y1 + y2) / 2, lab, 13, color=col)
    for k, (x, y) in nodes.items():
        s += rect(x - 22, y - 16, 44, 32, MAT if k == "z" else YEL if k == "t" else PAPER, shadow=True) + text(x, y + 1, k, 16, italic=True)
    s += text(230, 236, "dz/dt = (∂z/∂x)(dx/dt) + (∂z/∂y)(dy/dt)", 14, color=RED)
    s += text(230, 260, "um termo por caminho de z até t; multiplique ao longo do caminho", 12, sans=True)
    return svg(460, 275, s)


F["arvore_cadeia"] = arvore_cadeia()


# ------------------------------------------------------------ 11. gradiente ortogonal às curvas de nível
def grad_niveis():
    f = lambda x, y: x * x + 4 * y * y
    P = Plano(-2.4, 2.4, -1.3, 1.3, 20, 10, 460, 250)
    s = rect(P.ox, P.oy, 460, 250, PAPER, 2, 4) + P.eixos()
    s += niveis2d(P, f, [0.5, 1.5, 3, 4.5], (-2.4, 2.4), (-1.3, 1.3), BLUE, 2)
    for (x, y) in [(1.2, 0.3), (-0.6, 0.55), (0.3, -0.6), (-1.6, -0.4), (2.0, 0.2)]:
        gx, gy = 2 * x, 8 * y
        n = math.hypot(gx, gy); k = 0.45 / n
        p, q = P.p(x, y), P.p(x + gx * k, y + gy * k)
        s += dot(p[0], p[1], 4, YEL) + vec(p[0], p[1], q[0], q[1], RED, 2.8)
    s += text(250, 285, "f = x² + 4y²: ∇f é perpendicular aos níveis", 12, sans=True)
    return svg(500, 300, s)


F["grad_niveis"] = grad_niveis()


# ------------------------------------------------------------ 12. derivada direcional
def direcional():
    s = ""
    o = (150, 190)
    g = (o[0] + 170, o[1] - 80)
    th = math.radians(55)
    ang = math.atan2(80, 170)
    u = (o[0] + 120 * math.cos(ang + th), o[1] - 120 * math.sin(ang + th))
    s += vec(o[0], o[1], g[0], g[1], RED, 3.2) + text(g[0] + 26, g[1] - 6, "∇f(P)", 15, color=RED)
    s += vec(o[0], o[1], u[0], u[1], BLUE, 3.2) + text(u[0] - 10, u[1] - 14, "u", 15, color=BLUE, italic=True)
    # projeção de u sobre a direção do gradiente
    c = math.cos(th) * 120
    pr = (o[0] + c * math.cos(ang), o[1] - c * math.sin(ang))
    s += line(u[0], u[1], pr[0], pr[1], GRAY, 1.6, "5 4")
    s += line(o[0], o[1], pr[0], pr[1], YEL, 6)
    s += vec(o[0], o[1], g[0], g[1], RED, 3.2)
    a1, a2 = ang, ang + th
    s += f'<path d="M{o[0] + 40 * math.cos(a1):.1f},{o[1] - 40 * math.sin(a1):.1f} A40,40 0 0,0 {o[0] + 40 * math.cos(a2):.1f},{o[1] - 40 * math.sin(a2):.1f}" fill="none" stroke="{INK}" stroke-width="2"/>'
    s += text(o[0] + 56 * math.cos((a1 + a2) / 2), o[1] - 56 * math.sin((a1 + a2) / 2), "θ", 14, italic=True)
    s += dot(o[0], o[1], 6, YEL) + text(o[0] - 18, o[1] + 14, "P", 14, italic=True)
    s += text(250, 240, "D_u f(P) = ∇f(P) · u = ‖∇f(P)‖ cos θ (trecho amarelo)", 13, color=INK)
    s += text(250, 262, "máximo em θ = 0, mínimo em θ = π, zero em θ = ±π/2", 12, sans=True)
    return svg(500, 278, s)


F["direcional"] = direcional()


# ------------------------------------------------------------ 13. Taylor ao longo de uma reta
def taylor():
    P = Plano(-1.6, 1.8, -1.2, 3.0, 30, 10, 440, 260)
    # e^x cos x = 1 + x + 0x² − x³/3 ...: usamos e^x para ter termo quadrático visível
    g = lambda x: math.exp(x)
    s = P.eixos("t", "")
    s += P.curva(lambda t: (t, g(t)), -1.6, 1.08, color=INK, w=3.4)
    s += P.curva(lambda t: (t, 1 + t), -1.6, 1.8, color=BLUE, w=2.4, dash="7 5")
    s += P.curva(lambda t: (t, 1 + t + t * t / 2), -1.6, 1.6, color=RED, w=2.4)
    s += dot(P.p(0, 1)[0], P.p(0, 1)[1], 6, YEL)
    s += text(P.p(1.05, 2.9)[0] + 30, P.p(1.05, 2.9)[1], "f", 14, italic=True)
    s += text(P.p(1.8, 2.2)[0], P.p(1.8, 2.2)[1] + 26, "P₁ (reta)", 12, color=BLUE, anchor="end")
    s += text(P.p(-1.55, 1.5)[0], P.p(-1.55, 1.5)[1], "P₂ (quadrático)", 12, color=RED, anchor="start")
    s += text(250, 300, "f = eᵗ ao longo de uma reta: P₂ acompanha a curvatura", 12, sans=True)
    return svg(500, 315, s)


F["taylor"] = taylor()


# ------------------------------------------------------------ 14. mínimo, máximo e sela
def tres():
    s = ""
    specs = [("mínimo local", lambda x, y: (x * x + y * y) * .8, "D &gt; 0, fₓₓ &gt; 0"),
             ("máximo local", lambda x, y: 1.6 - (x * x + y * y) * .8, "D &gt; 0, fₓₓ &lt; 0"),
             ("ponto de sela", lambda x, y: (x * x - y * y) * .8, "D &lt; 0")]
    for k, (tit, f, cond) in enumerate(specs):
        C = Cena3D(110 + k * 220, 160, 62)
        s += C.malha(f, (-1, 1), (-1, 1), 10, INK, 1.1)
        q = C.p(0, 0, f(0, 0))
        s += dot(q[0], q[1], 6, RED)
        s += text(110 + k * 220, 252, tit, 14)
        s += text(110 + k * 220, 272, cond, 12, color=BLUE)
    return svg(660, 285, s)


F["tres"] = tres()


# ------------------------------------------------------------ 15. Lagrange
def lagrange():
    P = Plano(-1.7, 1.7, -1.45, 1.45, 20, 10, 380, 320)
    s = rect(P.ox, P.oy, 380, 320, PAPER, 2, 4) + P.eixos()
    f = lambda x, y: x * y
    for c, col in [(0.15, GRAY), (0.5, RED), (0.9, GRAY), (-0.5, RED), (-0.15, GRAY)]:
        for (x1, y1), (x2, y2) in marching(f, c, (-1.7, 1.7), (-1.45, 1.45), 90):
            a, b = P.p(x1, y1), P.p(x2, y2)
            s += line(a[0], a[1], b[0], b[1], col, 2.4 if col == RED else 1.4)
    s += P.curva(lambda t: (math.cos(t), math.sin(t)), 0, 2 * math.pi, color=BLUE, w=3.2)
    r = 1 / math.sqrt(2)
    p = P.p(r, r)
    q1 = P.p(r + 0.45 * r, r + 0.45 * r)
    s += vec(p[0], p[1], q1[0], q1[1], RED, 3) + text(q1[0] + 30, q1[1] + 2, "∇f ∥ ∇g", 13, color=RED)
    s += dot(p[0], p[1], 6, YEL)
    s += text(P.p(-1.0, -1.25)[0], P.p(-1.0, -1.25)[1], "g: x² + y² = 1", 12, color=BLUE)
    s += text(P.p(1.25, 1.3)[0], P.p(1.25, 1.3)[1], "xy = ½", 12, color=RED)
    s += text(210, 350, "no máximo, o nível de f encosta (tangente) no vínculo", 12, sans=True)
    return svg(420, 365, s)


F["lagrange"] = lagrange()


# ------------------------------------------------------------ 16. descida do gradiente
def descida():
    f = lambda x, y: x * x + 6 * y * y
    P = Plano(-2.6, 2.6, -1.3, 1.3, 20, 10, 480, 240)
    s = rect(P.ox, P.oy, 480, 240, PAPER, 2, 4) + P.eixos()
    s += niveis2d(P, f, [0.3, 1, 2.2, 4, 6.5], (-2.6, 2.6), (-1.3, 1.3), BLUE, 1.6)
    x, y, eta = -2.3, 0.9, 0.14
    pts = [(x, y)]
    for _ in range(12):
        x, y = x - eta * 2 * x, y - eta * 12 * y
        pts.append((x, y))
    s += poly([P.p(a, b) for a, b in pts], RED, 2.6)
    for a, b in pts:
        q = P.p(a, b); s += dot(q[0], q[1], 3.5, YEL)
    s += text(P.p(-2.3, 0.9)[0] + 10, P.p(-2.3, 0.9)[1] - 14, "x₀", 13)
    s += text(260, 275, "xₖ₊₁ = xₖ − η ∇f(xₖ): cada passo desce perpendicular ao nível", 12, sans=True)
    return svg(520, 290, s)


F["descida"] = descida()


# ------------------------------------------------------------ 17. neurônio
def neuronio():
    s = ""
    for i, (lab, y) in enumerate([("x₁", 50), ("x₂", 120), ("1", 190)]):
        s += rect(30, y - 18, 50, 36, YEL if i < 2 else SOFT, shadow=True) + text(55, y + 1, lab, 15)
        s += vec(82, y, 228, 120 + (y - 120) * 0.25, INK, 2)
        s += text(150, (y + 120 + (y - 120) * .25) / 2 - 10, ["w₁", "w₂", "b"][i], 13, color=BLUE)
    s += f'<circle cx="{273}" cy="{123}" r="40" fill="{INK}"/><circle cx="270" cy="120" r="40" fill="{MAT}" stroke="{INK}" stroke-width="2.5"/>'
    s += text(270, 112, "Σ", 20) + text(270, 136, "w·x + b", 11)
    s += vec(312, 120, 380, 120, INK, 2.4)
    s += rect(382, 98, 60, 44, PAPER, shadow=True) + text(412, 121, "σ", 18)
    s += vec(444, 120, 500, 120, INK, 2.4) + text(530, 121, "ŷ", 18)
    s += text(280, 222, "ŷ = σ(w₁x₁ + w₂x₂ + b): uma função de várias variáveis", 13, sans=True)
    s += text(280, 244, "treinar = minimizar a perda L(w₁, w₂, b) com o gradiente", 12, sans=True, color=GRAY)
    return svg(560, 258, s)


F["neuronio"] = neuronio()
