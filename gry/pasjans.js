// ===== PASJANS – klasyczny Klondike, dobieranie po 1 albo po 3 karty =====
// Ładowany dopiero po kliknięciu kafelka, po kasyno.js (KS – talia, karty, dźwięki). Korzysta z globalnego hubOpen.
// Rozdanie, cofanie i statystyki: localStorage, osobno dla każdego konta – po zamknięciu wraca się do tej samej gry.
window.PS = (() => {
  const S = id => Math.floor(id / 13), R = id => id % 13, red = id => S(id) === 1 || S(id) === 2;
  const range = n => Array.from({ length: n }, (_, i) => i), top = a => a[a.length - 1];
  let el, T, built = false, uid = null;
  let G = null;           // s – talia, w – odkryte z talii, f – stosy końcowe (kolor = numer), t – kolumny, up – odkryte karty, d – ile dobierać, n – ruchy, ms – czas
  let U = [], stat = {};  // cofanie i statystyki
  let els = [], M = {}, drag = null, auto = false, tick = 0, last = 0, hintT = 0, gen = 0;
  const q = s => el.querySelector(s);

  // ---------------- zapis ----------------
  const key = () => 'w11-ps-' + uid;
  const okGame = g => { try { const a = [...g.s, ...g.w, ...g.f.flat(), ...g.t.flat()]; return g.f.length === 4 && g.t.length === 7 && a.length === 52 && new Set(a).size === 52 && a.every(x => Number.isInteger(x) && x >= 0 && x < 52) && g.up.length === 52 && (g.d === 1 || g.d === 3); } catch (e) { return false; } };
  function load() {
    let o = {}; try { o = JSON.parse(localStorage.getItem(key())) || {}; } catch (e) {}
    stat = { n: 0, w: 0, b1: 0, b3: 0, d: 1, ...(o.stat || {}) };
    G = okGame(o.g) ? o.g : null; U = G && Array.isArray(o.u) ? o.u : [];
  }
  function save() { try { localStorage.setItem(key(), JSON.stringify({ stat, g: G, u: U.slice(-150) })); } catch (e) {} }

  // ---------------- zasady ----------------
  const won = () => G.f.every(p => p.length === 13);
  const toF = id => G.f[S(id)].length === R(id);
  const toT = (id, i) => { const p = G.t[i]; return p.length ? red(top(p)) !== red(id) && R(top(p)) === R(id) + 1 : R(id) === 12; };
  function where(id) { // stos, w którym leży karta
    if (G.s.includes(id)) return { k: 's' };
    if (G.w.includes(id)) return { k: 'w', p: G.w, j: G.w.indexOf(id) };
    for (let i = 0; i < 4; i++) if (G.f[i].includes(id)) return { k: 'f', i, p: G.f[i], j: G.f[i].indexOf(id) };
    for (let i = 0; i < 7; i++) if (G.t[i].includes(id)) return { k: 't', i, p: G.t[i], j: G.t[i].indexOf(id) };
  }
  // karty, które można podnieść: wierzch albo odkryty ciąg z kolumny
  function group(id) { const a = where(id); return a.k === 's' || !G.up[id] || (a.k !== 't' && a.j !== a.p.length - 1) ? null : a.p.slice(a.j); }
  const legal = (g, k, i) => k === 'f' ? g.length === 1 && toF(g[0]) : toT(g[0], i);
  const snap = () => JSON.stringify([G.s, G.w, G.f, G.t, G.up]);
  function step() { U.push(snap()); if (U.length > 400) U.shift(); if (!G.n) { stat.n++; last = performance.now(); } G.n++; clearHint(); }
  function move(g, k, i) {
    const a = where(g[0]); a.p.splice(a.j); (k === 'f' ? G.f[S(g[0])] : G.t[i]).push(...g);
    if (a.k === 't' && a.p.length) G.up[top(a.p)] = 1;
  }
  function draw() {
    if (!G.s.length && !G.w.length) return false;
    if (G.s.length) for (let n = Math.min(G.d, G.s.length); n > 0; n--) { const c = G.s.pop(); G.up[c] = 1; G.w.push(c); }
    else { G.s = G.w.reverse(); G.w = []; G.s.forEach(c => { G.up[c] = 0; }); }
    return true;
  }
  const canAuto = () => G.t.every(p => p.every(c => G.up[c])) && (G.d === 1 || (!G.s.length && !G.w.length)) && !won();

  // podpowiedź: ruch, który coś daje – na stos końcowy, odkrycie karty, zwolnienie kolumny dla króla
  function hint() {
    const tops = [top(G.w), ...G.t.map(top)].filter(x => x !== undefined);
    for (const c of tops) if (toF(c)) return { c, k: 'f', i: S(c) };
    const king = [...G.w.slice(-1), ...G.t.flatMap(p => p.filter((c, j) => j && G.up[c]))].some(c => R(c) === 12);
    for (let i = 0; i < 7; i++) {
      const p = G.t[i], j = p.findIndex(c => G.up[c]); if (j < 0 || (!j && !king)) continue;
      for (let k = 0; k < 7; k++) if (k !== i && toT(p[j], k) && (j || G.t[k].length)) return { c: p[j], k: 't', i: k };
    }
    if (G.w.length) for (let k = 0; k < 7; k++) if (toT(top(G.w), k)) return { c: top(G.w), k: 't', i: k };
    // przełożenie części ciągu, gdy karta pod spodem pójdzie na stos końcowy
    for (let i = 0; i < 7; i++) for (let j = 1; j < G.t[i].length; j++) if (G.up[G.t[i][j - 1]] && toF(G.t[i][j - 1])) for (let k = 0; k < 7; k++) if (k !== i && toT(G.t[i][j], k)) return { c: G.t[i][j], k: 't', i: k };
    const rest = [...G.s, ...G.w];
    if (rest.some(c => toF(c) || range(7).some(i => toT(c, i))) && (G.s.length || G.w.length > 1)) return { draw: true };
    return null;
  }

  // ---------------- wygląd ----------------
  const CSS = `
#pjs{width:min(900px,calc(100vw - 16px));max-width:none;max-height:none;padding:12px}
#pjs .gh{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}#pjs .gh h2{margin:0}
#pjs .gbt{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:12px}
#pjsW{position:relative;display:flex;flex-direction:column;height:min(calc(100dvh - 150px),760px);min-height:230px;border-radius:18px;overflow:hidden;color:#f3eede;font-family:system-ui,sans-serif;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;
 background:radial-gradient(ellipse 100% 80% at 50% 20%,#20705a,#114b40 55%,#0a2c29);box-shadow:inset 0 0 50px 8px rgba(0,0,0,.35)}
#pjsI{display:flex;justify-content:space-between;gap:10px;padding:9px 14px 0;font-size:13px;color:#b9d3c4;font-variant-numeric:tabular-nums}#pjsI b{color:#ffe08a;font-size:15px}
#pjsT{position:relative;isolation:isolate;flex:1;min-height:0;touch-action:none;cursor:default}#pjsT:focus{outline:0}
#pjsT .kdd{position:absolute;left:0;top:0;transition:transform .2s cubic-bezier(.2,.7,.3,1);cursor:grab}
#pjsT.nt .kdd,#pjsT .kdd.drg{transition:none}#pjsT .kdd.drg{cursor:grabbing}#pjsT .kdd.dn{cursor:default}
#pjsT .kdd.drg .kdf{box-shadow:0 8px 18px rgba(0,0,0,.5)}
#pjsT .kdf,#pjsT .kdb{box-shadow:0 0 0 .5px rgba(0,0,0,.35),0 1px 4px rgba(0,0,0,.35)}
#pjsT .kdd.flt .kdf,#pjsT .kdd.flt .kdb{box-shadow:none}
#pjsT .kdf b{left:6%;top:2.5%;font-size:calc(var(--cw)*.36);line-height:1;white-space:nowrap;text-align:left}
#pjsT .kdf b s{display:inline;font-size:calc(var(--cw)*.31);margin-left:.06em}
.pjsl{position:absolute;left:0;top:0;width:var(--cw);height:calc(var(--cw)*1.42);box-sizing:border-box;border:1.5px solid rgba(255,255,255,.2);border-radius:calc(var(--cw)*.09);display:flex;align-items:center;justify-content:center;font:400 calc(var(--cw)*.55)/1 system-ui,sans-serif;color:rgba(255,255,255,.22)}
.pjsl.stk{cursor:pointer}
#pjsT .hn:after{content:"";position:absolute;inset:-3px;border-radius:calc(var(--cw)*.11);border:3px solid #ffd45e;pointer-events:none;animation:pjshn .7s ease-in-out infinite alternate}
@keyframes pjshn{from{opacity:.35}to{opacity:1}}
#pjsM{min-height:20px;padding:0 12px;text-align:center;font:600 13.5px/20px system-ui,sans-serif;color:#ffe08a}
#pjsA{display:flex;gap:8px;justify-content:center;padding:6px 12px 12px}
#pjsW button{margin:0;min-height:44px;padding:8px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.22);background:rgba(0,0,0,.34);color:#fff;font:700 14.5px/1.15 system-ui,sans-serif;cursor:pointer}
#pjsA button{flex:1;max-width:170px}
#pjsW button.go{background:#ffd45e;border-color:#ffd45e;color:#3a2700}
#pjsW button:disabled{opacity:.35;cursor:default}
#pjsW button:focus-visible{outline:3px solid #ffe08a;outline-offset:2px}
#pjsO{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:16px;background:rgba(5,24,21,.82);text-align:center;overflow:auto}
#pjsO[hidden]{display:none}#pjsO h3{margin:0;font:800 26px/1.2 Georgia,serif;color:#ffe08a}#pjsO p{margin:0;font-size:14px;line-height:1.5;color:#d5e4da}#pjsO button{min-width:220px}
@media(max-width:560px){#pjs{padding:8px}#pjsA{gap:6px;padding:6px 8px 10px}#pjsW #pjsA button{padding:8px 6px;font-size:13.5px}}
@media(max-height:520px){#pjs{padding:6px 10px}#pjs .gh{margin-bottom:3px}#pjs .gh h2{font-size:16px}#pjs .gh .e{padding:4px 10px}#pjs .gbt{margin-top:3px}#pjs .gbt button{padding:5px 10px}#pjsW{flex-direction:row;height:calc(100dvh - 108px);min-height:150px}#pjsI{flex-direction:column;justify-content:flex-start;width:92px;padding:12px 0 0 14px;font-size:12px;box-sizing:border-box}#pjsI b{display:block}#pjsM{position:absolute;left:0;right:0;bottom:2px;pointer-events:none;min-height:0;text-shadow:0 1px 3px #000}#pjsA{flex-direction:column;width:126px;padding:8px 10px 8px 4px;box-sizing:border-box}#pjsW #pjsA button{flex:0 1 44px;min-height:34px;padding:4px 6px;font-size:13px}#pjsO{gap:6px;justify-content:safe center;padding:8px}#pjsO h3{font-size:19px}#pjsW #pjsO button{min-height:36px;padding:5px 12px}}
@media(prefers-reduced-motion:reduce){#pjsT .kdd{transition:none}#pjsT .hn:after{animation:none}}`;

  function build() {
    if (built) return; built = true;
    KS.css(CSS);
    el = document.createElement('dialog'); el.id = 'pjs';
    el.innerHTML = `<div class="gh"><h2>Pasjans</h2><button type="button" id="pjsS" class="e"></button></div>
      <div id="pjsW"><div id="pjsI"><span>Czas <b id="pjsC">0:00</b></span><span id="pjsD"></span><span>Ruchy <b id="pjsN">0</b></span></div>
        <div id="pjsT" tabindex="-1"></div><div id="pjsM" aria-live="polite"></div>
        <div id="pjsA"><button type="button" data-a="undo">Cofnij</button><button type="button" data-a="hint">Podpowiedź</button><button type="button" data-a="auto" class="go" hidden>Dokończ</button><button type="button" data-a="new">Nowa gra</button></div>
        <div id="pjsO" hidden></div></div>
      <div class="gbt"><button type="button" id="pjsHub" class="e">← Game Hub</button><button type="button" id="pjsX">Zamknij</button></div>`;
    document.body.appendChild(el); T = q('#pjsT');
    T.innerHTML = '<div class="pjsl stk" data-p="s">↻</div><div class="pjsl" data-p="w"></div>' + range(4).map(i => `<div class="pjsl" data-p="f${i}">${['♠', '♥', '♦', '♣'][i]}\uFE0E</div>`).join('') + range(7).map(i => `<div class="pjsl" data-p="t${i}"></div>`).join('');
    els = range(52).map(id => { const d = KS.cardEl({ s: S(id), r: R(id) }, true); d.dataset.c = id; T.appendChild(d); return d; });
    q('#pjsX').onclick = () => el.close();
    q('#pjsHub').onclick = () => { el.close(); hubOpen(); };
    q('#pjsW').onclick = e => { const b = e.target.closest('button[data-a]'); if (b && !b.disabled) act(b.dataset.a); };
    el.addEventListener('close', () => { clock(); drop(null); gen++; auto = false; clearInterval(tick); clearHint(); save(); });
    document.addEventListener('visibilitychange', () => { if (el.open) { clock(); last = document.hidden ? 0 : performance.now(); save(); } });
    new ResizeObserver(() => { if (el.open && G) { drop(null); draw2(true); } }).observe(T);
    T.addEventListener('pointerdown', down); T.addEventListener('pointermove', mv);
    T.addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) drop(e); }); T.addEventListener('pointercancel', () => drop(null));
    // klawisze: spacja – dobierz, Z – cofnij, H – podpowiedź
    document.addEventListener('keydown', e => {
      if (!el.open || e.repeat || e.altKey || !q('#pjsO').hidden) return;
      const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && k !== 'z') return;
      const a = { ' ': 'draw', z: 'undo', h: 'hint' }[k]; if (!a || (k === ' ' && e.target.closest('button'))) return;
      e.preventDefault(); act(a);
    });
  }
  const sfx = k => { if (el.open) KS.sfx(k); };
  const time = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  function clock() { // czas liczy się od pierwszego ruchu i tylko przy otwartej grze
    const n = performance.now(); if (G && G.n && last && !won() && q('#pjsO').hidden) G.ms += n - last; if (last) last = n;
    if (G) q('#pjsC').textContent = time(G.ms);
  }

  // ---------------- układ stołu ----------------
  function metrics() {
    const w = T.clientWidth, h = T.clientHeight, pad = w < 520 ? 7 : 14, gap = w < 520 ? 4 : 12;
    const cw = Math.max(26, Math.min((w - 2 * pad - 6 * gap) / 7, h / 4.9, 98)), stepX = Math.min(cw + gap * 2.2, (w - 2 * pad - cw) / 6), x0 = (w - cw - stepX * 6) / 2;
    M = { w, h, cw, ch: cw * 1.42, x: i => x0 + stepX * i, y0: 8, stepX }; M.y1 = M.y0 + M.ch + Math.max(8, cw * .2);
    T.style.setProperty('--cw', cw + 'px');
  }
  const put = (d, x, y, z) => { const v = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; const ch = d.style.transform !== v; d.style.transform = v; d.dataset.z = z; d._x = x; d._y = y; return ch; };
  function draw2(now) { // ustawia wszystkie karty według stanu gry
    metrics(); T.classList.toggle('nt', !!now);
    const mvd = [], P = (id, x, y, z, flat) => { const d = els[id], up = !!G.up[id]; if (up && d.classList.contains('dn')) d.open(); else if (!up && !d.classList.contains('dn')) { d.classList.add('dn'); d.setAttribute('aria-label', 'Zakryta karta'); } if (put(d, x, y, z)) mvd.push(d); d.classList.toggle('flt', !!flat); };
    G.s.forEach((c, j) => P(c, M.x(0), M.y0, j + 1, j < G.s.length - 2));
    const f0 = Math.max(0, G.w.length - 3); G.w.forEach((c, j) => P(c, M.x(1) + (G.d === 3 ? Math.max(0, j - f0) * M.stepX / 2 : 0), M.y0, j + 1, j < f0));
    G.f.forEach((p, i) => p.forEach((c, j) => P(c, M.x(3 + i), M.y0, j + 1, j < p.length - 2)));
    G.t.forEach((p, i) => { // długa kolumna ściska się, żeby zmieścić się na stole
      const nd = p.filter(c => !G.up[c]).length, nu = p.length - nd, room = M.h - M.y1 - M.ch - 4; let a = M.cw * .2, b = M.cw * .42; const need = nd * a + (nu - 1) * b;
      if (need > room) { a = Math.max(M.cw * .07, nd ? (room - (nu - 1) * b) / nd : 0); if (nu > 1) b = Math.min(b, (room - nd * a) / (nu - 1)); }
      let y = M.y1; p.forEach((c, j) => { P(c, M.x(i), y, j + 1); y += G.up[c] ? b : a; });
    });
    T.querySelectorAll('.pjsl').forEach(d => { const k = d.dataset.p[0], i = +d.dataset.p[1] || 0; put(d, M.x(k === 's' ? 0 : k === 'w' ? 1 : k === 'f' ? 3 + i : i), k === 't' ? M.y1 : M.y0, 0); });
    q('[data-p="s"]').textContent = G.w.length ? '↻' : '';
    // karty w ruchu lecą nad resztą
    const g = ++draw2.g; els.forEach(d => { d.style.zIndex = +d.dataset.z + (!now && mvd.includes(d) ? 100 : 0); }); if (!now) setTimeout(() => { if (g === draw2.g) els.forEach(d => { if (!d.classList.contains('drg')) d.style.zIndex = d.dataset.z; }); }, 220);
    if (now) { void T.offsetWidth; T.classList.remove('nt'); }
    ui();
  }
  draw2.g = 0;
  function ui() {
    q('#pjsN').textContent = G.n; q('#pjsD').textContent = G.d === 3 ? 'Dobieranie po 3' : 'Dobieranie po 1'; q('#pjsC').textContent = time(G.ms);
    q('[data-a="undo"]').disabled = !U.length || auto || won(); q('[data-a="hint"]').disabled = auto || won();
    q('[data-a="auto"]').hidden = !canAuto() || auto;
  }
  function msg(t) { q('#pjsM').textContent = t || ''; }
  function clearHint() { clearTimeout(hintT); if (!T) return; T.querySelectorAll('.hn').forEach(d => d.classList.remove('hn')); msg(''); }

  // ---------------- przeciąganie i klikanie ----------------
  function down(e) {
    if (drag || auto || !G || won() || e.button) return;
    const t = e.target.closest('.kdd,.pjsl'); if (!t) return;
    if (t.dataset.p === 's' || (t.dataset.c && where(+t.dataset.c).k === 's')) { act('draw'); return; }
    if (!t.dataset.c) return;
    const g = group(+t.dataset.c); if (!g) return;
    clearHint(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, g, on: false }; try { T.setPointerCapture(e.pointerId); } catch (x) {}
  }
  function mv(e) {
    if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) { if (Math.hypot(dx, dy) < 6) return; drag.on = true; drag.g.forEach((c, j) => { els[c].classList.add('drg'); els[c].style.zIndex = 500 + j; }); }
    drag.dx = dx; drag.dy = dy; drag.g.forEach(c => { const d = els[c]; d.style.transform = `translate(${d._x + dx}px,${d._y + dy}px)`; });
  }
  function drop(e) {
    if (!drag) return; const D = drag; drag = null; D.g.forEach(c => els[c].classList.remove('drg'));
    const from = where(D.g[0]); let to = null;
    if (e && D.on) { // stos, na który karta zachodzi najbardziej, z tych, na które wolno ją położyć
      const x = els[D.g[0]]._x + D.dx, y = els[D.g[0]]._y + D.dy, ov = (a, b, n) => Math.max(0, Math.min(a, b) + n - Math.max(a, b)); let best = 0;
      const tryP = (k, i, px, py, h) => { if (from.k === k && (k === 'f' || from.i === i)) return; if (!legal(D.g, k, i)) return; const s = ov(x, px, M.cw) * Math.max(0, Math.min(y + M.ch, py + h) - Math.max(y, py)); if (s > best) { best = s; to = { k, i }; } };
      for (let i = 0; i < 4; i++) tryP('f', i, M.x(3 + i), M.y0, M.ch); for (let i = 0; i < 7; i++) tryP('t', i, M.x(i), M.y1, M.h - M.y1);
    } else if (e) { // klik: karta sama idzie w najlepsze miejsce
      if (from.k !== 'f' && legal(D.g, 'f')) to = { k: 'f', i: S(D.g[0]) };
      else { const c = range(7).filter(i => !(from.k === 't' && from.i === i) && toT(D.g[0], i) && (G.t[i].length || from.k !== 't' || from.j)); if (c.length) to = { k: 't', i: c[0] }; }
      if (!to) { D.g.forEach(c => { const d = els[c]; if (d.animate) d.firstChild.animate([{ translate: '0' }, { translate: '-4px' }, { translate: '4px' }, { translate: '0' }], 180); }); return; }
    }
    if (!to) { if (D.on) draw2(); return; }
    step(); move(D.g, to.k, to.i); sfx('card'); after();
  }
  function after() { save(); draw2(); if (won()) win(); }

  // ---------------- przyciski ----------------
  function act(a) {
    if (a === 'back') { q('#pjsO').hidden = true; last = performance.now(); T.focus({ preventScroll: true }); return; }
    if (a === 'n1' || a === 'n3') return deal(a === 'n1' ? 1 : 3);
    if (auto || drag || !G) return;
    if (a === 'new') return menu();
    if (won()) return;
    if (a === 'draw') { if (G.s.length || G.w.length) { step(); draw(); sfx('card'); after(); } }
    else if (a === 'undo') { if (!U.length) return; clearHint(); [G.s, G.w, G.f, G.t, G.up] = JSON.parse(U.pop()); G.n++; sfx('card'); after(); }
    else if (a === 'hint') {
      clearHint(); const h = hint();
      if (!h) return msg('Nie widzę już ruchu. Cofnij albo zacznij nową grę.');
      if (h.draw) { (G.s.length ? els[top(G.s)] : q('[data-p="s"]')).classList.add('hn'); msg('Dobierz z talii.'); }
      else { group(h.c).forEach(c => els[c].classList.add('hn')); const p = h.k === 'f' ? G.f[h.i] : G.t[h.i]; (p.length ? els[top(p)] : q(`[data-p="${h.k}${h.i}"]`)).classList.add('hn'); }
      hintT = setTimeout(clearHint, 3500);
    } else if (a === 'auto') finish();
  }
  async function finish() { // wszystko odkryte – karty same schodzą na stosy
    if (!canAuto()) return; step(); auto = true; const g = ++gen; ui();
    while (!won()) {
      const c = [top(G.w), ...G.t.map(top)].filter(x => x !== undefined && toF(x)).sort((x, y) => R(x) - R(y))[0];
      if (c !== undefined) { move([c], 'f'); sfx('card'); } else if (!draw()) break;
      save(); draw2(); await KS.wait(c !== undefined ? 85 : 45); if (g !== gen) return;
    }
    auto = false; after();
  }
  function win() {
    clock(); const k = 'b' + G.d, rec = !stat[k] || G.ms < stat[k]; stat.w++; if (rec) stat[k] = Math.round(G.ms); U = []; save(); ui(); sfx('bj');
    const g = ++gen, calm = !els[0].animate || matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (!calm) range(52).forEach(n => { // karty spadają ze stosów i odbijają się od dołu stołu
      const d = els[G.f[n % 4][12 - Math.floor(n / 4)]], x = d._x, y = d._y, fl = M.h - M.ch, vx = (Math.random() * 2 - 1.3) * M.w * .7, K = [], at = (t, h) => ({ transform: `translate(${x + vx * t}px,${y + (fl - y) * h}px)`, offset: t });
      K.push({ ...at(0, 0), easing: 'ease-in' }, { ...at(.3, 1), easing: 'ease-out' }, { ...at(.48, .45), easing: 'ease-in' }, { ...at(.66, 1), easing: 'ease-out' }, { ...at(.78, .75), easing: 'ease-in' }, { ...at(1, 1.9) });
      d.animate(K, { duration: 1500, delay: n * 45, easing: 'linear' });
    });
    setTimeout(() => { if (g === gen && el.open && won()) menu(rec); }, calm ? 500 : 2700);
  }
  function menu(rec) {
    clock(); const o = q('#pjsO'), w = won(), b = [1, 3].filter(d => stat['b' + d]).map(d => 'po ' + d + ': ' + time(stat['b' + d])).join(' · ');
    o.innerHTML = `<h3>${w ? 'Wygrana!' : 'Nowa gra'}</h3><p>${w ? `Czas ${time(G.ms)}, ruchów: ${G.n}.${rec ? ' <b>Nowy rekord!</b>' : ''}<br>` : G.n ? 'Obecne rozdanie przepadnie.<br>' : ''}Rozegrane: ${stat.n} · wygrane: ${stat.w}${b ? '<br>Najlepszy czas ' + b : ''}</p>
      <button type="button" data-a="n1"${stat.d === 1 ? ' class="go"' : ''}>Dobieranie po 1 karcie</button><button type="button" data-a="n3"${stat.d === 3 ? ' class="go"' : ''}>Dobieranie po 3 karty</button>${w ? '' : '<button type="button" data-a="back">Wróć do gry</button>'}`;
    o.hidden = false; const f = o.querySelector('.go'); if (f) f.focus({ preventScroll: true });
  }
  function deal(d) {
    gen++; auto = false; clearHint(); els.forEach(e => e.getAnimations && e.getAnimations().forEach(a => a.cancel()));
    const k = KS.deck().map(c => c.s * 13 + c.r); stat.d = d; U = [];
    G = { s: [], w: [], f: [[], [], [], []], t: range(7).map(i => k.splice(0, i + 1)), up: Array(52).fill(0), d, n: 0, ms: 0 }; G.s = k; G.t.forEach(p => { G.up[top(p)] = 1; });
    q('#pjsO').hidden = true; last = performance.now(); save();
    metrics(); T.classList.add('nt'); els.forEach(e => { e.classList.add('dn'); put(e, M.x(0), M.y0, 1); }); void T.offsetWidth; T.classList.remove('nt'); // rozdanie leci z talii
    draw2(); sfx('card'); T.focus({ preventScroll: true });
  }

  function open() {
    build(); KS.sndBtn(q('#pjsS')); const u = KS.uid(); if (u !== uid) { uid = u; load(); }
    q('#pjsO').hidden = true; msg(''); el.showModal(); T.focus({ preventScroll: true });
    if (!G || won()) deal(stat.d); else draw2(true);
    last = performance.now(); clearInterval(tick); tick = setInterval(clock, 500);
  }
  return { open };
})();
