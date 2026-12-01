/* SMA0354 · Cálculo II: laboratórios interativos.
   Usa os utilitários globais de assets/engine.js ($, $$, h). Gráficos em <canvas class="plot">. */

// ===================================================== kit
const say = (id, html, cls = "") => { const e = $(id); e.className = "status " + cls; e.innerHTML = html; };
const num = (s, d = 0) => { const v = parseFloat(String(s).replace(",", ".").replace("−", "-")); return Number.isFinite(v) ? v : d; };
const r4 = v => { if (!Number.isFinite(v)) return String(v); const a = Math.round(v); if (Math.abs(v - a) < 1e-7) return String(a).replace("-", "−"); return (Math.abs(v) >= 1e5 || Math.abs(v) < 1e-4 ? v.toExponential(3) : (+v.toFixed(4)).toString()).replace("-", "−").replace(".", ","); };
const sinal = (v, first) => (v < 0 ? (first ? "−" : " − ") : first ? "" : " + ");
const INK = "#121212", RED = "#e23b3b", BLUE = "#2f5bff", MATC = "#7cc6fe", YEL = "#ffd23f", GRAY = "#8a8478", GREEN = "#1f9d5b";

// ---------- expressões digitadas: x^2*y, sen(x), e^(x-y), 2xy, sqrt(...), pi ...
const Expr = (function () {
  const FN = { sin: Math.sin, sen: Math.sin, cos: Math.cos, tan: Math.tan, tg: Math.tan, exp: Math.exp, ln: Math.log, log: Math.log, sqrt: Math.sqrt, raiz: Math.sqrt, abs: Math.abs, atan: Math.atan, arctan: Math.atan, asin: Math.asin, arcsen: Math.asin, acos: Math.acos, sinh: Math.sinh, senh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, sec: x => 1 / Math.cos(x), cbrt: Math.cbrt };
  const NAMES = Object.keys(FN).sort((a, b) => b.length - a.length);
  function tokens(s) {
    s = s.replace(/π/g, "pi").replace(/[·×]/g, "*").replace(/[−–]/g, "-").replace(/²/g, "^2").replace(/³/g, "^3").replace(/√/g, "sqrt").replace(/,/g, ".").replace(/\*\*/g, "^");
    const T = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/[0-9.]/.test(c)) { const m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)/); T.push({ n: parseFloat(m[0]) }); i += m[0].length; continue; }
      if ("+-*/^()".includes(c)) { T.push(c); i++; continue; }
      if (/[a-zA-Z]/.test(c)) {
        const nm = NAMES.find(n => s.startsWith(n, i) && !/[a-zA-Z]/.test(s[i + n.length] || "") || s.startsWith(n + "(", i));
        if (nm && (s[i + nm.length] === "(" || /\s/.test(s[i + nm.length] || ""))) { T.push({ f: nm }); i += nm.length; continue; }
        if (s.startsWith("pi", i)) { T.push({ n: Math.PI }); i += 2; continue; }
        if (c === "e") { T.push({ n: Math.E }); i++; continue; }
        T.push({ v: c }); i++; continue;
      }
      throw new Error(`símbolo “${c}” não reconhecido`);
    }
    // multiplicação implícita: 2x, x y, 2(…), )(, x(…)
    const out = [];
    const ends = t => t === ")" || (t && typeof t === "object" && !("f" in t));
    const starts = t => t === "(" || (t && typeof t === "object");
    T.forEach(t => { const p = out[out.length - 1]; if (ends(p) && starts(t)) out.push("*"); out.push(t); });
    return out;
  }
  function compile(src) {
    const T = tokens(src); let p = 0; const vars = new Set();
    const peek = () => T[p];
    const expr = () => { let l = term(); while (peek() === "+" || peek() === "-") { const op = T[p++], a = l, b = term(); l = op === "+" ? e => a(e) + b(e) : e => a(e) - b(e); } return l; };
    const term = () => { let l = unary(); while (peek() === "*" || peek() === "/") { const op = T[p++], a = l, b = unary(); l = op === "*" ? e => a(e) * b(e) : e => a(e) / b(e); } return l; };
    const unary = () => { if (peek() === "-") { p++; const a = unary(); return e => -a(e); } if (peek() === "+") { p++; return unary(); } return power(); };
    const power = () => { const a = atom(); if (peek() === "^") { p++; const b = unary(); return e => Math.pow(a(e), b(e)); } return a; };
    const atom = () => {
      const t = T[p++];
      if (t === "(") { const a = expr(); if (T[p++] !== ")") throw new Error("falta fechar parêntese"); return a; }
      if (t && typeof t === "object") {
        if ("n" in t) return () => t.n;
        if ("v" in t) { vars.add(t.v); return e => e[t.v]; }
        if ("f" in t) { const g = FN[t.f]; const a = atom(); return e => g(a(e)); }
      }
      throw new Error("expressão incompleta");
    };
    const f = expr(); if (p < T.length) throw new Error("sobrou algo no fim (parênteses?)");
    return { f, vars };
  }
  return {
    xy(src) { const c = compile(src); [...c.vars].forEach(v => { if (!"xy".includes(v)) throw new Error(`variável “${v}”: use só x e y`); }); return (x, y) => c.f({ x, y }); },
    t(src) { const c = compile(src); [...c.vars].forEach(v => { if (v !== "t") throw new Error(`variável “${v}”: use só t`); }); return t => c.f({ t }); }
  };
})();

// ---------- cálculo numérico
const grad = (f, x, y) => { const hx = 1e-5 * (1 + Math.abs(x)), hy = 1e-5 * (1 + Math.abs(y)); return [(f(x + hx, y) - f(x - hx, y)) / (2 * hx), (f(x, y + hy) - f(x, y - hy)) / (2 * hy)]; };
const hess = (f, x, y) => { const h = 1e-3 * (1 + Math.max(Math.abs(x), Math.abs(y))), f0 = f(x, y); return [(f(x + h, y) - 2 * f0 + f(x - h, y)) / (h * h), (f(x + h, y + h) - f(x + h, y - h) - f(x - h, y + h) + f(x - h, y - h)) / (4 * h * h), (f(x, y + h) - 2 * f0 + f(x, y - h)) / (h * h)]; };
const d1 = (g, t) => { const h = 1e-5 * (1 + Math.abs(t)); return (g(t + h) - g(t - h)) / (2 * h); };
const d2 = (g, t) => { const h = 1e-3 * (1 + Math.abs(t)); return (g(t + h) - 2 * g(t) + g(t - h)) / (h * h); };
function simpson(g, a, b, n = 400) { if (a === b) return 0; const hh = (b - a) / n; let s = g(a) + g(b); for (let i = 1; i < n; i++) s += g(a + i * hh) * (i % 2 ? 4 : 2); return s * hh / 3; }
function tryF(id, kind = "xy") { try { const f = Expr[kind]($(id).value); return f; } catch (e) { return { erro: e.message }; } }

// ---------- desenho em canvas
function ctx2(cv) { const c = cv.getContext("2d"); c.lineCap = "round"; c.lineJoin = "round"; return c; }
function seta(c, x1, y1, x2, y2, cor = INK, w = 2.6) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return;
  const hd = Math.min(11, L * .45);
  c.strokeStyle = cor; c.fillStyle = cor; c.lineWidth = w;
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2 - hd * .7 * Math.cos(a), y2 - hd * .7 * Math.sin(a)); c.stroke();
  c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - hd * Math.cos(a - .42), y2 - hd * Math.sin(a - .42)); c.lineTo(x2 - hd * Math.cos(a + .42), y2 - hd * Math.sin(a + .42)); c.closePath(); c.fill();
}
function ponto(c, x, y, cor = YEL, r = 6) { c.fillStyle = cor; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); }
function rot(c, x, y, s, cor = INK, al = "center", sz = 12) { c.font = `700 ${sz}px "JetBrains Mono", monospace`; c.fillStyle = cor; c.textAlign = al; c.textBaseline = "middle"; c.fillText(s, x, y); }
function cliquePx(cv, ev) { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * cv.width / r.width, (ev.clientY - r.top) * cv.height / r.height]; }

// janela do mundo → pixels (com margem opcional e mesma escala nos dois eixos se eq)
function Janela(cv, x0, x1, y0, y1, eq = true, m = 0) {
  const W = cv.width - 2 * m, H = cv.height - 2 * m;
  if (eq) { const sx = W / (x1 - x0), sy = H / (y1 - y0), s = Math.min(sx, sy), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; x0 = cx - W / s / 2; x1 = cx + W / s / 2; y0 = cy - H / s / 2; y1 = cy + H / s / 2; }
  const J = { x0, x1, y0, y1 };
  J.px = (x, y) => [m + (x - x0) / (x1 - x0) * W, m + H - (y - y0) / (y1 - y0) * H];
  J.mundo = (px, py) => [x0 + (px - m) / W * (x1 - x0), y0 + (m + H - py) / H * (y1 - y0)];
  J.eixos = (c, rotulos = true) => {
    c.strokeStyle = "rgba(18,18,18,.45)"; c.lineWidth = 1.3;
    if (y0 < 0 && y1 > 0) { const [a, b] = J.px(x0, 0), [d] = J.px(x1, 0); c.beginPath(); c.moveTo(a, b); c.lineTo(d, b); c.stroke(); if (rotulos) rot(c, d - 8, b - 10, "x", GRAY); }
    if (x0 < 0 && x1 > 0) { const [a, b] = J.px(0, y0), [, d] = J.px(0, y1); c.beginPath(); c.moveTo(a, b); c.lineTo(a, d); c.stroke(); if (rotulos) rot(c, a + 10, d + 9, "y", GRAY); }
    if (rotulos) { c.font = "600 10px monospace"; rot(c, 4, cv.height - 9, `[${r4(x0)}, ${r4(x1)}] × [${r4(y0)}, ${r4(y1)}]`, GRAY, "left", 10); }
  };
  return J;
}

// mapa de calor com faixas de nível
const PAL = [[255, 246, 207], [207, 233, 255], [124, 198, 254], [63, 127, 224], [36, 66, 122]];
function corDe(t) { t = Math.max(0, Math.min(1, t)) * (PAL.length - 1); const i = Math.min(PAL.length - 2, Math.floor(t)), u = t - i; return PAL[i].map((v, k) => Math.round(v + (PAL[i + 1][k] - v) * u)); }
function Mapa(cv, f, J, nivel = null, faixas = 14) {
  const c = ctx2(cv), W = cv.width, H = cv.height, s = 2, nx = Math.ceil(W / s), ny = Math.ceil(H / s);
  const V = new Float64Array(nx * ny), ok = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [x, y] = J.mundo(i * s + 1, j * s + 1); const v = f(x, y); V[j * nx + i] = v; if (Number.isFinite(v)) ok.push(v); }
  ok.sort((a, b) => a - b);
  const lo = ok.length ? ok[Math.floor(ok.length * .02)] : 0, hi = ok.length ? ok[Math.floor(ok.length * .98) - 0] ?? ok[ok.length - 1] : 1, rng = hi - lo || 1;
  const band = v => Number.isFinite(v) ? Math.floor(Math.max(0, Math.min(.9999, (v - lo) / rng)) * faixas) : -1;
  const img = c.createImageData(W, H), D = img.data;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const v = V[j * nx + i], b = band(v);
    let col = b < 0 ? [235, 228, 214] : corDe((b + .5) / faixas);
    if (b >= 0 && b % 2) col = col.map(q => Math.round(q * .94));
    const r = i + 1 < nx ? band(V[j * nx + i + 1]) : b, d = j + 1 < ny ? band(V[(j + 1) * nx + i]) : b;
    if (b >= 0 && (r !== b || d !== b) && r >= 0 && d >= 0) col = [70, 70, 70];
    if (nivel !== null && Number.isFinite(v)) { const vr = i + 1 < nx ? V[j * nx + i + 1] : v, vd = j + 1 < ny ? V[(j + 1) * nx + i] : v; if (((v - nivel) * (vr - nivel) <= 0 && vr !== v) || ((v - nivel) * (vd - nivel) <= 0 && vd !== v)) col = [226, 59, 59]; }
    for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) { const X = i * s + dx, Y = j * s + dy; if (X < W && Y < H) { const k = (Y * W + X) * 4; D[k] = col[0]; D[k + 1] = col[1]; D[k + 2] = col[2]; D[k + 3] = 255; } }
  }
  c.putImageData(img, 0, 0); J.eixos(c);
  return { c, lo, hi, img };
}

// gráfico de linhas simples: séries [{pts, cor, w, dash}]
function Linhas(cv, series, o = {}) {
  const c = ctx2(cv), W = cv.width, H = cv.height, m = 46, r3 = v => r4(+v.toPrecision(3));
  c.clearRect(0, 0, W, H); c.fillStyle = "#fffdf6"; c.fillRect(0, 0, W, H);
  const xs = [], ys = []; series.forEach(s => s.pts.forEach(([x, y]) => { if (Number.isFinite(y)) { xs.push(x); ys.push(y); } }));
  let x0 = o.x0 ?? Math.min(...xs), x1 = o.x1 ?? Math.max(...xs), y0 = o.y0 ?? Math.min(...ys), y1 = o.y1 ?? Math.max(...ys);
  if (!(y1 > y0)) { y0 -= 1; y1 += 1; } const py = (y1 - y0) * .08; if (o.y0 === undefined) y0 -= py; if (o.y1 === undefined) y1 += py;
  const X = x => m + (x - x0) / (x1 - x0) * (W - m - 10), Y = y => H - 22 - (y - y0) / (y1 - y0) * (H - 22 - 10);
  c.strokeStyle = "rgba(18,18,18,.4)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(m, Y(Math.max(y0, Math.min(y1, 0)))); c.lineTo(W - 10, Y(Math.max(y0, Math.min(y1, 0)))); c.stroke();
  if (x0 < 0 && x1 > 0) { c.beginPath(); c.moveTo(X(0), 10); c.lineTo(X(0), H - 22); c.stroke(); }
  rot(c, m - 4, Y(y1) + 4, r3(y1), GRAY, "right", 10); rot(c, m - 4, Y(y0) - 4, r3(y0), GRAY, "right", 10);
  rot(c, m, H - 10, r3(x0), GRAY, "left", 10); rot(c, W - 10, H - 10, r3(x1), GRAY, "right", 10); if (o.xl) rot(c, (W + m) / 2, H - 10, o.xl, GRAY, "center", 10);
  series.forEach(s => {
    c.strokeStyle = s.cor || INK; c.lineWidth = s.w || 2.4; c.setLineDash(s.dash || []); c.beginPath(); let pen = false;
    s.pts.forEach(([x, y]) => { if (!Number.isFinite(y) || y > y1 + (y1 - y0) * 2 || y < y0 - (y1 - y0) * 2) { pen = false; return; } const a = X(x), b = Y(Math.max(y0 - (y1 - y0), Math.min(y1 + (y1 - y0), y))); pen ? c.lineTo(a, b) : c.moveTo(a, b); pen = true; });
    c.stroke(); c.setLineDash([]);
  });
  (o.marcas || []).forEach(([x, y, cor]) => ponto(c, X(x), Y(y), cor || YEL, 5));
  return { X, Y, c };
}

// ===================================================== CAP 1 · Rⁿ
(function () {
  const vec = s => s.split(/[;\s,]+/).filter(Boolean).map(v => num(v, NaN));
  $("#ve-go").onclick = () => {
    const P = vec($("#ve-p").value.replace(/,(?=\d)/g, ",")), Q = vec($("#ve-q").value);
    if (P.length !== 3 || Q.length !== 3 || [...P, ...Q].some(v => !Number.isFinite(v))) { $("#ve-out").innerHTML = '<p class="status bad">Digite três números para cada ponto, separados por vírgula ou espaço.</p>'; return; }
    const dif = Q.map((q, i) => q - P[i]), nP = Math.hypot(...P), nQ = Math.hypot(...Q), d = Math.hypot(...dif), dot = P.reduce((s, p, i) => s + p * Q[i], 0);
    const cr = [P[1] * Q[2] - P[2] * Q[1], P[2] * Q[0] - P[0] * Q[2], P[0] * Q[1] - P[1] * Q[0]];
    const ang = nP && nQ ? Math.acos(Math.max(-1, Math.min(1, dot / (nP * nQ)))) : NaN;
    const v = a => `(${a.map(r4).join(", ")})`;
    const sq = x => { const s = Math.round(x * x); return Math.abs(x * x - s) < 1e-9 && !Number.isInteger(x) ? `√${s} ≈ ${r4(x)}` : r4(x); };
    $("#ve-out").innerHTML = `<table><tr><th>grandeza</th><th>valor</th></tr>
      <tr><td>Q − P</td><td class="mono">${v(dif)}</td></tr>
      <tr><td>‖P‖, ‖Q‖</td><td class="mono">${sq(nP)}, ${sq(nQ)}</td></tr>
      <tr><td>d(P, Q) = ‖Q − P‖</td><td class="mono">${sq(d)}</td></tr>
      <tr><td>P · Q</td><td class="mono">${r4(dot)}${dot === 0 ? " (ortogonais!)" : ""}</td></tr>
      <tr><td>ângulo entre P e Q</td><td class="mono">${r4(ang)} rad = ${r4(ang * 180 / Math.PI)}°</td></tr>
      <tr><td>P × Q</td><td class="mono">${v(cr)} (‖P × Q‖ = área ${sq(Math.hypot(...cr))})</td></tr>
      <tr><td>esfera de centro P passando por Q</td><td class="mono">(x ${sinal(-P[0])}${r4(Math.abs(P[0]))})² + (y ${sinal(-P[1])}${r4(Math.abs(P[1]))})² + (z ${sinal(-P[2])}${r4(Math.abs(P[2]))})² = ${r4(d * d)}</td></tr></table>`;
  };
  $("#ve-go").onclick();
})();

(function () {
  const tol = .03;
  const SETS = [
    ["x² + y² < 1", (x, y) => x * x + y * y < 1, "aberto e limitado; fronteira: o círculo x² + y² = 1 (que não pertence ao conjunto)"],
    ["x > 1 e y ≤ 2", (x, y) => x > 1 && y <= 2, "nem aberto nem fechado (tem parte da fronteira: y = 2; não tem a outra: x = 1); ilimitado"],
    ["x = 1 e y < 2 (semirreta)", (x, y) => Math.abs(x - 1) < tol && y < 2, "interior vazio, fronteira = a semirreta com o ponto (1, 2); nem aberto nem fechado"],
    ["x ≥ 0 e y ≥ 0", (x, y) => x >= 0 && y >= 0, "fechado (contém os semieixos), ilimitado"],
    ["1 < x² + y² ≤ 4 (anel)", (x, y) => { const r = x * x + y * y; return r > 1 && r <= 4; }, "nem aberto nem fechado; limitado"],
    ["y = x² (parábola)", (x, y) => Math.abs(y - x * x) < tol * (1 + 2 * Math.abs(x)), "interior vazio; a fronteira é a própria parábola; fechado"],
    ["0 < x² + y² < 1 (disco furado)", (x, y) => { const r = x * x + y * y; return r > 0.0004 && r < 1; }, "aberto; a origem é ponto de fronteira (e de acumulação) sem pertencer ao conjunto"],
    ["xy > 0", (x, y) => x * y > 0, "aberto; fronteira = os dois eixos"]
  ];
  SETS.forEach((s, i) => $("#tp-set").appendChild(h("option", { value: i }, s[0])));
  const cv = $("#tp-cv"), J = Janela(cv, -3, 3, -3, 3, true, 0); let P = [1, 0];
  function draw() {
    const [nome, inA, oficial] = SETS[+$("#tp-set").value], r = +$("#tp-r").value; $("#tp-rv").textContent = r4(r);
    const c = ctx2(cv), W = cv.width, H = cv.height, img = c.createImageData(W, H), D = img.data;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const [x, y] = J.mundo(i, j), k = (j * W + i) * 4, a = inA(x, y); D[k] = a ? 124 : 255; D[k + 1] = a ? 198 : 253; D[k + 2] = a ? 254 : 246; D[k + 3] = 255; }
    c.putImageData(img, 0, 0); J.eixos(c);
    let dentro = 0, fora = 0; const N = 40;
    for (let a = -N; a <= N; a++) for (let b = -N; b <= N; b++) { if (a * a + b * b > N * N) continue; const x = P[0] + r * a / N, y = P[1] + r * b / N; inA(x, y) ? dentro++ : fora++; }
    const [px, py] = J.px(...P), R = r / (J.x1 - J.x0) * W;
    const tipo = fora === 0 ? ["interior", GREEN] : dentro === 0 ? ["exterior", BLUE] : ["fronteira", RED];
    c.strokeStyle = tipo[1]; c.lineWidth = 3; c.beginPath(); c.arc(px, py, R, 0, 7); c.stroke();
    ponto(c, px, py, inA(...P) ? YEL : "#fff");
    say("#tp-st", `P = (${r4(P[0])}, ${r4(P[1])}) ${inA(...P) ? "<b>pertence</b>" : "<b>não pertence</b>"} ao conjunto. Com raio ${r4(r)}, a bola tem ${dentro ? "pontos de dentro" : "nenhum ponto de dentro"}${dentro && fora ? " e de fora" : fora ? "" : " e nenhum de fora"}: parece ponto <b style="color:${tipo[1]}">${tipo[0]}</b>${tipo[0] === "fronteira" ? " (diminua o raio: se continuar pegando os dois lados, é fronteira mesmo)" : ""}.<br>Classificação do conjunto: ${oficial}.`, "hl");
  }
  cv.addEventListener("click", ev => { P = J.mundo(...cliquePx(cv, ev)).map(v => Math.round(v * 50) / 50); draw(); });
  $("#tp-set").onchange = draw; $("#tp-r").addEventListener("input", draw); draw();
})();

// ===================================================== CAP 2 · curvas
(function () {
  const PRE = [
    ["elipse (2 cos t, sen t)", "2cos(t)", "sen(t)", "0", "2pi"],
    ["parábola deitada (t², t)", "t^2", "t", "-2", "2"],
    ["meia parábola (t², t⁴), vai e volta", "t^2", "t^4", "-1.3", "1.3"],
    ["segmento (sen t, sen t)", "sen(t)", "sen(t)", "0", "2pi"],
    ["(sen t, sen² t)", "sen(t)", "sen(t)^2", "0", "2pi"],
    ["espiral (eᵗ cos t, eᵗ sen t)", "e^t*cos(t)", "e^t*sen(t)", "0", "2"],
    ["(2 cos 2t, 3 cos t): Lista 3, ex. 17", "2cos(2t)", "3cos(t)", "0", "2pi"],
    ["(t², 4t² − t⁴): Lista 3, ex. 18", "t^2", "4t^2 - t^4", "-2", "2"],
    ["círculo (2 + cos t, −3 + sen t)", "2+cos(t)", "-3+sen(t)", "0", "2pi"],
    ["hipérbole (cosh t, sinh t)", "cosh(t)", "sinh(t)", "-1.5", "1.5"],
    ["cicloide (t − sen t, 1 − cos t)", "t - sen(t)", "1 - cos(t)", "0", "4pi"]
  ];
  PRE.forEach((p, i) => $("#cu-pre").appendChild(h("option", { value: i }, p[0])));
  const cv = $("#cu-cv"); let C = null, timer = null;
  const val = s => Expr.t(s)(0);
  function prep() {
    try { const X = Expr.t($("#cu-x").value), Y = Expr.t($("#cu-y").value), a = val($("#cu-a").value), b = val($("#cu-b").value); if (!(b > a)) throw new Error("o intervalo precisa ter início menor que o fim"); C = { X, Y, a, b }; }
    catch (e) { C = null; say("#cu-st", "Erro: " + e.message, "bad"); return; }
    const xs = [], ys = []; for (let i = 0; i <= 600; i++) { const t = C.a + (C.b - C.a) * i / 600; xs.push(C.X(t)); ys.push(C.Y(t)); }
    const fx = xs.filter(Number.isFinite), fy = ys.filter(Number.isFinite);
    let x0 = Math.min(...fx), x1 = Math.max(...fx), y0 = Math.min(...fy), y1 = Math.max(...fy); const pad = Math.max(x1 - x0, y1 - y0, .5) * .2;
    C.J = Janela(cv, x0 - pad, x1 + pad, y0 - pad, y1 + pad, true, 4); C.xs = xs; C.ys = ys;
    let vm = 0, am = 0; for (let i = 0; i <= 100; i++) { const t = C.a + (C.b - C.a) * i / 100; vm = Math.max(vm, Math.hypot(d1(C.X, t), d1(C.Y, t))); am = Math.max(am, Math.hypot(d2(C.X, t), d2(C.Y, t))); }
    C.vs = vm ? .22 * (C.J.x1 - C.J.x0) / vm : 1; C.as = am ? .18 * (C.J.x1 - C.J.x0) / am : 1;
    draw();
  }
  function draw() {
    if (!C) return; const c = ctx2(cv), J = C.J; c.fillStyle = "#fffdf6"; c.fillRect(0, 0, cv.width, cv.height); J.eixos(c);
    c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); let pen = false;
    C.xs.forEach((x, i) => { const y = C.ys[i]; if (!Number.isFinite(x) || !Number.isFinite(y)) { pen = false; return; } const [a, b] = J.px(x, y); pen ? c.lineTo(a, b) : c.moveTo(a, b); pen = true; }); c.stroke();
    for (let k = 1; k <= 4; k++) { const t = C.a + (C.b - C.a) * k / 5, [a, b] = J.px(C.X(t), C.Y(t)), [a2, b2] = J.px(C.X(t) + d1(C.X, t) * 1e-3, C.Y(t) + d1(C.Y, t) * 1e-3); const ang = Math.atan2(b2 - b, a2 - a); seta(c, a - 9 * Math.cos(ang), b - 9 * Math.sin(ang), a + 3 * Math.cos(ang), b + 3 * Math.sin(ang), GRAY, 2.2); }
    const t = C.a + (C.b - C.a) * $("#cu-t").value / 1000; $("#cu-tv").textContent = "t = " + r4(t);
    const x = C.X(t), y = C.Y(t), vx = d1(C.X, t), vy = d1(C.Y, t), ax = d2(C.X, t), ay = d2(C.Y, t);
    const [px, py] = J.px(x, y);
    seta(c, px, py, ...J.px(x + ax * C.as, y + ay * C.as), BLUE, 3);
    seta(c, px, py, ...J.px(x + vx * C.vs, y + vy * C.vs), RED, 3.2);
    ponto(c, px, py);
    const L = simpson(s => Math.hypot(d1(C.X, s), d1(C.Y, s)), C.a, t, 300);
    say("#cu-st", `r(t) = (${r4(x)}, ${r4(y)}) · <b style="color:${RED}">r′(t) = (${r4(vx)}, ${r4(vy)})</b>, rapidez ‖r′‖ = ${r4(Math.hypot(vx, vy))}${Math.hypot(vx, vy) < 1e-4 ? " (parada: ponto não regular)" : ""} · <b style="color:${BLUE}">r″(t) = (${r4(ax)}, ${r4(ay)})</b><br>Comprimento percorrido desde t = ${r4(C.a)}: L ≈ ${r4(L)}. As setas cinzas mostram o sentido do movimento.`, "hl");
  }
  $("#cu-pre").onchange = () => { const p = PRE[+$("#cu-pre").value]; $("#cu-x").value = p[1]; $("#cu-y").value = p[2]; $("#cu-a").value = p[3]; $("#cu-b").value = p[4]; prep(); };
  $("#cu-go").onclick = prep; $("#cu-t").addEventListener("input", draw);
  $("#cu-play").onclick = () => { if (timer) { clearInterval(timer); timer = null; $("#cu-play").textContent = "▶ animar"; return; } $("#cu-play").textContent = "■ parar"; timer = setInterval(() => { const s = $("#cu-t"); s.value = (+s.value + 5) % 1001; draw(); }, 40); };
  $("#cu-pre").onchange();
})();

(function () {
  const cv = $("#pj-cv"), g = 10;
  function draw() {
    const v0 = +$("#pj-v").value, th = +$("#pj-th").value * Math.PI / 180; $("#pj-vv").textContent = v0; $("#pj-thv").textContent = $("#pj-th").value + "°";
    const T = 2 * v0 * Math.sin(th) / g, R = v0 * v0 * Math.sin(2 * th) / g, H = (v0 * Math.sin(th)) ** 2 / (2 * g);
    const J = Janela(cv, -5, 170, -5, 95, true, 0), c = ctx2(cv); c.fillStyle = "#fffdf6"; c.fillRect(0, 0, cv.width, cv.height); J.eixos(c, false);
    const traj = (th2, cor, w, dash) => { const T2 = 2 * v0 * Math.sin(th2) / g; c.strokeStyle = cor; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); for (let i = 0; i <= 120; i++) { const t = T2 * i / 120, [a, b] = J.px(v0 * Math.cos(th2) * t, v0 * Math.sin(th2) * t - g * t * t / 2); i ? c.lineTo(a, b) : c.moveTo(a, b); } c.stroke(); c.setLineDash([]); };
    traj(Math.PI / 4, GRAY, 1.6, [6, 5]); traj(th, INK, 3.2);
    const [ox, oy] = J.px(0, 0); seta(c, ox, oy, ox + 3 * v0 * Math.cos(th), oy - 3 * v0 * Math.sin(th), RED, 3);
    const [tx, ty] = J.px(R / 2, H); ponto(c, tx, ty, MATC, 5); rot(c, tx, ty - 14, `H = ${r4(H)} m`, BLUE);
    const [ex, ey] = J.px(R, 0); ponto(c, ex, ey, YEL, 5); rot(c, ex, ey + 14, `R = ${r4(R)} m`, INK);
    const vf = [v0 * Math.cos(th), -v0 * Math.sin(th)];
    say("#pj-st", `r(t) = (${r4(v0 * Math.cos(th))}t, ${r4(v0 * Math.sin(th))}t − 5t²). Altura máxima H = v₀²sen²θ/(2g) = <b>${r4(H)} m</b>; tempo de voo T = 2v₀ sen θ/g = <b>${r4(T)} s</b>; alcance R = v₀² sen 2θ/g = <b>${r4(R)} m</b>. Velocidade na chegada (${r4(vf[0])}, ${r4(vf[1])}): mesma rapidez da saída. Tracejado: o lançamento a 45°, de alcance máximo ${r4(v0 * v0 / g)} m.`, "hl");
  }
  ["#pj-v", "#pj-th"].forEach(s => $(s).addEventListener("input", draw)); draw();
})();

(function () {
  const cv = $("#hy-cv");
  function draw() {
    const t = +$("#hy-t").value; $("#hy-tv").textContent = r4(t);
    const J = Janela(cv, -2, 4.2, -3.3, 3.3, true, 0), c = ctx2(cv); c.fillStyle = "#fffdf6"; c.fillRect(0, 0, cv.width, cv.height); J.eixos(c);
    c.fillStyle = "rgba(124,198,254,.75)"; c.beginPath(); c.moveTo(...J.px(0, 0)); for (let i = 0; i <= 60; i++) { const u = t * i / 60; c.lineTo(...J.px(Math.cosh(u), Math.sinh(u))); } c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
    c.setLineDash([5, 4]); c.strokeStyle = GRAY; c.beginPath(); for (let i = 0; i <= 80; i++) { const u = 2 * Math.PI * i / 80; i ? c.lineTo(...J.px(Math.cos(u), Math.sin(u))) : c.moveTo(...J.px(1, 0)); } c.stroke(); c.setLineDash([]);
    c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 100; i++) { const u = -2 + 4 * i / 100; i ? c.lineTo(...J.px(Math.cosh(u), Math.sinh(u))) : c.moveTo(...J.px(Math.cosh(u), Math.sinh(u))); } c.stroke();
    const P = J.px(Math.cosh(t), Math.sinh(t)), B = J.px(Math.cosh(t), 0);
    c.setLineDash([5, 4]); c.strokeStyle = RED; c.lineWidth = 2; c.beginPath(); c.moveTo(...P); c.lineTo(...B); c.stroke(); c.setLineDash([]);
    ponto(c, ...P);
    say("#hy-st", `cosh ${r4(t)} = <b>${r4(Math.cosh(t))}</b>, sinh ${r4(t)} = <b>${r4(Math.sinh(t))}</b>, tanh = ${r4(Math.tanh(t))}. cosh² − sinh² = ${r4(Math.cosh(t) ** 2 - Math.sinh(t) ** 2)}. Área azul (setor hiperbólico) = t/2 = ${r4(t / 2)}${t < 0 ? " (com sinal negativo abaixo do eixo)" : ""}. Inversa: arcsinh(${r4(Math.sinh(t))}) = ln(y + √(y² + 1)) = ${r4(Math.log(Math.sinh(t) + Math.sqrt(Math.sinh(t) ** 2 + 1)))}.`, "hl");
  }
  $("#hy-t").addEventListener("input", draw); draw();
})();

// ===================================================== CAP 3 · níveis e gráfico 3D
(function () {
  const PRE = [["x^2 + y^2", 2], ["x^2 - y^2", 2], ["x*y", 2], ["4x^2 + y^2", 2], ["sqrt(x^2 + y^2)", 2], ["x + 3y", 2], ["1 - x^2 - y^2", 1.5], ["x^2 + 2x*y", 2], ["sen(x)*cos(y)", 4], ["x*exp(-x^2 - y^2)", 2.2], ["3x*y - x^3 + y^3", 2], ["x^4 + y^4 - 2x^2 - 2y^2", 1.7]];
  PRE.forEach((p, i) => $("#nv-pre").appendChild(h("option", { value: i }, p[0])));
  const cv = $("#nv-cv2"), c3 = $("#nv-3d"); let f = null, R = 2, M = null, az = -0.7, el = 0.5, drag = null;
  function prep() {
    const g = tryF("#nv-f"); if (g.erro) { say("#nv-st", "Erro: " + g.erro, "bad"); return; } f = g;
    const J = Janela(cv, -R, R, -R, R, true, 0); M = Mapa(cv, f, J); M.J = J; draw();
  }
  const cVal = () => M.lo + (M.hi - M.lo) * $("#nv-c").value / 1000;
  function draw() {
    if (!f) return; const c = cVal(); $("#nv-cv").textContent = r4(c);
    Mapa(cv, f, M.J, c);
    // 3D
    const g = ctx2(c3), W = c3.width, H = c3.height; g.fillStyle = "#fffdf6"; g.fillRect(0, 0, W, H);
    const n = 26, zr = (M.hi - M.lo) || 1, zs = 1.4 / zr, zm = (M.hi + M.lo) / 2;
    const P = (x, y, z) => { const X = x / R, Y = y / R, Z = Math.max(-1.2, Math.min(1.2, (z - zm) * zs)); const u = X * Math.cos(az) - Y * Math.sin(az), v = X * Math.sin(az) + Y * Math.cos(az); return [W / 2 + 95 * u, H / 2 + 20 - 95 * (Z * Math.cos(el) + v * Math.sin(el))]; };
    const val = (x, y) => { const v = f(x, y); return Number.isFinite(v) ? v : NaN; };
    g.lineWidth = 1; g.strokeStyle = "rgba(18,18,18,.55)";
    for (let i = 0; i <= n; i++) for (const dir of [0, 1]) { g.beginPath(); let pen = false; for (let j = 0; j <= 60; j++) { const a = -R + 2 * R * i / n, b = -R + 2 * R * j / 60, [x, y] = dir ? [a, b] : [b, a], z = val(x, y); if (!Number.isFinite(z)) { pen = false; continue; } const [px, py] = P(x, y, z); pen ? g.lineTo(px, py) : g.moveTo(px, py); pen = true; } g.stroke(); }
    // nível c sobre o gráfico
    g.strokeStyle = RED; g.lineWidth = 2.6; const m = 70, d = 2 * R / m;
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
      const x = -R + i * d, y = -R + j * d, cs = [[x, y], [x + d, y], [x + d, y + d], [x, y + d]], vs = cs.map(([a, b]) => val(a, b) - c), pts = [];
      for (let k = 0; k < 4; k++) { const a = vs[k], b = vs[(k + 1) % 4]; if (Number.isFinite(a) && Number.isFinite(b) && (a < 0) !== (b < 0)) { const t = a / (a - b), [x1, y1] = cs[k], [x2, y2] = cs[(k + 1) % 4]; pts.push([x1 + t * (x2 - x1), y1 + t * (y2 - y1)]); } }
      if (pts.length >= 2) { g.beginPath(); g.moveTo(...P(...pts[0], c)); g.lineTo(...P(...pts[1], c)); g.stroke(); }
    }
    const O = P(0, 0, M.lo); ["x", "y"].forEach((lab, k) => { const q = k ? P(0, R * 1.25, M.lo) : P(R * 1.25, 0, M.lo); seta(g, ...P(0, 0, M.lo), ...q, GRAY, 1.5); rot(g, q[0], q[1] - 8, lab, GRAY); });
    say("#nv-st", `Faixas de cor = intervalos de valores (de ${r4(M.lo)} a ${r4(M.hi)}); as linhas finas são curvas de nível igualmente espaçadas. Nível destacado: f = ${r4(c)}. Onde as linhas se apertam, a função varia mais rápido.`, "hl");
  }
  $("#nv-pre").onchange = () => { const p = PRE[+$("#nv-pre").value]; $("#nv-f").value = p[0]; R = p[1]; prep(); };
  $("#nv-go").onclick = () => { R = 2; prep(); }; $("#nv-c").addEventListener("input", draw);
  c3.addEventListener("pointerdown", e => { drag = [e.clientX, e.clientY, az, el]; c3.setPointerCapture(e.pointerId); });
  c3.addEventListener("pointermove", e => { if (!drag) return; az = drag[2] + (e.clientX - drag[0]) * .01; el = Math.max(-.2, Math.min(1.4, drag[3] + (e.clientY - drag[1]) * .01)); draw(); });
  c3.addEventListener("pointerup", () => drag = null);
  $("#nv-pre").onchange();
})();

// ===================================================== CAP 4 · limites
const LimLab = (function () {
  const PRE = ["x*y/(x^2 + y^2)", "2x*y^2/(x^2 + y^4)", "x^2*y/(x^2 + y^2)", "(x^2 - y^2)/(x^2 + y^2)", "x*y/sqrt(x^2 + y^2)", "x/sqrt(x^2 + y^2)", "(x^2 + x*y + y^2)/(x^2 + y^2)", "x^2*y^2/(x^2*y^2 + (x - y)^2)", "x*sen(1/(x^2 + y^2))", "sen(x^2 + y^2)/(x^2 + y^2)", "x^3/(x^2 + y^2)"];
  PRE.forEach(p => $("#lm-pre").appendChild(h("option", { value: p }, p)));
  const CAM = { reta: m => t => [t, m * t], par: m => t => [t, m * t * t], par2: m => t => [m * t * t, t], cub: m => t => [t, m * t * t * t] };
  const NOME = { reta: "y = mx", par: "y = mx²", par2: "x = my²", cub: "y = mx³" };
  let f = null;
  function go() {
    const g = tryF("#lm-f"); if (g.erro) { say("#lm-st", "Erro: " + g.erro, "bad"); return; } f = g;
    const m = +$("#lm-m").value, tipo = $("#lm-cam").value, gam = CAM[tipo](m); $("#lm-mv").textContent = r4(m);
    const F = t => f(...gam(t));
    let tb = `<table><tr><th>t</th><th>γ(t)</th><th>f(γ(t))</th></tr>`;
    [0.1, 0.01, 0.001, 1e-4, -1e-4, -0.01].forEach(t => { const [x, y] = gam(t); tb += `<tr><td>${r4(t)}</td><td class="mono">(${r4(x)}, ${r4(y)})</td><td class="mono">${r4(F(t))}</td></tr>`; });
    $("#lm-tab").innerHTML = tb + "</table>";
    const pts = []; for (let i = -200; i <= 200; i++) { const t = i / 400; if (i) pts.push([t, F(t)]); }
    Linhas($("#lm-cv"), [{ pts, cor: RED }], { xl: "t" });
    const a = F(1e-6), b = F(-1e-6);
    const txt = Math.abs(a - b) > 1e-3 * (1 + Math.abs(a)) || !Number.isFinite(a) ? `ao longo deste caminho os dois lados não concordam (${r4(a)} e ${r4(b)}): o limite não existe` : `ao longo de ${NOME[tipo].replace("m", r4(m))} o valor tende a <b>${r4(a)}</b>`;
    say("#lm-st", `Caminho γ(t): ${txt}. Mude m ou o tipo de caminho: se achar dois valores diferentes, o limite na origem não existe. Valores iguais em todos os caminhos testados ainda não provam nada (veja o lab das polares).`, "hl");
    polar();
  }
  function polar() {
    if (!f) return; const cores = [GRAY, BLUE, GREEN, RED], rs = [0.3, 0.1, 0.03, 0.01], series = [];
    let osc = 0, L = 0;
    rs.forEach((r, k) => { const pts = []; let mn = Infinity, mx = -Infinity; for (let i = 0; i <= 2000; i++) { const th = 2 * Math.PI * i / 2000, v = f(r * Math.cos(th), r * Math.sin(th)); pts.push([th, v]); if (Number.isFinite(v)) { mn = Math.min(mn, v); mx = Math.max(mx, v); } } series.push({ pts, cor: cores[k], w: k === 3 ? 3 : 2 }); if (k === 3) { osc = mx - mn; L = (mx + mn) / 2; } });
    Linhas($("#po-cv"), series, { xl: "θ de 0 a 2π" });
    say("#po-st", osc < 2e-3 ? `No círculo de raio 0,01 (vermelho), f quase não depende de θ (oscilação ${r4(osc)}): o limite <b>parece existir e valer ${r4(L)}</b>. Para provar, ache uma cota |f − L| ≤ g(r) → 0.` : `No círculo de raio 0,01 (vermelho) f ainda varia ${r4(osc)} com θ: <b>o limite não existe</b> (há direções ou curvas com valores diferentes perto da origem).`, osc < 2e-3 ? "ok" : "bad");
  }
  $("#lm-pre").onchange = () => { $("#lm-f").value = $("#lm-pre").value; go(); };
  $("#lm-f").addEventListener("change", go); ["#lm-cam", "#lm-m"].forEach(s => $(s).addEventListener("input", go));
  $("#lm-pre").onchange();
})();

// ===================================================== CAP 5 · parciais
(function () {
  $("#pd-go").onclick = () => {
    const f = tryF("#pd-f"); if (f.erro) { say("#pd-st", "Erro: " + f.erro, "bad"); return; }
    const a = num($("#pd-a").value), b = num($("#pd-b").value), f0 = f(a, b);
    let t = `<table><tr><th>h</th><th>(f(a+h, b) − f(a, b))/h</th><th>(f(a, b+h) − f(a, b))/h</th></tr>`;
    [0.1, 0.01, 0.001, 1e-4, 1e-5, 1e-6].forEach(hh => { t += `<tr><td>${r4(hh)}</td><td class="mono">${r4((f(a + hh, b) - f0) / hh)}</td><td class="mono">${r4((f(a, b + hh) - f0) / hh)}</td></tr>`; });
    $("#pd-tab").innerHTML = t + "</table>";
    const [fx, fy] = grad(f, a, b), [hxx, hxy, hyy] = hess(f, a, b);
    const corte = (cv, g, s0, m, lab) => { const pts = [], tg = []; for (let i = 0; i <= 120; i++) { const s = s0 - 1.5 + 3 * i / 120; pts.push([s, g(s)]); tg.push([s, f0 + m * (s - s0)]); } Linhas(cv, [{ pts, cor: INK, w: 2.6 }, { pts: tg, cor: BLUE, dash: [6, 4] }], { xl: lab, marcas: [[s0, f0]] }); };
    corte($("#pd-cx"), x => f(x, b), a, fx, `corte y = ${r4(b)} (eixo: x)`);
    corte($("#pd-cy"), y => f(a, y), b, fy, `corte x = ${r4(a)} (eixo: y)`);
    say("#pd-st", `Os quocientes convergem para <b>fₓ(${r4(a)}, ${r4(b)}) ≈ ${r4(fx)}</b> e <b>f_y(${r4(a)}, ${r4(b)}) ≈ ${r4(fy)}</b>: as inclinações das retas tangentes (azuis) aos cortes do gráfico.<br>Segunda ordem (numérica): fₓₓ ≈ ${r4(hxx)}, fₓᵧ = fᵧₓ ≈ ${r4(hxy)}, fᵧᵧ ≈ ${r4(hyy)}.`, "ok");
  };
  $("#pd-go").onclick();
})();

// ===================================================== CAP 6 · diferenciabilidade
(function () {
  const PRE = [
    ["x³/(x² + (y − 1)²) em (0, 1) (2ª provinha)", (x, y) => (x === 0 && y === 1) ? 0 : x ** 3 / (x * x + (y - 1) ** 2), 0, 1],
    ["xy²/(x² + y²) em (0, 0)", (x, y) => (x === 0 && y === 0) ? 0 : x * y * y / (x * x + y * y), 0, 0],
    ["x³/(x² + y²) em (0, 0) (Lista 3, ex. 69)", (x, y) => (x === 0 && y === 0) ? 0 : x ** 3 / (x * x + y * y), 0, 0],
    ["x²y²/(x² + y²) em (0, 0)", (x, y) => (x === 0 && y === 0) ? 0 : x * x * y * y / (x * x + y * y), 0, 0],
    ["xy/(x² + y²) em (0, 0) (nem contínua)", (x, y) => (x === 0 && y === 0) ? 0 : x * y / (x * x + y * y), 0, 0],
    ["√(x² + y²) em (0, 0) (cone)", (x, y) => Math.hypot(x, y), 0, 0],
    ["x² + y em (1, 1)", (x, y) => x * x + y, 1, 1],
    ["sen(x + y) em (0, 0)", (x, y) => Math.sin(x + y), 0, 0]
  ];
  PRE.forEach((p, i) => $("#df-pre").appendChild(h("option", { value: i }, p[0])));
  function go() {
    const [nome, f, a, b] = PRE[+$("#df-pre").value], f0 = f(a, b), hh = 1e-7;
    const qx = [(f(a + hh, b) - f0) / hh, (f0 - f(a - hh, b)) / hh], qy = [(f(a, b + hh) - f0) / hh, (f0 - f(a, b - hh)) / hh];
    if (Math.abs(qx[0] - qx[1]) > 1e-3 || Math.abs(qy[0] - qy[1]) > 1e-3) {
      Linhas($("#df-cv"), [{ pts: [[0, 0], [1, 0]], cor: GRAY }]);
      say("#df-st", `As derivadas laterais não coincidem (fₓ: ${r4(qx[0])} pela direita, ${r4(qx[1])} pela esquerda; f_y: ${r4(qy[0])} e ${r4(qy[1])}). <b>Alguma parcial não existe, então f não é diferenciável.</b>`, "bad"); return;
    }
    const fx = (qx[0] + qx[1]) / 2, fy = (qy[0] + qy[1]) / 2;
    const E = (hx, ky) => f(a + hx, b + ky) - f0 - fx * hx - fy * ky;
    const cores = [GRAY, BLUE, RED], series = []; let mx = 0;
    [0.1, 0.01, 0.001].forEach((r, k) => { const pts = []; let m = 0; for (let i = 0; i <= 360; i++) { const th = 2 * Math.PI * i / 360, v = E(r * Math.cos(th), r * Math.sin(th)) / r; pts.push([th, v]); m = Math.max(m, Math.abs(v)); } series.push({ pts, cor: cores[k], w: k === 2 ? 3 : 2 }); if (k === 2) mx = m; });
    Linhas($("#df-cv"), series, { xl: "θ de 0 a 2π" });
    const ok = mx < 5e-3;
    say("#df-st", `fₓ = ${r4(fx)}, f_y = ${r4(fy)} (pela definição). Curvas: E/r num círculo de raio r = 0,1 (cinza), 0,01 (azul) e 0,001 (vermelho). ` + (ok ? `Elas encolhem para 0 em todas as direções (máximo ${r4(mx)} em r = 0,001): <b>f é diferenciável</b> aqui.` : `Mesmo em r = 0,001 o quociente chega a ${r4(mx)} em algumas direções e não vai a zero: <b>f não é diferenciável</b>, apesar de as parciais existirem.`), ok ? "ok" : "bad");
  }
  $("#df-pre").onchange = go; go();
})();

(function () {
  $("#pt-go").onclick = () => {
    const f = tryF("#pt-f"); if (f.erro) { say("#pt-eq", "Erro: " + f.erro, "bad"); return; }
    const a = num($("#pt-a").value), b = num($("#pt-b").value), f0 = f(a, b), [fx, fy] = grad(f, a, b);
    const L = (x, y) => f0 + fx * (x - a) + fy * (y - b);
    const c0 = f0 - fx * a - fy * b;
    say("#pt-eq", `f(${r4(a)}, ${r4(b)}) = ${r4(f0)}, fₓ = ${r4(fx)}, f_y = ${r4(fy)}.<br>Plano tangente: <b>z = ${r4(f0)}${sinal(fx)}${r4(Math.abs(fx))}(x − ${r4(a)})${sinal(fy)}${r4(Math.abs(fy))}(y − ${r4(b)})</b>, ou z = ${r4(fx)}x${sinal(fy)}${r4(Math.abs(fy))}y${sinal(c0)}${r4(Math.abs(c0))}. Normal: (${r4(fx)}, ${r4(fy)}, −1).`, "ok");
    let t = `<table><tr><th>distância d</th><th>f</th><th>plano L</th><th>|f − L|</th><th>|f − L|/d</th></tr>`;
    [0.5, 0.1, 0.01, 0.001].forEach(d => { const x = a + d / Math.SQRT2, y = b + d / Math.SQRT2, v = f(x, y), l = L(x, y); t += `<tr><td>${r4(d)}</td><td class="mono">${r4(v)}</td><td class="mono">${r4(l)}</td><td class="mono">${r4(Math.abs(v - l))}</td><td class="mono">${r4(Math.abs(v - l) / d)}</td></tr>`; });
    $("#pt-tab").innerHTML = t + `</table><p class="hint">Andando na diagonal a partir do ponto. A última coluna indo a zero é exatamente a definição de diferenciável.</p>`;
  };
  $("#pt-go").onclick();
})();

// ===================================================== CAP 7 · regra da cadeia
(function () {
  const PRE = [["x² − y² numa cúbica", "x^2 - y^2", "t", "t^3", "1"], ["x²y no círculo", "x^2*y", "cos(t)", "sen(t)", "pi/4"], ["volume do cilindro: r = 3 + 2t, h = 5 + t", "pi*x^2*y", "3 + 2t", "5 + t", "0"], ["ln(r + s) (Lista 3, ex. 64b)", "ln(x + y)", "e^(-2t)", "t^3 - t^2", "1"], ["temperatura numa trajetória", "50/(1 + x^2 + y^2)", "cos(t)", "2sen(t)", "1"]];
  PRE.forEach((p, i) => $("#ch-pre").appendChild(h("option", { value: i }, p[0])));
  $("#ch-go").onclick = () => {
    let f, X, Y, t0;
    try { f = Expr.xy($("#ch-f").value); X = Expr.t($("#ch-x").value); Y = Expr.t($("#ch-y").value); t0 = Expr.t($("#ch-t").value)(0); } catch (e) { say("#ch-st", "Erro: " + e.message, "bad"); return; }
    const x = X(t0), y = Y(t0), [fx, fy] = grad(f, x, y), xp = d1(X, t0), yp = d1(Y, t0), tot = fx * xp + fy * yp, dir = d1(s => f(X(s), Y(s)), t0);
    $("#ch-tab").innerHTML = `<table><tr><th>caminho</th><th>derivada de f</th><th>derivada interna</th><th>produto</th></tr>
      <tr><td>z → x → t</td><td class="mono">∂f/∂x(${r4(x)}, ${r4(y)}) = ${r4(fx)}</td><td class="mono">x′(${r4(t0)}) = ${r4(xp)}</td><td class="mono">${r4(fx * xp)}</td></tr>
      <tr><td>z → y → t</td><td class="mono">∂f/∂y(${r4(x)}, ${r4(y)}) = ${r4(fy)}</td><td class="mono">y′(${r4(t0)}) = ${r4(yp)}</td><td class="mono">${r4(fy * yp)}</td></tr>
      <tr class="hl"><td colspan="3">dz/dt = soma dos produtos</td><td class="mono"><b>${r4(tot)}</b></td></tr></table>`;
    say("#ch-st", `Conferindo por substituição direta (derivada numérica de t ↦ f(x(t), y(t))): ${r4(dir)}. ${Math.abs(dir - tot) < 1e-4 * (1 + Math.abs(tot)) ? "Bate. ✓" : "Diferença numérica: confira as expressões."} Repare que as derivadas de f são avaliadas no ponto (x(t₀), y(t₀)) = (${r4(x)}, ${r4(y)}).`, "ok");
  };
  $("#ch-pre").onchange = () => { const p = PRE[+$("#ch-pre").value]; $("#ch-f").value = p[1]; $("#ch-x").value = p[2]; $("#ch-y").value = p[3]; $("#ch-t").value = p[4]; $("#ch-go").onclick(); };
  $("#ch-pre").onchange();
})();

// ===================================================== CAP 8 · gradiente
const rosa = (dx, dy) => { const n = ["leste", "nordeste", "norte", "noroeste", "oeste", "sudoeste", "sul", "sudeste"]; const a = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360; return n[Math.round(a / 45) % 8]; };
(function () {
  const PRE = [["chapa do pinguim: 50/(1 + x² + y²) (P2 2023)", "50/(1 + x^2 + y^2)", 3, [Math.sqrt(3), -Math.sqrt(3)]], ["x² + 4y² (Lista 3, ex. 63)", "x^2 + 4y^2", 2, [1, 1]], ["1/(x² + y²) (P2 2023, q. 6)", "1/(x^2 + y^2)", 4, [-1, 3]], ["x² − 5xy + 3y² (Lista 3, ex. 61a)", "x^2 - 5x*y + 3y^2", 4, [3, -1]], ["xy²", "x*y^2", 3, [2, 1]], ["sen(x) + cos(y)", "sen(x) + cos(y)", 4, [1, 1]]];
  PRE.forEach((p, i) => $("#gd-pre").appendChild(h("option", { value: i }, p[0])));
  const cv = $("#gd-cv"); let f = null, J = null, P = [1, 1], R = 3;
  function draw() {
    if (!f) return; const th = +$("#gd-th").value * Math.PI / 180; $("#gd-thv").textContent = $("#gd-th").value + "° (" + rosa(Math.cos(th), Math.sin(th)) + ")";
    const f0 = f(...P); const M = Mapa(cv, f, J, Number.isFinite(f0) ? f0 : null), c = M.c;
    rot(c, cv.width / 2, 10, "N", INK); rot(c, cv.width / 2, cv.height - 22, "S", INK); rot(c, cv.width - 10, cv.height / 2, "L", INK); rot(c, 10, cv.height / 2, "O", INK);
    const [gx, gy] = grad(f, ...P), ng = Math.hypot(gx, gy), [px, py] = J.px(...P), u = [Math.cos(th), Math.sin(th)];
    if (ng > 1e-9) seta(c, px, py, px + 60 * gx / ng, py - 60 * gy / ng, RED, 3.4);
    seta(c, px, py, px + 48 * u[0], py - 48 * u[1], BLUE, 3);
    ponto(c, px, py);
    const Du = gx * u[0] + gy * u[1];
    const pts = []; for (let i = 0; i <= 360; i++) { const a = i * Math.PI / 180; pts.push([i, gx * Math.cos(a) + gy * Math.sin(a)]); }
    Linhas($("#gd-pl"), [{ pts, cor: INK }], { xl: "ângulo de u (graus)", marcas: [[+$("#gd-th").value, Du, MATC]] });
    say("#gd-st", `P = (${r4(P[0])}, ${r4(P[1])}), f(P) = ${r4(f0)} (nível vermelho). <b style="color:${RED}">∇f(P) = (${r4(gx)}, ${r4(gy)})</b>, ‖∇f‖ = ${r4(ng)}.<br>D<sub>u</sub>f = ∇f · u = <b>${r4(Du)}</b> (o gráfico ao lado é ‖∇f‖ cos θ). Maior crescimento: ${rosa(gx, gy)} (taxa ${r4(ng)}); <b>maior decrescimento: ${rosa(-gx, -gy)}</b> (taxa −${r4(ng)}); variação nula: ${rosa(-gy, gx)} e ${rosa(gy, -gx)}, ao longo do nível.`, "hl");
  }
  function prep() { const g = tryF("#gd-f"); if (g.erro) { say("#gd-st", "Erro: " + g.erro, "bad"); return; } f = g; J = Janela(cv, -R, R, -R, R, true, 0); draw(); }
  cv.addEventListener("click", ev => { P = J.mundo(...cliquePx(cv, ev)).map(v => Math.round(v * 20) / 20); draw(); });
  $("#gd-pre").onchange = () => { const p = PRE[+$("#gd-pre").value]; $("#gd-f").value = p[1]; R = p[2]; P = p[3]; prep(); };
  $("#gd-go").onclick = prep; $("#gd-th").addEventListener("input", draw);
  $("#gd-pre").onchange();
})();

// ===================================================== CAP 9 · Taylor
(function () {
  const PRE = [["e^(y − x²) em (1, 0) (P2 2023, q. 5)", "e^(y - x^2)", 1, 0], ["eˣ sen y na origem", "e^x*sen(y)", 0, 0], ["x²y em (1, 2)", "x^2*y", 1, 2], ["√(1 + x² + y²) na origem", "sqrt(1 + x^2 + y^2)", 0, 0], ["√(4 + x − y) na origem", "sqrt(4 + x - y)", 0, 0], ["cos(x + y) na origem", "cos(x + y)", 0, 0], ["ln(x + 2y) em (1, 0)", "ln(x + 2y)", 1, 0]];
  PRE.forEach((p, i) => $("#ty-pre").appendChild(h("option", { value: i }, p[0])));
  let T = null;
  const termo = (c, s, first) => Math.abs(c) < 1e-9 ? "" : `${sinal(c, first)}${Math.abs(Math.abs(c) - 1) < 1e-9 && s ? "" : r4(Math.abs(c))}${s}`;
  function go() {
    const f = tryF("#ty-f"); if (f.erro) { say("#ty-eq", "Erro: " + f.erro, "bad"); return; }
    const a = num($("#ty-a").value), b = num($("#ty-b").value), f0 = f(a, b), [fx, fy] = grad(f, a, b), [fxx, fxy, fyy] = hess(f, a, b);
    const sn = v => Math.abs(v - Math.round(v * 1e4) / 1e4) < 1e-5 ? Math.round(v * 1e4) / 1e4 : v;
    const [A, X, Y, XX, XY, YY] = [f0, fx, fy, fxx, fxy, fyy].map(sn);
    T = { f, a, b, P1: (h, k) => A + X * h + Y * k, P2: (h, k) => A + X * h + Y * k + .5 * (XX * h * h + 2 * XY * h * k + YY * k * k) };
    const hs = a ? `(x ${sinal(-a)}${r4(Math.abs(a))})` : "x", ks = b ? `(y ${sinal(-b)}${r4(Math.abs(b))})` : "y";
    let p1 = termo(A, "", true) + termo(X, hs, !A) + termo(Y, ks, !A && !X); if (!p1) p1 = "0";
    const p2 = p1 + termo(XX / 2, hs + "²") + termo(XY, hs + ks) + termo(YY / 2, ks + "²");
    say("#ty-eq", `Em (${r4(a)}, ${r4(b)}): f = ${r4(A)}, fₓ = ${r4(X)}, f_y = ${r4(Y)}, fₓₓ = ${r4(XX)}, fₓᵧ = ${r4(XY)}, fᵧᵧ = ${r4(YY)}.<br><b style="color:${BLUE}">P₁ = ${p1}</b><br><b style="color:${RED}">P₂ = ${p2}</b>`, "hl");
    corte();
  }
  function corte() {
    if (!T) return; const th = +$("#ty-th").value * Math.PI / 180, u = [Math.cos(th), Math.sin(th)]; $("#ty-thv").textContent = $("#ty-th").value + "°";
    const F = s => T.f(T.a + s * u[0], T.b + s * u[1]), P1 = s => T.P1(s * u[0], s * u[1]), P2 = s => T.P2(s * u[0], s * u[1]);
    const S = [[], [], []]; for (let i = -100; i <= 100; i++) { const s = 1.2 * i / 100; S[0].push([s, F(s)]); S[1].push([s, P1(s)]); S[2].push([s, P2(s)]); }
    Linhas($("#ty-cv"), [{ pts: S[0], cor: INK, w: 3.2 }, { pts: S[1], cor: BLUE, dash: [7, 5] }, { pts: S[2], cor: RED }], { xl: "s (distância ao centro)", marcas: [[0, F(0)]] });
    let t = `<table><tr><th>s</th><th>|f − P₁|</th><th>|f − P₂|</th></tr>`;
    [0.5, 0.1, 0.01].forEach(s => { t += `<tr><td>${s}</td><td class="mono">${r4(Math.abs(F(s) - P1(s)))}</td><td class="mono">${r4(Math.abs(F(s) - P2(s)))}</td></tr>`; });
    $("#ty-tab").innerHTML = t + `</table><p class="hint">Dividindo s por 10, o erro de P₁ cai ~100 vezes e o de P₂ ~1000 vezes.</p>`;
  }
  $("#ty-pre").onchange = () => { const p = PRE[+$("#ty-pre").value]; $("#ty-f").value = p[1]; $("#ty-a").value = p[2]; $("#ty-b").value = p[3]; go(); };
  $("#ty-go").onclick = go; $("#ty-th").addEventListener("input", corte);
  $("#ty-pre").onchange();
})();

// ===================================================== CAP 10 · extremos
(function () {
  const PRE = [["3xy − x³ + y³ (P2 2023, q. 9)", "3x*y - x^3 + y^3", 2], ["x³ + y³ − 3xy", "x^3 + y^3 - 3x*y", 2], ["x⁴ + y⁴ − 2x² − 2y² (nove críticos)", "x^4 + y^4 - 2x^2 - 2y^2", 1.7], ["x² + 2y² − 4x + 4y + 1", "x^2 + 2y^2 - 4x + 4y + 1", 3.5], ["x³ − 3x + y²", "x^3 - 3x + y^2", 2], ["x² − y² (sela)", "x^2 - y^2", 2], ["x⁴ + y⁴ (D = 0)", "x^4 + y^4", 1.5], ["xy·e^(−(x² + y²)/2)", "x*y*e^(-(x^2 + y^2)/2)", 3]];
  PRE.forEach((p, i) => $("#ex-pre").appendChild(h("option", { value: i }, p[0])));
  const cv = $("#ex-cv");
  $("#ex-go").onclick = () => {
    const f = tryF("#ex-f"); if (f.erro) { say("#ex-st", "Erro: " + f.erro, "bad"); return; }
    const R = Math.max(.5, num($("#ex-r").value, 2)), J = Janela(cv, -R, R, -R, R, true, 0), M = Mapa(cv, f, J), c = M.c;
    const achados = [];
    for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) {
      let x = -R + 2 * R * i / 10, y = -R + 2 * R * j / 10, ok = false;
      for (let it = 0; it < 60; it++) {
        const [gx, gy] = grad(f, x, y); if (Math.hypot(gx, gy) < 1e-9) { ok = true; break; }
        const [a, b, d] = hess(f, x, y), det = a * d - b * b; if (Math.abs(det) < 1e-12) break;
        const dx = (d * gx - b * gy) / det, dy = (-b * gx + a * gy) / det; x -= dx; y -= dy;
        if (!Number.isFinite(x) || Math.abs(x) > 3 * R || Math.abs(y) > 3 * R) break;
        if (Math.hypot(dx, dy) < 1e-10) { ok = Math.hypot(...grad(f, x, y)) < 1e-5; break; }
      }
      if (ok && Math.abs(x) <= R * 1.001 && Math.abs(y) <= R * 1.001 && !achados.some(p => Math.hypot(p[0] - x, p[1] - y) < 1e-4)) achados.push([x, y]);
    }
    const snap = v => Math.abs(v - Math.round(v * 1000) / 1000) < 1e-5 ? Math.round(v * 1000) / 1000 : v;
    let t = `<table><tr><th>ponto</th><th>f</th><th>fₓₓ</th><th>D</th><th>tipo</th></tr>`;
    achados.sort((p, q) => p[0] - q[0] || p[1] - q[1]).forEach(([x, y]) => {
      const [a, b, d] = hess(f, x, y), D = a * d - b * b, sx = snap(x), sy = snap(y);
      const tipo = Math.abs(D) < 1e-4 ? ["inconclusivo (D = 0)", GRAY] : D < 0 ? ["sela", INK] : a > 0 ? ["mínimo local", GREEN] : ["máximo local", RED];
      t += `<tr><td class="mono">(${r4(sx)}, ${r4(sy)})</td><td class="mono">${r4(f(sx, sy))}</td><td class="mono">${r4(snap(a))}</td><td class="mono">${r4(snap(D))}</td><td style="color:${tipo[1]};font-weight:700">${tipo[0]}</td></tr>`;
      const [px, py] = J.px(x, y); ponto(c, px, py, tipo[1] === INK ? "#fff" : tipo[1], 6); if (tipo[1] === INK) { c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(px - 5, py - 5); c.lineTo(px + 5, py + 5); c.moveTo(px + 5, py - 5); c.lineTo(px - 5, py + 5); c.stroke(); }
    });
    $("#ex-tab").innerHTML = achados.length ? t + "</table>" : "<p>Nenhum ponto crítico na janela.</p>";
    say("#ex-st", `${achados.length} ponto(s) crítico(s) achado(s) resolvendo ∇f = 0 numericamente (método de Newton a partir de uma grade de chutes). D = fₓₓfᵧᵧ − fₓᵧ². Verde: mínimo; vermelho: máximo; ✕: sela; cinza: o teste não decide. No mapa, níveis se fecham em volta de extremos e se cruzam em X nas selas.`, "hl");
  };
  $("#ex-pre").onchange = () => { const p = PRE[+$("#ex-pre").value]; $("#ex-f").value = p[1]; $("#ex-r").value = p[2]; $("#ex-go").onclick(); };
  $("#ex-pre").onchange();
})();

(function () {
  const cv = $("#lg-cv"); let f = null, R = 1, J = null, base = null;
  function prep() {
    const g = tryF("#lg-f"); if (g.erro) { say("#lg-st", "Erro: " + g.erro, "bad"); return; } f = g; R = Math.max(.1, num($("#lg-r").value, 1));
    J = Janela(cv, -1.6 * R, 1.6 * R, -1.6 * R, 1.6 * R, true, 0); draw();
  }
  function draw() {
    if (!f) return; const th = +$("#lg-th").value * Math.PI / 180; $("#lg-thv").textContent = $("#lg-th").value + "°";
    const x = R * Math.cos(th), y = R * Math.sin(th), f0 = f(x, y), M = Mapa(cv, f, J, f0), c = M.c;
    c.strokeStyle = BLUE; c.lineWidth = 3.2; c.beginPath(); const [cx, cy] = J.px(0, 0), Rp = R / (J.x1 - J.x0) * cv.width; c.arc(cx, cy, Rp, 0, 7); c.stroke();
    const [gx, gy] = grad(f, x, y), ng = Math.hypot(gx, gy), gg = [2 * x, 2 * y], ngg = Math.hypot(...gg), [px, py] = J.px(x, y);
    if (ng > 1e-9) seta(c, px, py, px + 55 * gx / ng, py - 55 * gy / ng, RED, 3.2);
    seta(c, px, py, px + 40 * gg[0] / ngg, py - 40 * gg[1] / ngg, BLUE, 2.6); ponto(c, px, py);
    const pts = []; let mx = [-Infinity], mn = [Infinity];
    for (let i = 0; i <= 720; i++) { const a = 2 * Math.PI * i / 720, v = f(R * Math.cos(a), R * Math.sin(a)); pts.push([i / 2, v]); if (v > mx[0]) mx = [v, i / 2]; if (v < mn[0]) mn = [v, i / 2]; }
    Linhas($("#lg-pl"), [{ pts, cor: INK }], { xl: "ângulo no círculo (graus)", marcas: [[+$("#lg-th").value, f0, MATC]] });
    const cross = (gx * gg[1] - gy * gg[0]) / (ng * ngg || 1), lam = (gx * gg[0] + gy * gg[1]) / (ngg * ngg);
    const par = Math.abs(cross) < 0.02;
    say("#lg-st", `Ponto (${r4(x)}, ${r4(y)}), f = ${r4(f0)}. <b style="color:${RED}">∇f</b> e <b style="color:${BLUE}">∇g = (2x, 2y)</b> ${par ? `<b>são paralelos</b> (λ ≈ ${r4(lam)}): candidato de Lagrange!` : `não são paralelos (seno do ângulo ${r4(cross)}): dá para andar no círculo e mudar f.`}<br>Varrendo o círculo: máximo ${r4(mx[0])} em ${r4(mx[1])}°, mínimo ${r4(mn[0])} em ${r4(mn[1])}°. Leve o controle até lá e veja o nível vermelho encostar no círculo.`, par ? "ok" : "hl");
  }
  $("#lg-go").onclick = prep; $("#lg-th").addEventListener("input", draw); prep();
})();

(function () {
  const PRE = [["vale alongado x² + 6y²", "x^2 + 6y^2", [-2.6, 1.6]], ["tigela x² + y²", "x^2 + y^2", [-2.5, 1.5]], ["Rosenbrock (1 − x)² + 10(y − x²)²", "(1 - x)^2 + 10(y - x^2)^2", [-1.8, 1.8]], ["quatro mínimos x⁴ + y⁴ − 2x² − 2y²", "x^4 + y^4 - 2x^2 - 2y^2", [0.2, -1.8]], ["perda de um neurônio linear: L(w, b), com x = w e y = b", "((2x + y - 3)^2 + (x + y - 1)^2 + (y + 1)^2)/3", [-2.5, 1.8]]];
  PRE.forEach((p, i) => $("#gdz-pre").appendChild(h("option", { value: i }, p[0])));
  const cv = $("#gdz-cv"); let f = null, J = null, P0 = [-2.6, 1.6], M = null;
  function prep() {
    const p = PRE[+$("#gdz-pre").value]; f = Expr.xy(p[1]); P0 = p[2];
    J = Janela(cv, -3, 3, -2.05, 2.05, true, 0); M = Mapa(cv, f, J); M.base = M.c.getImageData(0, 0, cv.width, cv.height); draw();
  }
  function draw() {
    const eta = +$("#gdz-eta").value, N = Math.max(1, Math.min(200, +$("#gdz-n").value || 25)); $("#gdz-etav").textContent = r4(eta);
    const c = M.c; c.putImageData(M.base, 0, 0);
    let [x, y] = P0; const pts = [[x, y]]; let div = false;
    for (let k = 0; k < N; k++) { const [gx, gy] = grad(f, x, y); x -= eta * gx; y -= eta * gy; if (!Number.isFinite(x) || Math.hypot(x, y) > 1e3) { div = true; break; } pts.push([x, y]); }
    c.strokeStyle = RED; c.lineWidth = 2.6; c.beginPath(); pts.forEach((p, i) => { const q = J.px(...p); i ? c.lineTo(...q) : c.moveTo(...q); }); c.stroke();
    pts.forEach((p, i) => ponto(c, ...J.px(...p), i === 0 ? "#fff" : YEL, i === 0 ? 6 : 3.5));
    const fl = pts[pts.length - 1], g = Math.hypot(...grad(f, ...fl));
    say("#gdz-st", div ? `<b>Divergiu!</b> Com η = ${r4(eta)} os passos são grandes demais e “pulam” o vale, cada vez mais longe. Diminua η.` : `Partida (${r4(P0[0])}, ${r4(P0[1])}), f = ${r4(f(...P0))}. Depois de ${pts.length - 1} passos: (${r4(fl[0])}, ${r4(fl[1])}), f = <b>${r4(f(...fl))}</b>, ‖∇f‖ = ${r4(g)}. ${g < 1e-3 ? "Chegou a um ponto crítico (aqui, um mínimo)." : "Ainda descendo: aumente os passos ou η (com cuidado)."} Em vales alongados o caminho faz zigue-zague, porque −∇f aponta para o fundo do vale e não para o mínimo.`, div ? "bad" : "hl");
  }
  cv.addEventListener("click", ev => { P0 = J.mundo(...cliquePx(cv, ev)); draw(); });
  $("#gdz-pre").onchange = prep; ["#gdz-eta", "#gdz-n"].forEach(s => $(s).addEventListener("input", draw)); prep();
})();
