"""Figuras da apostila de Matemática Discreta. F = {chave: svg}."""
import math
from figkit import svg, text, rect, arrow, curve, INK, MAT, YEL, RED, BLUE, GRAY, PAPER, SOFT

F = {}


def dot(x, y, r=5, fill=INK):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" stroke="{INK}" stroke-width="2"/>'


def line(x1, y1, x2, y2, color=INK, w=2.5, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="{w}"{d} stroke-linecap="round"/>'


def circ(x, y, r, fill=PAPER, sw=2.5, shadow=True):
    s = f'<circle cx="{x+3}" cy="{y+3}" r="{r}" fill="{INK}"/>' if shadow else ""
    return s + f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" stroke="{INK}" stroke-width="{sw}"/>'


# ------------------------------------------------------------ 1. grade de caminhos
def grade():
    cols, rows, c, x0, y0 = 6, 4, 56, 50, 40
    s = ""
    for i in range(cols + 1):
        s += line(x0 + i * c, y0, x0 + i * c, y0 + rows * c, GRAY, 2)
    for j in range(rows + 1):
        s += line(x0, y0 + j * c, x0 + cols * c, y0 + j * c, GRAY, 2)
    code = "DDCDCDDCDC"
    x, y = 0, 0
    pts = [(x0, y0 + rows * c)]
    for ch in code:
        if ch == "D":
            x += 1
        else:
            y += 1
        pts.append((x0 + x * c, y0 + (rows - y) * c))
    s += f'<polyline points="{" ".join(f"{a},{b}" for a, b in pts)}" fill="none" stroke="{RED}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>'
    for k, ((ax, ay), (bx, by)) in enumerate(zip(pts, pts[1:])):
        s += text((ax + bx) / 2 + (0 if ax != bx else -14), (ay + by) / 2 + (-12 if ax != bx else 0), code[k], 13, color=RED)
    s += circ(x0, y0 + rows * c, 13, YEL) + text(x0, y0 + rows * c + 1, "X", 14)
    s += circ(x0 + cols * c, y0, 13, MAT) + text(x0 + cols * c, y0 + 1, "Y", 14)
    s += text(x0 + cols * c / 2, y0 + rows * c + 36, "código: D D C D C D D C D C  (6 D, 4 C)", 14, color=INK)
    return svg(x0 * 2 + cols * c, y0 + rows * c + 60, s)


F["grade"] = grade()


# ------------------------------------------------------------ 2. árvore do princípio multiplicativo
def arvore_produto():
    s = ""
    pães = ["P1", "P2"]
    molhos = ["mant.", "maio.", "nada"]
    xr, yr = 40, 150
    s += circ(xr, yr, 16, YEL) + text(xr, yr + 1, "•", 16)
    leaf = 0
    for i, p in enumerate(pães):
        py = 70 + i * 160
        s += line(xr + 16, yr, 150 - 22, py, INK, 2.2)
        s += rect(150 - 22, py - 16, 52, 32, MAT, shadow=True) + text(150 + 4, py + 1, p, 14)
        for j, m in enumerate(molhos):
            my = py - 48 + j * 48
            s += line(150 + 30, py, 300 - 30, my, INK, 2)
            s += rect(300 - 30, my - 15, 68, 30, PAPER, shadow=True) + text(300 + 4, my + 1, m, 13)
            leaf += 1
            s += text(395, my + 1, f"lanche {leaf}", 12, anchor="start", color=GRAY, weight="600")
    s += text(250, 306, "2 pães × 3 molhos = 6 lanches", 14, color=BLUE)
    return svg(500, 325, s)


F["arvore_produto"] = arvore_produto()


# ------------------------------------------------------------ 3. triângulo de Pascal
def pascal():
    N = 7
    w, hh, cx0, y0 = 54, 44, 300, 34
    s = ""
    rows = [[math.comb(n, k) for k in range(n + 1)] for n in range(N)]
    for n, row in enumerate(rows):
        for k, v in enumerate(row):
            x = cx0 + (k - n / 2) * w
            y = y0 + n * hh
            fill = PAPER
            if (n, k) == (5, 2):
                fill = MAT
            if (n, k) in ((4, 1), (4, 2)):
                fill = YEL
            s += rect(x - 22, y - 15, 44, 30, fill, rx=5, shadow=True) + text(x, y + 1, v, 14)
        s += text(40, y0 + n * hh + 1, f"n={n}", 12, color=GRAY, anchor="start", weight="600")
    # setas 4+6 -> 10
    a = (cx0 + (1 - 2) * w, y0 + 4 * hh)
    b = (cx0 + (2 - 2) * w, y0 + 4 * hh)
    t = (cx0 + (2 - 2.5) * w, y0 + 5 * hh)
    s += arrow([(a[0] + 6, a[1] + 16), (t[0] - 6, t[1] - 16)], RED, 2.4)
    s += arrow([(b[0] - 6, b[1] + 16), (t[0] + 6, t[1] - 16)], RED, 2.4)
    s += text(cx0 + 175, y0 + 5 * hh, "4 + 6 = 10", 14, color=RED, anchor="start")
    return svg(600, y0 + N * hh + 6, s)


F["pascal"] = pascal()


# ------------------------------------------------------------ 4. estrelas e barras
def estrelas():
    seq = "**|*||***"
    s = ""
    x0, y = 40, 60
    for i, ch in enumerate(seq):
        x = x0 + i * 50
        if ch == "*":
            s += rect(x, y - 22, 44, 44, YEL, shadow=True) + text(x + 22, y + 2, "★", 22)
        else:
            s += rect(x + 17, y - 30, 10, 60, INK, rx=2)
    labels = [("criança 1: 2", 40, 134, 128), ("criança 2: 1", 190, 234, 128), ("criança 3: 0", 262, 262, 146), ("criança 4: 3", 340, 484, 128)]
    for lab, a, b, ty in labels:
        s += line(a, 108, b, 108, BLUE, 3) if b > a else dot(a, 108, 4, BLUE)
        s += text((a + b) / 2, ty, lab, 12, color=BLUE)
    s += text(260, 174, "6 estrelas (camisetas) + 3 barras (separam 4 crianças) = 9 posições", 13, sans=True)
    return svg(520, 190, s)


F["estrelas"] = estrelas()


# ------------------------------------------------------------ 5. diagrama de relação (grade)
def rel_grade(pairs, ox, title):
    c, s = 34, ""
    for i in range(1, 6):
        s += text(ox + i * c, 220, i, 13, color=GRAY)
        s += text(ox - 4, 210 - i * c + 4, i, 13, color=GRAY)
    s += line(ox + 10, 205, ox + 6 * c - 10, 205, INK, 2) + line(ox + 10, 205, ox + 10, 20, INK, 2)
    s += line(ox + 20, 200, ox + 5 * c + 12, 210 - 5 * c - 12, GRAY, 1.5, "4 4")
    for x in range(1, 6):
        for y in range(1, 6):
            px, py = ox + x * c, 210 - y * c + 4
            if (x, y) in pairs:
                s += dot(px, py, 7, MAT)
            else:
                s += f'<circle cx="{px}" cy="{py}" r="2.5" fill="{GRAY}"/>'
    s += text(ox + 3.2 * c, 246, title, 13, sans=True)
    return s


def rel_diag():
    eq = {(a, b) for a in range(1, 6) for b in range(1, 6) if ({a, b} <= {1, 2}) or ({a, b} <= {4, 5}) or (a == b == 3)}
    lt = {(a, b) for a in range(1, 6) for b in range(1, 6) if a < b}
    s = rel_grade(eq, 20, "classes {1,2}, {3}, {4,5}") + rel_grade(lt, 270, "x ∼ y quando x &lt; y")
    return svg(500, 260, s)


F["rel_diag"] = rel_diag()


# ------------------------------------------------------------ 6. partição em classes
def particao():
    s = rect(10, 10, 520, 170, SOFT, rx=18)
    blobs = [(90, 95, 62, ["1", "5", "9"], "[1] = resto 1"), (265, 95, 62, ["2", "6", "10"], "[2] = resto 2"),
             (440, 95, 62, ["3", "7", "11"], "[3] = resto 3")]
    for x, y, r, els, lab in blobs:
        s += f'<ellipse cx="{x+4}" cy="{y+4}" rx="{r+12}" ry="{r-4}" fill="{INK}"/>'
        s += f'<ellipse cx="{x}" cy="{y}" rx="{r+12}" ry="{r-4}" fill="{MAT}" stroke="{INK}" stroke-width="2.5"/>'
        for k, e in enumerate(els):
            s += circ(x - 34 + k * 34, y - 6, 14, PAPER, 2, False) + text(x - 34 + k * 34, y - 5, e, 13)
        s += text(x, y + 30, lab, 12)
    s += text(270, 200, "x ∼ y quando x e y deixam o mesmo resto na divisão por 4", 12, sans=True)
    return svg(540, 215, s)


F["particao"] = particao()


# ------------------------------------------------------------ 7. relógio Z12
def relogio():
    cx, cy, R = 150, 150, 110
    s = circ(cx, cy, R + 18, PAPER, 3)
    for k in range(12):
        ang = -math.pi / 2 + k * 2 * math.pi / 12
        x, y = cx + R * math.cos(ang), cy + R * math.sin(ang)
        fill = YEL if k == 9 else MAT if k == 2 else PAPER
        s += circ(x, y, 15, fill, 2, False) + text(x, y + 1, k, 13)
    # arco 9 -> 2 (5 passos)
    pts = []
    for t in range(0, 51):
        ang = -math.pi / 2 + (9 + 5 * t / 50) * 2 * math.pi / 12
        pts.append((cx + (R - 34) * math.cos(ang), cy + (R - 34) * math.sin(ang)))
    s += arrow(pts, RED, 3)
    s += text(cx, cy - 8, "9 + 5", 18, color=RED) + text(cx, cy + 16, "≡ 2 (mod 12)", 13)
    s += text(cx, 312, "Z₁₂: depois do 11 vem o 0", 13, sans=True)
    return svg(300, 325, s)


F["relogio"] = relogio()


# ------------------------------------------------------------ 8. fluxo RSA
def rsa_fluxo():
    s = ""
    s += rect(20, 40, 170, 120, YEL, shadow=True) + text(105, 62, "ALICE", 15) + text(105, 92, "mensagem x", 13, weight="600") + text(105, 120, "y = xᵉ mod n", 14, color=RED)
    s += rect(470, 40, 190, 120, MAT, shadow=True) + text(565, 62, "BOB", 15) + text(565, 92, "chave privada d", 13, weight="600") + text(565, 120, "x = yᵈ mod n", 14, color=RED)
    s += arrow([(195, 110), (462, 110)], INK, 3) + text(330, 96, "só y viaja", 13, weight="600")
    s += rect(240, 170, 200, 70, PAPER, shadow=True, dash="6 4") + text(340, 190, "público: (n, e)", 14, color=BLUE) + text(340, 218, "secreto: p, q, d", 14, color=RED)
    s += arrow([(565, 165), (565, 205), (448, 205)], BLUE, 2.2) + text(565, 222, "Bob publica", 11, color=BLUE)
    s += text(340, 20, "n = p·q,   e·d ≡ 1 (mod (p−1)(q−1))", 14)
    return svg(680, 255, s)


F["rsa_fluxo"] = rsa_fluxo()


# ------------------------------------------------------------ 9. dominós
def domino():
    s = ""
    for i in range(8):
        x = 30 + i * 62
        if i < 3:
            ang = 0
        else:
            ang = 0
        fall = i == 0
        tx = f' transform="rotate({28 if fall else 0} {x+12} 150)"'
        fill = MAT if i == 0 else PAPER
        s += f'<g{tx}><rect x="{x+3}" y="{53}" width="24" height="100" rx="3" fill="{INK}"/><rect x="{x}" y="50" width="24" height="100" rx="3" fill="{fill}" stroke="{INK}" stroke-width="2.5"/></g>'
        s += text(x + 12, 172, f"P({i+1})" if i < 7 else "…", 12)
    s += curve(48, 36, 80, 4, 104, 36, RED) + text(76, 12, "", 12)
    s += text(56, 22, "base: P(1) cai", 12, color=RED, anchor="start")
    s += curve(160, 40, 190, 10, 214, 40, BLUE)
    s += text(240, 22, "passo: se P(k) cai, P(k+1) cai", 12, color=BLUE, anchor="start")
    return svg(540, 190, s)


F["domino"] = domino()


# ------------------------------------------------------------ 10. árvore de recursão
def arvore_rec(a=2, label_cost=lambda lvl: "n", nlab=lambda lvl: "n" if lvl == 0 else f"n/{2**lvl}", tot="n por nível", total="n·log₂n + n"):
    s = ""
    W = 640
    levels = 4
    for lvl in range(levels):
        cnt = a ** lvl
        y = 40 + lvl * 72
        show = min(cnt, 8)
        for i in range(show):
            x = 40 + (W - 200) * (i + .5) / show
            lab = nlab(lvl)
            ww = 22 + 7 * len(lab)
            if lvl < levels - 1:
                ch = min(a ** (lvl + 1), 8)
                for j in range(a):
                    idx = i * a + j
                    if idx < ch:
                        x2 = 40 + (W - 200) * (idx + .5) / ch
                        s += line(x, y + 14, x2, y + 72 - 14, INK, 1.8)
            s += rect(x - ww / 2, y - 14, ww, 28, MAT if lvl == 0 else PAPER, rx=6) + text(x, y + 1, lab, 12)
        s += text(W - 140, y, f"{cnt if cnt < 100 else '…'} × {nlab(lvl)}", 12, anchor="start", color=GRAY, weight="600") if lvl < 3 else ""
        s += text(W - 18, y, label_cost(lvl), 13, anchor="end", color=RED)
    y = 40 + 3 * 72
    s += text(W - 18, y + 40, "", 12)
    s += text(250, y + 46, "⋮  (log₂ n níveis até chegar em T(1))", 13, sans=True)
    s += text(W - 18, y + 46, f"total ≈ {total}", 13, anchor="end", color=RED)
    return svg(W, y + 70, s)


F["arvore_rec"] = arvore_rec(nlab=lambda l: "n" if l == 0 else f"n/{2**l}", label_cost=lambda l: "n" if l < 3 else "n")


# ------------------------------------------------------------ 11. três casos do Teorema Mestre
def mestre_casos():
    s = ""
    cases = [("a &lt; bᵈ", "custo cai a cada nível", [100, 60, 36, 22, 13], "Θ(nᵈ)", "topo manda"),
             ("a = bᵈ", "todos os níveis iguais", [60, 60, 60, 60, 60], "Θ(nᵈ log n)", "empate"),
             ("a &gt; bᵈ", "custo sobe a cada nível", [13, 22, 36, 60, 100], "Θ(n^(log_b a))", "folhas mandam")]
    for c, (cond, desc, bars, res, tag) in enumerate(cases):
        ox = 20 + c * 225
        s += rect(ox, 10, 205, 250, PAPER, shadow=True)
        s += text(ox + 102, 32, cond, 15, color=BLUE)
        for i, b in enumerate(bars):
            y = 52 + i * 30
            s += rect(ox + 102 - b * .9, y, b * 1.8, 20, MAT if c != 1 else YEL, rx=2, sw=2)
        s += text(ox + 102, 212, desc, 12, sans=True)
        s += text(ox + 102, 240, res, 15, color=RED)
    s += text(350, 285, "cada barra = custo total de um nível da árvore de recursão (nível 0 no topo)", 12, sans=True)
    return svg(700, 300, s)


F["mestre_casos"] = mestre_casos()


# ------------------------------------------------------------ 12. mediana das medianas
def mom():
    s = ""
    cols, c, x0, y0 = 7, 46, 60, 30
    pc = 3  # coluna do pivô (medianas ordenadas da esquerda para a direita)
    for j in range(cols):
        for i in range(5):
            x, y = x0 + j * c, y0 + i * c
            fill = PAPER
            if i == 2 and j == pc:
                fill = RED
            elif i >= 2 and j <= pc:
                fill = MAT
            elif i <= 2 and j >= pc:
                fill = YEL
            s += circ(x, y, 15, fill, 2, False)
            if i == 2:
                s += f'<circle cx="{x}" cy="{y}" r="20" fill="none" stroke="{BLUE}" stroke-width="2" stroke-dasharray="4 3"/>'
    s += text(x0 + pc * c, y0 + 5 * c + 4, "p", 16, color=RED)
    s += text(x0 + cols * c + 10, y0 + 2 * c, "← medianas", 12, anchor="start", color=BLUE)
    s += text(x0 + cols * c + 10, y0, "maiores ↑", 12, anchor="start", color=GRAY)
    s += text(x0 + cols * c + 10, y0 + 4 * c, "menores ↓", 12, anchor="start", color=GRAY)
    s += text(250, y0 + 5 * c + 32, "rosa: certamente ≤ p   ·   amarelo: certamente ≥ p", 13, sans=True)
    s += text(250, y0 + 5 * c + 54, "≈ 3n/10 garantidos de cada lado ⇒ cada lado tem no máximo ≈ 7n/10", 12, sans=True)
    return svg(500, y0 + 5 * c + 70, s)


F["mom"] = mom()


# ------------------------------------------------------------ 13. curvas de crescimento
def crescimento():
    W, H, L, B = 600, 300, 50, 260
    s = line(L, 20, L, B, INK, 2) + line(L, B, W - 20, B, INK, 2)
    fs = [("log n", lambda n: math.log2(n), BLUE), ("n", lambda n: n, INK), ("n log n", lambda n: n * math.log2(n), MAT),
          ("n²", lambda n: n * n, "#7b4dff"), ("2ⁿ", lambda n: 2 ** n, RED)]
    N, Y = 20, 120
    for nome, f, col in fs:
        pts = []
        for i in range(1, 201):
            n = 1 + (N - 1) * i / 200
            v = f(n)
            if v > Y:
                break
            pts.append((L + (n - 1) / (N - 1) * (W - 110 - L), B - v / Y * (B - 20)))
        s += f'<polyline points="{" ".join(f"{a:.1f},{b:.1f}" for a, b in pts)}" fill="none" stroke="{col}" stroke-width="3.2"/>'
        ex, ey = pts[-1]
        s += text(ex + 6, ey - 4 if ey > 30 else ey + 10, nome, 13, anchor="start", color=col if col != MAT else "#c2185b")
    s += text((W + L) / 2, B + 24, "n →", 12, color=GRAY)
    return svg(W, H, s)


F["crescimento"] = crescimento()


# ------------------------------------------------------------ 14. Euclides como retângulos
def euclides_ret():
    # 210 x 126: quadrados 126, depois 84 dentro de 126x84 ...
    s = ""
    k = 1.6
    a, b = 210, 126
    x, y = 20, 20
    W, H = a, b
    cols = [MAT, YEL, "#b9d8ff", SOFT]
    i = 0
    s += rect(x, y, a * k, b * k, PAPER, rx=0, shadow=True)
    horizontal = True
    while a and b:
        q, r = divmod(a, b)
        for t in range(q):
            if horizontal:
                s += rect(x + t * b * k, y, b * k, b * k, cols[i % 4], rx=0, sw=2)
                s += text(x + t * b * k + b * k / 2, y + b * k / 2, f"{b}", 13)
            else:
                s += rect(x, y + t * b * k, b * k, b * k, cols[i % 4], rx=0, sw=2)
                s += text(x + b * k / 2, y + t * b * k + b * k / 2, f"{b}", 13)
        if horizontal:
            x += q * b * k
        else:
            y += q * b * k
        a, b = b, r
        horizontal = not horizontal
        i += 1
    s += text(20 + 105 * k, 126 * k + 48, "mdc(210, 126) = 42: lado do último quadrado", 13, sans=True)
    return svg(210 * k + 40, 126 * k + 64, s)


F["euclides_ret"] = euclides_ret()
