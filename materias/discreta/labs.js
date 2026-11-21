/* SMA0180 · Matemática Discreta: laboratórios interativos.
   Usa os utilitários globais de assets/engine.js ($, $$, h, rnd, shuffle...).
   Cada lab procura seus elementos por id dentro de materias/discreta/index.html (seções .pr-cap). */

// ===================================================== kit
const SV = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" role="img" aria-label="Diagrama"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="arrowhead"/></marker></defs>${body}</svg>`;
const tx = (x, y, s, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || "middle"}" font-size="${o.sz || 14}" class="${o.c || "ds-t"}" dominant-baseline="middle"${o.style ? ` style="${o.style}"` : ""}>${s}</text>`;
const ln = (x1, y1, x2, y2, st = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="edge"${st ? ` style="${st}"` : ""}/>`;
const say = (id, html, cls = "") => { const e = $(id); e.className = "status " + cls; e.innerHTML = html; };
const numIn = id => { const v = parseInt($(id).value, 10); return Number.isFinite(v) ? v : null; };
function Stepper(ids, render) {
  const S = { steps: [], i: 0 };
  S.go = steps => { S.steps = steps; S.i = 0; S.draw(); };
  S.draw = () => { const st = S.steps[S.i]; if (!st) return; render(st); $(ids.pos).textContent = S.steps.length > 1 ? `passo ${S.i + 1} de ${S.steps.length}` : ""; $(ids.prev).disabled = S.i === 0; $(ids.next).disabled = S.i >= S.steps.length - 1; };
  $(ids.prev).onclick = () => { if (S.i > 0) { S.i--; S.draw(); } };
  $(ids.next).onclick = () => { if (S.i < S.steps.length - 1) { S.i++; S.draw(); } };
  return S;
}
// placar simples para treinos
function placar(id) { let a = 0, t = 0; const draw = () => { $(id).textContent = t ? `${a} de ${t}` : ""; }; draw(); return ok => { t++; if (ok) a++; draw(); }; }
// opções clicáveis: [{html, ok}], cb(ok, botao)
function opcoes(box, list, cb) {
  box.innerHTML = ""; delete box.dataset.done;
  list.forEach(o => { const b = h("button", { class: "opt", type: "button" }, o.html); b.onclick = () => { if (box.dataset.done) return; box.dataset.done = 1; b.classList.add(o.ok ? "right" : "wrong"); if (!o.ok) [...box.children].forEach((c, i) => { if (list[i].ok) c.classList.add("right"); }); cb(o.ok, b); }; box.appendChild(b); });
}

// aritmética exata com BigInt
const B = BigInt;
const fmt = v => { const s = String(v), neg = s[0] === "-", d = neg ? s.slice(1) : s; const g = d.length > 4 ? d.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : d; return (neg ? "−" : "") + g; };
function C(n, k) { if (k < 0 || k > n || n < 0) return 0n; k = Math.min(k, n - k); let r = 1n; for (let i = 1; i <= k; i++) r = r * B(n - k + i) / B(i); return r; }
const pw = (n, k) => B(n) ** B(k);
function fall(n, k) { if (k > n) return 0n; let r = 1n; for (let i = 0; i < k; i++) r *= B(n - i); return r; }
const binomH = (n, k) => `<span class="binom"><span class="bp">(</span><span class="bn"><span>${n}</span><span>${k}</span></span><span class="bp">)</span></span>`;
const SUP = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "-": "⁻", ".": "·" };
const sup = s => String(s).split("").map(c => SUP[c] ?? c).join("");
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const gcdB = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const modB = (a, n) => ((a % n) + n) % n;
const mod = (a, n) => ((a % n) + n) % n;
function egcdB(a, b) { let [r0, r1, s0, s1, t0, t1] = [a, b, 1n, 0n, 0n, 1n]; while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; [t0, t1] = [t1, t0 - q * t1]; } return [r0, s0, t0]; }
function isPrime(n) { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }
function modpowSteps(a, x, n) { // BigInt
  const bits = x.toString(2), sq = [modB(a, n)]; for (let i = 1; i < bits.length; i++) sq.push(sq[i - 1] * sq[i - 1] % n);
  let acc = 1n; const used = [];
  for (let i = 0; i < bits.length; i++) if (bits[bits.length - 1 - i] === "1") { acc = acc * sq[i] % n; used.push(i); }
  return { bits, sq, used, r: acc };
}

// ===================================================== CAP 1 · contagem
(function () {
  function calc() {
    const n = Math.max(0, numIn("#ct-n") ?? 0), k = Math.max(0, numIn("#ct-k") ?? 0), o = $("#ct-ord").checked, r = $("#ct-rep").checked;
    let f, v, nome, ex;
    if (o && r) { f = `${n}${sup(k)}`; v = pw(n, k); nome = "listas com repetição"; ex = `senhas de ${k} símbolos com ${n} opções cada`; }
    else if (o) { f = k ? Array.from({ length: Math.min(k, 6) }, (_, i) => n - i).join("·") + (k > 6 ? "···" + (n - k + 1) : "") : "1"; v = fall(n, k); nome = "arranjos (listas sem repetição)"; ex = `${k} cargos distintos para ${n} pessoas`; }
    else if (!r) { f = binomH(n, k); v = C(n, k); nome = "combinações (subconjuntos)"; ex = `comitês de ${k} pessoas entre ${n}`; }
    else { f = binomH(`${n}+${k}−1`, k); v = C(n + k - 1, k); nome = "multiconjuntos (estrelas e barras)"; ex = `${k} camisetas idênticas para ${n} pessoas`; }
    say("#ct-out", `<b>${nome}</b>: ${f} = <b class="mono">${fmt(v)}</b><br><span class="hint">Exemplo: ${ex}.</span>`, "hl");
  }
  ["#ct-n", "#ct-k", "#ct-ord", "#ct-rep"].forEach(s => $(s).addEventListener("input", calc)); calc();

  const BANCO = [
    ["Senhas de 4 dígitos (0 a 9), podendo repetir.", 10, 4, "OR"],
    ["Presidente, vice e tesoureiro (pessoas distintas) num clube de 15.", 15, 3, "O"],
    ["Comitê de 3 pessoas num clube de 15.", 15, 3, "N"],
    ["7 balas idênticas distribuídas entre 4 crianças (pode ficar sem).", 4, 7, "R"],
    ["Distribuir 5 frutas distintas entre 3 crianças, sem restrição.", 3, 5, "OR"],
    ["Mão de 5 cartas de um baralho de 52.", 52, 5, "N"],
    ["Primeira, segunda e terceira carta retiradas de um baralho de 52.", 52, 3, "O"],
    ["Casquinha de 3 bolas com 8 sabores, a ordem não importa e pode repetir sabor.", 8, 3, "R"],
    ["Palavras de 6 letras com o alfabeto de 26 letras.", 26, 6, "OR"],
    ["Pódio (1º, 2º, 3º) numa corrida com 10 atletas.", 10, 3, "O"],
    ["Escolher 4 dos 20 tópicos para revisar.", 20, 4, "N"],
    ["Soluções inteiras não negativas de x₁ + x₂ + x₃ = 9.", 3, 9, "R"],
    ["Funções de um conjunto de 4 elementos num conjunto de 5.", 5, 4, "OR"],
    ["Funções injetoras de {1,2,3} em {1,…,6}.", 6, 3, "O"],
    ["Times de 5 jogadores entre 12 (sem posições).", 12, 5, "N"],
    ["10 camisetas idênticas para 12 monitores.", 12, 10, "R"]
  ];
  let ac = 0, tot = 0;
  $("#ct-new").onclick = () => {
    const [txt, n, k, t] = BANCO[rnd(BANCO.length)];
    $("#ct-q").innerHTML = `<b>${txt}</b>`;
    const ops = [
      { t: "OR", html: `${n}${sup(k)}`, v: pw(n, k) },
      { t: "O", html: `${n}!/(${n}−${k})!`, v: fall(n, k) },
      { t: "N", html: `${binomH(n, k)}`, v: C(n, k) },
      { t: "R", html: `${binomH(n + k - 1, k)}`, v: C(n + k - 1, k) }
    ];
    const nomes = { OR: "ordem importa e pode repetir", O: "ordem importa, sem repetir", N: "sem ordem, sem repetir", R: "sem ordem, com repetição (objetos idênticos)" };
    opcoes($("#ct-opts"), shuffle(ops).map(o => ({ html: `${o.html} = <span class="mono">${fmt(o.v)}</span>`, ok: o.t === t })), ok => {
      tot++; if (ok) ac++;
      say("#ct-st", (ok ? "<b>Certo!</b> " : "<b>Não.</b> ") + `Aqui ${nomes[t]}. Placar: ${ac} de ${tot}.`, ok ? "ok" : "bad");
    });
    say("#ct-st", "Escolha a conta certa.");
  };
  $("#ct-new").onclick();
})();

(function () {
  let path = null;
  function draw() {
    const w = +$("#gr-w").value, hh = +$("#gr-h").value, c = Math.min(52, Math.floor(420 / w)), x0 = 30, y0 = 26;
    $("#gr-wv").textContent = w; $("#gr-hv").textContent = hh;
    if (path && (path.match(/D/g) || []).length !== w) path = null;
    if (path && (path.match(/C/g) || []).length !== hh) path = null;
    let s = "";
    for (let i = 0; i <= w; i++) s += ln(x0 + i * c, y0, x0 + i * c, y0 + hh * c, "stroke:var(--muted);stroke-width:1.6");
    for (let j = 0; j <= hh; j++) s += ln(x0, y0 + j * c, x0 + w * c, y0 + j * c, "stroke:var(--muted);stroke-width:1.6");
    if (path) {
      let x = 0, y = 0, pts = [[x0, y0 + hh * c]];
      for (const ch of path) { if (ch === "D") x++; else y++; pts.push([x0 + x * c, y0 + (hh - y) * c]); }
      s += `<polyline points="${pts.map(p => p.join(",")).join(" ")}" fill="none" style="stroke:var(--bad)" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
    }
    if ($("#gr-cnt").checked) for (let i = 0; i <= w; i++) for (let j = 0; j <= hh; j++) {
      const v = C(i + j, j), X = x0 + i * c, Y = y0 + (hh - j) * c, t = fmt(v), ww = 8 + t.length * 7;
      s += `<rect x="${X - ww / 2}" y="${Y - 9}" width="${ww}" height="18" rx="4" style="fill:var(--panel);stroke:var(--line)" stroke-width="1.5"/>` + tx(X, Y + 1, t, { sz: 11, c: "ds-k" });
    }
    s += `<circle cx="${x0}" cy="${y0 + hh * c}" r="11" class="cell new"/>` + tx(x0, y0 + hh * c + 1, "X", { sz: 12, c: "ds-k" });
    s += `<circle cx="${x0 + w * c}" cy="${y0}" r="11" class="cell on"/>` + tx(x0 + w * c, y0 + 1, "Y", { sz: 12, c: "ds-k" });
    $("#gr-svg").innerHTML = SV(x0 * 2 + w * c, y0 * 2 + hh * c, s);
    say("#gr-st", `Todo caminho tem ${w + hh} passos: ${w} D e ${hh} C. Escolhendo as posições dos C: ${binomH(w + hh, hh)} = <b>${fmt(C(w + hh, hh))}</b> caminhos.` + (path ? `<br>Caminho sorteado: <b class="mono">${path}</b>` : "") + ($("#gr-cnt").checked ? "<br>Cada número é a soma do vizinho de baixo com o da esquerda: é o triângulo de Pascal deitado." : ""), "hl");
  }
  $("#gr-rnd").onclick = () => { const w = +$("#gr-w").value, hh = +$("#gr-h").value; path = shuffle([...Array(w).fill("D"), ...Array(hh).fill("C")]).join(""); draw(); };
  ["#gr-w", "#gr-h", "#gr-cnt"].forEach(s => $(s).addEventListener("input", draw));
  draw();
})();

// ===================================================== CAP 2 · binomiais e funções
(function () {
  let sel = [5, 2];
  function draw() {
    const N = +$("#pa-n").value; $("#pa-nv").textContent = `0 a ${N}`;
    const cw = 42, rh = 34, W = Math.max(380, (N + 1) * cw + 30), cx = W / 2;
    if (sel[0] > N) sel = [N, Math.min(sel[1], N)];
    const [sn, sk] = sel, par = new Set(sn > 0 ? [`${sn - 1},${sk - 1}`, `${sn - 1},${sk}`] : []);
    let s = "";
    for (let n = 0; n <= N; n++) for (let k = 0; k <= n; k++) {
      const x = cx + (k - n / 2) * cw, y = 22 + n * rh, v = fmt(C(n, k));
      const cls = n === sn && k === sk ? "on" : par.has(`${n},${k}`) ? "new" : n === sn ? "mark" : "";
      s += `<g class="pa" data-n="${n}" data-k="${k}" style="cursor:pointer"><rect x="${x - 19}" y="${y - 13}" width="38" height="26" rx="5" class="cell ${cls}"/>` + tx(x, y + 1, v, { sz: v.length > 3 ? 10 : 13, c: cls === "on" || cls === "new" ? "ds-k" : "ds-t" }) + "</g>";
    }
    $("#pa-svg").innerHTML = SV(W, 30 + (N + 1) * rh, s);
    $$("#pa-svg .pa").forEach(g => g.onclick = () => { sel = [+g.dataset.n, +g.dataset.k]; draw(); });
    const terms = []; for (let k = 0; k <= sn; k++) { const c = C(sn, k), xs = sn - k, ys = k; terms.push(`${c > 1n ? fmt(c) : ""}${xs ? "x" + (xs > 1 ? sup(xs) : "") : ""}${ys ? "y" + (ys > 1 ? sup(ys) : "") : ""}` || "1"); }
    let msg = `${binomH(sn, sk)} = <b>${fmt(C(sn, sk))}</b>`;
    if (sn > 0 && sk > 0 && sk < sn) msg += ` = ${binomH(sn - 1, sk - 1)} + ${binomH(sn - 1, sk)} = ${fmt(C(sn - 1, sk - 1))} + ${fmt(C(sn - 1, sk))}: os subconjuntos de ${sk} elementos de {1,…,${sn}} que contêm o ${sn}, mais os que não contêm.`;
    else msg += ": borda do triângulo (só um jeito: pegar nenhum ou todos).";
    msg += `<br>Linha ${sn}: (x + y)${sup(sn)} = ${terms.join(" + ")}. Soma da linha: 2${sup(sn)} = ${fmt(pw(2, sn))}.`;
    say("#pa-st", msg, "hl");
  }
  $("#pa-n").addEventListener("input", draw); draw();
})();

(function () {
  const L = "abcdef";
  function all(s, t) { const out = []; const f = Array(s).fill(0); const tot = t ** s; for (let i = 0; i < tot; i++) { let x = i; for (let j = 0; j < s; j++) { f[j] = x % t; x = Math.floor(x / t); } out.push([...f]); } return out; }
  const tipo = (f, t) => { const inj = new Set(f).size === f.length, sob = new Set(f).size === t; return { inj, sob }; };
  $("#fn-go").onclick = () => {
    const s = Math.min(6, Math.max(1, numIn("#fn-s"))), t = Math.min(6, Math.max(1, numIn("#fn-t")));
    let ni = 0, ns = 0, nb = 0; const fs = all(s, t);
    fs.forEach(f => { const { inj, sob } = tipo(f, t); if (inj) ni++; if (sob) ns++; if (inj && sob) nb++; });
    $("#fn-tab").innerHTML = `<table><tr><th>tipo</th><th>contadas</th><th>fórmula</th></tr>
      <tr><td>todas</td><td>${fs.length}</td><td>t${sup("s")} = ${t}${sup(s)}</td></tr>
      <tr><td>injetoras</td><td>${ni}</td><td>${s <= t ? Array.from({ length: s }, (_, i) => t - i).join("·") : "0 (s &gt; t: casa dos pombos)"}</td></tr>
      <tr><td>sobrejetoras</td><td>${ns}</td><td>${s < t ? "0 (s &lt; t)" : "contadas por força bruta"}</td></tr>
      <tr><td>bijetoras</td><td>${nb}</td><td>${s === t ? `${t}! = ${nb}` : "0 (s ≠ t)"}</td></tr></table>`;
    say("#fn-st", s === t ? "Com |S| = |T|, injetora ⇔ sobrejetora: repare que as contagens coincidem." : "Mude |S| e |T| e compare com as fórmulas.", "hl");
  };
  $("#fn-rnd").onclick = () => {
    const s = Math.min(6, Math.max(1, numIn("#fn-s"))), t = Math.min(6, Math.max(1, numIn("#fn-t")));
    const f = Array.from({ length: s }, () => rnd(t)), { inj, sob } = tipo(f, t);
    const H = 40 + Math.max(s, t) * 40; let g = "";
    const py = (i, n) => 30 + i * 40 + (Math.max(s, t) - n) * 20;
    f.forEach((j, i) => { g += `<line x1="70" y1="${py(i, s)}" x2="248" y2="${py(j, t)}" class="edge" marker-end="url(#ah)"/>`; });
    for (let i = 0; i < s; i++) g += `<circle cx="56" cy="${py(i, s)}" r="14" class="cell"/>` + tx(56, py(i, s) + 1, i + 1, { sz: 13 });
    const im = new Set(f);
    for (let j = 0; j < t; j++) g += `<circle cx="264" cy="${py(j, t)}" r="14" class="cell ${im.has(j) ? "on" : "null"}"/>` + tx(264, py(j, t) + 1, L[j], { sz: 13, c: im.has(j) ? "ds-k" : "ds-t" });
    g += tx(56, H - 8, "S", { sz: 13, c: "ds-m" }) + tx(264, H - 8, "T", { sz: 13, c: "ds-m" });
    $("#fn-svg").innerHTML = SV(320, H, g);
    say("#fn-st", `f = (${f.map((j, i) => `${i + 1}↦${L[j]}`).join(", ")}). ${inj ? "Injetora" : "Não injetora (duas setas no mesmo alvo)"}; ${sob ? "sobrejetora" : "não sobrejetora (alvo cinza sem seta)"}${inj && sob ? ": bijetora!" : "."}`, inj && sob ? "ok" : "hl");
  };
  $("#fn-go").onclick(); $("#fn-rnd").onclick();
})();

// ===================================================== CAP 3 · relações
(function () {
  const U = [1, 2, 3, 4, 5]; let R = new Set();
  const key = (x, y) => x + "," + y;
  const PRE = {
    "equivalência {1,2},{3},{4,5}": (x, y) => (x <= 2 && y <= 2) || (x >= 4 && y >= 4) || x === y,
    "x < y": (x, y) => x < y,
    "x ≤ y": (x, y) => x <= y,
    "x divide y": (x, y) => y % x === 0,
    "x + y é par": (x, y) => (x + y) % 2 === 0,
    "|x − y| ≤ 1": (x, y) => Math.abs(x - y) <= 1,
    "x = y (igualdade)": (x, y) => x === y,
    "vazia": () => false,
    "x ≠ y": (x, y) => x !== y
  };
  Object.keys(PRE).forEach(k => $("#rl-pre").appendChild(h("option", { value: k }, k)));
  const load = () => { R = new Set(); const f = PRE[$("#rl-pre").value]; U.forEach(x => U.forEach(y => { if (f(x, y)) R.add(key(x, y)); })); draw(); };
  const has = (x, y) => R.has(key(x, y));
  function analyze() {
    const out = {};
    const nr = U.find(x => !has(x, x)); out.ref = nr === undefined ? [true] : [false, `${nr} ≁ ${nr}`];
    let c = null; U.forEach(x => U.forEach(y => { if (!c && has(x, y) && !has(y, x)) c = `${x} ∼ ${y} mas ${y} ≁ ${x}`; })); out.sim = c ? [false, c] : [true];
    c = null; U.forEach(x => U.forEach(y => { if (!c && x !== y && has(x, y) && has(y, x)) c = `${x} ∼ ${y} e ${y} ∼ ${x}`; })); out.anti = c ? [false, c] : [true];
    c = null; U.forEach(x => U.forEach(y => U.forEach(z => { if (!c && has(x, y) && has(y, z) && !has(x, z)) c = `${x} ∼ ${y}, ${y} ∼ ${z}, mas ${x} ≁ ${z}`; }))); out.tra = c ? [false, c] : [true];
    return out;
  }
  function draw() {
    const c = 50, ox = 40, H = 300; let s = "";
    s += ln(ox, H - 30, ox + 5.6 * c, H - 30) + ln(ox, H - 30, ox, 10);
    s += `<line x1="${ox + c}" y1="${H - 30 - c}" x2="${ox + 5 * c}" y2="${H - 30 - 5 * c}" style="stroke:var(--muted)" stroke-dasharray="4 4" stroke-width="1.5"/>`;
    U.forEach(i => { s += tx(ox + i * c, H - 14, i, { sz: 13, c: "ds-m" }) + tx(ox - 14, H - 30 - i * c, i, { sz: 13, c: "ds-m" }); });
    U.forEach(x => U.forEach(y => { const on = has(x, y); s += `<circle class="rp cell ${on ? "on" : "null"}" data-x="${x}" data-y="${y}" cx="${ox + x * c}" cy="${H - 30 - y * c}" r="${on ? 13 : 8}" style="cursor:pointer"/>`; }));
    s += tx(ox + 5.5 * c, H - 44, "x", { sz: 13, c: "ds-m" }) + tx(ox + 14, 16, "y", { sz: 13, c: "ds-m" });
    $("#rl-svg").innerHTML = SV(ox + 5.8 * c, H, s);
    $$("#rl-svg .rp").forEach(p => p.onclick = () => { const k = key(p.dataset.x, p.dataset.y); R.has(k) ? R.delete(k) : R.add(k); draw(); });
    const a = analyze(), row = (n, v) => `<tr><td>${n}</td><td>${v[0] ? "✓" : "✗"}</td><td>${v[0] ? "" : v[1]}</td></tr>`;
    $("#rl-props").innerHTML = `<table><tr><th>propriedade</th><th></th><th>contraexemplo</th></tr>${row("reflexiva", a.ref)}${row("simétrica", a.sim)}${row("antissimétrica", a.anti)}${row("transitiva", a.tra)}</table>`;
    let msg = "";
    if (a.ref[0] && a.sim[0] && a.tra[0]) {
      const cls = [], seen = new Set(); U.forEach(x => { if (seen.has(x)) return; const cl = U.filter(y => has(x, y)); cl.forEach(y => seen.add(y)); cls.push(`{${cl.join(", ")}}`); });
      msg = `<b>Relação de equivalência.</b> Classes: ${cls.join(", ")}. Repare nos blocos quadrados sobre a diagonal.`;
    } else if (a.ref[0] && a.anti[0] && a.tra[0]) {
      const tot = U.every(x => U.every(y => has(x, y) || has(y, x)));
      msg = `<b>Ordem ${tot ? "total" : "parcial"}</b> (reflexiva, antissimétrica e transitiva)${tot ? ": quaisquer dois elementos são comparáveis." : ". Há pares não comparáveis."}`;
    } else msg = "Nem equivalência nem ordem parcial. Clique nos pontos para mudar a relação.";
    say("#rl-st", msg + ` (${R.size} pares marcados)`, "hl");
  }
  $("#rl-pre").onchange = load; $("#rl-clr").onclick = () => { R = new Set(); draw(); };
  load();
})();

(function () {
  function go(sort) {
    const k = Math.max(0, Math.min(15, numIn("#eb-k") ?? 0)), n = Math.max(1, Math.min(8, numIn("#eb-n") ?? 1)), mn = $("#eb-min").checked;
    if (mn && k < n) { $("#eb-svg").innerHTML = ""; say("#eb-st", `Impossível dar pelo menos 1 a cada um dos ${n} destinos com só ${k} objetos: 0 maneiras (e ${binomH(k - 1, n - 1)} = 0).`, "bad"); return; }
    const kk = mn ? k - n : k;
    // sorteia posições das barras entre kk + n − 1
    const pos = shuffle([...Array(kk + n - 1).keys()]).slice(0, n - 1).sort((a, b) => a - b);
    const seq = []; let bi = 0; for (let i = 0; i < kk + n - 1; i++) { if (bi < pos.length && pos[bi] === i) { seq.push("|"); bi++; } else seq.push("*"); }
    const dist = seq.join("").split("|").map(g => g.length + (mn ? 1 : 0));
    const fin = []; dist.forEach((d, i) => { for (let j = 0; j < d; j++) fin.push("*"); if (i < n - 1) fin.push("|"); });
    const cw = Math.min(34, Math.floor(520 / Math.max(1, fin.length))); let s = "", x = 10;
    fin.forEach(ch => { if (ch === "*") s += `<rect x="${x}" y="20" width="${cw - 4}" height="${cw - 4}" rx="4" class="cell new"/>` + tx(x + (cw - 4) / 2, 20 + (cw - 4) / 2 + 1, "★", { sz: cw * .5, c: "ds-k" }); else s += `<rect x="${x + cw / 2 - 5}" y="12" width="8" height="${cw + 12}" rx="2" style="fill:var(--ink)"/>`; x += cw; });
    $("#eb-svg").innerHTML = SV(Math.max(200, x + 10), cw + 40, s);
    const tot = mn ? C(k - 1, n - 1) : C(n + k - 1, k);
    say("#eb-st", `Distribuição: <b class="mono">(${dist.join(", ")})</b>. ` + (mn ? `Pelo menos 1 para cada: dê 1 a cada um e distribua os ${k - n} restantes. Total: ${binomH(k - 1, n - 1)} = <b>${fmt(tot)}</b>.` : `${k} estrelas e ${n - 1} barras em ${k + n - 1} posições: ${binomH(n + k - 1, k)} = <b>${fmt(tot)}</b> distribuições.`), "hl");
  }
  $("#eb-rnd").onclick = () => go(); ["#eb-k", "#eb-n", "#eb-min"].forEach(s => $(s).addEventListener("input", () => go()));
  go();
})();

// ===================================================== CAP 4 · aritmética modular
(function () {
  $("#eu-go").onclick = () => {
    let a = numIn("#eu-a"), n = numIn("#eu-n");
    if (a === null || n === null || n < 2) { say("#eu-st", "Use n ≥ 2.", "bad"); return; }
    const a0 = a; a = mod(a, n); const steps = [];
    let x = n, y = a; while (y !== 0) { const q = Math.floor(x / y), r = x % y; steps.push({ x, q, y, r }); x = y; y = r; }
    const g = x;
    let tb = `<table><tr><th>passo</th><th>divisão</th></tr>` + (a0 !== a ? `<tr><td>0</td><td>${a0} mod ${n} = ${a}</td></tr>` : "");
    steps.forEach((s, i) => { tb += `<tr class="${s.r === 0 ? "" : i === steps.length - 2 ? "hl" : ""}"><td>${i + 1}</td><td class="mono">${s.x} = ${s.q}·${s.y} + ${s.r}</td></tr>`; });
    $("#eu-down").innerHTML = tb + "</table>";
    const up = $("#eu-up"); up.innerHTML = "";
    if (a === 0) { say("#eu-st", `a ≡ 0 (mod ${n}): mdc = ${n}, sem inverso.`, "bad"); return; }
    if (steps.length === 1) { up.innerHTML = `<div>${a} divide ${n}: mdc = ${a} = 0·${n} + 1·${a}</div>`; say("#eu-st", a === 1 ? `mdc = 1 e o inverso de 1 é 1.` : `mdc(${n}, ${a}) = ${a} ≠ 1: ${a} <b>não</b> tem inverso em Z<sub>${n}</sub>.`, a === 1 ? "ok" : "bad"); return; }
    // subindo
    const m = steps.length - 2; let cx = 1, cy = -steps[m].q; const L = [];
    const term = (c, v, first) => { const s = c < 0 ? " − " : first ? "" : " + "; const ab = Math.abs(c); return (first && c < 0 ? "−" : s) + (ab === 1 ? "" : ab + "·") + v; };
    L.push(`${g} = ${steps[m].x} − ${steps[m].q}·${steps[m].y}`);
    for (let i = m - 1; i >= 0; i--) {
      const s = steps[i];
      L.push(`  = ${term(cx, s.y, true)}${term(cy, `(${s.x} − ${s.q}·${s.y})`)}`);
      const nx = cy, ny = cx - cy * s.q; cx = nx; cy = ny;
      L.push(`  = ${term(cx, s.x, true)}${term(cy, s.y)}`);
    }
    L.forEach(l => up.appendChild(h("div", {}, l)));
    const t = cy, inv = mod(t, n);
    if (g === 1) say("#eu-st", `mdc(${n}, ${a}) = 1. Bézout: ${cx}·${n} + ${t}·${a} = 1, logo ${t}·${a} ≡ 1 (mod ${n}). <b>Inverso de ${a0} em Z<sub>${n}</sub>: ${inv}</b> (confira: ${a}·${inv} = ${a * inv} = ${Math.floor(a * inv / n)}·${n} + 1).`, "ok");
    else say("#eu-st", `mdc(${n}, ${a}) = <b>${g}</b> ≠ 1 (Bézout: ${cx}·${n} + ${t}·${a} = ${g}). Então ${a0} <b>não tem inverso</b> em Z<sub>${n}</sub>.`, "bad");
  };
  $("#eu-go").onclick();
})();

(function () {
  function draw() {
    const n = +$("#zn-n").value, add = $("#zn-add").checked; $("#zn-nv").textContent = n;
    const inv = []; for (let a = 0; a < n; a++) if (gcd(a, n) === 1 && n > 1) inv.push(a);
    let t = `<table><tr><th>${add ? "+" : "·"}<sub>${n}</sub></th>${[...Array(n).keys()].map(j => `<th>${j}</th>`).join("")}</tr>`;
    for (let i = 0; i < n; i++) {
      t += `<tr class="${!add && inv.includes(i) ? "hl" : ""}"><th>${i}</th>`;
      for (let j = 0; j < n; j++) { const v = add ? (i + j) % n : (i * j) % n; const st = !add && v === 1 ? ' style="font-weight:800;outline:2px solid var(--line)"' : !add && v === 0 && i && j ? ' style="color:var(--bad);font-weight:700"' : ""; t += `<td${st}>${v}</td>`; }
      t += "</tr>";
    }
    $("#zn-tab").innerHTML = t + "</table>";
    if (add) { say("#zn-st", `Na soma, toda linha é uma permutação de Z<sub>${n}</sub>: x + a = b sempre tem solução única.`, "hl"); return; }
    const pairs = inv.map(a => `${a}⁻¹ = ${inv.find(b => (a * b) % n === 1)}`);
    say("#zn-st", `Linhas destacadas: os <b>${inv.length}</b> invertíveis (mdc(a, ${n}) = 1): ${pairs.join(", ")}. Sem inverso: <b>${n - inv.length}</b>. ${isPrime(n) ? `${n} é primo: todo não nulo é invertível.` : `Em vermelho, zeros “escondidos”: produtos de não nulos que dão 0.`}`, "hl");
  }
  ["#zn-n", "#zn-add"].forEach(s => $(s).addEventListener("input", draw)); draw();
})();

(function () {
  const shift = (s, k) => s.toUpperCase().replace(/[A-Z]/g, c => String.fromCharCode(65 + mod(c.charCodeAt(0) - 65 + k, 26)));
  const draw = () => { const k = +$("#cs-k").value; $("#cs-kv").textContent = `+${k} (ou −${(26 - k) % 26})`; $("#cs-out").textContent = shift($("#cs-in").value, k); };
  $("#cs-in").addEventListener("input", draw); $("#cs-k").addEventListener("input", draw);
  $("#cs-all").onclick = () => { const l = $("#cs-log"); l.innerHTML = ""; for (let k = 0; k < 26; k++) l.appendChild(h("div", {}, `<b>+${String(k).padStart(2, "0")}</b>  ${shift($("#cs-in").value, k)}`)); };
  draw();
})();

// ===================================================== CAP 5 · Fermat, TCR, RSA
(function () {
  let K = null;
  function stepsTable(base, ex, n, label) {
    const r = modpowSteps(base, ex, n);
    let t = `<table><tr><th>i</th><th>bit de ${fmt(ex)}</th><th>${label}^(2^i) mod ${fmt(n)}</th></tr>`;
    r.sq.forEach((v, i) => { const bit = r.bits[r.bits.length - 1 - i]; t += `<tr class="${bit === "1" ? "hl" : ""}"><td>${i}</td><td>${bit}</td><td class="mono">${fmt(v)}</td></tr>`; });
    t += "</table>";
    return { t, r };
  }
  $("#rs-mk").onclick = () => {
    const p = numIn("#rs-p"), q = numIn("#rs-q"), e = numIn("#rs-e");
    if (!isPrime(p) || !isPrime(q) || p === q) { K = null; say("#rs-keys", "p e q precisam ser primos distintos.", "bad"); return; }
    const n = B(p) * B(q), phi = B(p - 1) * B(q - 1), E = B(e);
    const [g, , t] = egcdB(phi, modB(E, phi));
    if (g !== 1n) { K = null; say("#rs-keys", `mdc(e, (p−1)(q−1)) = mdc(${e}, ${fmt(phi)}) = ${g} ≠ 1: escolha outro e.`, "bad"); return; }
    const d = modB(t, phi); K = { n, e: E, d, phi };
    say("#rs-keys", `n = ${p}·${q} = <b>${fmt(n)}</b>; (p−1)(q−1) = <b>${fmt(phi)}</b>; d = e⁻¹ mod ${fmt(phi)} = <b>${fmt(d)}</b> (e·d = ${fmt(E * d)} = ${fmt(E * d / phi)}·${fmt(phi)} + 1).<br>Pública: (n, e) = (${fmt(n)}, ${e}). Privada: d = ${fmt(d)}.`, "ok");
  };
  const run = (enc) => {
    if (!K) $("#rs-mk").onclick(); if (!K) return;
    const v = B(numIn(enc ? "#rs-x" : "#rs-y") ?? 0);
    if (v < 0n || v >= K.n) { say("#rs-st", `O número precisa estar entre 0 e n − 1 = ${fmt(K.n - 1n)}.`, "bad"); return; }
    const ex = enc ? K.e : K.d, { t, r } = stepsTable(v, ex, K.n, enc ? "x" : "y");
    $("#rs-steps").innerHTML = t;
    const prods = r.used.map(i => `${enc ? "x" : "y"}^${2 ** i}`).join(" · ");
    if (enc) $("#rs-y").value = String(r.r); else $("#rs-x").value = String(r.r);
    say("#rs-st", `${fmt(ex)} = ${r.bits}₂, então ${enc ? "y = x" : "x = y"}${sup(fmt(ex).replace(/ /g, ""))} ≡ ${prods} ≡ <b>${fmt(r.r)}</b> (mod ${fmt(K.n)}). ${r.sq.length - 1} quadrados e ${Math.max(0, r.used.length - 1)} produtos.`, "ok");
  };
  $("#rs-enc").onclick = () => run(true); $("#rs-dec").onclick = () => run(false);
  $("#rs-mk").onclick();
})();

(function () {
  $("#qr-go").onclick = () => {
    const a = B(numIn("#qr-a") ?? 0), x = B(Math.max(0, numIn("#qr-x") ?? 0)), n = B(Math.max(2, numIn("#qr-n") ?? 2));
    if (x === 0n) { $("#qr-tab").innerHTML = ""; say("#qr-st", "a⁰ = 1.", "ok"); return; }
    const r = modpowSteps(a, x, n);
    let t = `<table><tr><th>i</th><th>2^i</th><th>bit</th><th>a^(2^i) mod ${n}</th><th>como</th></tr>`;
    r.sq.forEach((v, i) => { const bit = r.bits[r.bits.length - 1 - i]; const prev = i ? r.sq[i - 1] : null; t += `<tr class="${bit === "1" ? "hl" : ""}"><td>${i}</td><td>${2 ** i}</td><td>${bit}</td><td class="mono"><b>${fmt(v)}</b></td><td class="mono">${i ? `${fmt(prev)}² = ${fmt(prev * prev)}` : `${fmt(a)} mod ${n}`}</td></tr>`; });
    $("#qr-tab").innerHTML = t + "</table>";
    let fer = "";
    const nn = Number(n); if (nn < 1e7 && isPrime(nn) && modB(a, n) !== 0n) fer = `<br>Atalho de Fermat (${nn} é primo): expoente ${fmt(x)} mod ${nn - 1} = ${fmt(x % B(nn - 1))}, e a${sup(String(x % B(nn - 1)))} mod ${nn} dá o mesmo resultado.`;
    say("#qr-st", `x = ${fmt(x)} = ${r.bits}₂ = ${r.used.map(i => 2 ** i).reverse().join(" + ")}. Resultado: ${r.used.map(i => fmt(r.sq[i])).join(" · ")} ≡ <b>${fmt(r.r)}</b>. Multiplicações: ${r.sq.length - 1} quadrados + ${Math.max(0, r.used.length - 1)} produtos = ${r.sq.length - 1 + Math.max(0, r.used.length - 1)}, contra ${fmt(x - 1n)} no método ingênuo.` + fer, "ok");
  };
  $("#qr-go").onclick();
})();

(function () {
  $("#tc-go").onclick = () => {
    const m = Math.max(2, numIn("#tc-m") ?? 2), n = Math.max(2, numIn("#tc-n") ?? 2), a = mod(numIn("#tc-a") ?? 0, m), b = mod(numIn("#tc-b") ?? 0, n);
    const g = gcd(m, n), l = m / g * n;
    const cand = []; for (let x = a; x < Math.min(l, 400) + m && cand.length < 40; x += m) cand.push(x);
    $("#tc-grid").innerHTML = `<p class="hint">Candidatos com x ≡ ${a} (mod ${m}); destacados os que também deixam resto ${b} por ${n}.</p><div class="chips">${cand.map(x => `<span class="chip" style="${x % n === b ? "background:var(--mat);font-weight:800" : ""}">${x} <small style="opacity:.6">(${x % n})</small></span>`).join("")}</div>`;
    let sol = -1; for (let x = 0; x < l; x++) if (x % m === a && x % n === b) { sol = x; break; }
    if (sol < 0) say("#tc-st", `<b>Sem solução.</b> mdc(${m}, ${n}) = ${g} e ${a} ≢ ${b} (mod ${g}): as duas condições brigam módulo ${g}.`, "bad");
    else say("#tc-st", `x ≡ <b>${sol}</b> (mod ${l}). ` + (g === 1 ? `Como mdc(${m}, ${n}) = 1, a solução é única módulo ${m}·${n} = ${l} (TCR). Todas: x = ${sol} + ${l}k.` : `mdc(${m}, ${n}) = ${g} ≠ 1: há solução porque ${a} ≡ ${b} (mod ${g}), mas ela é única só módulo mmc = ${l}, não módulo ${m * n}.`), "ok");
  };
  $("#tc-go").onclick();
})();

// ===================================================== CAP 6 · lógica
const Logica = (function () {
  function tokens(s) {
    const T = []; let i = 0;
    const map = [["<->", "iff"], ["<=>", "iff"], ["⇔", "iff"], ["↔", "iff"], ["->", "imp"], ["=>", "imp"], ["⇒", "imp"], ["→", "imp"], ["~", "not"], ["!", "not"], ["¬", "not"], ["&", "and"], ["∧", "and"], ["|", "or"], ["∨", "or"], ["^", "xor"], ["⊕", "xor"], ["(", "("], [")", ")"]];
    while (i < s.length) {
      if (/\s/.test(s[i])) { i++; continue; }
      const m = map.find(([k]) => s.startsWith(k, i)); if (m) { T.push(m[1]); i += m[0].length; continue; }
      if (/[a-z]/.test(s[i])) { T.push({ v: s[i] }); i++; continue; }
      if (s[i] === "V" || s[i] === "T" || s[i] === "1") { T.push({ c: true }); i++; continue; }
      if (s[i] === "F" || s[i] === "0") { T.push({ c: false }); i++; continue; }
      throw new Error(`símbolo inesperado “${s[i]}”`);
    }
    return T;
  }
  function parse(s) {
    const T = tokens(s); let p = 0;
    const peek = () => T[p], eat = t => { if (T[p] !== t) throw new Error(`esperava “${t}”`); p++; };
    const iff = () => { let l = imp(); while (peek() === "iff") { p++; l = { op: "iff", l, r: imp() }; } return l; };
    const imp = () => { const l = or(); if (peek() === "imp") { p++; return { op: "imp", l, r: imp() }; } return l; };
    const or = () => { let l = and(); while (peek() === "or" || peek() === "xor") { const op = T[p++]; l = { op, l, r: and() }; } return l; };
    const and = () => { let l = not(); while (peek() === "and") { p++; l = { op: "and", l, r: not() }; } return l; };
    const not = () => { if (peek() === "not") { p++; return { op: "not", l: not() }; } return atom(); };
    const atom = () => { const t = peek(); if (t === "(") { p++; const e = iff(); eat(")"); return e; } if (t && typeof t === "object" && t.v) { p++; return { v: t.v }; } if (t && typeof t === "object" && "c" in t) { p++; return { c: t.c }; } throw new Error("expressão incompleta"); };
    const e = iff(); if (p < T.length) throw new Error("sobrou algo no fim (parênteses?)"); return e;
  }
  const SYM = { and: "∧", or: "∨", xor: "⊕", imp: "⇒", iff: "⇔" };
  const PREC = { iff: 1, imp: 2, or: 3, xor: 3, and: 4, not: 5 };
  function show(e, parent = 0) {
    if (e.v) return e.v; if ("c" in e) return e.c ? "V" : "F";
    if (e.op === "not") return "¬" + show(e.l, 5);
    const s = `${show(e.l, PREC[e.op] + (e.op === "imp" ? 1 : 0))} ${SYM[e.op]} ${show(e.r, PREC[e.op] + (e.op === "imp" ? 0 : 1))}`;
    return PREC[e.op] < parent ? `(${s})` : s;
  }
  function ev(e, env) {
    if (e.v) return env[e.v]; if ("c" in e) return e.c;
    const a = ev(e.l, env); if (e.op === "not") return !a; const b = ev(e.r, env);
    return { and: a && b, or: a || b, xor: a !== b, imp: !a || b, iff: a === b }[e.op];
  }
  function vars(e, S = new Set()) { if (e.v) S.add(e.v); if (e.l) vars(e.l, S); if (e.r) vars(e.r, S); return S; }
  function subs(e, out = []) { if (e.l) subs(e.l, out); if (e.r) subs(e.r, out); if (e.op) { const k = show(e); if (!out.find(o => o.k === k)) out.push({ k, e }); } return out; }
  return { parse, show, ev, vars, subs };
})();

(function () {
  let last = "#tv-a";
  ["#tv-a", "#tv-b"].forEach(s => $(s).addEventListener("focus", () => last = s));
  [["¬", "~"], ["∧", " & "], ["∨", " | "], ["⊕", " ^ "], ["⇒", " -> "], ["⇔", " <-> "], ["(", "("], [")", ")"]].forEach(([l, ins]) => {
    const b = h("button", { class: "btn small", type: "button" }, l);
    b.onclick = () => { const el = $(last), i = el.selectionStart ?? el.value.length; el.value = el.value.slice(0, i) + ins + el.value.slice(el.selectionEnd ?? i); el.focus(); el.selectionStart = el.selectionEnd = i + ins.length; };
    $("#tv-keys").appendChild(b);
  });
  $("#tv-go").onclick = () => {
    let A, Bx = null;
    try { A = Logica.parse($("#tv-a").value); } catch (e) { say("#tv-st", "Expressão 1: " + e.message, "bad"); return; }
    if ($("#tv-b").value.trim()) { try { Bx = Logica.parse($("#tv-b").value); } catch (e) { say("#tv-st", "Expressão 2: " + e.message, "bad"); return; } }
    const V = [...new Set([...Logica.vars(A), ...(Bx ? Logica.vars(Bx) : [])])].sort();
    if (V.length > 5) { say("#tv-st", "Use no máximo 5 variáveis (32 linhas).", "bad"); return; }
    let cols = Logica.subs(A); if (Bx) Logica.subs(Bx).forEach(c => { if (!cols.find(o => o.k === c.k)) cols.push(c); });
    const kA = Logica.show(A), kB = Bx ? Logica.show(Bx) : null;
    if (cols.length > 7) cols = cols.filter(c => c.k === kA || c.k === kB || cols.length < 8);
    let t = `<table><tr>${V.map(v => `<th>${v}</th>`).join("")}${cols.map(c => `<th style="${c.k === kA || c.k === kB ? "background:var(--mat);color:#121212" : ""}">${c.k}</th>`).join("")}</tr>`;
    let allA = true, anyA = false, eq = true, diff = null;
    const N = 2 ** V.length;
    for (let r = 0; r < N; r++) {
      const env = {}; V.forEach((v, i) => env[v] = !((r >> (V.length - 1 - i)) & 1));
      const a = Logica.ev(A, env); allA = allA && a; anyA = anyA || a;
      let rowDiff = false; if (Bx) { const b = Logica.ev(Bx, env); if (a !== b) { eq = false; rowDiff = true; if (!diff) diff = V.map(v => `${v} = ${env[v] ? "V" : "F"}`).join(", "); } }
      t += `<tr class="${rowDiff ? "hl" : ""}">${V.map(v => `<td>${env[v] ? "V" : "F"}</td>`).join("")}${cols.map(c => { const x = Logica.ev(c.e, env); return `<td style="${c.k === kA || c.k === kB ? "font-weight:800" : ""}${x ? "" : ";color:var(--muted)"}">${x ? "V" : "F"}</td>`; }).join("")}</tr>`;
    }
    $("#tv-tab").innerHTML = t + "</table>";
    const cls = allA ? "uma <b>tautologia</b> (sempre V)" : !anyA ? "uma <b>contradição</b> (sempre F)" : "contingente (às vezes V, às vezes F)";
    let msg = `${N} linhas (2${sup(V.length)}). A expressão 1 é ${cls}.`;
    if (Bx) msg += eq ? ` <b>As duas são equivalentes</b>: colunas finais iguais em todas as linhas.` : ` <b>Não são equivalentes</b>: diferem, por exemplo, em ${diff} (linhas destacadas).`;
    say("#tv-st", msg, Bx ? (eq ? "ok" : "bad") : "hl");
  };
  $("#tv-go").onclick();
})();

(function () {
  const P = {
    "Nem todo aluno que estudou passou": [
      ["¬∀a (e(a) ⇒ p(a))", "Frase original negada: “não é verdade que todo aluno que estudou passou”."],
      ["∃a ¬(e(a) ⇒ p(a))", "¬∀ vira ∃¬."],
      ["∃a ¬(¬e(a) ∨ p(a))", "Troque a implicação: e ⇒ p ≡ ¬e ∨ p."],
      ["∃a (e(a) ∧ ¬p(a))", "De Morgan e dupla negação. Em português: algum aluno estudou e não passou."]],
    "Para todo x existe y maior que x": [
      ["¬∀x ∃y (y > x)", "Negando a frase toda."],
      ["∃x ¬∃y (y > x)", "¬∀ vira ∃¬."],
      ["∃x ∀y ¬(y > x)", "¬∃ vira ∀¬."],
      ["∃x ∀y (y ≤ x)", "Existe um x maior ou igual a todos (um máximo). Nos inteiros é falsa, então a original é verdadeira."]],
    "Definição de limite (ε, δ)": [
      ["¬∀ε>0 ∃δ>0 ∀x (|x| < δ ⇒ |f(x)| < ε)", "Negando “f(x) → 0 quando x → 0”."],
      ["∃ε>0 ¬∃δ>0 ∀x (…)", "¬∀ vira ∃¬ (o “ε > 0” é o universo e não muda)."],
      ["∃ε>0 ∀δ>0 ¬∀x (|x| < δ ⇒ |f(x)| < ε)", "¬∃ vira ∀¬."],
      ["∃ε>0 ∀δ>0 ∃x ¬(|x| < δ ⇒ |f(x)| < ε)", "¬∀ vira ∃¬."],
      ["∃ε>0 ∀δ>0 ∃x (|x| < δ ∧ |f(x)| ≥ ε)", "¬(p ⇒ q) ≡ p ∧ ¬q."]],
    "Lista 05, ex. 20 (polinômios)": [
      ["¬∃n (n > 0 ∧ ∀m (m > n ⇒ ∀p (grau p = m ⇒ ¬∃x∈ℝ p(x) = 0)))", "“Não é o caso que exista n > 0 tal que, para todo m > n, toda equação de grau m não tem raiz real.”"],
      ["∀n ¬(n > 0 ∧ ∀m (…))", "¬∃ vira ∀¬."],
      ["∀n (n ≤ 0 ∨ ¬∀m (m > n ⇒ …))", "De Morgan."],
      ["∀n (n ≤ 0 ∨ ∃m (m > n ∧ ¬∀p (grau p = m ⇒ ¬∃x p(x) = 0)))", "¬∀ vira ∃¬ e ¬(a ⇒ b) ≡ a ∧ ¬b."],
      ["∀n (n ≤ 0 ∨ ∃m (m > n ∧ ∃p (grau p = m ∧ ∃x∈ℝ p(x) = 0)))", "Mais uma vez. Em português: para todo inteiro n, ou n ≤ 0, ou existe m > n e um polinômio de grau m com raiz real."]],
    "Existe um único primo par": [
      ["¬∃x (p(x) ∧ q(x) ∧ ∀y ((p(y) ∧ q(y)) ⇒ y = x))", "Negando “existe um, e só um, primo par”."],
      ["∀x ¬(p(x) ∧ q(x) ∧ ∀y (…))", "¬∃ vira ∀¬."],
      ["∀x (¬(p(x) ∧ q(x)) ∨ ¬∀y (…))", "De Morgan."],
      ["∀x ((p(x) ∧ q(x)) ⇒ ∃y (p(y) ∧ q(y) ∧ y ≠ x))", "Reescrevendo como implicação: todo primo par tem outro primo par diferente dele (ou seja: nenhum ou pelo menos dois)."]]
  };
  Object.keys(P).forEach(k => $("#ng-pre").appendChild(h("option", { value: k }, k)));
  const S = Stepper({ pos: "#ng-pos", prev: "#ng-prev", next: "#ng-next" }, st => { $("#ng-f").textContent = st[0]; say("#ng-st", st[1], "hl"); });
  $("#ng-pre").onchange = () => S.go(P[$("#ng-pre").value]); $("#ng-pre").onchange();
})();

// ===================================================== CAP 7 · demonstrações
(function () {
  const F = [
    ["chove", "não chove", "a rua fica molhada", "a rua não fica molhada"],
    ["n é múltiplo de 4", "n não é múltiplo de 4", "n é par", "n é ímpar"],
    ["a mangueira tem 18 m", "a mangueira não tem 18 m", "ela alcança os tomateiros", "ela não alcança os tomateiros"],
    ["x > 2", "x ≤ 2", "x² > 4", "x² ≤ 4"],
    ["George caminha", "George não caminha", "Mary caminha", "Mary não caminha"],
    ["o grafo é uma árvore", "o grafo não é uma árvore", "ele é conexo", "ele não é conexo"],
    ["André pede um poema", "André não pede um poema", "Pamela recita", "Pamela não recita"],
    ["n é primo e maior que 2", "n não é (primo e maior que 2)", "n é ímpar", "n é par"]
  ];
  const marca = placar("#rc-sc");
  $("#rc-new").onclick = () => {
    const [p, np, q, nq] = F[rnd(F.length)], forma = rnd(3), up = s => /^[a-z]\b/.test(s) ? s : s[0].toUpperCase() + s.slice(1);
    const orig = forma === 0 ? `Se ${p}, então ${q}.` : forma === 1 ? `${up(p)} somente se ${q}.` : `${up(q)} se ${p}.`;
    const ops = { contrapositiva: `Se ${nq}, então ${np}.`, recíproca: `Se ${q}, então ${p}.`, inversa: `Se ${np}, então ${nq}.`, negação: `${up(p)} e ${nq}.` };
    const perg = [["Qual é <b>equivalente</b> à frase?", "contrapositiva"], ["Qual é a <b>recíproca</b>?", "recíproca"], ["Qual é a <b>negação</b>?", "negação"], ["Qual é a <b>inversa</b>?", "inversa"]][rnd(4)];
    $("#rc-q").innerHTML = `Frase: <b>“${orig}”</b><br>${perg[0]}`;
    opcoes($("#rc-opts"), shuffle(Object.entries(ops)).map(([k, v]) => ({ html: v, ok: k === perg[1] })), ok => {
      marca(ok);
      say("#rc-st", (ok ? "<b>Certo.</b> " : "<b>Não.</b> ") + `A frase é “${p} ⇒ ${q}”${forma ? (forma === 1 ? " (“somente se” introduz a conclusão)" : " (“se” introduz a hipótese, mesmo vindo depois)") : ""}. Contrapositiva ¬q ⇒ ¬p (equivalente); recíproca q ⇒ p; inversa ¬p ⇒ ¬q; negação p ∧ ¬q.`, ok ? "ok" : "bad");
    });
    say("#rc-st", "Escolha uma opção.");
  };
  $("#rc-new").onclick();
})();

(function () {
  const P = [
    ["n² + n + 41 é primo, para todo n ≥ 0", 0, n => isPrime(n * n + n + 41), n => `${n}² + ${n} + 41 = ${n * n + n + 41}`],
    ["2ⁿ > n², para todo n ≥ 1", 1, n => 2 ** n > n * n, n => `2${sup(n)} = ${2 ** n} vs ${n}² = ${n * n}`],
    ["2ⁿ > n², para todo n ≥ 5", 5, n => 2 ** n > n * n, n => `2${sup(n)} = ${2 ** n} vs ${n * n}`],
    ["para todo primo n, 12 e n³ − n² + n têm fator comum", 2, n => !isPrime(n) || gcd(12, n ** 3 - n * n + n) > 1, n => `${n}³ − ${n}² + ${n} = ${n ** 3 - n * n + n}, mdc com 12 = ${gcd(12, n ** 3 - n * n + n)}`],
    ["se n² é múltiplo de 4, então n é múltiplo de 4", 1, n => (n * n) % 4 !== 0 || n % 4 === 0, n => `${n}² = ${n * n}`],
    ["se n é primo, 2ⁿ − 1 é primo", 2, n => !isPrime(n) || n > 40 || isPrime(2 ** n - 1), n => `2${sup(n)} − 1 = ${2 ** n - 1}`],
    ["3 divide n³ − n, para todo n ≥ 0", 0, n => (n ** 3 - n) % 3 === 0, n => `${n}³ − ${n} = ${n ** 3 - n}`],
    ["todo par n ≥ 4 é soma de dois primos (Goldbach)", 4, n => n % 2 === 1 || [...Array(n).keys()].some(p => isPrime(p) && isPrime(n - p)), n => `${n}`],
    ["todo n ≥ 8 é 3a + 5b com a, b ≥ 0", 8, n => [...Array(Math.floor(n / 5) + 1).keys()].some(b => (n - 5 * b) % 3 === 0), n => `${n}`]
  ];
  P.forEach((p, i) => $("#cx-pre").appendChild(h("option", { value: i }, p[0])));
  $("#cx-go").onclick = () => {
    const [txt, a, ok, show] = P[+$("#cx-pre").value], N = Math.min(2000, Math.max(a, numIn("#cx-n") ?? 30));
    const box = $("#cx-chips"); box.innerHTML = ""; let bad = null, tested = 0;
    for (let n = a; n <= N; n++) { if (n > 60 && Math.abs(2 ** Math.min(n, 60)) > 1e15 && txt.includes("2ⁿ") && !txt.includes("− 1")) { /* 2ⁿ cresce: ok */ } tested++; const r = ok(n); if (box.children.length < 80) box.appendChild(h("span", { class: "chip", style: r ? "" : "background:var(--bad);color:#fff" }, n)); if (!r) { bad = n; break; } }
    if (bad !== null) say("#cx-st", `<b>Contraexemplo: n = ${bad}</b> (${show(bad)}). Um único contraexemplo derruba um “para todo”. ${bad - a > 5 ? "Repare que os primeiros casos funcionavam: testar poucos casos engana." : ""}`, "bad");
    else say("#cx-st", `Nenhum contraexemplo de ${a} até ${N} (${tested} casos). <b>Isso não prova a afirmação</b>: para isso é preciso uma demonstração (por exemplo, por indução).${txt.includes("Goldbach") ? " A conjectura de Goldbach está em aberto até hoje: foi testada até 4·10¹⁸ e ninguém sabe provar." : ""}`, "ok");
  };
  $("#cx-go").onclick();
})();

// ===================================================== CAP 8 · indução
(function () {
  const P = [
    { t: "1 + 3 + … + (2n − 1) = n², a partir de n = 1", a: 1, L: n => n * n, Ls: n => `soma = ${n * n}`, R: n => n * n, ok: (l, r) => l === r, rs: n => `${n}² = ${n * n}`, base: "1 = 1²", passo: "Some 2k + 1 aos dois lados: k² + 2k + 1 = (k + 1)²." },
    { t: "1 + 2 + … + n = n(n + 1)/2, a partir de n = 1", a: 1, L: n => n * (n + 1) / 2, Ls: n => `${n * (n + 1) / 2}`, R: n => n * (n + 1) / 2, ok: (l, r) => l === r, rs: n => `${n * (n + 1) / 2}`, base: "1 = 1·2/2", passo: "k(k+1)/2 + (k+1) = (k+1)(k+2)/2." },
    { t: "2ⁿ > n², a partir de n = 5", a: 5, L: n => 2 ** n, Ls: n => `2${sup(n)} = ${2 ** n}`, R: n => n * n, ok: (l, r) => l > r, rs: n => `${n}² = ${n * n}`, base: "32 > 25", passo: "2ᵏ⁺¹ = 2·2ᵏ > 2k² ≥ (k + 1)² quando k ≥ 3." },
    { t: "2ⁿ > n², a partir de n = 1 (passo falha em k = 1)", a: 1, L: n => 2 ** n, Ls: n => `2${sup(n)} = ${2 ** n}`, R: n => n * n, ok: (l, r) => l > r, rs: n => `${n}² = ${n * n}`, base: "2 > 1", passo: "O argumento 2k² ≥ (k + 1)² só vale para k ≥ 3. Em k = 1: 2 > 1 mas 4 = 4. A corrente quebra." },
    { t: "2ⁿ⁺¹ ≥ n² + 3, a partir de n = 0 (base falha)", a: 0, L: n => 2 ** (n + 1), Ls: n => `2${sup(n + 1)} = ${2 ** (n + 1)}`, R: n => n * n + 3, ok: (l, r) => l >= r, rs: n => `${n}² + 3 = ${n * n + 3}`, base: "2 ≥ 3 é falso!", passo: "O passo vale, mas sem base nada cai. Começando em n = 1 a afirmação é verdadeira." },
    { t: "3 divide n³ − n, a partir de n = 0", a: 0, L: n => n ** 3 - n, Ls: n => `${n ** 3 - n}`, R: n => 3, ok: l => l % 3 === 0, rs: () => "múltiplo de 3?", base: "0 = 3·0", passo: "(k+1)³ − (k+1) = (k³ − k) + 3(k² + k)." }
  ];
  P.forEach((p, i) => $("#id-pre").appendChild(h("option", { value: i }, p.t)));
  let timer = null;
  function draw(fallen, brokeAt) {
    const p = P[+$("#id-pre").value], N = 10; let s = "";
    for (let i = 0; i < N; i++) {
      const n = p.a + i, x = 18 + i * 52, down = i < fallen, broke = brokeAt === i;
      const rot = down ? 62 : 0;
      s += `<g transform="rotate(${rot} ${x + 18} 120)"><rect x="${x + 3}" y="43" width="18" height="78" rx="3" style="fill:var(--line)"/><rect x="${x}" y="40" width="18" height="78" rx="3" class="cell ${broke ? "del" : down ? "on" : ""}"/></g>`;
      s += tx(x + 9, 140, n, { sz: 12, c: broke ? "ds-w" : "ds-m" });
    }
    $("#id-svg").innerHTML = SV(540, 152, s);
  }
  function table() {
    const p = P[+$("#id-pre").value]; let t = `<table><tr><th>n</th><th>esquerda</th><th>direita</th><th></th></tr>`;
    for (let i = 0; i < 10; i++) { const n = p.a + i, l = p.L(n), r = p.R(n), ok = p.ok(l, r); t += `<tr class="${ok ? "" : "hl"}"><td>${n}</td><td class="mono">${p.Ls(n)}</td><td class="mono">${p.rs(n)}</td><td>${ok ? "✓" : "✗"}</td></tr>`; }
    $("#id-tab").innerHTML = t + "</table>";
    say("#id-st", `<b>Base:</b> ${p.base}<br><b>Passo:</b> ${p.passo}`, "hl");
  }
  $("#id-pre").onchange = () => { clearInterval(timer); draw(0, -1); table(); };
  $("#id-go").onclick = () => {
    clearInterval(timer); const p = P[+$("#id-pre").value]; let i = 0; draw(0, -1);
    timer = setInterval(() => {
      const n = p.a + i; if (i >= 10) { clearInterval(timer); return; }
      if (!p.ok(p.L(n), p.R(n))) { draw(i, i); clearInterval(timer); say("#id-st", `${i === 0 ? "<b>A base falha</b>" : `<b>O passo falha</b> de n = ${n - 1} para n = ${n}`}: o dominó ${n} não cai. ${p.passo}`, "bad"); return; }
      i++; draw(i, -1);
    }, 260);
  };
  $("#id-pre").onchange();
})();

(function () {
  $("#fz-go").onclick = () => {
    const n0 = numIn("#fz-n"), log = $("#fz-log"); log.innerHTML = "";
    if (n0 === null || n0 < 8) { say("#fz-st", "A afirmação é para n ≥ 8 (7 não dá: 7 − 5 = 2 e 7 − 3·k nunca é múltiplo de 5 com sobra ≥ 0).", "bad"); return; }
    let n = n0, k = 0;
    while (n > 10) { log.appendChild(h("div", {}, `${n} = (${n - 3}) + 3   → usa a HI forte em ${n - 3}`)); n -= 3; k++; }
    const base = { 8: [1, 1], 9: [3, 0], 10: [0, 2] }[n];
    log.appendChild(h("div", {}, `<b>base:</b> ${n} = 3·${base[0]} + 5·${base[1]}`));
    say("#fz-st", `${n0} = 3·<b>${base[0] + k}</b> + 5·<b>${base[1]}</b>. Cada passo “volta” 3; por isso são precisas três bases (8, 9, 10) para cobrir todos os restos módulo 3.`, "ok");
  };
  $("#fz-go").onclick();
})();

// ===================================================== CAP 9 · recorrências
(function () {
  // frações simples
  const F = (p, q = 1) => { if (q < 0) { p = -p; q = -q; } const g = gcd(p, q) || 1; return { p: p / g, q: q / g }; };
  const fs = f => f.q === 1 ? `${f.p}` : `${f.p}/${f.q}`;
  const coef = (f, term, first) => { if (f.p === 0) return ""; const neg = f.p < 0, ab = F(Math.abs(f.p), f.q), v = term && ab.p === 1 && ab.q === 1 ? "" : fs(ab) + (term ? "·" : ""); return (first ? (neg ? "−" : "") : neg ? " − " : " + ") + v + term; };
  const val = f => f.p / f.q;
  function go() {
    const r = numIn("#rc1-r") ?? 0, a = numIn("#rc1-a") ?? 0, s = numIn("#rc1-s") ?? 2, T0 = numIn("#rc1-t0") ?? 0, g = $("#rc1-g").value;
    $("#rc1-s").disabled = g !== "s";
    const gf = n => g === "c" ? a : g === "n" ? a * n : a * s ** n;
    const gs = g === "c" ? `${a}` : g === "n" ? `${a === 1 ? "" : a}n` : `${a === 1 ? "" : a + "·"}${s}ⁿ`;
    // solução particular P(n) como lista de termos {c: frac, t: string, f: n=>valor}
    let P = [], nota = "";
    if (g === "c") { if (r !== 1) P = [{ c: F(a, 1 - r), t: "", f: () => 1 }]; else { P = [{ c: F(a), t: "n", f: n => n }]; nota = "r = 1: a soma de constantes cresce linearmente."; } }
    else if (g === "n") { if (r !== 1) { const A = F(a, 1 - r), Bf = F(-r * A.p, A.q * (1 - r)); P = [{ c: A, t: "n", f: n => n }, { c: Bf, t: "", f: () => 1 }]; } else { P = [{ c: F(a, 2), t: "n²", f: n => n * n }, { c: F(a, 2), t: "n", f: n => n }]; nota = "r = 1: somar a·i para i = 1..n dá a·n(n+1)/2."; } }
    else { if (s !== r) P = [{ c: F(a * s, s - r), t: `${s}ⁿ`, f: n => s ** n }]; else { P = [{ c: F(a), t: `n·${s}ⁿ`, f: n => n * s ** n }]; nota = "g tem a mesma base que r: aparece o fator n."; } }
    const P0 = P.reduce((acc, x) => acc + val(x.c) * x.f(0), 0);
    // c = T0 − P(0) como fração
    let cF = F(T0 * 1, 1); P.forEach(x => { const v = F(x.c.p * x.f(0), x.c.q); cF = F(cF.p * v.q - v.p * cF.q, cF.q * v.q); });
    const rTerm = r === 1 ? "" : r === 0 ? "[n = 0]" : `${r < 0 ? "(" + r + ")" : r}ⁿ`;
    let formula = (r === 1 ? (cF.p ? fs(cF) : "") : coef(cF, rTerm, true));
    P.forEach((x, i) => { formula += coef(x.c, x.t, formula === ""); });
    if (!formula) formula = "0";
    const clos = n => val(cF) * (r === 1 ? 1 : r === 0 ? (n === 0 ? 1 : 0) : r ** n) + P.reduce((acc, x) => acc + val(x.c) * x.f(n), 0);
    let t = `<table><tr><th>n</th><th>T(n) pela recorrência</th><th>pela fórmula</th></tr>`; let Tn = T0, ok = true;
    for (let n = 0; n <= 10; n++) { if (n) Tn = r * Tn + gf(n); const c = clos(n); const same = Math.abs(c - Tn) <= 1e-6 * Math.max(1, Math.abs(Tn)); ok = ok && same; t += `<tr><td>${n}</td><td class="mono">${fmt(Math.round(Tn * 1e6) / 1e6)}</td><td class="mono">${fmt(Math.round(c * 1e6) / 1e6)} ${same ? "✓" : "✗"}</td></tr>`; }
    $("#rc1-tab").innerHTML = t + "</table>";
    say("#rc1-st", `T(n) = ${r}·T(n−1) + ${gs}, T(0) = ${T0}.<br>Solução particular (chute do formato de g) + c·${r === 1 ? "1" : r + "ⁿ"}, com c ajustado por T(0):<br><b class="mono" style="font-size:16px">T(n) = ${formula}</b>${nota ? "<br>" + nota : ""}`, ok ? "ok" : "bad");
  }
  ["#rc1-r", "#rc1-g", "#rc1-a", "#rc1-s", "#rc1-t0"].forEach(s => $(s).addEventListener("input", go)); go();
})();

(function () {
  const phi = (1 + Math.sqrt(5)) / 2, psi = (1 - Math.sqrt(5)) / 2;
  function draw() {
    const N = +$("#fb-n").value; $("#fb-nv").textContent = N;
    const F = [1n, 1n]; for (let i = 2; i <= N + 1; i++) F.push(F[i - 1] + F[i - 2]);
    let t = `<table><tr><th>n</th><th>F(n)</th><th>F(n+1)/F(n)</th><th>(φⁿ⁺¹ − ψⁿ⁺¹)/√5</th></tr>`;
    for (let n = 0; n <= N; n++) t += `<tr><td>${n}</td><td class="mono">${fmt(F[n])}</td><td class="mono">${(Number(F[n + 1]) / Number(F[n])).toFixed(6)}</td><td class="mono">${((phi ** (n + 1) - psi ** (n + 1)) / Math.sqrt(5)).toFixed(3)}</td></tr>`;
    $("#fb-tab").innerHTML = t + `</table><p class="hint">A razão converge para φ = ${phi.toFixed(6)}, e a fórmula fechada bate com a recorrência. Como |ψ| &lt; 1, F(n) ≈ φⁿ⁺¹/√5 = Θ(φⁿ).</p>`;
  }
  $("#fb-n").addEventListener("input", draw); draw();
})();

const fmtPot = d => d === 0 ? "1" : d === 1 ? "n" : d === 0.5 ? "√n" : d === 1.5 ? "n√n" : Number.isInteger(d) ? "n" + sup(d) : `n^${d}`;
function mestreCaso(a, b, d) {
  const L = Math.log(a) / Math.log(b), bd = b ** d, eq = Math.abs(a - bd) < 1e-9;
  const lg = Number.isInteger(Math.round(L * 1e9) / 1e9) ? fmtPot(Math.round(L)) : `n^(log${String(b).split("").map(c => "₀₁₂₃₄₅₆₇₈₉"[c]).join("")}${a}) ≈ n^${L.toFixed(3)}`;
  if (eq) return { caso: 2, res: d === 0 ? "Θ(log n)" : `Θ(${fmtPot(d)} log n)`, lg, L };
  if (a < bd) return { caso: 1, res: `Θ(${fmtPot(d)})`, lg, L };
  return { caso: 3, res: `Θ(${lg})`, lg, L };
}

(function () {
  function draw() {
    const a = Math.max(1, numIn("#ar-a") ?? 1), b = Math.max(2, numIn("#ar-b") ?? 2), d = Math.max(0, parseFloat($("#ar-d").value) || 0), k = Math.max(1, Math.min(10, numIn("#ar-k") ?? 1));
    const n = b ** k, lv = []; let tot = 0;
    for (let i = 0; i <= k; i++) { const cnt = a ** i, sz = n / b ** i, cost = i < k ? cnt * sz ** d : cnt * 1; lv.push({ i, cnt, sz, cost }); tot += cost; }
    const mx = Math.max(...lv.map(l => l.cost)), W = 560; let s = "";
    lv.forEach((l, j) => {
      const y = 14 + j * 30, w = Math.max(3, (W - 260) * l.cost / mx);
      s += tx(6, y + 10, j === k ? `folhas` : `nível ${l.i}`, { a: "start", sz: 12, c: "ds-m" });
      s += tx(70, y + 10, `${fmt(Math.round(l.cnt))} × T(${fmt(Math.round(l.sz))})`, { a: "start", sz: 11, c: "ds-t" });
      s += `<rect x="190" y="${y}" width="${w}" height="20" rx="3" class="cell ${j === k ? "new" : "on"}"/>`;
      s += tx(196 + w, y + 11, fmt(Math.round(l.cost)), { a: "start", sz: 11, c: "ds-t" });
    });
    $("#ar-svg").innerHTML = SV(W, 24 + lv.length * 30, s);
    const m = mestreCaso(a, b, d), r = a / b ** d;
    const txt = m.caso === 1 ? "os níveis <b>diminuem</b> (razão a/bᵈ &lt; 1): a raiz manda" : m.caso === 2 ? "os níveis são <b>iguais</b> (a = bᵈ): custo de um nível vezes log n" : "os níveis <b>crescem</b> (razão a/bᵈ &gt; 1): as folhas mandam";
    say("#ar-st", `n = ${b}${sup(k)} = ${fmt(n)}, T(1) = 1. Nível i custa ${a}ⁱ·(n/${b}ⁱ)${d === 1 ? "" : sup(d)} = ${fmtPot(d)}·(${a}/${b}${d === 1 ? "" : sup(d)})ⁱ, razão ${r.toFixed(3)}: ${txt}.<br>Total exato T(${fmt(n)}) = <b>${fmt(Math.round(tot))}</b>. Teorema Mestre: <b>${m.res}</b>. Folhas: ${a}${sup(k)} = ${fmt(a ** k)} = n^(log_${b} ${a}).`, "hl");
  }
  ["#ar-a", "#ar-b", "#ar-d", "#ar-k"].forEach(s => $(s).addEventListener("input", draw)); draw();
})();

// ===================================================== CAP 10 · Mestre, seleção, crescimento
(function () {
  const marca = placar("#tm-sc");
  $("#tm-new").onclick = () => {
    const b = [2, 2, 2, 3, 4][rnd(5)], d = [0, 1, 1, 2, 2, 3, 0.5][rnd(7)];
    const as = [1, 2, 3, 4, 5, 7, 8, 9, 16, 27].filter(x => x >= 1); let a = as[rnd(as.length)];
    if (rnd(3) === 0) a = b ** d; if (!Number.isInteger(a)) a = Math.round(a) || 1;
    const m = mestreCaso(a, b, d);
    $("#tm-q").innerHTML = `T(n) = ${a === 1 ? "" : a}T(n/${b}) + ${fmtPot(d)}`;
    const o1 = `Θ(${fmtPot(d)})`, o2 = d === 0 ? "Θ(log n)" : `Θ(${fmtPot(d)} log n)`, o3 = `Θ(${m.lg})`;
    let ops = [{ html: o1, ok: m.caso === 1 }, { html: o2, ok: m.caso === 2 }, { html: o3, ok: m.caso === 3 }];
    if (o1 === o3) ops = [ops[0].ok || ops[2].ok ? { html: o1, ok: true } : { html: o1, ok: false }, ops[1]];
    if (ops.length < 3 || o1 === o3) ops.push({ html: `Θ(${fmtPot(d + 1)})`, ok: false });
    if (ops.every(o => !o.ok)) ops[m.caso === 2 ? 1 : 0].ok = true;
    opcoes($("#tm-opts"), shuffle(ops), ok => {
      marca(ok);
      say("#tm-st", (ok ? "<b>Certo.</b> " : "<b>Não.</b> ") + `a = ${a}, b${sup(d === 1 ? "" : "d")} = ${b}${d === 1 ? "" : sup(d)} = ${+(b ** d).toFixed(3)}. ${m.caso === 1 ? "a &lt; bᵈ: a raiz manda" : m.caso === 2 ? "a = bᵈ: empate, multiplica por log n" : "a &gt; bᵈ: as folhas mandam, n^(log_b a)"}. Resposta: <b>${m.res}</b>.`, ok ? "ok" : "bad");
    });
    say("#tm-st", "Compare a com bᵈ.");
  };
  $("#tm-new").onclick();
})();

(function () {
  let A = [];
  const S = Stepper({ pos: "#mm-pos", prev: "#mm-prev", next: "#mm-next" }, st => { $("#mm-svg").innerHTML = st.svg; say("#mm-st", st.msg, st.cls || "hl"); });
  function grid(cols, o = {}) {
    const c = 40, x0 = 30, y0 = 24; let s = "";
    cols.forEach((col, j) => col.forEach((v, i) => {
      const x = x0 + j * c, y = y0 + i * c; const cl = o.cls ? o.cls(v, i, j, col) : "";
      s += `<circle cx="${x}" cy="${y}" r="16" class="cell ${cl}"/>` + tx(x, y + 1, v, { sz: 12, c: cl === "on" || cl === "new" ? "ds-k" : cl === "del" ? "ds-w" : "ds-t" });
      if (o.ring && o.ring(v, i, j, col)) s += `<circle cx="${x}" cy="${y}" r="20" fill="none" style="stroke:var(--clk)" stroke-width="2" stroke-dasharray="4 3"/>`;
    }));
    return SV(Math.max(300, x0 * 2 + cols.length * c), y0 + 5 * c + 6, s);
  }
  function build() {
    const n = Math.max(5, Math.min(60, numIn("#mm-n") ?? 27));
    A = shuffle([...Array(99).keys()].map(x => x + 1)).slice(0, n);
    const groups = []; for (let i = 0; i < n; i += 5) groups.push(A.slice(i, i + 5));
    const sorted = groups.map(g => [...g].sort((a, b) => a - b));
    const med = g => g[Math.ceil(g.length / 2) - 1];
    const byMed = [...sorted].sort((g1, g2) => med(g1) - med(g2));
    const M = byMed.map(med), p = M[Math.ceil(M.length / 2) - 1];
    const L = A.filter(x => x <= p).length, H = n - L, rank = [...A].sort((a, b) => a - b).indexOf(p) + 1;
    const pj = byMed.findIndex(g => med(g) === p);
    const steps = [];
    steps.push({ svg: grid(groups), msg: `Vetor com n = ${n} elementos distintos, em grupos de 5 (colunas, ${groups.length} grupos${n % 5 ? `; o último tem ${n % 5}` : ""}).` });
    steps.push({ svg: grid(sorted, { ring: (v, i, j, col) => v === med(col) }), msg: `Cada grupo é ordenado (no máximo uma constante de comparações por grupo: O(n) no total). As medianas estão circuladas.` });
    steps.push({ svg: grid(byMed, { ring: (v, i, j, col) => v === med(col), cls: v => v === p ? "del" : "" }), msg: `Colunas reordenadas pela mediana (só para visualizar). M = [${M.join(", ")}]. Chamada recursiva: p = Select(M, ${Math.ceil(M.length / 2)}) = <b>${p}</b>.` });
    steps.push({ svg: grid(byMed, { cls: (v, i, j, col) => v === p ? "del" : (j <= pj && v <= med(col)) ? "on" : (j >= pj && v >= med(col)) ? "new" : "" }), msg: `Rosa: certamente ≤ p (grupos à esquerda, da mediana para baixo). Laranja: certamente ≥ p. Cada região tem ≈ 3n/10 elementos.` });
    steps.push({ svg: grid(byMed, { cls: v => v === p ? "del" : v < p ? "on" : "new" }), msg: `Partição: |L| = ${L} (≤ p) e |H| = ${H} (&gt; p). Cota garantida: ${(3 * n / 4).toFixed(1)} = 3n/4${n < 40 ? " (só garantida para n ≥ 40)" : ""}. p é o ${rank}º menor. Para achar a mediana (posição ${Math.ceil(n / 2)}), ${Math.ceil(n / 2) === rank ? "achamos!" : Math.ceil(n / 2) < rank ? "continue em L." : `continue em H procurando a posição ${Math.ceil(n / 2) - L}.`}<br>Recorrência: T(n) ≤ T(⌈n/5⌉) + T(3n/4) + cn, e 1/5 + 3/4 &lt; 1 dá O(n).`, cls: Math.max(L, H) <= 3 * n / 4 ? "ok" : "bad" });
    S.go(steps);
  }
  $("#mm-new").onclick = build; build();
})();

(function () {
  const FS = [["log n", n => Math.log10(Math.max(1, Math.log2(n)))], ["√n", n => Math.log10(Math.sqrt(n))], ["n", n => Math.log10(n)], ["n log n", n => Math.log10(Math.max(1, n * Math.log2(n)))], ["n²", n => 2 * Math.log10(n)], ["n³", n => 3 * Math.log10(n)], ["2ⁿ", n => n * Math.log10(2)], ["n!", n => { let s = 0; for (let i = 2; i <= n; i++) s += Math.log10(i); return s; }]];
  function draw() {
    const n = +$("#cr-n").value; $("#cr-nv").textContent = n;
    const vals = FS.map(([nome, f]) => [nome, f(n)]), mx = Math.max(3, ...vals.map(v => v[1]));
    let s = ""; vals.forEach(([nome, lv], i) => { const y = 10 + i * 30, w = Math.max(2, 380 * lv / mx); s += tx(6, y + 11, nome, { a: "start", sz: 13 }) + `<rect x="80" y="${y}" width="${w}" height="20" rx="3" class="cell ${i >= 6 ? "del" : i >= 4 ? "new" : "on"}"/>` + tx(86 + w, y + 11, lv < 6 ? fmt(Math.round(10 ** lv)) : `≈10${sup(Math.floor(lv))}`, { a: "start", sz: 11 }); });
    $("#cr-svg").innerHTML = SV(560, 10 + FS.length * 30, s);
  }
  $("#cr-n").addEventListener("input", draw); draw();
})();
