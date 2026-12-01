/* SMA0354 · Cálculo II: laboratórios visuais.
   Motor próprio (sem bibliotecas): Viz3D (superfícies sombreadas, planos, curvas, girar/zoom),
   Map2D (mapa de nível com arrasto), Graf (gráfico de linhas) e controles. Usa $, $$ e h de engine.js. */

// ===================================================== estilo dos visualizadores (painel escuro próprio)
document.head.appendChild(h("style", {}, `
.vz{background:#14161d;color:#e9e7e0;border-radius:12px;padding:14px;position:relative;font-family:"Space Grotesk",system-ui,sans-serif;font-size:14px}
.vz *{box-sizing:border-box}
.vz-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}
.vz-chip,.vz-btn{background:#1c202b;color:#e9e7e0;border:1px solid #3a4050;border-radius:9px;padding:7px 12px;font:600 13px/1.1 "Space Grotesk",system-ui,sans-serif;cursor:pointer;transition:background .15s,border-color .15s}
.vz-chip:hover,.vz-btn:hover{border-color:#7cc6fe}
.vz-chip.on,.vz-btn.on{background:#7cc6fe;color:#0e1016;border-color:#7cc6fe}
.vz-btn.prim{background:#ffd23f;color:#0e1016;border-color:#ffd23f}
.vz-sl{display:flex;align-items:center;gap:10px;flex:1 1 240px;color:#aab0bd;font-size:13px}
.vz-sl input{flex:1;accent-color:#7cc6fe;min-width:90px}
.vz-val{font:600 13px "JetBrains Mono",monospace;color:#fff;min-width:58px;text-align:right}
.vz-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px;align-items:start}
.vz-cv{display:block;width:100%;border-radius:10px;background:#1b1e27;border:1px solid #2a2f3b;touch-action:none}
.vz-cv.rot{cursor:grab}.vz-cv.rot:active{cursor:grabbing}.vz-cv.pick{cursor:crosshair}
.vz-cap{font-size:12px;color:#8e95a3;margin-top:5px;line-height:1.4}
.vz-box{background:#1f2330;border-radius:10px;padding:11px 14px;margin:8px 0}
.vz-box .big{font:700 17px "JetBrains Mono",monospace;color:#fff;overflow-wrap:anywhere}
.vz-box .sub{color:#b4bac6;font-size:13.5px;margin-top:5px;line-height:1.5}
.vz-out{font-size:14px;line-height:1.6;color:#dcd9d2}
.vz-out b{color:#fff}
.vz input[type=text]{background:#0f1117;color:#fff;border:1px solid #3a4050;border-radius:8px;padding:7px 10px;font:600 13px "JetBrains Mono",monospace;min-width:0}
.vz label.vz-in{display:flex;gap:6px;align-items:center;color:#aab0bd;font-size:13px;max-width:100%}
.vz-fs{position:absolute;top:8px;right:8px;z-index:2;padding:4px 8px;font-size:15px}
.vz:fullscreen{overflow:auto;padding:28px}
.vz-bars{display:grid;grid-template-columns:auto 1fr auto;gap:6px 10px;align-items:center;font-size:13px;margin-top:8px}
.vz-bar{height:14px;border-radius:4px;min-width:2px}
.vz-mini{cursor:pointer;border:3px solid transparent;border-radius:12px;padding:3px}
.vz-mini:hover{border-color:#7cc6fe}.vz-mini.ok{border-color:#5fe08a}.vz-mini.no{border-color:#ff5a5a}
.c-or{color:#ff8a4c}.c-cy{color:#41d1ff}.c-pk{color:#ff6fae}.c-ye{color:#ffd23f}.c-gr{color:#5fe08a}.c-rd{color:#ff5a5a}.c-mu{color:#9aa0ad}
.vz-ok{color:#5fe08a;font-weight:700}.vz-no{color:#ff5a5a;font-weight:700}
@media print{.fig-viva{display:none}}
.fig-viva{margin-left:8px;font:700 11px "JetBrains Mono",monospace;background:#14161d;color:#7cc6fe;border:0;border-radius:6px;padding:3px 8px;cursor:pointer}
`));

// ===================================================== utilidades
const OR = "#ff8a4c", CY = "#41d1ff", PK = "#ff6fae", YE = "#ffd23f", GR = "#5fe08a", RD = "#ff5a5a", WH = "#f4f2ec", MU = "#8e95a3";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (v, d = 3) => { if (!Number.isFinite(v)) return v > 0 ? "∞" : v < 0 ? "−∞" : "—"; const r = Math.round(v); if (Math.abs(v - r) < 1e-9) return String(r).replace("-", "−"); return (+v.toFixed(d)).toString().replace("-", "−").replace(".", ","); };
const num = (s, d = 0) => { const v = parseFloat(String(s).replace(",", ".").replace("−", "-")); return Number.isFinite(v) ? v : d; };
const STOPS = [[44, 56, 140], [47, 111, 214], [43, 179, 199], [116, 214, 138], [242, 209, 75], [255, 138, 92]];
function cmap(t) { t = clamp(t, 0, 1) * (STOPS.length - 1); const i = Math.min(STOPS.length - 2, Math.floor(t)), u = t - i; return STOPS[i].map((v, k) => Math.round(v + (STOPS[i + 1][k] - v) * u)); }
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const hex2rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));

// ---------- leitor de expressões: x^2*y, sen(x), e^(x-y), 2xy, sqrt(...), pi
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
        const nm = NAMES.find(n => s.startsWith(n, i) && /[\s(]/.test(s[i + n.length] || ""));
        if (nm) { T.push({ f: nm }); i += nm.length; continue; }
        if (s.startsWith("pi", i)) { T.push({ n: Math.PI }); i += 2; continue; }
        if (c === "e") { T.push({ n: Math.E }); i++; continue; }
        T.push({ v: c }); i++; continue;
      }
      throw new Error(`símbolo “${c}” não reconhecido`);
    }
    const out = [], ends = t => t === ")" || (t && typeof t === "object" && !("f" in t)), starts = t => t === "(" || (t && typeof t === "object");
    T.forEach(t => { const p = out[out.length - 1]; if (ends(p) && starts(t)) out.push("*"); out.push(t); });
    return out;
  }
  function compile(src) {
    const T = tokens(src); let p = 0; const vars = new Set(), peek = () => T[p];
    const expr = () => { let l = term(); while (peek() === "+" || peek() === "-") { const op = T[p++], a = l, b = term(); l = op === "+" ? e => a(e) + b(e) : e => a(e) - b(e); } return l; };
    const term = () => { let l = unary(); while (peek() === "*" || peek() === "/") { const op = T[p++], a = l, b = unary(); l = op === "*" ? e => a(e) * b(e) : e => a(e) / b(e); } return l; };
    const unary = () => { if (peek() === "-") { p++; const a = unary(); return e => -a(e); } if (peek() === "+") { p++; return unary(); } return power(); };
    const power = () => { const a = atom(); if (peek() === "^") { p++; const b = unary(); return e => Math.pow(a(e), b(e)); } return a; };
    const atom = () => {
      const t = T[p++];
      if (t === "(") { const a = expr(); if (T[p++] !== ")") throw new Error("falta fechar parêntese"); return a; }
      if (t && typeof t === "object") { if ("n" in t) return () => t.n; if ("v" in t) { vars.add(t.v); return e => e[t.v]; } if ("f" in t) { const g = FN[t.f], a = atom(); return e => g(a(e)); } }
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
const hess = (f, x, y) => { const k = 1e-3 * (1 + Math.max(Math.abs(x), Math.abs(y))), f0 = f(x, y); return [(f(x + k, y) - 2 * f0 + f(x - k, y)) / (k * k), (f(x + k, y + k) - f(x + k, y - k) - f(x - k, y + k) + f(x - k, y - k)) / (4 * k * k), (f(x, y + k) - 2 * f0 + f(x, y - k)) / (k * k)]; };
const d1 = (g, t) => { const k = 1e-5 * (1 + Math.abs(t)); return (g(t + k) - g(t - k)) / (2 * k); };
const d2 = (g, t) => { const k = 1e-3 * (1 + Math.abs(t)); return (g(t + k) - 2 * g(t) + g(t - k)) / (k * k); };
function simpson(g, a, b, n = 300) { if (a === b) return 0; const k = (b - a) / n; let s = g(a) + g(b); for (let i = 1; i < n; i++) s += g(a + i * k) * (i % 2 ? 4 : 2); return s * k / 3; }
function faixa(f, box, n = 50, q = 0) { const v = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const z = f(box.x[0] + (box.x[1] - box.x[0]) * i / n, box.y[0] + (box.y[1] - box.y[0]) * j / n); if (Number.isFinite(z)) v.push(z); } v.sort((a, b) => a - b); if (!v.length) return [-1, 1]; let lo = v[Math.floor(v.length * q)], hi = v[Math.ceil(v.length * (1 - q)) - 1]; if (hi - lo < 1e-9) { lo -= 1; hi += 1; } return [lo, hi]; }
function criticos(f, R, cx = 0, cy = 0) {
  const ach = [];
  for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
    let x = cx - R + 2 * R * i / 12, y = cy - R + 2 * R * j / 12, ok = false;
    for (let it = 0; it < 60; it++) {
      const [gx, gy] = grad(f, x, y); if (Math.hypot(gx, gy) < 1e-9) { ok = true; break; }
      const [a, b, d] = hess(f, x, y), det = a * d - b * b; if (Math.abs(det) < 1e-12) break;
      const dx = (d * gx - b * gy) / det, dy = (-b * gx + a * gy) / det; x -= dx; y -= dy;
      if (!Number.isFinite(x) || Math.abs(x - cx) > 3 * R || Math.abs(y - cy) > 3 * R) break;
      if (Math.hypot(dx, dy) < 1e-11) { ok = Math.hypot(...grad(f, x, y)) < 1e-5; break; }
    }
    if (ok && Math.abs(x - cx) <= R * 1.001 && Math.abs(y - cy) <= R * 1.001 && !ach.some(p => Math.hypot(p.x - x, p.y - y) < 1e-4)) {
      const sn = v => Math.abs(v - Math.round(v * 1000) / 1000) < 1e-5 ? Math.round(v * 1000) / 1000 : v; x = sn(x); y = sn(y);
      const [a, b, d] = hess(f, x, y), D = a * d - b * b;
      const tipo = Math.abs(D) < 1e-4 ? "?" : D < 0 ? "sela" : a > 0 ? "min" : "max";
      ach.push({ x, y, a, b, d, D, tipo });
    }
  }
  return ach.sort((p, q) => p.x - q.x || p.y - q.y);
}
const NOMETIPO = { min: "mínimo local", max: "máximo local", sela: "sela", "?": "inconclusivo (D = 0)" };
const CORTIPO = { min: GR, max: RD, sela: WH, "?": MU };
const norm2 = v => { const n = Math.hypot(...v) || 1; return [v[0] / n, v[1] / n]; };
function autov(a, b, d) { const m = (a + d) / 2, r = Math.hypot((a - d) / 2, b), l1 = m + r, l2 = m - r; const vec = l => Math.abs(b) > 1e-9 ? norm2([b, l - a]) : (Math.abs(l - a) < Math.abs(l - d) ? [1, 0] : [0, 1]); return [[l1, vec(l1)], [l2, vec(l2)]]; }
function marching(G, x0, y0, dx, dy, c) {
  const segs = [], nx = G.length - 1, ny = G[0].length - 1;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const cs = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], pts = [];
    for (let k = 0; k < 4; k++) {
      const [a, b] = cs[k], [p, q] = cs[(k + 1) % 4], va = G[a][b] - c, vb = G[p][q] - c;
      if (Number.isFinite(va) && Number.isFinite(vb) && (va < 0) !== (vb < 0) && Math.abs(va - vb) < 1e6) { const t = va / (va - vb); pts.push([x0 + (a + t * (p - a)) * dx, y0 + (b + t * (q - b)) * dy]); }
    }
    if (pts.length === 2) segs.push(pts); else if (pts.length === 4) segs.push([pts[0], pts[1]], [pts[2], pts[3]]);
  }
  return segs;
}
function grade(f, box, n) { const G = [], dx = (box.x[1] - box.x[0]) / n, dy = (box.y[1] - box.y[0]) / n; for (let i = 0; i <= n; i++) { const r = []; for (let j = 0; j <= n; j++) r.push(f(box.x[0] + i * dx, box.y[0] + j * dy)); G.push(r); } return { G, dx, dy }; }
const rosa = (dx, dy) => { const n = ["leste", "nordeste", "norte", "noroeste", "oeste", "sudoeste", "sul", "sudeste"]; return n[Math.round(((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360) / 45) % 8]; };

// ---------- desenho 2D genérico
function seta2(c, x1, y1, x2, y2, cor, w = 2.6) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1); if (L < 1.5) return; const hd = Math.min(11, L * .45);
  c.strokeStyle = cor; c.fillStyle = cor; c.lineWidth = w; c.setLineDash([]);
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2 - hd * .7 * Math.cos(a), y2 - hd * .7 * Math.sin(a)); c.stroke();
  c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - hd * Math.cos(a - .42), y2 - hd * Math.sin(a - .42)); c.lineTo(x2 - hd * Math.cos(a + .42), y2 - hd * Math.sin(a + .42)); c.closePath(); c.fill();
}
function bola2(c, x, y, cor, r = 6) { c.fillStyle = cor; c.strokeStyle = "#0e1016"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); }
function txt2(c, x, y, s, cor = WH, al = "center", sz = 12, bold = 700) { c.font = `${bold} ${sz}px "JetBrains Mono",monospace`; c.fillStyle = cor; c.textAlign = al; c.textBaseline = "middle"; c.fillText(s, x, y); }

// ---------- canvas responsivo (nítido em telas retina)
function Tela(parent, aspect = .75, cls = "") {
  const cv = h("canvas", { class: "vz-cv " + cls }); parent.appendChild(cv);
  const T = { cv, w: 0, h: 0, c: cv.getContext("2d"), draw: () => { } };
  T.fit = () => {
    const w = Math.round(cv.clientWidth); if (!w) return; const full = document.fullscreenElement && document.fullscreenElement.contains(cv);
    const hh = Math.round(full ? Math.min(w * aspect, innerHeight * .7) : w * aspect), dpr = Math.min(2, devicePixelRatio || 1);
    if (w === T.w && hh === T.h) return; T.w = w; T.h = hh; cv.style.height = hh + "px"; cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr);
    T.c.setTransform(dpr, 0, 0, dpr, 0, 0); T.c.lineCap = "round"; T.c.lineJoin = "round"; T.draw();
  };
  new ResizeObserver(T.fit).observe(cv);
  T.pos = ev => { const r = cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  T.visivel = () => cv.offsetParent !== null && T.w > 0;
  return T;
}

// ---------- animação com requestAnimationFrame
function Anim(step) {
  const A = { on: false };
  const loop = ts => { if (!A.on) return; if (A.vis && !A.vis()) { A.stop(); return; } const dt = A.last ? Math.min(.05, (ts - A.last) / 1000) : .016; A.last = ts; if (step(dt) === false) { A.stop(); return; } requestAnimationFrame(loop); };
  A.start = () => { if (A.on) return; A.on = true; A.last = 0; requestAnimationFrame(loop); A.onchange && A.onchange(true); };
  A.stop = () => { A.on = false; A.onchange && A.onchange(false); };
  A.toggle = () => A.on ? A.stop() : A.start();
  return A;
}

// ===================================================== Viz3D
function Viz3D(parent, o = {}) {
  const T = Tela(parent, o.aspect ?? .82, "rot");
  const V = { T, az: o.az ?? -.62, el: o.el ?? .52, zoom: 1, iso: !!o.iso, scene: o.scene || (() => { }), dica: o.dica ?? true, chao: o.chao ?? true };
  const A0 = [V.az, V.el];
  let B, cx, cy, cz, s, sz, zlo, zhi;
  V.box = (x, y, z) => { B = { x, y, z }; cx = (x[0] + x[1]) / 2; cy = (y[0] + y[1]) / 2; cz = (z[0] + z[1]) / 2; s = Math.max(x[1] - x[0], y[1] - y[0]) / 2 || 1; sz = V.iso ? s : ((z[1] - z[0]) / 2) / (o.zf ?? .72) || 1; const m = (z[1] - z[0]) * .03; zlo = z[0] - m; zhi = z[1] + m; };
  V.box([-2, 2], [-2, 2], [-1, 1]); V.B = () => B;
  let ca, sa, ce, se, S, L, prims;
  const N = (x, y, z) => [(x - cx) / s, (y - cy) / s, (z - cz) / sz];
  const Pn = (X, Y, Z) => { const u = X * ca - Y * sa, v = X * sa + Y * ca; return [T.w / 2 + S * u, T.h * .54 - S * (Z * ce + v * se), v * ce - Z * se]; };
  V.P = (x, y, z) => Pn(...N(x, y, z));
  const add = p => prims.push(p);
  V.param = (F, ur, vr, op = {}) => {
    const n = op.n ?? 36, m = op.m ?? n, G = [], clip = op.clip ?? true;
    for (let i = 0; i <= n; i++) { const row = []; for (let j = 0; j <= m; j++) { const u = ur[0] + (ur[1] - ur[0]) * i / n, v = vr[0] + (vr[1] - vr[0]) * j / m, p = F(u, v); row.push(p && p.every(Number.isFinite) && (!clip || (p[2] >= zlo && p[2] <= zhi)) ? p : null); } G.push(row); }
    const base = op.color ? (typeof op.color === "string" ? hex2rgb(op.color) : op.color) : null, al = op.alpha ?? 1, mesh = op.mesh ?? true;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const q = [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]]; if (q.some(v => !v)) continue;
      const nn = q.map(p => N(...p)), pp = nn.map(p => Pn(...p));
      const a = [nn[2][0] - nn[0][0], nn[2][1] - nn[0][1], nn[2][2] - nn[0][2]], b = [nn[3][0] - nn[1][0], nn[3][1] - nn[1][1], nn[3][2] - nn[1][2]];
      const nr = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ln = Math.hypot(...nr) || 1;
      const sh = op.flat ? 1 : .34 + .66 * Math.abs((nr[0] * L[0] + nr[1] * L[1] + nr[2] * L[2]) / ln);
      const col = base || cmap(((q[0][2] + q[1][2] + q[2][2] + q[3][2]) / 4 - B.z[0]) / (B.z[1] - B.z[0] || 1));
      add({ k: "poly", pts: pp, d: (pp[0][2] + pp[1][2] + pp[2][2] + pp[3][2]) / 4 + (op.bias || 0), fill: rgb(col.map(v => Math.round(v * sh)), al), stroke: mesh ? `rgba(255,255,255,${al > .6 ? .09 : .05})` : null });
    }
  };
  V.surface = (f, op = {}) => V.param((u, v) => [u, v, f(u, v)], op.x || B.x, op.y || B.y, op);
  V.planoZ = (k, op = {}) => V.param((u, v) => [u, v, k], B.x, B.y, Object.assign({ n: 8, color: [150, 125, 255], alpha: .3, flat: true, mesh: false, clip: false }, op));
  V.seg = (p, q, op = {}) => { if (!p || !q || ![...p, ...q].every(Number.isFinite)) return; const a = V.P(...p), b = V.P(...q); add({ k: "seg", a, b, d: (a[2] + b[2]) / 2 + (op.bias ?? -.04), cor: op.cor || OR, w: op.w || 3, dash: op.dash }); };
  V.curva = (pts, op = {}) => { for (let i = 1; i < pts.length; i++) V.seg(pts[i - 1], pts[i], op); };
  V.seta = (p, q, op = {}) => { const a = V.P(...p), b = V.P(...q); add({ k: "seta", a, b, d: Math.min(a[2], b[2]) + (op.bias ?? -.2), cor: op.cor || RD, w: op.w || 3 }); };
  V.bola = (p, op = {}) => { if (!p.every(Number.isFinite)) return; const a = V.P(...p); add({ k: "dot", a, d: a[2] + (op.bias ?? -.3), cor: op.cor || YE, r: op.r || 6 }); };
  V.texto = (p, t, op = {}) => { const a = V.P(...p); add({ k: "txt", a, d: -99, cor: op.cor || WH, t, sz: op.sz || 12 }); };
  V.draw = () => {
    if (!T.w) return; const c = T.c;
    ca = Math.cos(V.az); sa = Math.sin(V.az); ce = Math.cos(V.el); se = Math.sin(V.el); S = Math.min(T.w, T.h) * .37 * V.zoom;
    const Dv = [sa * ce, ca * ce, -se], R = [ca, -sa, 0]; L = [-Dv[0] + .3 * R[0], -Dv[1] + .3 * R[1], -Dv[2] + .7]; const ll = Math.hypot(...L); L = L.map(v => v / ll);
    const g = c.createLinearGradient(0, 0, 0, T.h); g.addColorStop(0, "#1d2130"); g.addColorStop(1, "#12141b"); c.fillStyle = g; c.fillRect(0, 0, T.w, T.h);
    prims = [];
    if (V.chao) {
      c.lineWidth = 1; c.strokeStyle = "rgba(255,255,255,.07)";
      for (let i = 0; i <= 8; i++) { const x = B.x[0] + (B.x[1] - B.x[0]) * i / 8, y = B.y[0] + (B.y[1] - B.y[0]) * i / 8; let a = V.P(x, B.y[0], B.z[0]), b = V.P(x, B.y[1], B.z[0]); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); a = V.P(B.x[0], y, B.z[0]); b = V.P(B.x[1], y, B.z[0]); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      const o0 = [B.x[0], B.y[0], B.z[0]], ex = V.P(B.x[1] + (B.x[1] - B.x[0]) * .08, B.y[0], B.z[0]), ey = V.P(B.x[0], B.y[1] + (B.y[1] - B.y[0]) * .08, B.z[0]), ez = V.P(B.x[0], B.y[0], B.z[1] + (B.z[1] - B.z[0]) * .1), oo = V.P(...o0);
      [[ex, "x"], [ey, "y"], [ez, "z"]].forEach(([q, t]) => { seta2(c, oo[0], oo[1], q[0], q[1], "rgba(200,205,220,.55)", 1.4); txt2(c, q[0] + (t === "z" ? 0 : 8), q[1] - (t === "z" ? 10 : 4), t, "#c7ccd8", "center", 13); });
      const lx = Math.max(oo[0] - 6, 40); txt2(c, lx, V.P(B.x[0], B.y[0], B.z[1])[1], fmt(B.z[1], 2), MU, "right", 10, 600); txt2(c, lx, oo[1], fmt(B.z[0], 2), MU, "right", 10, 600);
      const zt = V.P(B.x[0], B.y[0], B.z[1]); c.strokeStyle = "rgba(200,205,220,.25)"; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(oo[0], oo[1]); c.lineTo(zt[0], zt[1]); c.stroke(); c.setLineDash([]);
    }
    V.scene(V);
    prims.sort((p, q) => q.d - p.d);
    for (const p of prims) {
      if (p.k === "poly") { c.beginPath(); c.moveTo(p.pts[0][0], p.pts[0][1]); for (let i = 1; i < 4; i++) c.lineTo(p.pts[i][0], p.pts[i][1]); c.closePath(); c.fillStyle = p.fill; c.fill(); if (p.stroke) { c.strokeStyle = p.stroke; c.lineWidth = .6; c.stroke(); } else { c.strokeStyle = p.fill; c.lineWidth = .5; c.stroke(); } }
      else if (p.k === "seg") { c.strokeStyle = p.cor; c.lineWidth = p.w; c.setLineDash(p.dash || []); c.beginPath(); c.moveTo(p.a[0], p.a[1]); c.lineTo(p.b[0], p.b[1]); c.stroke(); c.setLineDash([]); }
      else if (p.k === "seta") seta2(c, p.a[0], p.a[1], p.b[0], p.b[1], p.cor, p.w);
      else if (p.k === "dot") bola2(c, p.a[0], p.a[1], p.cor, p.r);
      else if (p.k === "txt") { c.font = `700 ${p.sz}px "JetBrains Mono",monospace`; const w = c.measureText(p.t).width; c.fillStyle = "rgba(14,16,22,.75)"; c.fillRect(p.a[0] + 8, p.a[1] - 18, w + 10, 18); txt2(c, p.a[0] + 13, p.a[1] - 9, p.t, p.cor, "left", p.sz); }
    }
    if (V.dica) txt2(c, T.w - 8, T.h - 10, T.w < 420 ? "arraste: girar · pinça: zoom" : "arraste: girar · roda/pinça: zoom · 2 cliques: voltar", "rgba(200,205,220,.45)", "right", 10, 600);
  };
  T.draw = V.draw;
  const ptr = new Map(); let pinch = null;
  T.cv.addEventListener("pointerdown", e => { T.cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); });
  T.cv.addEventListener("pointermove", e => {
    if (!ptr.has(e.pointerId)) return; const pv = ptr.get(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1) { V.az -= (e.clientX - pv[0]) * .011; V.el = clamp(V.el + (e.clientY - pv[1]) * .009, .04, 1.5); V.draw(); }
    else if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) V.zoom = clamp(V.zoom * d / pinch, .4, 4); pinch = d; V.draw(); }
  });
  const up = e => { ptr.delete(e.pointerId); pinch = null; };
  T.cv.addEventListener("pointerup", up); T.cv.addEventListener("pointercancel", up);
  T.cv.addEventListener("wheel", e => { e.preventDefault(); V.zoom = clamp(V.zoom * Math.exp(-e.deltaY * .0015), .4, 4); V.draw(); }, { passive: false });
  T.cv.addEventListener("dblclick", () => { [V.az, V.el] = A0; V.zoom = 1; V.draw(); });
  return V;
}

// ===================================================== Map2D: mapa de nível com arrasto
function Map2D(parent, o = {}) {
  const T = Tela(parent, o.aspect ?? 1, o.drag || o.click ? "pick" : "");
  const M = { T, scene: o.scene || (() => { }), box: { x: [-2, 2], y: [-2, 2] }, f: null, levels: [], segs: [], fundo: o.fundo ?? true, niveis: o.niveis ?? true };
  let s = 1, ox = 0, oy = 0, off = null, gg = null;
  const geo = () => { const m = 12, bx = M.box.x, by = M.box.y; s = Math.min((T.w - 2 * m) / (bx[1] - bx[0]), (T.h - 2 * m) / (by[1] - by[0])); ox = T.w / 2 - s * (bx[0] + bx[1]) / 2; oy = T.h / 2 + s * (by[0] + by[1]) / 2; };
  M.px = (x, y) => [ox + s * x, oy - s * y]; M.mundo = (px, py) => [(px - ox) / s, (oy - py) / s]; M.esc = () => s;
  M.set = (f, box, op = {}) => {
    M.f = f; M.box = box; const n = op.n ?? 120; gg = grade(f, box, n);
    const v = gg.G.flat().filter(Number.isFinite).sort((a, b) => a - b);
    M.lo = op.lo ?? (v.length ? v[Math.floor(v.length * .02)] : 0); M.hi = op.hi ?? (v.length ? v[Math.ceil(v.length * .98) - 1] : 1); if (!(M.hi > M.lo)) M.hi = M.lo + 1;
    const nl = op.nl ?? 12; M.levels = op.levels || Array.from({ length: nl }, (_, i) => M.lo + (M.hi - M.lo) * (i + .5) / nl);
    M.segs = M.levels.map(c => marching(gg.G, box.x[0], box.y[0], gg.dx, gg.dy, c));
    off = document.createElement("canvas"); off.width = n + 1; off.height = n + 1; const oc = off.getContext("2d"), img = oc.createImageData(n + 1, n + 1);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const z = gg.G[i][j], k = ((n - j) * (n + 1) + i) * 4; if (!Number.isFinite(z)) { img.data[k + 3] = 0; continue; } const c = cmap((z - M.lo) / (M.hi - M.lo)); img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255; }
    oc.putImageData(img, 0, 0); M.draw();
  };
  M.nivel = c => gg ? marching(gg.G, M.box.x[0], M.box.y[0], gg.dx, gg.dy, c) : [];
  M.linha = (pts, cor, w = 2.4, dash) => { const c = T.c; c.strokeStyle = cor; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); let pen = false; pts.forEach(p => { if (!p || !p.every(Number.isFinite)) { pen = false; return; } const q = M.px(...p); pen ? c.lineTo(...q) : c.moveTo(...q); pen = true; }); c.stroke(); c.setLineDash([]); };
  M.segsDraw = (segs, cor, w) => { const c = T.c; c.strokeStyle = cor; c.lineWidth = w; c.beginPath(); segs.forEach(([a, b]) => { const p = M.px(...a), q = M.px(...b); c.moveTo(...p); c.lineTo(...q); }); c.stroke(); };
  M.setaPx = (x, y, dx, dy, L, cor, w = 3) => { const [a, b] = M.px(x, y), n = Math.hypot(dx, dy) || 1; seta2(T.c, a, b, a + L * dx / n, b - L * dy / n, cor, w); };
  M.bola = (x, y, cor, r = 6) => bola2(T.c, ...M.px(x, y), cor, r);
  M.texto = (x, y, t, cor = WH, al = "center", sz = 12) => txt2(T.c, ...M.px(x, y), t, cor, al, sz);
  M.draw = () => {
    if (!T.w) return; geo(); const c = T.c; c.fillStyle = "#171a23"; c.fillRect(0, 0, T.w, T.h);
    if (off && M.fundo) { c.save(); c.globalAlpha = .38; c.imageSmoothingEnabled = true; const [a, b] = M.px(M.box.x[0], M.box.y[1]), [d, e] = M.px(M.box.x[1], M.box.y[0]); c.drawImage(off, a, b, d - a, e - b); c.restore(); }
    c.strokeStyle = "rgba(220,225,235,.28)"; c.lineWidth = 1;
    if (M.box.y[0] < 0 && M.box.y[1] > 0) { const [a, b] = M.px(M.box.x[0], 0), [d] = M.px(M.box.x[1], 0); c.beginPath(); c.moveTo(a, b); c.lineTo(d, b); c.stroke(); txt2(c, d - 6, b - 9, "x", "#c7ccd8", "right", 12); }
    if (M.box.x[0] < 0 && M.box.x[1] > 0) { const [a, b] = M.px(0, M.box.y[0]), [, e] = M.px(0, M.box.y[1]); c.beginPath(); c.moveTo(a, b); c.lineTo(a, e); c.stroke(); txt2(c, a + 9, e + 8, "y", "#c7ccd8", "left", 12); }
    if (M.niveis) M.segs.forEach((sg, i) => M.segsDraw(sg, rgb(cmap((M.levels[i] - M.lo) / (M.hi - M.lo)), .95), 1.5));
    M.scene(M);
  };
  T.draw = M.draw;
  if (o.drag || o.click) {
    let down = false;
    T.cv.addEventListener("pointerdown", e => { down = true; T.cv.setPointerCapture(e.pointerId); const w = M.mundo(...T.pos(e)); (o.drag || o.click)(...w, "down"); });
    T.cv.addEventListener("pointermove", e => { if (down && o.drag) o.drag(...M.mundo(...T.pos(e)), "move"); });
    T.cv.addEventListener("pointerup", () => down = false); T.cv.addEventListener("pointercancel", () => down = false);
  }
  return M;
}

// ===================================================== Graf: gráfico de linhas escuro
function Graf(parent, aspect = .5) {
  const T = Tela(parent, aspect); const G = { T, series: [], o: {} };
  G.set = (series, o = {}) => { G.series = series; G.o = o; G.draw(); };
  G.draw = () => {
    if (!T.w) return; const c = T.c, W = T.w, H = T.h, m = 44; c.fillStyle = "#171a23"; c.fillRect(0, 0, W, H);
    const xs = [], ys = []; G.series.forEach(s => s.pts.forEach(([x, y]) => { if (Number.isFinite(y)) { xs.push(x); ys.push(y); } }));
    if (!xs.length) return;
    let x0 = G.o.x0 ?? Math.min(...xs), x1 = G.o.x1 ?? Math.max(...xs), y0 = G.o.y0 ?? Math.min(...ys), y1 = G.o.y1 ?? Math.max(...ys);
    if (!(y1 - y0 > 1e-9)) { y0 -= 1; y1 += 1; } const py = (y1 - y0) * .1; if (G.o.y0 === undefined) y0 -= py; if (G.o.y1 === undefined) y1 += py;
    const X = x => m + (x - x0) / (x1 - x0) * (W - m - 12), Y = y => H - 24 - (y - y0) / (y1 - y0) * (H - 24 - 12);
    c.strokeStyle = "rgba(220,225,235,.22)"; c.lineWidth = 1;
    if (y0 < 0 && y1 > 0) { c.beginPath(); c.moveTo(m, Y(0)); c.lineTo(W - 12, Y(0)); c.stroke(); }
    if (x0 < 0 && x1 > 0) { c.beginPath(); c.moveTo(X(0), 12); c.lineTo(X(0), H - 24); c.stroke(); }
    c.strokeStyle = "rgba(220,225,235,.35)"; c.beginPath(); c.moveTo(m, 12); c.lineTo(m, H - 24); c.lineTo(W - 12, H - 24); c.stroke();
    const r3 = v => fmt(+v.toPrecision(3));
    txt2(c, m - 5, Y(y1), r3(y1), MU, "right", 10, 600); txt2(c, m - 5, Y(y0), r3(y0), MU, "right", 10, 600);
    txt2(c, m, H - 11, r3(x0), MU, "left", 10, 600); txt2(c, W - 12, H - 11, r3(x1), MU, "right", 10, 600); if (G.o.xl) txt2(c, (W + m) / 2, H - 11, G.o.xl, MU, "center", 10, 600);
    if (G.o.vx !== undefined) { c.strokeStyle = "rgba(255,255,255,.25)"; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(X(G.o.vx), 12); c.lineTo(X(G.o.vx), H - 24); c.stroke(); c.setLineDash([]); }
    G.series.forEach(s => {
      c.strokeStyle = s.cor || WH; c.lineWidth = s.w || 2.4; c.setLineDash(s.dash || []); c.beginPath(); let pen = false;
      s.pts.forEach(([x, y]) => { if (!Number.isFinite(y) || y > y1 + (y1 - y0) || y < y0 - (y1 - y0)) { pen = false; return; } const a = X(x), b = Y(y); pen ? c.lineTo(a, b) : c.moveTo(a, b); pen = true; }); c.stroke(); c.setLineDash([]);
    });
    (G.o.marcas || []).forEach(([x, y, cor]) => { if (Number.isFinite(y)) bola2(c, X(x), Y(clamp(y, y0, y1)), cor || YE, 5); });
  };
  T.draw = G.draw; return G;
}

// ===================================================== controles
const UI = {
  row: (p, cls = "vz-row") => { const d = h("div", { class: cls }); p.appendChild(d); return d; },
  chips(p, itens, pick, ini = 0) {
    const row = UI.row(p), bs = itens.map((t, i) => { const b = h("button", { class: "vz-chip", type: "button" }, t); b.onclick = () => { set(i); pick(i); }; row.appendChild(b); return b; });
    const set = i => bs.forEach((b, k) => b.classList.toggle("on", k === i)); set(ini); return { set, row, bs };
  },
  slider(p, rot, a, b, st, v, cb, f = x => fmt(x, 2)) {
    const w = h("label", { class: "vz-sl" }), sp = h("span", {}, rot), inp = h("input", { type: "range", min: a, max: b, step: st, value: v }), val = h("span", { class: "vz-val" }, f(+v));
    w.append(sp, inp, val); p.appendChild(w); inp.addEventListener("input", () => { val.textContent = f(+inp.value); cb(+inp.value); });
    return { get: () => +inp.value, set: x => { inp.value = x; val.textContent = f(+inp.value); }, inp };
  },
  btn(p, t, cb, cls = "") { const b = h("button", { class: "vz-btn " + cls, type: "button" }, t); b.onclick = cb; p.appendChild(b); return b; },
  input(p, rot, v, cb, w = 220) { const l = h("label", { class: "vz-in" }, rot), i = h("input", { type: "text", value: v, style: `width:${w}px;max-width:100%` }); l.appendChild(i); p.appendChild(l); i.addEventListener("change", () => cb(i.value)); i.addEventListener("keydown", e => { if (e.key === "Enter") cb(i.value); }); return i; },
  box(p) { const d = h("div", { class: "vz-box" }, '<div class="big"></div><div class="sub"></div>'); p.appendChild(d); return { big: t => d.firstChild.innerHTML = t, sub: t => d.lastChild.innerHTML = t, el: d }; },
  out(p) { const d = h("div", { class: "vz-out" }); p.appendChild(d); return d; },
  grid(p) { const d = h("div", { class: "vz-grid" }); p.appendChild(d); return d; },
  cap(p, t) { const d = h("div", { class: "vz-cap" }, t); p.appendChild(d); return d; },
  cel(p) { const d = h("div"); p.appendChild(d); return d; },
  play(p, A, rot = "Animar") { const b = UI.btn(p, "▶ " + rot, () => A.toggle(), "prim"); A.onchange = on => b.textContent = (on ? "❚❚ Pausar" : "▶ " + rot); return b; }
};
function painel(id) {
  const el = $("#" + id); if (!el) return null;
  const fs = h("button", { class: "vz-btn vz-fs", type: "button", title: "Tela cheia" }, "⛶"); fs.onclick = () => document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen && el.requestFullscreen(); el.appendChild(fs);
  return el;
}
const embaralha = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ===================================================== CAP 1 · bolas
(function () {
  const el = painel("L-bolas"); if (!el) return; const tol = .025;
  const SETS = [
    ["disco aberto x² + y² < 1", (x, y) => x * x + y * y < 1, "aberto e limitado. A fronteira (o círculo) não pertence ao conjunto."],
    ["x > 1 e y ≤ 2", (x, y) => x > 1 && y <= 2, "nem aberto nem fechado: contém a parte y = 2 da fronteira e não contém a parte x = 1."],
    ["anel 1 < x² + y² ≤ 4", (x, y) => { const r = x * x + y * y; return r > 1 && r <= 4; }, "nem aberto nem fechado; limitado."],
    ["quadrante x ≥ 0, y ≥ 0", (x, y) => x >= 0 && y >= 0, "fechado e ilimitado."],
    ["parábola y = x²", (x, y) => Math.abs(y - x * x) < tol * (1 + 2 * Math.abs(x)), "interior vazio: toda bola sai da curva. Fechado."],
    ["disco furado 0 < x² + y² < 1", (x, y) => { const r = x * x + y * y; return r > 4e-4 && r < 1; }, "aberto; a origem é de fronteira e de acumulação sem pertencer."],
    ["xy > 0", (x, y) => x * y > 0, "aberto; a fronteira são os eixos."]
  ];
  let k = 0, P = [.9, .3], r = .35;
  UI.chips(el, SETS.map(s => s[0]), i => { k = i; M.draw(); conta(); });
  UI.slider(UI.row(el), "raio da bola", .02, 1, .01, r, v => { r = v; M.draw(); conta(); });
  const tipo = () => { let d = 0, f = 0; const fn = SETS[k][1]; for (let a = -24; a <= 24; a++) for (let b = -24; b <= 24; b++) { if (a * a + b * b > 576) continue; fn(P[0] + r * a / 24, P[1] + r * b / 24) ? d++ : f++; } return f === 0 ? ["interior", GR] : d === 0 ? ["exterior", CY] : ["fronteira?", RD]; };
  const M = Map2D(el, { aspect: .8, drag: (x, y) => { P = [x, y]; M.draw(); conta(); }, scene: M => {
    const c = M.T.c, fn = SETS[k][1], st = 3; c.fillStyle = "rgba(124,198,254,.55)";
    for (let px = 0; px < M.T.w; px += st) for (let py = 0; py < M.T.h; py += st) { const [x, y] = M.mundo(px + 1, py + 1); if (fn(x, y)) c.fillRect(px, py, st, st); }
    const t = tipo(), [a, b] = M.px(...P); c.fillStyle = t[1] + "33"; c.strokeStyle = t[1]; c.lineWidth = 3; c.beginPath(); c.arc(a, b, r * M.esc(), 0, 7); c.fill(); c.stroke();
    M.bola(...P, fn(...P) ? YE : WH, 6); M.texto(P[0], P[1] + r + .18, t[0].replace("?", ""), t[1], "center", 13);
  } });
  const out = UI.out(el); UI.cap(el, "Arraste o ponto. Azul = o conjunto. A bola fica verde se cabe inteira dentro (interior), azul se fica toda fora (exterior) e vermelha se pega os dois lados (fronteira).");
  function conta() { const t = tipo(), fn = SETS[k][1]; out.innerHTML = `P = (${fmt(P[0], 2)}, ${fmt(P[1], 2)}) <b>${fn(...P) ? "pertence" : "não pertence"}</b> ao conjunto. Com raio ${fmt(r, 2)} a bola diz: <b style="color:${t[1]}">${t[0].replace("?", "")}</b>${t[0] === "fronteira?" ? ". Diminua o raio: se continuar pegando os dois lados, é fronteira de verdade." : "."}<br><span class="c-mu">Classificação do conjunto: ${SETS[k][2]}</span>`; }
  M.fundo = false; M.niveis = false; M.box = { x: [-2.6, 2.6], y: [-2.1, 2.1] }; M.draw(); conta();
})();

// ===================================================== CAP 1 · vetores
(function () {
  const el = painel("L-vetores"); if (!el) return;
  let u = [1, -2, 2], v = [3, 1, -2];
  const PRE = [["Lista 3: P e Q", [1, -2, 2], [3, 1, -2]], ["ortogonais", [2, 0, 0], [0, 1.5, 0]], ["quase paralelos", [2, 1, 0], [2.2, 1.3, .3]], ["no plano xy", [2, 0, 0], [1, 2, 0]]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nr = a => Math.hypot(...a);
  UI.chips(el, PRE.map(p => p[0]), i => { u = [...PRE[i][1]]; v = [...PRE[i][2]]; iu.value = u.join(", "); iv.value = v.join(", "); go(); });
  const r = UI.row(el), parse = s => s.split(/[;\s,]+/).filter(Boolean).map(t => num(t, NaN));
  const iu = UI.input(r, '<span class="c-cy">u =</span>', u.join(", "), s => { const a = parse(s); if (a.length === 3 && a.every(Number.isFinite)) { u = a; go(); } }, 130);
  const iv = UI.input(r, '<span class="c-pk">v =</span>', v.join(", "), s => { const a = parse(s); if (a.length === 3 && a.every(Number.isFinite)) { v = a; go(); } }, 130);
  const G = UI.grid(el), c1 = UI.cel(G), c2 = UI.cel(G);
  const V = Viz3D(c1, { iso: true, aspect: .9, scene: V => {
    const w = cross(u, v), O = [0, 0, 0], pr = dot(u, v) / (dot(u, u) || 1);
    V.param((a, b) => [a * u[0] + b * v[0], a * u[1] + b * v[1], a * u[2] + b * v[2]], [0, 1], [0, 1], { n: 6, color: [255, 210, 63], alpha: .22, flat: true, mesh: false, clip: false });
    V.seg(v, v.map((x, i) => x + u[i]), { cor: "rgba(255,255,255,.3)", w: 1.5, dash: [4, 4] }); V.seg(u, u.map((x, i) => x + v[i]), { cor: "rgba(255,255,255,.3)", w: 1.5, dash: [4, 4] });
    V.seg(v, u.map(x => x * pr), { cor: "rgba(255,255,255,.45)", w: 1.5, dash: [3, 4] });
    V.seta(O, u, { cor: CY }); V.seta(O, v, { cor: PK }); V.seta(O, w, { cor: YE });
    V.texto(u, "u", { cor: CY }); V.texto(v, "v", { cor: PK }); V.texto(w, "u × v", { cor: YE });
  } });
  const out = UI.out(c2);
  function go() {
    const w = cross(u, v), m = Math.max(1, ...u.map(Math.abs), ...v.map(Math.abs), ...w.map(Math.abs)) * 1.05; V.box([-m, m], [-m, m], [-m, m]); V.draw();
    const d = dot(u, v), ang = Math.acos(clamp(d / (nr(u) * nr(v) || 1), -1, 1)), dif = v.map((x, i) => x - u[i]);
    const sq = x => { const s = Math.round(x * x); return Math.abs(x * x - s) < 1e-9 && !Number.isInteger(x) ? `√${s} ≈ ${fmt(x, 3)}` : fmt(x, 3); };
    out.innerHTML = `<b class="c-cy">‖u‖</b> = ${sq(nr(u))} · <b class="c-pk">‖v‖</b> = ${sq(nr(v))}<br>distância ‖v − u‖ = ${sq(nr(dif))}<br><b>u · v</b> = ${fmt(d)} ${Math.abs(d) < 1e-9 ? '<span class="vz-ok">(ortogonais!)</span>' : ""}<br>ângulo θ = ${fmt(ang * 180 / Math.PI, 1)}° (cos θ = u · v / ‖u‖‖v‖)<br><b class="c-ye">u × v</b> = (${w.map(x => fmt(x)).join(", ")})<br>‖u × v‖ = ${sq(nr(w))} = <b>área amarela</b> do paralelogramo<br><span class="c-mu">u × v é perpendicular aos dois. A linha tracejada do meio é a projeção de v sobre u. Gire o desenho para conferir os ângulos retos.</span>`;
  }
  go();
})();

// ===================================================== CAP 2 · curvas no espaço
(function () {
  const el = painel("L-curvas"); if (!el) return;
  const PRE = [
    ["hélice", "cos(t)", "sen(t)", "t/4", 0, 4 * Math.PI],
    ["nó de trevo", "sen(t) + 2sen(2t)", "cos(t) - 2cos(2t)", "-sen(3t)", 0, 2 * Math.PI],
    ["(t, t², t³)", "t", "t^2", "t^3", -1.3, 1.3],
    ["Viviani (na esfera)", "1 + cos(t)", "sen(t)", "2sen(t/2)", 0, 4 * Math.PI],
    ["espiral cônica", "t*cos(4t)", "t*sen(4t)", "t", 0, 2.5],
    ["elipse (plana)", "2cos(t)", "sen(t)", "0", 0, 2 * Math.PI],
    ["(t², t⁴): vai e volta", "t^2", "t^4", "0", -1.2, 1.2],
    ["cicloide", "t - sen(t)", "1 - cos(t)", "0", 0, 4 * Math.PI]
  ];
  let C = null, t = 0, rastro = true, vel = 1, C0 = [0, 1];
  UI.chips(el, PRE.map(p => p[0]), i => carrega(PRE[i]));
  const r1 = UI.row(el), ix = UI.input(r1, "x(t) =", "", () => le(), 150), iy = UI.input(r1, "y(t) =", "", () => le(), 150), iz = UI.input(r1, "z(t) =", "", () => le(), 120);
  const r2 = UI.row(el), A = Anim(dt => { t += dt * (C.b - C.a) / 9 * vel; if (t > C.b) t = C.a; sl.set((t - C.a) / (C.b - C.a)); draw(); }); A.vis = () => V.T.visivel();
  UI.play(r2, A, "Mover partícula");
  UI.btn(r2, "rastro: sim", function () { rastro = !rastro; this.textContent = "rastro: " + (rastro ? "sim" : "não"); draw(); });
  const velb = ["0,5×", "1×", "2×"].map((s, i) => UI.btn(r2, s, () => { vel = [.5, 1, 2][i]; velb.forEach((b, k) => b.classList.toggle("on", k === i)); })); velb[1].classList.add("on");
  const sl = UI.slider(el, "t", 0, 1, .001, 0, p => { t = C.a + p * (C.b - C.a); draw(); }, p => C ? fmt(C.a + p * (C.b - C.a), 2) : "");
  const V = Viz3D(el, { iso: true, aspect: .72, scene: V => {
    if (!C) return;
    if (rastro) { V.curva(C.todos, { cor: "rgba(255,255,255,.16)", w: 2, bias: 0 }); V.curva(C.todos.filter((_, i) => C.a + (C.b - C.a) * i / 400 <= t), { cor: OR, w: 3.4, bias: 0 }); }
    else V.curva(C.todos, { cor: OR, w: 3, bias: 0 });
    const p = C.r(t), d = C.d(t), a = C.dd(t);
    V.seta(p, p.map((x, i) => x + d[i] * C.ks), { cor: RD, w: 3.2 }); V.seta(p, p.map((x, i) => x + a[i] * C.ka), { cor: CY, w: 2.8 });
    V.bola(p, { cor: YE, r: 7 });
  } });
  const out = UI.out(el); UI.cap(el, '<span class="c-rd">vermelho</span>: velocidade r′(t) (tangente, aponta para onde a partícula vai) · <span class="c-cy">azul</span>: aceleração r″(t) (aponta para onde a curva dobra).');
  function carrega(p) { ix.value = p[1]; iy.value = p[2]; iz.value = p[3]; C0 = [p[4], p[5]]; le(); }
  function le() {
    let X, Y, Z; try { X = Expr.t(ix.value); Y = Expr.t(iy.value); Z = Expr.t(iz.value || "0"); } catch (e) { out.innerHTML = `<span class="vz-no">Erro: ${e.message}</span>`; return; }
    const r = s => [X(s), Y(s), Z(s)], d = s => [d1(X, s), d1(Y, s), d1(Z, s)], dd = s => [d2(X, s), d2(Y, s), d2(Z, s)];
    const [a, b] = C0, todos = []; for (let i = 0; i <= 400; i++) todos.push(r(a + (b - a) * i / 400));
    const ext = k => [Math.min(...todos.map(p => p[k])), Math.max(...todos.map(p => p[k]))], ex = ext(0), ey = ext(1), ez = ext(2);
    const m = Math.max(ex[1] - ex[0], ey[1] - ey[0], ez[1] - ez[0], .5) / 2 * 1.02, c = [ex, ey, ez].map(e => (e[0] + e[1]) / 2);
    let vm = 0, am = 0; for (let i = 0; i <= 60; i++) { const s = a + (b - a) * i / 60; vm = Math.max(vm, Math.hypot(...d(s))); am = Math.max(am, Math.hypot(...dd(s))); }
    C = { r, d, dd, a, b, todos, ks: vm ? .55 * m / vm : 1, ka: am ? .45 * m / am : 1 };
    V.box([c[0] - m, c[0] + m], [c[1] - m, c[1] + m], [c[2] - m, c[2] + m]); V.el = ez[1] - ez[0] < 1e-9 ? 1.25 : .52;
    t = a + (b - a) * .3; sl.set(.3); draw();
  }
  function draw() {
    if (!C) return; V.draw(); const p = C.r(t), d = C.d(t), a = C.dd(t), sp = Math.hypot(...d), L = simpson(s => Math.hypot(...C.d(s)), C.a, t, 200);
    out.innerHTML = `t = <b>${fmt(t, 2)}</b> · posição r(t) = (${p.map(x => fmt(x, 2)).join(", ")})<br><b class="c-rd">r′(t)</b> = (${d.map(x => fmt(x, 2)).join(", ")}) · rapidez ‖r′‖ = <b>${fmt(sp, 2)}</b>${sp < 1e-3 ? ' <span class="vz-no">(parada! ponto não regular: a partícula para e volta)</span>' : ""}<br><b class="c-cy">r″(t)</b> = (${a.map(x => fmt(x, 2)).join(", ")}) · comprimento já percorrido L = ∫‖r′‖ dt ≈ <b>${fmt(L, 3)}</b>`;
  }
  carrega(PRE[0]);
})();

// ===================================================== CAP 2 · projétil
(function () {
  const el = painel("L-projetil"); if (!el) return; const g = 10;
  let v0 = 20, th = 30, tt = 0;
  const r = UI.row(el); UI.slider(r, "v₀", 5, 40, 1, v0, v => { v0 = v; tt = 0; draw(); }, v => v + " m/s"); UI.slider(r, "θ", 5, 85, 1, th, v => { th = v; tt = 0; draw(); }, v => v + "°");
  const r2 = UI.row(el), A = Anim(dt => { tt += dt * 1.2; const T = 2 * v0 * Math.sin(th * Math.PI / 180) / g; if (tt >= T) { tt = T; draw(); return false; } draw(); }); A.vis = () => Tl.visivel();
  UI.play(r2, A, "Lançar"); UI.btn(r2, "↺ recomeçar", () => { A.stop(); tt = 0; draw(); });
  const Tl = Tela(el, .5); Tl.draw = () => draw();
  const out = UI.out(el);
  function draw() {
    if (!Tl.w) return; const c = Tl.c, W = Tl.w, H = Tl.h, a = th * Math.PI / 180, T = 2 * v0 * Math.sin(a) / g, R = v0 * v0 * Math.sin(2 * a) / g, Hm = (v0 * Math.sin(a)) ** 2 / (2 * g);
    const XM = 1.12 * v0 * v0 / g, YM = Math.max(.55 * XM, Hm * 1.15), sc = Math.min((W - 50) / XM, (H - 40) / YM), sx = sc, P = (x, y) => [30 + x * sc, H - 24 - y * sc];
    c.fillStyle = "#171a23"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.1)"; c.lineWidth = 1;
    const passo = XM > 100 ? 20 : XM > 40 ? 10 : 5; for (let x = 0; x <= XM; x += passo) { const [a1, b1] = P(x, 0); c.beginPath(); c.moveTo(a1, b1); c.lineTo(a1, 10); c.stroke(); txt2(c, a1, b1 + 12, x + "", MU, "center", 9, 600); }
    c.strokeStyle = "rgba(255,255,255,.4)"; c.beginPath(); c.moveTo(...P(0, 0)); c.lineTo(...P(XM, 0)); c.stroke();
    const traj = (ang, cor, w, dash, tmax) => { const Tt = 2 * v0 * Math.sin(ang) / g; c.strokeStyle = cor; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); for (let i = 0; i <= 120; i++) { const s = Math.min(Tt, tmax ?? Tt) * i / 120, q = P(v0 * Math.cos(ang) * s, v0 * Math.sin(ang) * s - g * s * s / 2); i ? c.lineTo(...q) : c.moveTo(...q); } c.stroke(); c.setLineDash([]); };
    traj(Math.PI / 4, "rgba(255,255,255,.25)", 1.5, [6, 5]); traj(a, "rgba(255,138,76,.35)", 2, [3, 5]); traj(a, OR, 3.2, null, tt);
    const top = P(R / 2, Hm); c.strokeStyle = "rgba(65,209,255,.5)"; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(top[0], P(0, 0)[1]); c.stroke(); c.setLineDash([]); txt2(c, top[0], top[1] - 12, `H = ${fmt(Hm, 1)} m`, CY, "center", 11);
    const fim = P(R, 0); txt2(c, fim[0], fim[1] - 12, `R = ${fmt(R, 1)} m`, YE, "center", 11);
    const x = v0 * Math.cos(a) * tt, y = v0 * Math.sin(a) * tt - g * tt * tt / 2, vx = v0 * Math.cos(a), vy = v0 * Math.sin(a) - g * tt, p = P(x, y), k = 2.2 * sx / 2.6;
    seta2(c, p[0], p[1], p[0] + vx * k, p[1], "rgba(65,209,255,.8)", 2); seta2(c, p[0], p[1], p[0], p[1] - vy * k, "rgba(255,111,174,.8)", 2); seta2(c, p[0], p[1], p[0] + vx * k, p[1] - vy * k, RD, 3);
    bola2(c, p[0], p[1], YE, 7);
    out.innerHTML = `t = <b>${fmt(tt, 2)} s</b> · posição (${fmt(x, 1)}, ${fmt(y, 1)}) m · <b class="c-rd">velocidade</b> (<span class="c-cy">${fmt(vx, 1)}</span>, <span class="c-pk">${fmt(vy, 1)}</span>) m/s: a parte horizontal nunca muda, a vertical cai 10 m/s a cada segundo.<br>Tempo de voo <b>${fmt(T, 2)} s</b> · altura máxima <b class="c-cy">${fmt(Hm, 2)} m</b> (quando a velocidade vertical zera) · alcance <b class="c-ye">${fmt(R, 2)} m</b>. Tracejado branco: lançamento a 45° (alcance máximo ${fmt(v0 * v0 / g, 1)} m).`;
  }
  draw();
})();

// ===================================================== CAP 2 · círculo × hipérbole
(function () {
  const el = painel("L-hiper"); if (!el) return; let t = 1;
  const r = UI.row(el), A = Anim(dt => { t += dt * .8; if (t > 2) t = -2; sl.set(t); draw(); }); A.vis = () => Tl.visivel(); UI.play(r, A, "Animar t");
  const sl = UI.slider(el, "t", -2, 2, .01, t, v => { t = v; draw(); });
  const Tl = Tela(el, .5); Tl.draw = () => draw(); const out = UI.out(el);
  function lado(c, x0, W, H, tit, F, curva, nomes) {
    const sc = Math.min(W / 5, H / 4.6), P = (x, y) => [x0 + W * .28 + x * sc, H / 2 - y * sc];
    c.strokeStyle = "rgba(255,255,255,.25)"; c.lineWidth = 1; c.beginPath(); c.moveTo(...P(-1.4, 0)); c.lineTo(...P(3.8, 0)); c.moveTo(...P(0, -2.2)); c.lineTo(...P(0, 2.2)); c.stroke();
    c.fillStyle = "rgba(124,198,254,.35)"; c.beginPath(); c.moveTo(...P(0, 0)); for (let i = 0; i <= 60; i++) c.lineTo(...P(...F(t * i / 60))); c.closePath(); c.fill();
    c.strokeStyle = WH; c.lineWidth = 2.6; c.beginPath(); curva.forEach((q, i) => i ? c.lineTo(...P(...q)) : c.moveTo(...P(...q))); c.stroke();
    const [x, y] = F(t), p = P(x, y), bx = P(x, 0), o = P(0, 0);
    c.strokeStyle = CY; c.lineWidth = 4; c.beginPath(); c.moveTo(...o); c.lineTo(...bx); c.stroke();
    c.strokeStyle = PK; c.beginPath(); c.moveTo(...bx); c.lineTo(...p); c.stroke();
    bola2(c, p[0], p[1], YE, 6); txt2(c, x0 + W / 2, 16, tit, WH, "center", 13);
    txt2(c, (o[0] + bx[0]) / 2, o[1] + 14, nomes[0], CY, "center", 11); txt2(c, bx[0] + 6, (bx[1] + p[1]) / 2, nomes[1], PK, "left", 11);
  }
  function draw() {
    if (!Tl.w) return; const c = Tl.c, W = Tl.w, H = Tl.h; c.fillStyle = "#171a23"; c.fillRect(0, 0, W, H);
    const circ = Array.from({ length: 101 }, (_, i) => [Math.cos(2 * Math.PI * i / 100), Math.sin(2 * Math.PI * i / 100)]), hip = Array.from({ length: 101 }, (_, i) => { const u = -2.1 + 4.2 * i / 100; return [Math.cosh(u), Math.sinh(u)]; });
    lado(c, 0, W / 2, H, "círculo x² + y² = 1", s => [Math.cos(s), Math.sin(s)], circ, ["cos t", "sen t"]);
    lado(c, W / 2, W / 2, H, "hipérbole x² − y² = 1", s => [Math.cosh(s), Math.sinh(s)], hip, ["cosh t", "sinh t"]);
    c.strokeStyle = "rgba(255,255,255,.12)"; c.beginPath(); c.moveTo(W / 2, 10); c.lineTo(W / 2, H - 10); c.stroke();
    out.innerHTML = `t = <b>${fmt(t, 2)}</b> · nos dois desenhos a <b>área azul vale t/2</b> = ${fmt(t / 2, 3)}.<br>Círculo: <span class="c-cy">cos t = ${fmt(Math.cos(t), 3)}</span>, <span class="c-pk">sen t = ${fmt(Math.sin(t), 3)}</span>, cos² + sen² = 1.<br>Hipérbole: <span class="c-cy">cosh t = ${fmt(Math.cosh(t), 3)}</span>, <span class="c-pk">sinh t = ${fmt(Math.sinh(t), 3)}</span>, cosh² − sinh² = ${fmt(Math.cosh(t) ** 2 - Math.sinh(t) ** 2, 3)}. Repare que cosh t ≥ 1 sempre, e que o ponto da hipérbole foge para o infinito enquanto o do círculo dá voltas.`;
  }
  draw();
})();

// ===================================================== superfícies de exemplo
const SUP = [
  { n: "Paraboloide", f: "x^2 + y^2", R: 2, tex: "x² + y²", niv: k => k > 1e-9 ? `círculo de raio √${fmt(k, 2)} ≈ ${fmt(Math.sqrt(k), 2)}` : Math.abs(k) <= 1e-9 ? "só a origem: o fundo da tigela" : "vazio: o gráfico nunca desce tanto" },
  { n: "Paraboloide elíptico", f: "x^2 + 4y^2", R: 2, tex: "x² + 4y²", niv: k => k > 1e-9 ? `elipse de semieixos ${fmt(Math.sqrt(k), 2)} (em x) e ${fmt(Math.sqrt(k) / 2, 2)} (em y)` : Math.abs(k) <= 1e-9 ? "só a origem" : "vazio" },
  { n: "Sela", f: "x^2 - y^2", R: 2, tex: "x² − y²", niv: k => Math.abs(k) < .03 ? "duas retas: y = x e y = −x (ponto de sela na origem)" : k > 0 ? "hipérbole que abre para os lados (corta o eixo x)" : "hipérbole que abre para cima e para baixo (corta o eixo y)" },
  { n: "Cone", f: "sqrt(x^2 + y^2)", R: 2, tex: "√(x² + y²)", niv: k => k > 1e-9 ? `círculo de raio ${fmt(k, 2)}: os níveis ficam igualmente espaçados` : "só a ponta" },
  { n: "Plano", f: "1 - x/2 - y/2", R: 2, tex: "1 − x/2 − y/2", niv: k => `reta x + y = ${fmt(2 - 2 * k, 2)}: retas paralelas, igualmente espaçadas` },
  { n: "Ondas", f: "sen(x)*cos(y)", R: 3.2, tex: "sen x · cos y", niv: k => Math.abs(k) > .97 ? "pontinhos nos picos e vales" : "curvas fechadas em volta de cada pico e vale" },
  { n: "Duas montanhas", f: "e^(-(x-1)^2 - y^2) + 0.8e^(-1.5((x+1)^2 + (y-0.6)^2))", R: 2.6, tex: "duas gaussianas", niv: k => k > .82 ? "só o pico mais alto aparece" : k > .55 ? "uma ilha em volta de cada pico" : "as ilhas se juntam numa curva só" },
  { n: "Sela de macaco", f: "x^3 - 3x*y^2", R: 1.6, tex: "x³ − 3xy²", niv: k => Math.abs(k) < .05 ? "três retas pela origem: três vales e três morros" : "três ramos, um em cada vale ou morro" }
];
SUP.forEach(s => s.fn = Expr.xy(s.f));
function minimoGrade(f, R) { let m = Infinity; for (let i = 0; i <= 60; i++) for (let j = 0; j <= 60; j++) { const v = f(-R + 2 * R * i / 60, -R + 2 * R * j / 60); if (Number.isFinite(v)) m = Math.min(m, v); } return m; }

// ===================================================== CAP 3 · fatiando o gráfico
(function () {
  const el = painel("L-fatias"); if (!el) return;
  let S = SUP[2], f = S.fn, k = 0, z0 = -1, z1 = 1, pilha = false, tex = S.tex, niv = S.niv, fase = 0, R = 2;
  const ch = UI.chips(el, SUP.map(s => s.n), i => { S = SUP[i]; f = S.fn; tex = S.tex; niv = S.niv; R = S.R; inp.value = S.f; prep(); }, 2);
  const r = UI.row(el), inp = UI.input(r, "f(x, y) =", S.f, s => { try { f = Expr.xy(s); tex = s; niv = () => `curva f(x, y) = ${fmt(k, 2)}`; R = 2; ch.set(-1); prep(); } catch (e) { box.sub(`<span class="vz-no">Erro: ${e.message}</span>`); } }, 260);
  const r2 = UI.row(el), sl = UI.slider(r2, "altura k", 0, 1, .001, .5, p => { k = z0 + p * (z1 - z0); draw(); }, p => fmt(z0 + p * (z1 - z0), 2));
  const A = Anim(dt => { fase += dt * .7; const p = .5 - .5 * Math.cos(fase); sl.set(p); k = z0 + p * (z1 - z0); draw(); }); A.vis = () => V.T.visivel(); UI.play(r2, A, "Animar");
  UI.btn(r2, "empilhar níveis", function () { pilha = !pilha; this.classList.toggle("on", pilha); draw(); });
  const box = UI.box(el);
  const G = UI.grid(el), c1 = UI.cel(G), c2 = UI.cel(G);
  const V = Viz3D(c1, { aspect: .85, scene: V => {
    V.surface(f, { n: 42, alpha: pilha ? .14 : .97, mesh: !pilha });
    if (pilha) M.levels.forEach((c, i) => M.segs[i].forEach(([a, b]) => V.seg([...a, c], [...b, c], { cor: rgb(cmap((c - M.lo) / (M.hi - M.lo))), w: 2.2, bias: -.02 })));
    else { V.planoZ(k); M.nivel(k).forEach(([a, b]) => { V.seg([...a, k], [...b, k], { cor: OR, w: 3.4, bias: -.05 }); V.seg([...a, z0], [...b, z0], { cor: "rgba(255,138,76,.45)", w: 1.6, bias: .5 }); }); V.texto([V.B().x[0], V.B().y[0], k], "z = " + fmt(k, 2), { cor: "#c9b8ff" }); }
  } });
  UI.cap(c1, "Superfície z = f(x, y) cortada pelo plano z = k (arraste para girar). Laranja: onde o plano corta o gráfico, e a sombra dessa curva no chão.");
  const M = Map2D(c2, { aspect: 1, scene: M => { if (!pilha) M.segsDraw(M.nivel(k), OR, 3.4); } });
  UI.cap(c2, "Mapa de nível (vista de cima). Cada cor é uma altura; a curva laranja é o nível k atual.");
  function prep() { const bx = { x: [-R, R], y: [-R, R] }; [z0, z1] = faixa(f, bx); z0 = Math.min(z0, minimoGrade(f, R)); V.box(bx.x, bx.y, [z0, z1]); M.set(f, bx, { nl: 14 }); k = z0 + sl.get() * (z1 - z0); sl.set(sl.get()); draw(); }
  function draw() { V.draw(); M.draw(); box.big(pilha ? `${tex} = k, para vários k` : `${tex} = ${fmt(k, 2)}`); box.sub(pilha ? "Cada curva colorida flutua na sua própria altura: juntas, elas “montam” a superfície. É assim que um mapa topográfico guarda o relevo." : niv(k)); }
  prep();
})();

// ===================================================== CAP 3 · cortes verticais
(function () {
  const el = painel("L-cortes"); if (!el) return;
  let S = SUP[2], f = S.fn, eixo = "y", a = .5;
  UI.chips(el, SUP.map(s => s.n), i => { S = SUP[i]; f = S.fn; prep(); }, 2);
  const r = UI.row(el); UI.chips(r, ["corte y = b (anda em x)", "corte x = a (anda em y)"], i => { eixo = i ? "x" : "y"; draw(); }).row.style.margin = 0;
  const sl = UI.slider(el, "posição do corte", -1, 1, .01, .25, p => { a = p * S.R; draw(); }, p => fmt(p * S.R, 2));
  const G = UI.grid(el), c1 = UI.cel(G), c2 = UI.cel(G);
  const V = Viz3D(c1, { aspect: .85, scene: V => {
    const B = V.B(); V.surface(f, { n: 40, alpha: .9 });
    V.param(eixo === "y" ? (u, w) => [u, a, w] : (u, w) => [a, u, w], eixo === "y" ? B.x : B.y, B.z, { n: 8, m: 4, color: [255, 210, 63], alpha: .22, flat: true, mesh: false, clip: false });
    const pts = []; for (let i = 0; i <= 120; i++) { const u = B.x[0] + (B.x[1] - B.x[0]) * i / 120, p = eixo === "y" ? [u, a, f(u, a)] : [a, u, f(a, u)]; pts.push(p[2] >= B.z[0] && p[2] <= B.z[1] ? p : null); }
    for (let i = 1; i < pts.length; i++) if (pts[i] && pts[i - 1]) V.seg(pts[i - 1], pts[i], { cor: OR, w: 3.6, bias: -.06 });
  } });
  const Gr = Graf(c2, .75), out = UI.out(c2);
  function prep() { const R = S.R; V.box([-R, R], [-R, R], faixa(f, { x: [-R, R], y: [-R, R] })); a = sl.get() * R; draw(); }
  function draw() {
    V.draw(); const R = S.R, pts = []; for (let i = 0; i <= 160; i++) { const u = -R + 2 * R * i / 160; pts.push([u, eixo === "y" ? f(u, a) : f(a, u)]); }
    const z = V.B().z; Gr.set([{ pts, cor: OR, w: 3 }], { xl: eixo === "y" ? "x" : "y", y0: z[0], y1: z[1] });
    out.innerHTML = `Corte <b>${eixo} = ${fmt(a, 2)}</b>: a curva laranja é z = ${eixo === "y" ? `f(x, ${fmt(a, 2)})` : `f(${fmt(a, 2)}, y)`}, uma função de uma variável só, desenhada ao lado.${S.n === "Sela" ? `<br>Na <b>sela</b>, cortes y = b dão parábolas <b>para cima</b> e cortes x = a dão parábolas <b>para baixo</b>: por isso a origem não é nem máximo nem mínimo.` : ""}`;
  }
  prep();
})();

// ===================================================== CAP 3 · superfícies de nível de f(x, y, z)
(function () {
  const el = painel("L-nivel3d"); if (!el) return;
  const FS = [
    { n: "esfera: x² + y² + z²", c: [-.5, 4, 1.5], desc: c => c > 0 ? `esfera de raio √c = ${fmt(Math.sqrt(c), 2)}` : Math.abs(c) < 1e-9 ? "só a origem" : "vazio: uma soma de quadrados nunca é negativa",
      surf: (V, c) => { if (c <= 0) return; const r = Math.sqrt(c); V.param((u, v) => [r * Math.cos(u) * Math.sin(v), r * Math.sin(u) * Math.sin(v), r * Math.cos(v)], [0, 2 * Math.PI], [0, Math.PI], { n: 36, m: 20 }); } },
    { n: "elipsoide: x² + y²/4 + z²/9", c: [0, .5, .25], desc: c => c > 0 ? `elipsoide com semieixos ${fmt(Math.sqrt(c), 2)}, ${fmt(2 * Math.sqrt(c), 2)} e ${fmt(3 * Math.sqrt(c), 2)}` : "a origem",
      surf: (V, c) => { if (c <= 0) return; const r = Math.sqrt(c); V.param((u, v) => [r * Math.cos(u) * Math.sin(v), 2 * r * Math.sin(u) * Math.sin(v), 3 * r * Math.cos(v)], [0, 2 * Math.PI], [0, Math.PI], { n: 36, m: 20 }); } },
    { n: "hiperboloides: x² + y² − z²", c: [-1.5, 1.5, 1], desc: c => c > .02 ? "hiperboloide de UMA folha (um tubo com cintura)" : c < -.02 ? "hiperboloide de DUAS folhas (duas taças separadas)" : "cone duplo: a transição entre os dois",
      surf: (V, c) => { const Z = 2; if (c >= -.02) V.param((th, z) => { const r = Math.sqrt(Math.max(0, c + z * z)); return [r * Math.cos(th), r * Math.sin(th), z]; }, [0, 2 * Math.PI], [-Z, Z], { n: 36, m: 24 }); else { const zz = Math.sqrt(-c); [1, -1].forEach(sg => V.param((th, z) => { const r = Math.sqrt(Math.max(0, z * z + c)); return [r * Math.cos(th), r * Math.sin(th), sg * z]; }, [0, 2 * Math.PI], [zz, Z], { n: 36, m: 14 })); } } },
    { n: "paraboloides: z − x² − y²", c: [-1.5, 1.5, 0], desc: c => `paraboloide z = x² + y² ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c), 2)}: mudar c só sobe ou desce a tigela`,
      surf: (V, c) => V.param((r, th) => [r * Math.cos(th), r * Math.sin(th), c + r * r], [0, 1.9], [0, 2 * Math.PI], { n: 16, m: 36 }) }
  ];
  let F = FS[0], c = F.c[2], fase = 0;
  UI.chips(el, FS.map(x => x.n), i => { F = FS[i]; c = F.c[2]; sl.set((c - F.c[0]) / (F.c[1] - F.c[0])); draw(); });
  const r = UI.row(el), sl = UI.slider(r, "nível c", 0, 1, .005, (c - F.c[0]) / (F.c[1] - F.c[0]), p => { c = F.c[0] + p * (F.c[1] - F.c[0]); draw(); }, p => fmt(F.c[0] + p * (F.c[1] - F.c[0]), 2));
  const A = Anim(dt => { fase += dt * .6; const p = .5 - .5 * Math.cos(fase); sl.set(p); c = F.c[0] + p * (F.c[1] - F.c[0]); draw(); }); A.vis = () => V.T.visivel(); UI.play(r, A, "Animar c");
  const box = UI.box(el);
  const V = Viz3D(el, { iso: true, aspect: .7, scene: V => F.surf(V, c) }); V.box([-2.2, 2.2], [-2.2, 2.2], [-2.2, 2.2]);
  UI.cap(el, "Para f de três variáveis, cada nível f(x, y, z) = c é uma superfície em R³ (não é gráfico: o gráfico precisaria de 4 dimensões). Cor = altura z.");
  function draw() { V.draw(); box.big(`${F.n.split(": ")[1]} = ${fmt(c, 2)}`); box.sub(F.desc(c)); }
  draw();
})();

// ===================================================== CAP 3 · desafio: qual mapa?
(function () {
  const el = painel("L-qualmapa"); if (!el) return;
  let alvo = 0, opts = [], ac = 0, tot = 0, resp = false;
  const box = UI.box(el); box.big("Qual mapa de nível é deste gráfico?"); box.sub("Gire o gráfico, imagine os cortes horizontais e clique no mapa certo.");
  const V = Viz3D(el, { aspect: .6, scene: V => V.surface(SUP[alvo].fn, { n: 38 }) });
  const G = UI.grid(el), minis = [0, 1, 2].map(i => { const d = h("div", { class: "vz-mini" }); G.appendChild(d); const M = Map2D(d, { aspect: 1 }); d.onclick = () => escolhe(i); return { d, M }; });
  const r = UI.row(el), out = UI.out(el); UI.btn(r, "Outro gráfico →", nova, "prim");
  function nova() {
    resp = false; const ids = embaralha([...SUP.keys()]); alvo = ids[0]; opts = embaralha([ids[0], ids[1], ids[2]]);
    const S = SUP[alvo], R = S.R; V.box([-R, R], [-R, R], faixa(S.fn, { x: [-R, R], y: [-R, R] })); V.az = -.9 + Math.random() * .8; V.draw();
    minis.forEach((m, i) => { m.d.className = "vz-mini"; const s = SUP[opts[i]]; m.M.set(s.fn, { x: [-s.R, s.R], y: [-s.R, s.R] }, { nl: 12, n: 80 }); });
    out.innerHTML = tot ? `Placar: ${ac} de ${tot}` : "";
  }
  function escolhe(i) {
    if (resp) return; resp = true; tot++; const ok = opts[i] === alvo; if (ok) ac++;
    minis.forEach((m, k) => { if (opts[k] === alvo) m.d.classList.add("ok"); else if (k === i) m.d.classList.add("no"); });
    out.innerHTML = `${ok ? '<span class="vz-ok">Isso!</span>' : '<span class="vz-no">Não foi esse.</span>'} O gráfico é <b>${SUP[alvo].n}</b> (${SUP[alvo].tex}); o mapa certo está com borda verde. Placar: ${ac} de ${tot}.`;
  }
  nova();
})();

// ===================================================== CAP 4 · limites
(function () {
  const el = painel("L-lim"); if (!el) return;
  const FS = [["xy/(x² + y²)", "x*y/(x^2 + y^2)"], ["2xy²/(x² + y⁴)", "2x*y^2/(x^2 + y^4)"], ["(x² − y²)/(x² + y²)", "(x^2 - y^2)/(x^2 + y^2)"], ["x²y/(x² + y²) (tem limite)", "x^2*y/(x^2 + y^2)"], ["sen(x² + y²)/(x² + y²) (tem limite)", "sen(x^2 + y^2)/(x^2 + y^2)"], ["xy/√(x² + y²) (tem limite)", "x*y/sqrt(x^2 + y^2)"]];
  const CAM = [["y = 0", s => [s, 0]], ["x = 0", s => [0, s]], ["y = x", s => [s / Math.SQRT2, s / Math.SQRT2]], ["y = −x", s => [s / Math.SQRT2, -s / Math.SQRT2]], ["y = 2x", s => [s / Math.sqrt(5), 2 * s / Math.sqrt(5)]], ["x = y²", s => [s * s, s]], ["y = x²", s => [s, s * s]]];
  let f = Expr.xy(FS[0][1]), nome = FS[0][0], cA = 0, cB = 2, R = 1.5, prog = 0;
  UI.chips(el, FS.map(x => x[0]), i => { f = Expr.xy(FS[i][1]); nome = FS[i][0]; prog = 0; prep(); });
  const ra = UI.row(el); ra.appendChild(h("span", { class: "c-ye" }, "<b>caminho A:</b>")); const chA = UI.chips(ra, CAM.map(c => c[0]), i => { cA = i; prog = 0; draw(); }, 0); chA.row.style.margin = 0;
  const rb = UI.row(el); rb.appendChild(h("span", { class: "c-pk" }, "<b>caminho B:</b>")); const chB = UI.chips(rb, CAM.map(c => c[0]), i => { cB = i; prog = 0; draw(); }, 2); chB.row.style.margin = 0;
  const r = UI.row(el), A = Anim(dt => { prog = Math.min(1, prog + dt * .3); draw(); if (prog >= 1) return false; }); A.vis = () => V.T.visivel();
  UI.play(r, A, "Andar até a origem"); UI.btn(r, "↺", () => { A.stop(); prog = 0; draw(); });
  UI.slider(r, "zoom (raio)", -2, .2, .01, Math.log10(R), v => { R = 10 ** v; prep(); }, v => fmt(10 ** v, 3));
  const G = UI.grid(el), c1 = UI.cel(G), c2 = UI.cel(G);
  const smax = g => { let s = R * .95; for (let i = 0; i < 80 && Math.hypot(...g(s)) > R * .95; i++) s *= .93; return s; };
  const V = Viz3D(c1, { aspect: .9, scene: V => {
    V.param((rr, th) => { const x = rr * Math.cos(th), y = rr * Math.sin(th); return [x, y, f(x, y)]; }, [R * .004, R], [0, 2 * Math.PI], { n: 30, m: 64, alpha: .9 });
    [[cA, YE], [cB, PK]].forEach(([ci, cor]) => {
      const g = CAM[ci][1], sm = smax(g), s1 = sm * (1 - prog) + sm * 2e-3 * prog, pts = [], chao = [];
      for (let i = 0; i <= 80; i++) { const s = sm - (sm - s1) * i / 80, [x, y] = g(s); pts.push([x, y, f(x, y)]); chao.push([x, y, V.B().z[0]]); }
      V.curva(chao, { cor, w: 2, dash: [5, 4], bias: .3 }); V.curva(pts, { cor, w: 3.4, bias: -.08 });
      const p = pts[pts.length - 1]; V.bola(p, { cor, r: 7 }); V.texto(p, fmt(p[2], 3), { cor });
    });
    V.seg([0, 0, V.B().z[0]], [0, 0, V.B().z[1]], { cor: "rgba(255,255,255,.35)", w: 1.4, dash: [3, 4], bias: -.01 });
  } });
  UI.cap(c1, "As bolinhas sobem pela superfície seguindo cada caminho do chão até a origem. Se chegarem em alturas diferentes, o limite não existe.");
  const Gr = Graf(c2, .62); UI.cap(c2, "Teste das polares: f num círculo de raio r em volta da origem, com θ de 0 a 2π (cinza r = 0,1 · azul 0,01 · rosa 0,001). Se as curvas se achatam numa reta, o limite existe.");
  const out = UI.out(c2);
  function prep() { const v = []; for (let i = 1; i <= 30; i++) for (let j = 0; j < 40; j++) { const rr = R * i / 30, th = 2 * Math.PI * j / 40, z = f(rr * Math.cos(th), rr * Math.sin(th)); if (Number.isFinite(z)) v.push(z); } v.sort((a, b) => a - b); let lo = v[Math.floor(v.length * .01)], hi = v[Math.ceil(v.length * .99) - 1]; if (hi - lo < 1e-6) { lo -= .5; hi += .5; } V.box([-R, R], [-R, R], [lo, hi]); draw(); }
  function draw() {
    V.draw(); const lim = ci => f(...CAM[ci][1](1e-6)), la = lim(cA), lb = lim(cB);
    const ser = [], cores = [MU, CY, PK]; let osc = 0, L = 0;
    [.1, .01, .001].forEach((rr, k) => { const pts = []; let mn = Infinity, mx = -Infinity; for (let i = 0; i <= 1200; i++) { const th = 2 * Math.PI * i / 1200, v = f(rr * Math.cos(th), rr * Math.sin(th)); pts.push([th, v]); if (Number.isFinite(v)) { mn = Math.min(mn, v); mx = Math.max(mx, v); } } ser.push({ pts, cor: cores[k], w: k === 2 ? 3 : 2 }); if (k === 2) { osc = mx - mn; L = (mx + mn) / 2; } });
    Gr.set(ser, { xl: "θ" });
    const dif = Math.abs(la - lb) > 1e-3;
    out.innerHTML = `<b>${nome}</b><br>pelo caminho <span class="c-ye">A (${CAM[cA][0]})</span>: f → <b>${fmt(la, 3)}</b> · pelo caminho <span class="c-pk">B (${CAM[cB][0]})</span>: f → <b>${fmt(lb, 3)}</b><br>` +
      (dif ? '<span class="vz-no">Caminhos diferentes, limites diferentes: o limite NÃO existe.</span>' : osc > 2e-3 ? `<span class="c-ye">Esses dois caminhos concordam, mas o teste das polares ainda oscila ${fmt(osc, 3)}: procure outro caminho (tente x = y²).</span>` : `<span class="vz-ok">Os caminhos concordam e as polares se achatam em ${fmt(L, 3)}: o limite existe e vale ${fmt(L, 3)}</span> (para provar, use uma estimativa).`);
  }
  prep();
})();

// ===================================================== CAP 5 · derivada parcial como inclinação
const SUP2 = [{ n: "Colina", f: "2 - (x^2 + y^2)/2", R: 2, P: [.8, .6] }, { n: "Sela", f: "x^2 - y^2", R: 2, P: [.8, .5] }, { n: "x²y", f: "x^2*y", R: 2, P: [1, .8] }, { n: "Ondas", f: "sen(x)*cos(y)", R: 3, P: [.6, .4] }, { n: "Sino", f: "2e^(-x^2 - y^2)", R: 2, P: [.5, .4] }];
SUP2.forEach(s => s.fn = Expr.xy(s.f));
(function () {
  const el = painel("L-parcial"); if (!el) return;
  let S = SUP2[0], f = S.fn, P = [...S.P], dir = "x", R = S.R;
  UI.chips(el, SUP2.map(s => s.n), i => { S = SUP2[i]; f = S.fn; P = [...S.P]; R = S.R; inp.value = S.f; prep(); });
  const r = UI.row(el), inp = UI.input(r, "f(x, y) =", S.f, s => { try { f = Expr.xy(s); R = 2; prep(); } catch (e) { out.innerHTML = `<span class="vz-no">Erro: ${e.message}</span>`; } }, 220);
  UI.chips(r, ["∂f/∂x (corte y = b)", "∂f/∂y (corte x = a)"], i => { dir = i ? "y" : "x"; draw(); }).row.style.margin = 0;
  const G = UI.grid(el), c1 = UI.cel(G), c2 = UI.cel(G);
  const V = Viz3D(c1, { aspect: .85, scene: V => {
    const B = V.B(), [a, b] = P, z0 = f(a, b), [fx, fy] = grad(f, a, b), m = dir === "x" ? fx : fy, ax = dir === "x" ? B.x : B.y;
    V.surface(f, { n: 40, alpha: .88 });
    V.param(dir === "x" ? (u, w) => [u, b, w] : (u, w) => [a, u, w], ax, B.z, { n: 8, m: 4, color: [255, 210, 63], alpha: .2, flat: true, mesh: false, clip: false });
    const pts = []; for (let i = 0; i <= 100; i++) { const u = ax[0] + (ax[1] - ax[0]) * i / 100, p = dir === "x" ? [u, b, f(u, b)] : [a, u, f(a, u)]; pts.push(p[2] >= B.z[0] && p[2] <= B.z[1] ? p : null); }
    for (let i = 1; i < pts.length; i++) if (pts[i] && pts[i - 1]) V.seg(pts[i - 1], pts[i], { cor: OR, w: 3.4, bias: -.06 });
    const L = .45 * R; V.seg(dir === "x" ? [a - L, b, z0 - L * m] : [a, b - L, z0 - L * m], dir === "x" ? [a + L, b, z0 + L * m] : [a, b + L, z0 + L * m], { cor: YE, w: 3.4, bias: -.12 });
    V.bola([a, b, z0], { cor: YE, r: 7 }); V.seg([a, b, B.z[0]], [a, b, z0], { cor: "rgba(255,255,255,.35)", w: 1.2, dash: [3, 4], bias: .2 });
  } });
  const M = Map2D(c2, { aspect: .8, drag: (x, y) => { P = [x, y].map(v => Math.round(v * 20) / 20); draw(); }, scene: M => {
    const [a, b] = P; if (dir === "x") M.linha([[M.box.x[0], b], [M.box.x[1], b]], OR, 2, [6, 4]); else M.linha([[a, M.box.y[0]], [a, M.box.y[1]]], OR, 2, [6, 4]);
    M.setaPx(a, b, dir === "x" ? 1 : 0, dir === "x" ? 0 : 1, 40, YE, 3); M.bola(a, b, YE, 7);
  } });
  UI.cap(c2, "Arraste o ponto P = (a, b). A linha tracejada é o corte; a seta mostra a direção em que só uma variável muda.");
  const Gr = Graf(el, .32), out = UI.out(el);
  function prep() { V.box([-R, R], [-R, R], faixa(f, { x: [-R, R], y: [-R, R] })); M.set(f, { x: [-R, R], y: [-R, R] }, { nl: 12 }); draw(); }
  function draw() {
    V.draw(); M.draw(); const [a, b] = P, z0 = f(a, b), [fx, fy] = grad(f, a, b), m = dir === "x" ? fx : fy, pts = [], tg = [];
    for (let i = 0; i <= 140; i++) { const u = -R + 2 * R * i / 140; pts.push([u, dir === "x" ? f(u, b) : f(a, u)]); tg.push([u, z0 + m * (u - (dir === "x" ? a : b))]); }
    Gr.set([{ pts, cor: OR, w: 3 }, { pts: tg, cor: YE, w: 2, dash: [6, 4] }], { xl: dir, y0: V.B().z[0], y1: V.B().z[1], marcas: [[dir === "x" ? a : b, z0]] });
    const q = [.1, .01, .001].map(hh => fmt(dir === "x" ? (f(a + hh, b) - z0) / hh : (f(a, b + hh) - z0) / hh, 4));
    out.innerHTML = `P = (${fmt(a, 2)}, ${fmt(b, 2)}), f(P) = ${fmt(z0, 3)}. Cortando o gráfico pelo plano ${dir === "x" ? `y = ${fmt(b, 2)}` : `x = ${fmt(a, 2)}`} sobra a curva laranja; a <b class="c-ye">reta amarela</b> é tangente a ela, com inclinação <b>∂f/∂${dir}(P) = ${fmt(m, 3)}</b>.<br><span class="c-mu">Pela definição, (f(P + h·e) − f(P))/h com h = 0,1 · 0,01 · 0,001: ${q.join(" → ")} → ${fmt(m, 4)}. A outra parcial: ∂f/∂${dir === "x" ? "y" : "x"}(P) = ${fmt(dir === "x" ? fy : fx, 3)}.</span>`;
  }
  prep();
})();

// ===================================================== CAP 6 · plano tangente e zoom
(function () {
  const el = painel("L-zoom"); if (!el) return;
  const FS = [
    { n: "Paraboloide (lisa)", f: (x, y) => x * x + y * y, P: [.6, .4] },
    { n: "Ondas sen x · cos y", f: (x, y) => Math.sin(x) * Math.cos(y), P: [.5, .3] },
    { n: "Sela xy", f: (x, y) => x * y, P: [.5, .5] },
    { n: "Cone na ponta", f: (x, y) => Math.hypot(x, y), P: [0, 0] },
    { n: "Provinha: x³/(x² + y²) na origem", f: (x, y) => (x === 0 && y === 0) ? 0 : x ** 3 / (x * x + y * y), P: [0, 0] },
    { n: "Dobra |x| + y", f: (x, y) => Math.abs(x) + y, P: [0, .4] }
  ];
  let F = FS[0], P = [...F.P], z = 0, L = null;
  UI.chips(el, FS.map(x => x.n), i => { F = FS[i]; P = [...F.P]; z = 0; sl.set(0); prep(); });
  const r = UI.row(el), sl = UI.slider(r, "zoom", 0, 2.5, .01, 0, v => { z = v; draw(); }, v => "×" + fmt(10 ** v, v > 1 ? 0 : 1));
  const A = Anim(dt => { z = Math.min(2.5, z + dt * .55); sl.set(z); draw(); if (z >= 2.5) return false; }); A.vis = () => V.T.visivel(); UI.play(r, A, "Zoom contínuo"); UI.btn(r, "↺", () => { A.stop(); z = 0; sl.set(0); draw(); });
  const G = UI.grid(el), c1 = UI.cel(G), c2 = UI.cel(G);
  const V = Viz3D(c1, { aspect: .85, scene: V => { V.surface(F.f, { n: 34, alpha: .95 }); V.param((u, v) => [u, v, L(u, v)], V.B().x, V.B().y, { n: 8, color: [255, 210, 63], alpha: .32, flat: true, mesh: false, clip: false, bias: -.01 }); V.bola([P[0], P[1], F.f(...P)], { cor: YE, r: 7 }); } });
  UI.cap(c1, "Gráfico (cores) e plano tangente (amarelo) vistos numa janela que encolhe em volta de P.");
  const M = Map2D(c2, { aspect: .85, drag: (x, y) => { P = [x, y].map(v => Math.round(v * 20) / 20); draw(); }, scene: M => { const rr = 1.5 / 10 ** z; M.linha([[P[0] - rr, P[1] - rr], [P[0] + rr, P[1] - rr], [P[0] + rr, P[1] + rr], [P[0] - rr, P[1] + rr], [P[0] - rr, P[1] - rr]], YE, 2); M.bola(...P, YE, 6); } });
  UI.cap(c2, "Arraste P. O quadrado amarelo é a janela do desenho 3D.");
  const out = UI.out(el);
  function prep() { M.set(F.f, { x: [-2, 2], y: [-2, 2] }, { nl: 12 }); draw(); }
  function draw() {
    const [a, b] = P, z0 = F.f(a, b), [fx, fy] = grad(F.f, a, b); L = (x, y) => z0 + fx * (x - a) + fy * (y - b);
    const rr = 1.5 / 10 ** z, bx = { x: [a - rr, a + rr], y: [b - rr, b + rr] }, [lo, hi] = faixa(F.f, bx, 30), [l2, h2] = faixa(L, bx, 4);
    V.box(bx.x, bx.y, [Math.min(lo, l2), Math.max(hi, h2)]); V.draw(); M.draw();
    let mx = 0; for (let i = 0; i < 72; i++) { const th = 2 * Math.PI * i / 72, x = a + rr * Math.cos(th), y = b + rr * Math.sin(th); mx = Math.max(mx, Math.abs(F.f(x, y) - L(x, y)) / rr); }
    out.innerHTML = `P = (${fmt(a, 2)}, ${fmt(b, 2)}) · janela de raio ${fmt(rr, 4)} · plano z = ${fmt(z0, 3)} + ${fmt(fx, 3)}(x − ${fmt(a, 2)}) + ${fmt(fy, 3)}(y − ${fmt(b, 2)})<br>Maior erro relativo nesta janela: <b>|f − plano| / r = ${fmt(mx, 4)}</b>. ` + (mx < .02 ? '<span class="vz-ok">O gráfico já é praticamente o plano: diferenciável aqui.</span>' : z > 1.5 ? '<span class="vz-no">Mesmo com muito zoom o gráfico não vira plano: f não é diferenciável aqui (o “bico” ou a dobra nunca some).</span>' : '<span class="c-ye">Aumente o zoom e veja se a diferença some.</span>');
  }
  prep();
})();

// ===================================================== CAP 6 · resto E/r
(function () {
  const el = painel("L-resto"); if (!el) return;
  const PRE = [
    ["x³/(x² + (y − 1)²) em (0, 1) (2ª provinha)", (x, y) => (x === 0 && y === 1) ? 0 : x ** 3 / (x * x + (y - 1) ** 2), 0, 1],
    ["xy²/(x² + y²) em (0, 0)", (x, y) => (x === 0 && y === 0) ? 0 : x * y * y / (x * x + y * y), 0, 0],
    ["x²y²/(x² + y²) em (0, 0)", (x, y) => (x === 0 && y === 0) ? 0 : x * x * y * y / (x * x + y * y), 0, 0],
    ["x² + y em (1, 1)", (x, y) => x * x + y, 1, 1],
    ["sen(x + y) em (0, 0)", (x, y) => Math.sin(x + y), 0, 0],
    ["√(x² + y²) em (0, 0)", (x, y) => Math.hypot(x, y), 0, 0]
  ];
  UI.chips(el, PRE.map(p => p[0]), i => go(i));
  const Gr = Graf(el, .45), out = UI.out(el);
  UI.cap(el, "Cada curva é E/r num círculo de raio r em volta do ponto (θ de 0 a 2π): cinza r = 0,1 · azul 0,01 · rosa 0,001. Diferenciável = as curvas encolhem até a reta zero.");
  function go(i) {
    const [, f, a, b] = PRE[i], f0 = f(a, b), hh = 1e-7, qx = [(f(a + hh, b) - f0) / hh, (f0 - f(a - hh, b)) / hh], qy = [(f(a, b + hh) - f0) / hh, (f0 - f(a, b - hh)) / hh];
    if (Math.abs(qx[0] - qx[1]) > 1e-3 || Math.abs(qy[0] - qy[1]) > 1e-3) { Gr.set([]); out.innerHTML = `As derivadas laterais não batem (fₓ: ${fmt(qx[0], 3)} pela direita e ${fmt(qx[1], 3)} pela esquerda). <span class="vz-no">Alguma parcial não existe, então f não é diferenciável.</span>`; return; }
    const fx = (qx[0] + qx[1]) / 2, fy = (qy[0] + qy[1]) / 2, E = (u, v) => f(a + u, b + v) - f0 - fx * u - fy * v, cores = [MU, CY, PK], ser = []; let mx = 0;
    [.1, .01, .001].forEach((r, k) => { const pts = []; let m = 0; for (let j = 0; j <= 360; j++) { const th = 2 * Math.PI * j / 360, v = E(r * Math.cos(th), r * Math.sin(th)) / r; pts.push([th, v]); m = Math.max(m, Math.abs(v)); } ser.push({ pts, cor: cores[k], w: k === 2 ? 3 : 2 }); if (k === 2) mx = m; });
    Gr.set(ser, { xl: "θ" });
    out.innerHTML = `fₓ = ${fmt(fx, 3)}, f_y = ${fmt(fy, 3)} (pela definição). ` + (mx < 5e-3 ? `<span class="vz-ok">As curvas encolhem para zero (máximo ${fmt(mx, 4)} em r = 0,001): f é diferenciável.</span>` : `<span class="vz-no">Mesmo em r = 0,001, E/r chega a ${fmt(mx, 4)} em algumas direções: não vai a zero, f não é diferenciável.</span>`);
  }
  go(0);
})();

// ===================================================== CAP 7 · a sombra que sobe
(function () {
  const el = painel("L-sombra"); if (!el) return;
  const PRE = [
    { n: "x² − y² na cúbica (t, t³)", f: "x^2 - y^2", x: "t", y: "t^3", t: [-1.2, 1.2], R: 2 },
    { n: "x²y no círculo", f: "x^2*y", x: "cos(t)", y: "sen(t)", t: [0, 2 * Math.PI], R: 1.5 },
    { n: "montanha numa trilha em 8", f: "2e^(-x^2 - y^2)", x: "1.3cos(t)", y: "0.9sen(2t)", t: [0, 2 * Math.PI], R: 2 },
    { n: "temperatura numa elipse", f: "50/(1 + x^2 + y^2)", x: "2cos(t)", y: "sen(t)", t: [0, 2 * Math.PI], R: 2.5 }
  ];
  let C = null, t = 0, C0 = PRE[0];
  UI.chips(el, PRE.map(p => p.n), i => carrega(PRE[i]));
  const r = UI.row(el), iF = UI.input(r, "z = f(x, y) =", "", () => le(), 170), iX = UI.input(r, "x(t) =", "", () => le(), 110), iY = UI.input(r, "y(t) =", "", () => le(), 110);
  const r2 = UI.row(el), A = Anim(dt => { t += dt * (C.t[1] - C.t[0]) / 8; if (t > C.t[1]) t = C.t[0]; sl.set((t - C.t[0]) / (C.t[1] - C.t[0])); draw(); }); A.vis = () => V.T.visivel(); UI.play(r2, A, "Andar");
  const sl = UI.slider(r2, "t", 0, 1, .001, .2, p => { t = C.t[0] + p * (C.t[1] - C.t[0]); draw(); }, p => C ? fmt(C.t[0] + p * (C.t[1] - C.t[0]), 2) : "");
  const G = UI.grid(el), c1 = UI.cel(G), c2 = UI.cel(G);
  const V = Viz3D(c1, { aspect: .85, scene: V => {
    if (!C) return; const z0 = V.B().z[0]; V.surface(C.f, { n: 36, alpha: .82 });
    const ch = [], up = []; for (let i = 0; i <= 300; i++) { const s = C.t[0] + (C.t[1] - C.t[0]) * i / 300, x = C.X(s), y = C.Y(s); ch.push([x, y, z0]); if (s <= t) up.push([x, y, C.f(x, y)]); }
    V.curva(ch, { cor: "rgba(255,255,255,.55)", w: 2, dash: [5, 4], bias: .3 }); V.curva(up, { cor: OR, w: 3.6, bias: -.08 });
    const x = C.X(t), y = C.Y(t), zz = C.f(x, y); V.seg([x, y, z0], [x, y, zz], { cor: "rgba(255,255,255,.4)", w: 1.4, dash: [3, 4], bias: -.02 });
    const xp = d1(C.X, t), yp = d1(C.Y, t), k = .35 * (V.B().x[1] - V.B().x[0]) / (Math.hypot(xp, yp) || 1);
    V.seta([x, y, z0], [x + xp * k, y + yp * k, z0], { cor: CY, w: 2.6 });
    V.bola([x, y, z0], { cor: WH, r: 5 }); V.bola([x, y, zz], { cor: YE, r: 7 });
  } });
  UI.cap(c1, "Bolinha branca: o caminho (x(t), y(t)) no chão. Amarela: a “sombra” dela na superfície, na altura z = f(x(t), y(t)). Seta azul: a velocidade no chão.");
  const Gr = Graf(c2, .62); UI.cap(c2, "Altura z(t) ao longo do tempo; a reta amarela tem inclinação dz/dt.");
  const bars = h("div", { class: "vz-bars" }); c2.appendChild(bars);
  const out = UI.out(el);
  function carrega(p) { iF.value = p.f; iX.value = p.x; iY.value = p.y; C0 = p; le(); }
  function le() {
    try { const f = Expr.xy(iF.value), X = Expr.t(iX.value), Y = Expr.t(iY.value); C = { f, X, Y, t: C0.t }; } catch (e) { out.innerHTML = `<span class="vz-no">Erro: ${e.message}</span>`; return; }
    let R = C0.R; for (let i = 0; i <= 100; i++) { const s = C.t[0] + (C.t[1] - C.t[0]) * i / 100; R = Math.max(R, Math.abs(C.X(s)) * 1.1, Math.abs(C.Y(s)) * 1.1); }
    const bx = { x: [-R, R], y: [-R, R] }; V.box(bx.x, bx.y, faixa(C.f, bx)); t = C.t[0] + (C.t[1] - C.t[0]) * sl.get(); draw();
  }
  function draw() {
    if (!C) return; V.draw(); const x = C.X(t), y = C.Y(t), [fx, fy] = grad(C.f, x, y), xp = d1(C.X, t), yp = d1(C.Y, t), a = fx * xp, b = fy * yp, tot = a + b;
    const pts = [], z = s => C.f(C.X(s), C.Y(s)); for (let i = 0; i <= 200; i++) { const s = C.t[0] + (C.t[1] - C.t[0]) * i / 200; pts.push([s, z(s)]); }
    const z0 = z(t), w = (C.t[1] - C.t[0]) * .12, tg = [[t - w, z0 - w * tot], [t + w, z0 + w * tot]];
    Gr.set([{ pts, cor: "rgba(255,138,76,.35)", w: 2 }, { pts: pts.filter(p => p[0] <= t), cor: OR, w: 3 }, { pts: tg, cor: YE, w: 2.4 }], { xl: "t", marcas: [[t, z0]], vx: t });
    const m = Math.max(Math.abs(a), Math.abs(b), Math.abs(tot), 1e-9), bar = (v, cor) => `<div style="display:flex;background:#232838;border-radius:4px"><div class="vz-bar" style="background:${cor};width:${Math.abs(v) / m * 100}%;margin-left:${v < 0 ? "auto" : 0}"></div></div>`;
    bars.innerHTML = `<span class="c-cy">fₓ · x′</span>${bar(a, CY)}<b>${fmt(a, 3)}</b><span class="c-pk">f_y · y′</span>${bar(b, PK)}<b>${fmt(b, 3)}</b><span class="c-ye">dz/dt</span>${bar(tot, YE)}<b>${fmt(tot, 3)}</b>`;
    out.innerHTML = `t = ${fmt(t, 2)} · ponto (${fmt(x, 2)}, ${fmt(y, 2)}) · <b>dz/dt = fₓ·x′ + f_y·y′</b> = (${fmt(fx, 2)})(${fmt(xp, 2)}) + (${fmt(fy, 2)})(${fmt(yp, 2)}) = <b class="c-ye">${fmt(tot, 3)}</b>. ${tot > 1e-3 ? "A sombra está subindo." : tot < -1e-3 ? "A sombra está descendo." : "A sombra está no topo ou no fundo de uma onda (dz/dt = 0)."} <span class="c-mu">Conferindo direto: ${fmt(d1(z, t), 3)}. Barras à direita da linha = positivo; à esquerda = negativo.</span>`;
  }
  carrega(PRE[0]);
})();

// ===================================================== CAP 8 · campo gradiente + desafio
const SUPG = [
  { n: "Chapa do pinguim 50/(1 + x² + y²)", f: "50/(1 + x^2 + y^2)", R: 3, P: [Math.sqrt(3), -Math.sqrt(3)], bus: true },
  { n: "x² + 4y²", f: "x^2 + 4y^2", R: 2, P: [1, 1] },
  { n: "Sela x² − y²", f: "x^2 - y^2", R: 2, P: [1, .5] },
  { n: "Ondas sen x + cos y", f: "sen(x) + cos(y)", R: 3.5, P: [1, 1] },
  { n: "Duas montanhas", f: SUP[6].f, R: 2.6, P: [.3, .6] },
  { n: "x² − 5xy + 3y² (Lista 3)", f: "x^2 - 5x*y + 3y^2", R: 4, P: [3, -1] }
];
SUPG.forEach(s => s.fn = Expr.xy(s.f));
const pontosCardeais = (M, R) => [["N", 0, 1], ["S", 0, -1], ["L", 1, 0], ["O", -1, 0]].forEach(([t, a, b]) => M.texto(a * R * .92, b * R * .92, t, WH, "center", 13));
(function () {
  const el = painel("L-campo"); if (!el) return;
  let S = SUPG[1], P = [...S.P], setas = true, desafio = false, chute = null, ac = 0, tot = 0;
  const ch = UI.chips(el, SUPG.map(s => s.n), i => { S = SUPG[i]; P = [...S.P]; desafio = false; chute = null; prep(); }, 1);
  const r = UI.row(el); UI.btn(r, "setas: sim", function () { setas = !setas; this.textContent = "setas: " + (setas ? "sim" : "não"); M.draw(); }); UI.btn(r, "🎯 Desafio: para onde f cresce mais?", nova, "prim");
  const M = Map2D(el, { aspect: .78, drag: (x, y, ev) => { if (desafio) { if (ev === "down") responde(x, y); return; } P = [x, y].map(v => Math.round(v * 20) / 20); M.draw(); conta(); }, scene: M => {
    const R = S.R, n = 15, cell = 2 * R / n;
    if (setas && !desafio) { let gm = 0; const GG = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = -R + cell * (i + .5), y = -R + cell * (j + .5), g = grad(S.fn, x, y); GG.push([x, y, g]); gm = Math.max(gm, Math.hypot(...g)); }
      GG.forEach(([x, y, g]) => { const m = Math.hypot(...g); if (m < 1e-9) return; const t = Math.pow(m / gm, .5); M.setaPx(x, y, ...g, cell * M.esc() * .75, rgb([255, 255, 255], .2 + .6 * t), 1.5); }); }
    const [gx, gy] = grad(S.fn, ...P);
    if (S.bus) pontosCardeais(M, R);
    if (!desafio || chute) { M.segsDraw(M.nivel(S.fn(...P)), OR, 3); M.setaPx(...P, gx, gy, 70, RD, 4); M.setaPx(...P, -gy, gx, 40, "rgba(255,255,255,.7)", 2); M.setaPx(...P, gy, -gx, 40, "rgba(255,255,255,.7)", 2); }
    if (chute) M.setaPx(...P, chute[0] - P[0], chute[1] - P[1], 70, CY, 4);
    M.bola(...P, YE, 7);
  } });
  const out = UI.out(el);
  UI.cap(el, "Arraste o ponto. Setas finas: ∇f no plano todo (mais claras = mais íngremes). Vermelha: ∇f(P). Laranja: a curva de nível por P. Brancas: as direções em que f não muda.");
  function prep() { const R = S.R; M.set(S.fn, { x: [-R, R], y: [-R, R] }, { nl: 14 }); conta(); }
  function conta() { if (desafio) return; const [gx, gy] = grad(S.fn, ...P), n = Math.hypot(gx, gy); out.innerHTML = `P = (${fmt(P[0], 2)}, ${fmt(P[1], 2)}) · <b class="c-rd">∇f(P) = (${fmt(gx, 3)}, ${fmt(gy, 3)})</b> · ‖∇f‖ = <b>${fmt(n, 3)}</b> = maior taxa de crescimento.<br>Maior crescimento: <b>${rosa(gx, gy)}</b> · maior decrescimento (−∇f): <b>${rosa(-gx, -gy)}</b> · repare que a seta vermelha corta o nível laranja em ângulo reto.`; }
  function nova() {
    desafio = true; chute = null; S = SUPG[Math.floor(Math.random() * SUPG.length)]; ch.set(SUPG.indexOf(S));
    const R = S.R; do { P = [(Math.random() * 1.4 - .7) * R, (Math.random() * 1.4 - .7) * R]; } while (Math.hypot(...grad(S.fn, ...P)) < 1e-2);
    M.set(S.fn, { x: [-R, R], y: [-R, R] }, { nl: 14 }); out.innerHTML = "<b>Desafio:</b> olhando só para as curvas de nível (cores quentes = mais alto), clique numa direção a partir do ponto amarelo: para onde f <b>cresce mais rápido</b>?";
  }
  function responde(x, y) {
    if (chute) return; chute = [x, y]; tot++; const [gx, gy] = grad(S.fn, ...P), u = norm2([x - P[0], y - P[1]]), g = norm2([gx, gy]), ang = Math.acos(clamp(u[0] * g[0] + u[1] * g[1], -1, 1)) * 180 / Math.PI;
    if (ang < 25) ac++; M.draw();
    out.innerHTML = `${ang < 25 ? '<span class="vz-ok">Boa!</span>' : '<span class="vz-no">Ainda não.</span>'} Seu chute (azul) ficou a <b>${fmt(ang, 0)}°</b> do gradiente (vermelho). Dica: ∇f é perpendicular ao nível e aponta para os níveis mais altos. Placar: ${ac} de ${tot}. <button class="vz-btn" type="button">Outro</button>`;
    out.querySelector("button").onclick = nova;
  }
  prep();
})();

// ===================================================== CAP 8 · bússola direcional 3D
(function () {
  const el = painel("L-bussola"); if (!el) return;
  let S = SUPG[0], P = [...S.P], th = 315;
  const ang = () => [Math.cos(th * Math.PI / 180), Math.sin(th * Math.PI / 180)];
  UI.chips(el, SUPG.map(s => s.n), i => { S = SUPG[i]; P = [...S.P]; prep(); });
  const r = UI.row(el), sl = UI.slider(r, "direção u", 0, 359, 1, th, v => { th = v; draw(); }, v => v + "° " + rosa(Math.cos(v * Math.PI / 180), Math.sin(v * Math.PI / 180)));
  const A = Anim(dt => { th = (th + dt * 50) % 360; sl.set(Math.round(th)); draw(); }); A.vis = () => V.T.visivel(); UI.play(r, A, "Girar u");
  UI.btn(r, "u = ∇f/‖∇f‖", () => { const g = grad(S.fn, ...P); th = Math.round((Math.atan2(g[1], g[0]) * 180 / Math.PI + 360) % 360); sl.set(th); draw(); });
  const G = UI.grid(el), c1 = UI.cel(G), c2 = UI.cel(G);
  const V = Viz3D(c1, { aspect: .85, scene: V => {
    const B = V.B(), u = ang(), z0 = S.fn(...P), [gx, gy] = grad(S.fn, ...P), Du = gx * u[0] + gy * u[1], Lm = S.R * .9;
    V.surface(S.fn, { n: 40, alpha: .85 });
    V.param((s, w) => [P[0] + s * u[0], P[1] + s * u[1], w], [-Lm, Lm], B.z, { n: 8, m: 4, color: [65, 209, 255], alpha: .18, flat: true, mesh: false, clip: false });
    const pts = []; for (let i = 0; i <= 100; i++) { const s = -Lm + 2 * Lm * i / 100, x = P[0] + s * u[0], y = P[1] + s * u[1], z = S.fn(x, y); pts.push(Math.abs(x) <= S.R && Math.abs(y) <= S.R && z >= B.z[0] && z <= B.z[1] ? [x, y, z] : null); }
    for (let i = 1; i < pts.length; i++) if (pts[i] && pts[i - 1]) V.seg(pts[i - 1], pts[i], { cor: OR, w: 3.4, bias: -.06 });
    const l = S.R * .35; V.seg([P[0] - l * u[0], P[1] - l * u[1], z0 - l * Du], [P[0] + l * u[0], P[1] + l * u[1], z0 + l * Du], { cor: YE, w: 3.4, bias: -.12 });
    const zc = B.z[0], gn = Math.hypot(gx, gy) || 1, k = S.R * .45;
    V.seta([P[0], P[1], zc], [P[0] + k * gx / gn, P[1] + k * gy / gn, zc], { cor: RD }); V.seta([P[0], P[1], zc], [P[0] + k * u[0], P[1] + k * u[1], zc], { cor: CY });
    V.seg([P[0], P[1], zc], [P[0], P[1], z0], { cor: "rgba(255,255,255,.35)", w: 1.2, dash: [3, 4] }); V.bola([P[0], P[1], z0], { cor: YE, r: 7 });
  } });
  UI.cap(c1, "O plano azul vertical passa por P na direção u e corta a superfície (laranja). A reta amarela tem inclinação D_u f(P). No chão: ∇f (vermelho) e u (azul).");
  const M = Map2D(c2, { aspect: .85, drag: (x, y) => { P = [x, y].map(v => Math.round(v * 20) / 20); draw(); }, scene: M => {
    const u = ang(), g = grad(S.fn, ...P);
    if (S.bus) pontosCardeais(M, S.R);
    M.linha([[P[0] - 9 * u[0], P[1] - 9 * u[1]], [P[0] + 9 * u[0], P[1] + 9 * u[1]]], "rgba(65,209,255,.5)", 1.5, [5, 4]);
    M.setaPx(...P, ...g, 60, RD, 4); M.setaPx(...P, ...u, 50, CY, 3.4); M.bola(...P, YE, 7);
  } });
  const Gr = Graf(c2, .45); const out = UI.out(el);
  function prep() { const R = S.R; V.box([-R, R], [-R, R], faixa(S.fn, { x: [-R, R], y: [-R, R] })); M.set(S.fn, { x: [-R, R], y: [-R, R] }, { nl: 14 }); draw(); }
  function draw() {
    V.draw(); M.draw(); const [gx, gy] = grad(S.fn, ...P), u = ang(), Du = gx * u[0] + gy * u[1], gn = Math.hypot(gx, gy);
    const pts = []; for (let i = 0; i <= 360; i += 2) pts.push([i, gx * Math.cos(i * Math.PI / 180) + gy * Math.sin(i * Math.PI / 180)]);
    Gr.set([{ pts, cor: CY, w: 2.4 }], { xl: "ângulo de u: D_u f = ‖∇f‖ cos θ", marcas: [[th, Du, YE]], vx: th });
    out.innerHTML = `P = (${fmt(P[0], 2)}, ${fmt(P[1], 2)}) · <b class="c-rd">∇f = (${fmt(gx, 3)}, ${fmt(gy, 3)})</b> · u = (${fmt(u[0], 3)}, ${fmt(u[1], 3)})<br><b>D_u f(P) = ∇f · u = <span class="c-ye">${fmt(Du, 3)}</span></b> ${Du > 1e-6 ? "(subindo)" : Du < -1e-6 ? "(descendo)" : "(plano: andando ao longo do nível)"} · máximo possível ‖∇f‖ = ${fmt(gn, 3)} na direção ${rosa(gx, gy)}; mínimo −${fmt(gn, 3)} na direção ${rosa(-gx, -gy)}.`;
  }
  prep();
})();

// ===================================================== CAP 9 · Taylor
(function () {
  const el = painel("L-taylor"); if (!el) return;
  const PRE = [{ n: "e^(y − x²) (P2 2023)", f: "e^(y - x^2)", P: [1, 0], R: 2 }, { n: "eˣ sen y", f: "e^x*sen(y)", P: [0, 0], R: 1.6 }, { n: "x²y", f: "x^2*y", P: [1, 1], R: 2 }, { n: "√(1 + x² + y²)", f: "sqrt(1 + x^2 + y^2)", P: [0, 0], R: 2 }, { n: "cos(x + y)", f: "cos(x + y)", P: [0, 0], R: 2 }, { n: "sen x · cos y", f: "sen(x)*cos(y)", P: [.6, .3], R: 3 }];
  let S = PRE[0], f = Expr.xy(S.f), P = [...S.P], modo = 2, rho = .9, ang = 30, T = null;
  UI.chips(el, PRE.map(p => p.n), i => { S = PRE[i]; f = Expr.xy(S.f); P = [...S.P]; prep(); });
  const r = UI.row(el); UI.chips(r, ["P₁ (plano)", "P₂ (quadrático)", "os dois"], i => { modo = i; draw(); }, 2).row.style.margin = 0;
  UI.slider(r, "tamanho do remendo", .2, 2, .05, rho, v => { rho = v; draw(); });
  const G = UI.grid(el), c1 = UI.cel(G), c2 = UI.cel(G);
  const V = Viz3D(c1, { aspect: .85, scene: V => {
    V.surface(f, { n: 38, alpha: .78 });
    const disco = (Q, cor) => V.param((rr, t) => { const x = P[0] + rr * Math.cos(t), y = P[1] + rr * Math.sin(t); return [x, y, Q(x - P[0], y - P[1])]; }, [0, rho], [0, 2 * Math.PI], { n: 10, m: 36, color: cor, alpha: .5, bias: -.015 });
    if (modo !== 1) disco(T.P1, [255, 210, 63]); if (modo !== 0) disco(T.P2, [255, 111, 174]);
    V.bola([P[0], P[1], f(...P)], { cor: WH, r: 7 });
  } });
  UI.cap(c1, '<span class="c-ye">Amarelo: P₁</span> (o plano tangente) · <span class="c-pk">Rosa: P₂</span> (o paraboloide que encosta e também curva junto). Gire e veja onde eles descolam do gráfico.');
  const M = Map2D(c2, { aspect: .8, drag: (x, y) => { P = [x, y].map(v => Math.round(v * 20) / 20); draw(); }, scene: M => { const a = ang * Math.PI / 180; M.linha([[P[0] - 9 * Math.cos(a), P[1] - 9 * Math.sin(a)], [P[0] + 9 * Math.cos(a), P[1] + 9 * Math.sin(a)]], "rgba(255,255,255,.5)", 1.5, [5, 4]); const c = M.T.c, [px, py] = M.px(...P); c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 1.5; c.beginPath(); c.arc(px, py, rho * M.esc(), 0, 7); c.stroke(); M.bola(...P, WH, 6); } });
  UI.cap(c2, "Arraste o centro. O círculo é o remendo; a linha tracejada é o corte do gráfico abaixo.");
  const box = UI.box(el);
  UI.slider(UI.row(el), "direção do corte", 0, 179, 1, ang, v => { ang = v; draw(); }, v => v + "°");
  const Gr = Graf(el, .36), out = UI.out(el);
  function prep() { const R = S.R; V.box([-R, R], [-R, R], faixa(f, { x: [-R, R], y: [-R, R] })); M.set(f, { x: [-R, R], y: [-R, R] }, { nl: 12 }); draw(); }
  function draw() {
    const [a, b] = P, z0 = f(a, b), [fx, fy] = grad(f, a, b), [fxx, fxy, fyy] = hess(f, a, b), sn = v => Math.abs(v - Math.round(v * 1e4) / 1e4) < 1e-5 ? Math.round(v * 1e4) / 1e4 : v;
    const [A0, X, Y, XX, XY, YY] = [z0, fx, fy, fxx, fxy, fyy].map(sn);
    T = { P1: (hh, k) => A0 + X * hh + Y * k, P2: (hh, k) => A0 + X * hh + Y * k + .5 * (XX * hh * hh + 2 * XY * hh * k + YY * k * k) };
    V.draw(); M.draw();
    const hs = a ? `(x ${a > 0 ? "−" : "+"} ${fmt(Math.abs(a), 2)})` : "x", ks = b ? `(y ${b > 0 ? "−" : "+"} ${fmt(Math.abs(b), 2)})` : "y";
    const tm = (c, s, first) => Math.abs(c) < 1e-9 ? "" : `${c < 0 ? (first ? "−" : " − ") : first ? "" : " + "}${Math.abs(Math.abs(c) - 1) < 1e-9 && s ? "" : fmt(Math.abs(c), 3)}${s}`;
    let p1 = tm(A0, "", true) + tm(X, hs, !A0) + tm(Y, ks, !A0 && !X); if (!p1) p1 = "0"; const p2 = p1 + tm(XX / 2, hs + "²") + tm(XY, hs + ks) + tm(YY / 2, ks + "²");
    box.big(`<span class="c-ye">P₁ = ${p1}</span><br><span class="c-pk">P₂ = ${p2}</span>`); box.sub(`Em (${fmt(a, 2)}, ${fmt(b, 2)}): f = ${fmt(A0, 3)}, fₓ = ${fmt(X, 3)}, f_y = ${fmt(Y, 3)}, fₓₓ = ${fmt(XX, 3)}, fₓᵧ = ${fmt(XY, 3)}, fᵧᵧ = ${fmt(YY, 3)}.`);
    const u = [Math.cos(ang * Math.PI / 180), Math.sin(ang * Math.PI / 180)], S3 = [[], [], []]; for (let i = -100; i <= 100; i++) { const s = 1.5 * i / 100; S3[0].push([s, f(a + s * u[0], b + s * u[1])]); S3[1].push([s, T.P1(s * u[0], s * u[1])]); S3[2].push([s, T.P2(s * u[0], s * u[1])]); }
    Gr.set([{ pts: S3[0], cor: WH, w: 3.2 }, { pts: S3[1], cor: YE, w: 2, dash: [7, 5] }, { pts: S3[2], cor: PK, w: 2.4 }], { xl: "distância s ao centro, na direção do corte", marcas: [[0, A0, WH]] });
    const e = s => [Math.abs(f(a + s * u[0], b + s * u[1]) - T.P1(s * u[0], s * u[1])), Math.abs(f(a + s * u[0], b + s * u[1]) - T.P2(s * u[0], s * u[1]))];
    out.innerHTML = `No gráfico: branco = f, <span class="c-ye">amarelo tracejado = P₁</span>, <span class="c-pk">rosa = P₂</span>. Erros neste corte: s = 0,5 → |f − P₁| = ${fmt(e(.5)[0], 4)}, |f − P₂| = ${fmt(e(.5)[1], 4)} · s = 0,1 → ${fmt(e(.1)[0], 5)} e ${fmt(e(.1)[1], 6)}. <span class="c-mu">Dividir a distância por 5 divide o erro de P₁ por ~25 e o de P₂ por ~125.</span>`;
  }
  prep();
})();

// ===================================================== CAP 10 · raio-X dos pontos críticos + desafio
(function () {
  const el = painel("L-raiox"); if (!el) return;
  const PRE = [{ n: "3xy − x³ + y³ (P2 2023)", f: "3x*y - x^3 + y^3", R: 2 }, { n: "x³ + y³ − 3xy", f: "x^3 + y^3 - 3x*y", R: 2 }, { n: "x⁴ + y⁴ − 2x² − 2y²", f: "x^4 + y^4 - 2x^2 - 2y^2", R: 1.7 }, { n: "x³ − 3x + y²", f: "x^3 - 3x + y^2", R: 2 }, { n: "sen x · sen y", f: "sen(x)*sen(y)", R: 3.5 }, { n: "xy·e^(−(x² + y²)/2)", f: "x*y*e^(-(x^2 + y^2)/2)", R: 3 }];
  PRE.forEach(p => { p.fn = Expr.xy(p.f); p.cs = criticos(p.fn, p.R); });
  let S = PRE[0], cs = [], sel = 0, desafio = null, ac = 0, tot = 0;
  const ch = UI.chips(el, PRE.map(p => p.n), i => { S = PRE[i]; desafio = null; prep(); });
  const rp = UI.row(el), r2 = UI.row(el); UI.btn(r2, "🎯 Desafio: ache o ponto pedido", nova, "prim");
  const G = UI.grid(el), c1 = UI.cel(G), c2 = UI.cel(G);
  const V = Viz3D(c1, { aspect: .85, scene: V => {
    V.surface(S.fn, { n: 42, alpha: .9 });
    if (desafio && !desafio.resp) return;
    cs.forEach((p, i) => V.bola([p.x, p.y, S.fn(p.x, p.y)], { cor: CORTIPO[p.tipo], r: i === sel && !desafio ? 9 : 6 }));
    const p = cs[sel]; if (!p || desafio) return;
    const z0 = S.fn(p.x, p.y), Q = (hh, k) => z0 + .5 * (p.a * hh * hh + 2 * p.b * hh * k + p.d * k * k), rho = S.R * .3;
    V.param((rr, t) => [p.x + rr * Math.cos(t), p.y + rr * Math.sin(t), Q(rr * Math.cos(t), rr * Math.sin(t))], [0, rho], [0, 2 * Math.PI], { n: 8, m: 32, color: [255, 111, 174], alpha: .45, bias: -.02 });
    autov(p.a, p.b, p.d).forEach(([l, v]) => { const pts = []; for (let i = -40; i <= 40; i++) { const s = S.R * .55 * i / 40, x = p.x + s * v[0], y = p.y + s * v[1]; pts.push([x, y, S.fn(x, y)]); } V.curva(pts.filter(q => q[2] >= V.B().z[0] && q[2] <= V.B().z[1]), { cor: l > 0 ? GR : RD, w: 3.6, bias: -.08 }); });
  } });
  UI.cap(c1, 'Pontos críticos: <span class="c-gr">verde = mínimo</span>, <span class="c-rd">vermelho = máximo</span>, branco = sela. No ponto escolhido: o remendo rosa é a aproximação quadrática (Hessiana) e as duas curvas são os cortes nas direções principais: <span class="c-gr">verde curva para cima</span>, <span class="c-rd">vermelha para baixo</span>.');
  const M = Map2D(c2, { aspect: .85, click: (x, y) => { if (desafio) return responde(x, y); let k = -1, dm = Infinity; cs.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (d < dm) { dm = d; k = i; } }); if (k >= 0 && dm < S.R * .2) { sel = k; draw(); } }, scene: M => {
    if (desafio && !desafio.resp) return;
    cs.forEach((p, i) => { M.bola(p.x, p.y, CORTIPO[p.tipo], i === sel && !desafio ? 9 : 6); if (p.tipo === "sela") { const c = M.T.c, [a, b] = M.px(p.x, p.y); c.strokeStyle = "#0e1016"; c.lineWidth = 2; c.beginPath(); c.moveTo(a - 4, b - 4); c.lineTo(a + 4, b + 4); c.moveTo(a + 4, b - 4); c.lineTo(a - 4, b + 4); c.stroke(); } });
    if (!desafio) { const p = cs[sel]; if (p) autov(p.a, p.b, p.d).forEach(([l, v]) => M.linha([[p.x - v[0] * S.R * .55, p.y - v[1] * S.R * .55], [p.x + v[0] * S.R * .55, p.y + v[1] * S.R * .55]], l > 0 ? GR : RD, 2.4)); }
    if (desafio && desafio.chute) M.bola(...desafio.chute, YE, 6);
  } });
  UI.cap(c2, "Mapa de nível. Clique perto de um ponto crítico para escolhê-lo. Níveis se fecham em volta de extremos e se cruzam em X nas selas.");
  const out = UI.out(el);
  function prep() { const R = S.R; V.box([-R, R], [-R, R], faixa(S.fn, { x: [-R, R], y: [-R, R] })); M.set(S.fn, { x: [-R, R], y: [-R, R] }, { nl: 16 }); cs = S.cs; sel = Math.max(0, cs.findIndex(p => p.tipo !== "sela")); chips(); draw(); }
  function chips() { rp.innerHTML = ""; if (desafio) return; cs.forEach((p, i) => { const b = UI.btn(rp, `(${fmt(p.x, 2)}, ${fmt(p.y, 2)}) ${NOMETIPO[p.tipo].split(" ")[0]}`, () => { sel = i; draw(); }); b.style.borderColor = CORTIPO[p.tipo]; }); }
  function draw() {
    V.draw(); M.draw(); if (desafio) return; const p = cs[sel]; if (!p) { out.innerHTML = "Nenhum ponto crítico nesta janela."; return; }
    const [[l1], [l2]] = autov(p.a, p.b, p.d);
    out.innerHTML = `Ponto (${fmt(p.x, 3)}, ${fmt(p.y, 3)}), f = ${fmt(S.fn(p.x, p.y), 3)} · Hessiana [${fmt(p.a, 2)}  ${fmt(p.b, 2)}; ${fmt(p.b, 2)}  ${fmt(p.d, 2)}] · <b>D = fₓₓfᵧᵧ − fₓᵧ² = ${fmt(p.D, 3)}</b> · curvaturas principais λ = ${fmt(l1, 2)} e ${fmt(l2, 2)}<br>→ <b style="color:${CORTIPO[p.tipo]}">${NOMETIPO[p.tipo]}</b>: ${p.tipo === "min" ? "os dois cortes principais curvam para cima (λ > 0)." : p.tipo === "max" ? "os dois cortes curvam para baixo (λ < 0)." : p.tipo === "sela" ? "um corte sobe e o outro desce (λ com sinais opostos, D < 0)." : "uma curvatura é zero e o teste não decide."}`;
  }
  function nova() {
    const comTipo = PRE.filter(p => p.cs.length > 1); S = comTipo[Math.floor(Math.random() * comTipo.length)]; ch.set(PRE.indexOf(S));
    const R = S.R; V.box([-R, R], [-R, R], faixa(S.fn, { x: [-R, R], y: [-R, R] })); M.set(S.fn, { x: [-R, R], y: [-R, R] }, { nl: 16 }); cs = S.cs;
    const tipos = [...new Set(cs.map(p => p.tipo))].filter(t => t !== "?"), tipo = tipos[Math.floor(Math.random() * tipos.length)];
    desafio = { tipo }; chips(); draw(); out.innerHTML = `<b>Desafio:</b> só pelo mapa de nível (e girando o 3D), clique onde há um ponto de <b style="color:${CORTIPO[tipo]}">${NOMETIPO[tipo]}</b>.`;
  }
  function responde(x, y) {
    if (desafio.resp) return; desafio.resp = true; desafio.chute = [x, y]; tot++;
    const alvo = cs.filter(p => p.tipo === desafio.tipo), d = Math.min(...alvo.map(p => Math.hypot(p.x - x, p.y - y))), ok = d < S.R * .15; if (ok) ac++;
    V.draw(); M.draw(); out.innerHTML = `${ok ? '<span class="vz-ok">Acertou!</span>' : '<span class="vz-no">Passou longe.</span>'} Agora todos os pontos críticos aparecem. Placar: ${ac} de ${tot}. <button class="vz-btn" type="button">Outro</button> <button class="vz-btn" type="button">Sair do desafio</button>`;
    const [b1, b2] = out.querySelectorAll("button"); b1.onclick = nova; b2.onclick = () => { desafio = null; chips(); draw(); };
  }
  prep();
})();

// ===================================================== CAP 10 · Lagrange: a cerca
(function () {
  const el = painel("L-cerca"); if (!el) return;
  const FS = [["xy", "x*y"], ["x + 2y", "x + 2y"], ["x² − y²", "x^2 - y^2"], ["montanha", "2e^(-(x-0.6)^2 - (y-0.3)^2)"]];
  const VS = [
    { n: "círculo x² + y² = 1", r: t => [Math.cos(t), Math.sin(t)], g: (x, y) => [2 * x, 2 * y], t: [0, 2 * Math.PI] },
    { n: "elipse x²/4 + y² = 1", r: t => [2 * Math.cos(t), Math.sin(t)], g: (x, y) => [x / 2, 2 * y], t: [0, 2 * Math.PI] },
    { n: "reta x + y = 1", r: t => [t, 1 - t], g: () => [1, 1], t: [-1.2, 2.2] }
  ];
  let f = Expr.xy(FS[0][1]), Vc = VS[0], p = .1, ext = null;
  const tt = q => Vc.t[0] + q * (Vc.t[1] - Vc.t[0]);
  UI.chips(el, FS.map(x => "f = " + x[0]), i => { f = Expr.xy(FS[i][1]); inp.value = FS[i][1]; prep(); });
  UI.chips(el, VS.map(v => v.n), i => { Vc = VS[i]; prep(); });
  const r = UI.row(el), inp = UI.input(r, "f(x, y) =", FS[0][1], s => { try { f = Expr.xy(s); prep(); } catch (e) { out.innerHTML = `<span class="vz-no">Erro: ${e.message}</span>`; } }, 200);
  const sl = UI.slider(r, "ponto no vínculo", 0, 1, .002, p, v => { p = v; draw(); }, () => "");
  const A = Anim(dt => { p = (p + dt * .08) % 1; sl.set(p); draw(); }); A.vis = () => V.T.visivel(); UI.play(r, A, "Passear");
  const G = UI.grid(el), c1 = UI.cel(G), c2 = UI.cel(G);
  const V = Viz3D(c1, { aspect: .85, scene: V => {
    const B = V.B(); V.surface(f, { n: 34, alpha: .55 });
    V.param((q, w) => { const [x, y] = Vc.r(tt(q)), z = clamp(f(x, y), B.z[0], B.z[1]); return [x, y, B.z[0] + w * (z - B.z[0])]; }, [0, 1], [0, 1], { n: 90, m: 2, color: [65, 209, 255], alpha: .28, flat: true, mesh: false, clip: false });
    const cur = []; for (let i = 0; i <= 200; i++) { const [x, y] = Vc.r(tt(i / 200)), z = f(x, y); cur.push(z >= B.z[0] && z <= B.z[1] ? [x, y, z] : null); } for (let i = 1; i < cur.length; i++) if (cur[i] && cur[i - 1]) V.seg(cur[i - 1], cur[i], { cor: CY, w: 3.8, bias: -.08 });
    if (ext) { V.bola([...ext.max.p, ext.max.v], { cor: RD, r: 8 }); V.texto([...ext.max.p, ext.max.v], "máx " + fmt(ext.max.v, 3), { cor: RD }); V.bola([...ext.min.p, ext.min.v], { cor: GR, r: 8 }); V.texto([...ext.min.p, ext.min.v], "mín " + fmt(ext.min.v, 3), { cor: GR }); }
    const [x, y] = Vc.r(tt(p)); V.seg([x, y, B.z[0]], [x, y, f(x, y)], { cor: YE, w: 2, bias: -.05 }); V.bola([x, y, f(x, y)], { cor: YE, r: 7 });
  } });
  UI.cap(c1, "A cerca azul sobe do vínculo (no chão) até a superfície. O topo da cerca é f restrita ao vínculo: o máximo com vínculo é o ponto mais alto da cerca, não o pico da superfície.");
  const M = Map2D(c2, { aspect: .85, scene: M => {
    const pts = []; for (let i = 0; i <= 200; i++) pts.push(Vc.r(tt(i / 200))); M.linha(pts, CY, 3.4);
    const [x, y] = Vc.r(tt(p)); M.segsDraw(M.nivel(f(x, y)), OR, 2.6);
    M.setaPx(x, y, ...grad(f, x, y), 55, RD, 3.6); M.setaPx(x, y, ...Vc.g(x, y), 42, CY, 3); M.bola(x, y, YE, 7);
    if (ext) { M.bola(...ext.max.p, RD, 6); M.bola(...ext.min.p, GR, 6); }
  } });
  UI.cap(c2, '<span class="c-rd">∇f</span> e <span class="c-cy">∇g</span> no ponto amarelo. Laranja: o nível de f que passa por ele. Nos extremos, o nível encosta no vínculo e as setas ficam paralelas.');
  const Gr = Graf(el, .3), out = UI.out(el);
  function prep() {
    const R = 2.4, bx = { x: [-R, R], y: [-R, R] }; V.box(bx.x, bx.y, faixa(f, bx)); M.set(f, bx, { nl: 14 });
    let mx = { v: -Infinity }, mn = { v: Infinity }; for (let i = 0; i <= 2000; i++) { const pt = Vc.r(tt(i / 2000)), v = f(...pt); if (v > mx.v) mx = { v, p: pt, q: i / 2000 }; if (v < mn.v) mn = { v, p: pt, q: i / 2000 }; } ext = { max: mx, min: mn }; draw();
  }
  function draw() {
    V.draw(); M.draw(); const [x, y] = Vc.r(tt(p)), gf = grad(f, x, y), gg = Vc.g(x, y), cr = (gf[0] * gg[1] - gf[1] * gg[0]) / ((Math.hypot(...gf) * Math.hypot(...gg)) || 1), lam = (gf[0] * gg[0] + gf[1] * gg[1]) / (gg[0] ** 2 + gg[1] ** 2);
    const pts = []; for (let i = 0; i <= 300; i++) pts.push([i / 300, f(...Vc.r(tt(i / 300)))]);
    Gr.set([{ pts, cor: CY, w: 2.6 }], { xl: "posição ao longo do vínculo: f no topo da cerca", marcas: [[p, f(x, y), YE], [ext.max.q, ext.max.v, RD], [ext.min.q, ext.min.v, GR]] });
    const par = Math.abs(cr) < .03;
    out.innerHTML = `Ponto (${fmt(x, 3)}, ${fmt(y, 3)}), f = ${fmt(f(x, y), 3)}. ` + (par ? `<span class="vz-ok">∇f ∥ ∇g: candidato de Lagrange, com ∇f = λ∇g para λ ≈ ${fmt(lam, 3)}.</span>` : `∇f e ∇g não são paralelos: andando pelo vínculo ainda dá para subir ou descer.`) + `<br>No vínculo: <b class="c-rd">máximo ${fmt(ext.max.v, 3)}</b> em (${fmt(ext.max.p[0], 3)}, ${fmt(ext.max.p[1], 3)}) e <b class="c-gr">mínimo ${fmt(ext.min.v, 3)}</b> em (${fmt(ext.min.p[0], 3)}, ${fmt(ext.min.p[1], 3)})${Vc === VS[2] ? " (só no trecho desenhado da reta)" : ""}.`;
  }
  prep();
})();

// ===================================================== CAP 10 · bolinhas rolando (descida do gradiente)
(function () {
  const el = painel("L-bolinhas"); if (!el) return;
  const PRE = [{ n: "Tigela", f: "x^2 + y^2", R: 2, eta: .08 }, { n: "Vale alongado", f: "x^2 + 6y^2", R: 2.5, eta: .06 }, { n: "Quatro buracos", f: "x^4 + y^4 - 2x^2 - 2y^2", R: 1.8, eta: .04 }, { n: "Duas bacias", f: "-(" + SUP[6].f + ")", R: 2.6, eta: .25 }, { n: "Rosenbrock (banana)", f: "(1 - x)^2 + 10(y - x^2)^2", R: 2, eta: .015 }, { n: "Perda de um neurônio L(w, b)", f: "((2x + y - 3)^2 + (x + y - 1)^2 + (y + 1)^2)/3", R: 3, eta: .15 }];
  PRE.forEach(p => p.fn = Expr.xy(p.f));
  let S = PRE[2], bolas = [], eta = S.eta;
  const CORES = [YE, PK, CY, GR, OR, "#c9b8ff", WH, RD];
  UI.chips(el, PRE.map(p => p.n), i => { S = PRE[i]; eta = S.eta; sl.set(eta); prep(); }, 2);
  const sl = UI.slider(UI.row(el), "passo η", .005, .5, .005, eta, v => eta = v, v => fmt(v, 3));
  const r2 = UI.row(el), A = Anim(() => { for (const b of bolas) { if (b.fim) continue; const [gx, gy] = grad(S.fn, ...b.p), q = [b.p[0] - eta * gx, b.p[1] - eta * gy]; if (!q.every(Number.isFinite) || Math.hypot(...q) > S.R * 6) { b.fim = "divergiu"; continue; } b.p = q; b.trilha.push(q); if (Math.hypot(gx, gy) < 1e-4 || b.trilha.length > 600) b.fim = "parou"; } draw(); if (bolas.every(b => b.fim)) return false; });
  A.vis = () => V.T.visivel(); UI.play(r2, A, "Rolar");
  UI.btn(r2, "+ 6 bolinhas aleatórias", () => { for (let i = 0; i < 6; i++) solta((Math.random() * 1.8 - .9) * S.R, (Math.random() * 1.8 - .9) * S.R); A.start(); });
  UI.btn(r2, "limpar", () => { A.stop(); bolas = []; draw(); });
  const G = UI.grid(el), c1 = UI.cel(G), c2 = UI.cel(G);
  const V = Viz3D(c1, { aspect: .85, scene: V => {
    V.surface(S.fn, { n: 40, alpha: .85 }); const B = V.B(), dentro = q => Math.abs(q[0]) <= S.R && Math.abs(q[1]) <= S.R;
    bolas.forEach(b => { const tr = b.trilha.filter(dentro).map(q => [q[0], q[1], clamp(S.fn(...q), B.z[0], B.z[1])]); V.curva(tr, { cor: b.cor, w: 2.2, bias: -.06 }); if (dentro(b.p)) V.bola([...b.p, clamp(S.fn(...b.p), B.z[0], B.z[1])], { cor: b.cor, r: 7 }); });
  } });
  UI.cap(c1, "Cada bolinha anda sempre na direção −∇f (a descida mais íngreme), com passo η. É assim que uma rede neural ajusta os pesos para diminuir o erro.");
  const M = Map2D(c2, { aspect: .85, click: (x, y) => { solta(x, y); A.start(); }, scene: M => bolas.forEach(b => { M.linha(b.trilha, b.cor, 2); M.bola(...b.p, b.cor, 6); }) });
  UI.cap(c2, "Clique no mapa para soltar uma bolinha ali.");
  const out = UI.out(el);
  function solta(x, y) { bolas.push({ p: [x, y], trilha: [[x, y]], cor: CORES[bolas.length % CORES.length], fim: null }); draw(); }
  function prep() { A.stop(); bolas = []; const R = S.R, bx = { x: [-R, R], y: [-R, R] }; V.box(bx.x, bx.y, faixa(S.fn, bx)); M.set(S.fn, bx, { nl: 16 }); [[-.8, .7], [.7, .8], [.2, -.75]].forEach(([a, b]) => solta(a * R, b * R)); draw(); }
  function draw() {
    V.draw(); M.draw();
    out.innerHTML = bolas.length ? bolas.map(b => `<span style="color:${b.cor}">●</span> ${b.fim === "divergiu" ? '<span class="vz-no">divergiu (η grande demais: os passos “pulam” o vale)</span>' : `(${fmt(b.p[0], 2)}, ${fmt(b.p[1], 2)}) f = <b>${fmt(S.fn(...b.p), 3)}</b>${b.fim ? " ✓ parou" : ""} após ${b.trilha.length - 1} passos`}`).join("<br>") + `<br><span class="c-mu">Bolinhas que começam em lugares diferentes podem cair em mínimos diferentes. Aumente η para ver o zigue-zague e, depois, a divergência.</span>` : "Clique no mapa para soltar bolinhas.";
  }
  prep();
})();

// ===================================================== figuras vivas: botão "ver interativo" nas figuras da apostila
(function () {
  const MAPA = { bolas: "L-bolas", curva_vel: "L-curvas", projetil: "L-projetil", hiperbole: "L-hiper", quadricas: "L-fatias", niveis: "L-fatias", caminhos: "L-lim", cortes: "L-parcial", plano_tg: "L-zoom", arvore_cadeia: "L-sombra", grad_niveis: "L-campo", direcional: "L-bussola", taylor: "L-taylor", tres: "L-raiox", lagrange: "L-cerca", descida: "L-bolinhas", neuronio: "L-bolinhas" };
  $$("figure img").forEach(img => {
    const k = (img.getAttribute("src") || "").match(/figs\/(\w+)\.svg/); if (!k || !MAPA[k[1]]) return;
    const alvo = $("#" + MAPA[k[1]]), fig = img.closest("figure"), cap = fig && fig.querySelector("figcaption"); if (!alvo || !cap) return;
    const b = h("button", { class: "fig-viva", type: "button" }, "▶ ver interativo"); cap.appendChild(b);
    b.onclick = () => {
      const seg = m => $(`.seg button[data-mode="${m}"]`), pr = $("#pr");
      if (!pr || pr.offsetParent === null) { const s = seg("split"); if (s && s.offsetParent !== null) s.click(); else seg("pr") && seg("pr").click(); }
      setTimeout(() => { const lab = alvo.closest(".lab"); lab && lab.scrollIntoView({ behavior: "smooth", block: "start" }); }, 120);
    };
  });
})();
