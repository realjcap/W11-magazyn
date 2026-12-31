// ===== AIR HOCKEY – 1 na 1: z botem (3 poziomy) albo online z zalogowaną osobą =====
// Ładowany dopiero po kliknięciu kafelka. Korzysta z globalnych: $, esc, cap, say, db, ROOT, user, lbMe, hubOpen, firebase.
// Baza ROOT-ah: on/<uid> – kto ma otwartą grę, inv/<do>/<od> – zaproszenia, r/<uid gospodarza> – pokój (lobby, wynik, krążek, paletki).
// Online: krążek liczy ten gracz, po którego stronie stołu jest (albo który go właśnie uderzył) i wysyła stan drugiemu.
// Każdy wysyła w swoje miejsce (ps/h, ps/g), żeby nie nadpisywać uderzeń drugiego. O tym, czyj stan jest ważny, decyduje licznik przejęć c.
window.AH = (() => {
  const W = 1, H = 1.6, PR = .036, MR = .064, GW = .34, MAXV = 4.2, WIN = 7;
  // v – prędkość paletki bota, re – czas reakcji (s), er – rozrzut przy ataku, pe – błąd obrony rosnący z prędkością krążka, tr – jak dokładnie broni toru
  const LVL = { 1: { n: 'Łatwy', v: 1.4, re: .3, er: .09, pe: 1.2, tr: .6 }, 2: { n: 'Średni', v: 2.1, re: .18, er: .05, pe: .8, tr: .85 }, 3: { n: 'Trudny', v: 2.9, re: .1, er: .02, pe: .5, tr: 1 } };
  const G = { open: false, mode: 'menu', lvl: 2, side: 'h', raf: 0, last: 0 };
  let dlg, cv, cx, ov, hud, built = false;
  let M = null, O = null, P = null, S = { h: 0, g: 0 }, owner = 'h', pauseT = 0, flash = null, trail = [];
  let off = 0; // przesunięcie zegara serwera
  const now = () => Date.now() + off;
  const me = () => (typeof lbMe === 'function' && lbMe()) || '';
  const ok = () => typeof db !== 'undefined' && db && me();
  const base = () => db.ref(ROOT + '-ah');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const other = s => s === 'h' ? 'g' : 'h';

  // ---------------- wygląd ----------------
  const CSS = `
#ah{width:min(760px,calc(100vw - 16px));max-width:none;padding:12px;text-align:center}
#ah .gh{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}#ah .gh h2{margin:0}
#ah .gbt{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:12px}
#ahWrap{position:relative;contain:layout paint;height:min(calc(100dvh - 150px),980px);aspect-ratio:1/1.6;max-width:100%;margin:0 auto;border-radius:18px;overflow:hidden;background:#060912;user-select:none;-webkit-user-select:none;touch-action:none;cursor:none}
#ahC{display:block;width:100%;height:100%}
#ahHud{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);display:flex;justify-content:flex-end;padding:0 10px;pointer-events:none}
#ahHud div{display:flex;flex-direction:column;align-items:center;gap:2px;font:800 30px/1 system-ui,sans-serif;color:#fff;text-shadow:0 0 14px rgba(0,0,0,.8)}
#ahHud small{font:600 11px/1.2 system-ui,sans-serif;letter-spacing:.06em;color:#9fb0d0;max-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#ahHud .o{color:#ff6b9d}#ahHud .m{color:#4ff0ff}#ahHud i{display:block;width:26px;height:2px;background:rgba(255,255,255,.25);margin:6px 0}
#ahOv{position:absolute;inset:0;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 35%,rgba(25,40,80,.7),rgba(4,6,12,.92));padding:16px;overflow:auto;cursor:default;color:#e8ecf6}
#ahOv[hidden]{display:none}
.ahc{width:100%;max-width:380px;display:flex;flex-direction:column;gap:12px;text-align:left}
.ahc h1{margin:0 0 4px;text-align:center;font:900 34px/1 system-ui,sans-serif;letter-spacing:.02em;background:linear-gradient(90deg,#4ff0ff,#c07bff,#ff6b9d);-webkit-background-clip:text;background-clip:text;color:transparent}
.ahc h3{margin:6px 0 0;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#8ea2c8}
.ahc p{margin:0;color:#b8c4dc;font-size:14px;text-align:center}
.ahc button{font:700 15px/1.2 system-ui,sans-serif;padding:12px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#fff;cursor:pointer}
.ahc button:disabled{opacity:.4;cursor:default}
.ahc button.go{background:linear-gradient(90deg,#1fb8d6,#7b4fd6);border:0}
.ahc button.rd{background:#16a34a;border:0}
.ahlv{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.ahlv button{display:flex;flex-direction:column;align-items:center;gap:4px}.ahlv small{font-weight:500;font-size:11px;color:#9fb0d0}
.ahpl{display:flex;flex-direction:column;gap:6px;max-height:220px;overflow:auto}
.ahpl div{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.05)}
.ahpl b{display:flex;align-items:center;gap:8px}.ahpl b:before{content:"";width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 8px #22c55e}
.ahpl small{color:#9fb0d0;font-size:12px}.ahpl button{padding:7px 12px;font-size:13px}
.ahem{padding:12px;border-radius:12px;background:rgba(255,255,255,.04);color:#9fb0d0;font-size:13px;text-align:center}
.ahlb{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ahlb div{padding:14px 10px;border-radius:14px;background:rgba(255,255,255,.05);border:2px solid rgba(255,255,255,.08);text-align:center}
.ahlb div.r{border-color:#22c55e;box-shadow:0 0 18px rgba(34,197,94,.25)}
.ahlb b{display:block;font-size:17px;margin-bottom:6px}.ahlb small{color:#9fb0d0}.ahlb div.r small{color:#4ade80;font-weight:700}
.ahrow{display:flex;gap:8px}.ahrow button{flex:1}
#ahInv{position:absolute;left:50%;top:14px;transform:translateX(-50%);z-index:5;width:min(340px,calc(100% - 20px));padding:14px;border-radius:14px;background:#141b2e;border:1px solid #3b4a75;box-shadow:0 12px 40px rgba(0,0,0,.6);color:#fff;text-align:center;cursor:default}
#ahInv[hidden]{display:none}#ahInv p{margin:0 0 10px;font-size:15px}#ahInv .ahrow button{font:700 14px system-ui,sans-serif;padding:10px;border-radius:10px;border:0;cursor:pointer;color:#fff;background:#334155}#ahInv .ahrow button.go{background:#16a34a}
#ahQuit{position:absolute;left:10px;top:10px;z-index:3;font:600 12px system-ui,sans-serif;padding:6px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.15);background:rgba(10,14,26,.6);color:#cbd5e1;cursor:pointer}
#ahQuit[hidden]{display:none}
.hubi.ahic svg{width:64px;height:54px}`;

  function build() {
    if (built) return; built = true;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    dlg = document.createElement('dialog'); dlg.id = 'ah';
    dlg.innerHTML = `<div class="gh"><h2>Air Hockey</h2><span class="mu">Mysz / palec – paletka</span></div>
      <div id="ahWrap"><canvas id="ahC"></canvas><div id="ahHud"></div><button type="button" id="ahQuit" hidden>✕ Wyjdź z meczu</button><div id="ahInv" hidden></div><div id="ahOv"></div></div>
      <div class="gbt"><button type="button" id="ahHub" class="e">← Game Hub</button><span></span><button type="button" id="ahX">Zamknij</button></div>`;
    document.body.appendChild(dlg);
    cv = $('#ahC'); cx = cv.getContext('2d'); ov = $('#ahOv'); hud = $('#ahHud');
    $('#ahX').onclick = () => dlg.close();
    $('#ahHub').onclick = () => { dlg.close(); hubOpen(); };
    $('#ahQuit').onclick = () => quit();
    dlg.addEventListener('close', shut);
    dlg.addEventListener('cancel', e => { if (playing()) e.preventDefault(); }); // Esc w meczu tylko puszcza myszkę
    ov.addEventListener('click', onOv);
    $('#ahInv').addEventListener('click', onInv);
    const wrap = $('#ahWrap');
    // mysz na komputerze: w meczu jest „złapana” w planszy (pointer lock), ruch liczony z przesunięcia; dotyk – zwykła pozycja palca
    const mv = e => {
      const r = cv.getBoundingClientRect();
      if (document.pointerLockElement === wrap) {
        const f = G.side === 'g' ? -1 : 1, b = ptr || M || home(G.side);
        ptr = clampPtr(b.x + e.movementX / r.width * W * f, b.y + e.movementY / r.height * H * f); return;
      }
      let x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; if (G.side === 'g') { x = W - x; y = H - y; } ptr = { x, y };
    };
    wrap.addEventListener('pointermove', mv);
    wrap.addEventListener('pointerdown', e => {
      if (!ov.hidden || e.target.closest('button,#ahInv')) return; // menu – bez przechwytywania, żeby działały przyciski
      if (e.pointerType === 'mouse') { if (playing()) lock(); return; }
      mv(e); try { wrap.setPointerCapture(e.pointerId); } catch (x) {}
    });
    new ResizeObserver(fit).observe(wrap);
  }
  let ptr = null;
  const playing = () => G.mode === 'bot' || G.mode === 'play';
  const fine = () => matchMedia('(pointer:fine)').matches;
  const clampPtr = (x, y) => ({ x: clamp(x, MR, W - MR), y: G.side === 'h' ? clamp(y, H / 2, H - MR) : clamp(y, MR, H / 2) });
  function lock() { const w = $('#ahWrap'); if (!fine() || document.pointerLockElement === w) return; ptr = clampPtr((M || home(G.side)).x, (M || home(G.side)).y); try { const p = w.requestPointerLock(); p && p.catch && p.catch(() => {}); } catch (e) {} }
  function unlock() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} }
  // stół i paletki rysowane raz (przy zmianie rozmiaru) do osobnych płócien – w każdej klatce tylko kopiowanie
  let BG = null, SPR = {};
  function fit() {
    const r = cv.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1); if (!r.width) return;
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    const sc = cv.width / W, w = cv.width, h = cv.height;
    BG = document.createElement('canvas'); BG.width = w; BG.height = h; const c = BG.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b1430'); g.addColorStop(.5, '#0e1a3a'); g.addColorStop(1, '#0b1430');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalAlpha = .07; c.fillStyle = '#9fc3ff'; // otwory powietrza
    for (let yy = .04; yy < H; yy += .055) for (let xx = .04; xx < W; xx += .055) { c.beginPath(); c.arc(xx * sc, yy * sc, Math.max(1, sc / 250), 0, 7); c.fill(); }
    c.globalAlpha = 1; c.lineWidth = sc * .006; c.strokeStyle = 'rgba(160,190,255,.35)';
    c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
    c.beginPath(); c.arc(w / 2, h / 2, .15 * sc, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(255,107,157,.45)'; c.beginPath(); c.arc(w / 2, 0, .22 * sc, 0, Math.PI); c.stroke();
    c.strokeStyle = 'rgba(79,240,255,.45)'; c.beginPath(); c.arc(w / 2, h, .22 * sc, Math.PI, 0); c.stroke();
    c.lineWidth = sc * .014; c.strokeStyle = '#2b3c6b'; c.strokeRect(c.lineWidth / 2, c.lineWidth / 2, w - c.lineWidth, h - c.lineWidth);
    const gl = (y, col) => { c.shadowColor = col; c.shadowBlur = sc * .04; c.fillStyle = col; c.fillRect(w / 2 - GW / 2 * sc, y, GW * sc, sc * .016); c.shadowBlur = 0; };
    gl(0, '#ff6b9d'); gl(h - sc * .016, '#4ff0ff');
    const disc = col => {
      const r = MR * sc, s = Math.ceil(r * 3.2), k = document.createElement('canvas'); k.width = k.height = s; const x = k.getContext('2d'), m = s / 2;
      x.shadowColor = col; x.shadowBlur = r * .7; x.fillStyle = col; x.beginPath(); x.arc(m, m, r, 0, 7); x.fill(); x.shadowBlur = 0;
      x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(m, m, r * .72, 0, 7); x.fill();
      x.fillStyle = col; x.beginPath(); x.arc(m, m, r * .42, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(m - r * .12, m - r * .12, r * .16, 0, 7); x.fill();
      return k;
    };
    SPR = { me: disc('#4ff0ff'), op: disc('#ff6b9d') };
  }

  // ---------------- dźwięk ----------------
  let ac = null;
  function snd(k, v = 1) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.connect(g).connect(ac.destination);
      if (k === 'hit') { o.type = 'triangle'; o.frequency.setValueAtTime(320 + 500 * v, t); g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .09); o.start(t); o.stop(t + .1); }
      else if (k === 'wall') { o.type = 'square'; o.frequency.setValueAtTime(180, t); g.gain.setValueAtTime(.05 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.start(t); o.stop(t + .06); }
      else if (k === 'goal' || k === 'lose') { o.type = 'sawtooth'; const f = k === 'goal' ? [523, 659, 784] : [392, 330, 262]; f.forEach((h, i) => o.frequency.setValueAtTime(h, t + i * .12)); g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .45); o.start(t); o.stop(t + .46); }
      else if (k === 'tick') { o.type = 'sine'; o.frequency.setValueAtTime(880, t); g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .12); o.start(t); o.stop(t + .13); }
    } catch (e) {}
  }

  // ---------------- fizyka ----------------
  const home = s => ({ x: W / 2, y: s === 'h' ? H - .16 : .16, vx: 0, vy: 0, s });
  function mallet(m, s, tx, ty, vmax, dt) { // ruch paletki do celu z ograniczoną prędkością, tylko po swojej połowie
    tx = clamp(tx, MR, W - MR); ty = s === 'h' ? clamp(ty, H / 2, H - MR) : clamp(ty, MR, H / 2);
    const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy), st = vmax * dt, k = d > st ? st / d : 1;
    const nx = m.x + dx * k, ny = m.y + dy * k; m.vx = (nx - m.x) / dt; m.vy = (ny - m.y) / dt; m.x = nx; m.y = ny;
  }
  // krok krążka; mal – paletki, które ten komputer liczy; goals – czy wykrywać gole. Zwraca zdarzenia.
  function step(dt, mal, goals) {
    const ev = [];
    const sp = Math.hypot(P.vx, P.vy), n = Math.max(1, Math.ceil(sp * dt / .006)), h = dt / n;
    for (let i = 0; i < n; i++) {
      P.x += P.vx * h; P.y += P.vy * h;
      const f = Math.exp(-.22 * h); P.vx *= f; P.vy *= f;
      if (P.x < PR) { P.x = PR; P.vx = Math.abs(P.vx) * .9; ev.push('wall'); }
      if (P.x > W - PR) { P.x = W - PR; P.vx = -Math.abs(P.vx) * .9; ev.push('wall'); }
      const mouth = Math.abs(P.x - W / 2) < GW / 2 - PR * .4;
      if (P.y < PR && !mouth) { P.y = PR; P.vy = Math.abs(P.vy) * .9; ev.push('wall'); }
      if (P.y > H - PR && !mouth) { P.y = H - PR; P.vy = -Math.abs(P.vy) * .9; ev.push('wall'); }
      if (mouth && (P.y < -PR || P.y > H + PR)) {
        if (goals) { ev.push(P.y < 0 ? 'goal:h' : 'goal:g'); return ev; }
        P.y = clamp(P.y, -PR - .002, H + PR + .002); P.vx = P.vy = 0;
      }
      for (const m of mal) {
        const dx = P.x - m.x, dy = P.y - m.y, d = Math.hypot(dx, dy);
        if (d < PR + MR && d > 1e-6) {
          const nx = dx / d, ny = dy / d; P.x = m.x + nx * (PR + MR); P.y = m.y + ny * (PR + MR);
          const rel = (P.vx - m.vx) * nx + (P.vy - m.vy) * ny;
          if (rel < 0) { P.vx -= 1.9 * rel * nx; P.vy -= 1.9 * rel * ny; ev.push('hit:' + m.s); }
        }
      }
      const s2 = Math.hypot(P.vx, P.vy); if (s2 > MAXV) { P.vx *= MAXV / s2; P.vy *= MAXV / s2; }
    }
    return ev;
  }
  function predictX(y) { // gdzie krążek przetnie linię y (z odbiciami od band)
    if (Math.abs(P.vy) < .05) return P.x;
    const t = (y - P.y) / P.vy; if (t < 0) return P.x;
    const L = W - 2 * PR; let x = P.x - PR + P.vx * t; x = ((x % (2 * L)) + 2 * L) % (2 * L); return PR + (x > L ? 2 * L - x : x);
  }

  // ---------------- bot (zawsze u góry, strona 'g') ----------------
  const B = { t: 0, tx: W / 2, ty: .16, seen: null, er: 0 };
  function bot(dt) {
    const L = LVL[G.lvl]; B.t -= dt;
    if (B.t <= 0) { B.t = L.re; B.seen = { x: P.x, y: P.y, vx: P.vx, vy: P.vy }; B.er = (Math.random() * 2 - 1) * L.er; B.pe = (Math.random() * 2 - 1) * L.pe; }
    const p = B.seen; if (!p) return;
    const hy = .14, sp = Math.hypot(p.vx, p.vy), inMine = p.y < H / 2 + .02;
    if (p.vy < -.4 && p.y > O.y) { // krążek leci na bramkę bota – obrona, im szybszy strzał, tym większy błąd
      const save = P; P = p; const px = G.lvl === 1 ? p.x : predictX(hy + .05); P = save;
      B.tx = W / 2 + (px - W / 2) * L.tr + B.pe * sp * .1; B.ty = hy;
    } else if (inMine) {
      if (p.y < O.y - .01) { B.tx = p.x + (p.x < W / 2 ? .11 : -.11); B.ty = p.y - PR - MR - .03; } // krążek za paletką – obejście
      else {
        const gx = W / 2 + (Math.random() * 2 - 1) * GW * .3 * (G.lvl === 3 ? 1 : 0), ux = gx - p.x, uy = H - p.y, ul = Math.hypot(ux, uy);
        const back = Math.hypot(O.x - p.x, O.y - p.y) < PR + MR + .03 ? -.12 : PR + MR + .01; // podejście za krążek, potem uderzenie
        B.tx = p.x - ux / ul * back + B.er; B.ty = p.y - uy / ul * back;
      }
    } else { B.tx = W / 2 + (p.x - W / 2) * .35; B.ty = hy; } // krążek u gracza – czeka przed bramką
    mallet(O, 'g', B.tx, B.ty, L.v, dt);
  }

  // ---------------- pętla ----------------
  let sendM = 0, sendP = 0, lastM = '', RN = 0, pkAt = 0;
  let C = 0, CK = 0, sn = 0, gotN = -1, lagA = .08; // licznik przejęć, czy przejęcie było uderzeniem, numery wysłanych i odebranych stanów, średnie opóźnienie
  let E = { x: 0, y: 0 };                 // różnica między krążkiem na ekranie a policzonym – po poprawce z sieci szybko maleje do zera
  // Krążek przeciwnika pokazujemy z opóźnieniem late (s): przy jego bramce tak jak jego paletkę, przy naszej połowie prawie na bieżąco.
  // Opóźnienie zmienia się tylko tempem krążka, dlatego uderzenie z daleka nie przeskakuje pół stołu.
  let late = 0;
  function pace(dt) {
    const want = lagA * clamp((G.side === 'h' ? H / 2 - P.y : P.y - H / 2) / (H / 2), 0, 1);
    const k = clamp(1 + (late - want) / .12, .45, 1.6); late = Math.max(0, late - (k - 1) * dt); return dt * k;
  }
  function claim(hit) { owner = G.side; C++; CK = hit ? 1 : 0; late = 0; pkSend(hit ? 'hit' : ''); }
  function frame(t) {
    G.raf = requestAnimationFrame(frame);
    const dt = Math.min(.033, (t - G.last) / 1000 || .016); G.last = t;
    if (G.mode === 'bot' || G.mode === 'play') tick(dt);
    draw();
  }
  function tick(dt) {
    const tgt = ptr || M; mallet(M, G.side, tgt.x, tgt.y, 7, dt);
    const paused = now() < pauseT;
    if (G.mode === 'bot') {
      bot(dt);
      if (!paused && !G.over) for (const e of step(dt, [M, O], true)) onEv(e);
    } else {
      O.x += (O.tx - O.x) * Math.min(1, dt * 26); O.y += (O.ty - O.y) * Math.min(1, dt * 26);
      const kE = Math.max(Math.exp(-dt * 13), 1 - 3 * dt / (Math.hypot(E.x, E.y) || 1)); E.x *= kE; E.y *= kE;
      if (!paused && !G.over) {
        const mine = owner === G.side, evs = step(mine ? dt : pace(dt), [M], mine);
        for (const e of evs) {
          if (e.startsWith('goal:')) { netGoal(e.slice(5)); break; }
          if (e.startsWith('hit:')) { snd('hit', Math.min(1, Math.hypot(P.vx, P.vy) / MAXV)); claim(true); }
          if (e === 'wall') snd('wall', .6);
        }
        const myHalf = G.side === 'h' ? P.y > H / 2 : P.y < H / 2;
        if (owner !== G.side && myHalf && performance.now() - pkAt > 500) claim(false); // nikt nie liczy krążka – bierzemy go
        if (owner === G.side) { // puszczamy krążek na drugą połowę – liczy go już przeciwnik
          const cross = G.side === 'h' ? P.y < H / 2 - PR : P.y > H / 2 + PR;
          if (cross) { owner = other(G.side); C++; CK = 0; late = 0; pkSend(''); }
          else if (performance.now() - sendP > 66) pkSend('');
        }
      }
      if (performance.now() - sendM > 50) { const k = M.x.toFixed(3) + M.y.toFixed(3); if (k !== lastM) { lastM = k; sendM = performance.now(); room && room.child('m/' + G.side).set({ x: +M.x.toFixed(4), y: +M.y.toFixed(4) }).catch(() => {}); } }
    }
    if (P && !paused && (G.mode === 'bot' || owner === G.side)) unstick(dt);
    trail.push([P.x + E.x, P.y + E.y]); if (trail.length > 10) trail.shift();
  }
  // krążek zablokowany w rogu – po chwili „powietrze” wypycha go do środka
  let stuck = 0;
  function unstick(dt) {
    const corner = (P.x < .11 || P.x > W - .11) && (P.y < .11 || P.y > H - .11);
    stuck = corner && Math.hypot(P.vx, P.vy) < .2 ? stuck + dt : 0;
    if (stuck > 1.2) { stuck = 0; P.vx = (W / 2 - P.x) * 1.6; P.vy = (P.y < H / 2 ? .5 : -.5); if (G.mode === 'play') pkSend(''); }
  }
  function onEv(e) { // tylko gra z botem
    if (e === 'wall') snd('wall', .6);
    else if (e.startsWith('hit:')) snd('hit', Math.min(1, Math.hypot(P.vx, P.vy) / MAXV));
    else if (e.startsWith('goal:')) {
      const s = e.slice(5); S[s]++; G.cd = false; snd(s === 'h' ? 'goal' : 'lose'); flash = { t: performance.now(), s };
      if (S[s] >= WIN) { G.over = true; setTimeout(() => endScreen(s === 'h'), 900); }
      else { resetPuck(other(s)); pauseT = now() + 1000; }
      renderHud();
    }
  }
  function resetPuck(s) { E = { x: 0, y: 0 }; P = { x: W / 2, y: s === 'h' ? H * .72 : H * .28, vx: 0, vy: 0 }; trail = []; }

  // ---------------- rysowanie ----------------
  function draw() {
    if (!cx || !cv.width || !BG) return;
    const sc = cv.width / W, X = x => (G.side === 'g' ? W - x : x) * sc, Y = y => (G.side === 'g' ? H - y : y) * sc, w = cv.width, h = cv.height;
    cx.drawImage(BG, 0, 0);
    if (!P) return;
    trail.forEach(([tx, ty], i) => { cx.globalAlpha = i / trail.length * .25; cx.fillStyle = '#cfe6ff'; cx.beginPath(); cx.arc(X(tx), Y(ty), PR * sc * (i / trail.length), 0, 7); cx.fill(); });
    cx.globalAlpha = 1;
    const disc = (m, k) => cx.drawImage(k, Math.round(X(m.x) - k.width / 2), Math.round(Y(m.y) - k.height / 2));
    if (O) disc(O, SPR.op); if (M) disc(M, SPR.me);
    const px = X(P.x + E.x), py = Y(P.y + E.y), pr = PR * sc;
    cx.fillStyle = 'rgba(0,0,0,.4)'; cx.beginPath(); cx.arc(px + pr * .15, py + pr * .2, pr, 0, 7); cx.fill();
    cx.fillStyle = '#f4f7ff'; cx.beginPath(); cx.arc(px, py, pr, 0, 7); cx.fill();
    cx.strokeStyle = '#94a3b8'; cx.lineWidth = pr * .18; cx.beginPath(); cx.arc(px, py, pr * .62, 0, 7); cx.stroke();
    const left = pauseT - now(), ft = flash && performance.now() - flash.t < 1100;
    cx.textAlign = 'center'; cx.textBaseline = 'middle';
    if (ft) { const mineGoal = flash.s === G.side; cx.font = `900 ${sc * .13}px system-ui,sans-serif`; cx.fillStyle = mineGoal ? '#4ff0ff' : '#ff6b9d'; cx.shadowColor = cx.fillStyle; cx.shadowBlur = sc * .05; cx.fillText(mineGoal ? 'GOL!' : 'STRACONY', w / 2, h / 2 - sc * .25); cx.shadowBlur = 0; }
    else if (playing() && fine() && document.pointerLockElement !== $('#ahWrap') && !G.over) { cx.font = `700 ${sc * .045}px system-ui,sans-serif`; cx.fillStyle = 'rgba(255,255,255,.85)'; cx.fillText('Kliknij planszę, żeby złapać myszkę', w / 2, h * .62); if (left > 0 && left < 3600 && G.cd) { cx.font = `900 ${sc * .2}px system-ui,sans-serif`; cx.fillText(Math.ceil(left / 1000), w / 2, h / 2 - sc * .25); } }
    else if (left > 0 && left < 3600 && G.cd) { const n = Math.ceil(left / 1000); if (n !== G.cdn) { G.cdn = n; snd('tick'); } cx.font = `900 ${sc * .2}px system-ui,sans-serif`; cx.fillStyle = '#fff'; cx.fillText(n, w / 2, h / 2 - sc * .25); }
  }
  function renderHud() {
    if (G.mode !== 'bot' && G.mode !== 'play') { hud.innerHTML = ''; return; }
    const on = G.side, oth = other(on), oN = G.mode === 'bot' ? 'Bot · ' + LVL[G.lvl].n : (room && R[oth + 'n']) || 'Przeciwnik';
    hud.innerHTML = `<div><small>${esc(oN)}</small><span class="o">${S[oth]}</span><i></i><span class="m">${S[on]}</span><small>Ty</small></div>`;
  }

  // ---------------- ekrany ----------------
  function show(html) { if (html) unlock(); ov.innerHTML = html; ov.hidden = !html; $('#ahQuit').hidden = !!html || (G.mode !== 'bot' && G.mode !== 'play'); }
  function menu(msg) {
    G.mode = 'menu'; G.over = false; leaveRoom(); setOn('menu'); renderHud();
    P = null; M = home('h'); O = home('g'); G.side = 'h';
    show(`<div class="ahc"><h1>AIR HOCKEY</h1><p>Do ${WIN} goli. Twoja paletka jest na dole.</p>${msg ? `<div class="ahem">${esc(msg)}</div>` : ''}
      <h3>Gra z botem</h3><div class="ahlv">${[1, 2, 3].map(l => `<button type="button" data-bot="${l}">${LVL[l].n}<small>${'●'.repeat(l)}${'○'.repeat(3 - l)}</small></button>`).join('')}</div>
      <h3>Gracze online</h3><div class="ahpl" id="ahPl"></div></div>`);
    plList();
  }
  function plList() {
    const el = $('#ahPl'); if (!el) return;
    if (!ok()) { el.innerHTML = '<div class="ahem">Gra online działa po zalogowaniu.</div>'; return; }
    const t = now(), L = Object.entries(ON).filter(([u, v]) => u !== me() && v && t - (v.at || 0) < 50000).sort((a, b) => String(a[1].n).localeCompare(String(b[1].n), 'pl'));
    el.innerHTML = L.length ? L.map(([u, v]) => { const free = v.st === 'menu' || v.st === 'page'; return `<div><span><b>${esc(String(v.n || 'gracz').slice(0, 30))}</b><small>${v.st === 'page' ? 'na stronie' : v.st === 'menu' ? 'w menu gry' : v.st === 'bot' ? 'gra z botem' : 'w meczu'}</small></span><button type="button" data-inv="${esc(u)}"${free && !OUT ? '' : ' disabled'}>Zaproś</button></div>`; }).join('')
      : '<div class="ahem">Nikt inny nie ma teraz otwartej strony.</div>';
  }
  function endScreen(won) {
    G.mode = G.mode === 'bot' ? 'botend' : 'end'; setOn(G.mode === 'botend' ? 'menu' : 'play');
    const on = G.side, oth = other(on);
    show(`<div class="ahc"><h1>${won ? 'WYGRANA!' : 'PRZEGRANA'}</h1><p style="font-size:30px;font-weight:900"><span style="color:#4ff0ff">${S[on]}</span> : <span style="color:#ff6b9d">${S[oth]}</span></p>
      ${G.mode === 'botend' ? `<p>Bot · ${LVL[G.lvl].n}</p><div class="ahrow"><button type="button" class="go" data-bot="${G.lvl}">Jeszcze raz</button><button type="button" data-go="menu">Menu</button></div>`
        : `<div class="ahrow"><button type="button" class="go" data-go="rematch">Rewanż</button><button type="button" data-go="menu">Menu</button></div>`}</div>`);
    snd(won ? 'goal' : 'lose');
  }
  function onOv(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.bot) return startBot(+b.dataset.bot);
    if (b.dataset.inv) return invite(b.dataset.inv);
    const g = b.dataset.go;
    if (g === 'menu') menu();
    if (g === 'cancel') cancelInvite();
    if (g === 'ready') room && room.child('rdy/' + G.side).set(!(R.rdy && R.rdy[G.side])).catch(() => {});
    if (g === 'leave') menu();
    if (g === 'rematch') room && room.update({ st: 'lobby', rdy: { h: false, g: false } }).catch(() => {});
  }
  async function quit() { if (G.mode === 'bot') return menu(); if (G.mode === 'play' && await ask('Wyjść z meczu? Mecz się skończy.')) menu(); }
  function startBot(l) {
    G.lvl = l; G.mode = 'bot'; G.side = 'h'; G.over = false; G.cd = true; G.cdn = 0; S = { h: 0, g: 0 };
    M = home('h'); O = home('g'); resetPuck(Math.random() < .5 ? 'h' : 'g'); pauseT = now() + 3000; flash = null; ptr = null;
    setOn('bot'); show(''); renderHud(); lock();
  }

  // ---------------- online: obecność i zaproszenia ----------------
  let ON = {}, onSub = null, invSub = null, hb = 0, OUT = null, INC = null, room = null, roomSub = null, R = {}, onSt = 'menu';
  // wpis na liście online prowadzi strona (ahPresTick w index.html) – gra podaje tylko swój stan
  function setOn(st) { onSt = st; window.AH_ST = st; if (typeof ahPresTick === 'function') ahPresTick(); }
  function netOpen() {
    if (!ok()) return;
    db.ref('.info/serverTimeOffset').once('value').then(s => { off = s.val() || 0; }).catch(() => {});
    onSub = base().child('on'); onSub.on('value', s => { ON = s.val() || {}; if (G.mode === 'menu') plList(); }, () => {});
    invSub = base().child('inv/' + me()); invSub.on('value', s => { incoming(s.val() || {}); }, () => {});
    hb = setInterval(() => { if (G.mode === 'menu') plList(); }, 10000);
  }
  function netClose() {
    clearInterval(hb); hb = 0;
    if (onSub) onSub.off(); if (invSub) invSub.off(); onSub = invSub = null;
    window.AH_ST = ''; if (typeof ahPresTick === 'function') ahPresTick();
  }
  async function invite(uid) {
    if (!ok() || OUT) return;
    const v = ON[uid]; if (!v) return;
    OUT = uid; leaveRoom();
    const r = base().child('r/' + me());
    try {
      await r.set({ h: me(), hn: cap(user).slice(0, 30), g: uid, gn: String(v.n || 'gracz').slice(0, 30), st: 'inv', at: firebase.database.ServerValue.TIMESTAMP, rdy: { h: false, g: false }, s: { h: 0, g: 0 } });
      await base().child('inv/' + uid + '/' + me()).set({ n: cap(user).slice(0, 30), at: firebase.database.ServerValue.TIMESTAMP });
    } catch (e) { OUT = null; return say('Nie udało się wysłać zaproszenia. Sprawdź reguły bazy (ROOT-ah).'); }
    joinRoom(me(), 'h');
    show(`<div class="ahc"><h1>AIR HOCKEY</h1><p>Wysłano zaproszenie do <b>${esc(String(v.n))}</b>.<br>Czekam na odpowiedź…</p><button type="button" data-go="cancel">Anuluj</button></div>`);
    clearTimeout(invite.t); invite.t = setTimeout(() => { if (OUT === uid && R.st === 'inv') { cancelInvite(); menu('Brak odpowiedzi na zaproszenie.'); } }, 45000);
  }
  function cancelInvite() {
    if (OUT) base().child('inv/' + OUT + '/' + me()).remove().catch(() => {});
    OUT = null; menu();
  }
  function incoming(all) {
    const t = now(), L = Object.entries(all).filter(([u, v]) => v && !v.g && t - (v.at || 0) < 45000);
    if (!L.length || G.mode === 'play' || G.mode === 'lobby') { INC = null; $('#ahInv').hidden = true; return; }
    const [u, v] = L[0]; INC = u;
    $('#ahInv').innerHTML = `<p>🏒 <b>${esc(String(v.n || 'Ktoś'))}</b> zaprasza Cię do meczu</p><div class="ahrow"><button type="button" class="go" data-a="yes">Dołącz</button><button type="button" data-a="no">Odrzuć</button></div>`;
    $('#ahInv').hidden = false; snd('tick');
  }
  function onInv(e) {
    const b = e.target.closest('[data-a]'); if (!b || !INC) return;
    const u = INC; INC = null; $('#ahInv').hidden = true; answer(u, b.dataset.a === 'yes');
  }
  async function answer(u, yes) {
    base().child('inv/' + me() + '/' + u).remove().catch(() => {});
    const r = base().child('r/' + u);
    try {
      const s = (await r.once('value')).val();
      if (!s || s.g !== me() || s.st !== 'inv') return menu('Zaproszenie już nieaktualne.');
      if (!yes) return r.update({ st: 'no' }).catch(() => {});
      if (G.mode === 'bot') G.mode = 'menu';
      OUT = null; leaveRoom(); await r.update({ st: 'lobby' }); joinRoom(u, 'g');
    } catch (x) { menu('Nie udało się dołączyć.'); }
  }

  // ---------------- online: pokój ----------------
  function joinRoom(id, side) {
    room = base().child('r/' + id); G.side = side; R = {};
    try { room.child('left').onDisconnect().set(me()); } catch (e) {}
    roomSub = room; room.on('value', s => onRoom(s.val()), () => {});
  }
  function leaveRoom() {
    if (!room) return;
    const r = room; room.off(); try { r.child('left').onDisconnect().cancel(); } catch (e) {}
    if (R && R.st && R.st !== 'gone') { if (G.side === 'h') r.remove().catch(() => {}); else r.update({ left: me() }).catch(() => {}); }
    room = null; roomSub = null; R = {};
  }
  function onRoom(v) {
    const prev = R; R = v || {};
    if (!v) { if (G.mode === 'lobby' || G.mode === 'play' || G.mode === 'end') { room = null; R = {}; menu('Przeciwnik wyszedł z gry.'); } return; }
    if (v.left && v.left !== me()) { const n = v[other(G.side) + 'n']; room.off(); room = null; R = {}; if (G.side === 'h') base().child('r/' + me()).remove().catch(() => {}); return menu((n || 'Przeciwnik') + ' wyszedł z gry.'); }
    if (v.st === 'no' && G.side === 'h') { OUT = null; const n = v.gn; base().child('r/' + me()).remove().catch(() => {}); room.off(); room = null; R = {}; return menu((n || 'Gracz') + ' odrzucił zaproszenie.'); }
    if (v.st === 'lobby') {
      OUT = null; clearTimeout(invite.t);
      if (G.side === 'h' && v.rdy && v.rdy.h && v.rdy.g) { // obaj gotowi – gospodarz zaczyna mecz
        const o = Math.random() < .5 ? 'h' : 'g';
        room.update({ st: 'play', s: { h: 0, g: 0 }, w: null, ps: null, pk: pkReset(o, 3200, 1) }).catch(() => {});
      }
      lobby(); return;
    }
    if (v.st === 'play') {
      if (G.mode !== 'play') { G.mode = 'play'; G.over = false; RN = 0; gotN = -1; E = { x: 0, y: 0 }; pkAt = performance.now(); G.cd = true; G.cdn = 0; S = { h: 0, g: 0 }; M = home(G.side); O = Object.assign(home(other(G.side)), { tx: W / 2, ty: other(G.side) === 'h' ? H - .16 : .16 }); P = { x: W / 2, y: H / 2, vx: 0, vy: 0 }; ptr = null; flash = null; setOn('play'); show(''); }
      const s = v.s || { h: 0, g: 0 };
      if ((s.h | 0) > S.h || (s.g | 0) > S.g) { const who = (s.h | 0) > S.h ? 'h' : 'g'; flash = { t: performance.now(), s: who }; snd(who === G.side ? 'goal' : 'lose'); }
      S = { h: s.h | 0, g: s.g | 0 };
      const om = v.m && v.m[other(G.side)]; if (om) { O.tx = om.x; O.ty = om.y; }
      if (v.pk && (!prev.pk || v.pk.t !== prev.pk.t || v.pk.by !== prev.pk.by)) pkStart(v.pk);
      const p = v.ps && v.ps[other(G.side)]; if (p && p.n !== gotN) { gotN = p.n; pkGot(p); }
      renderHud(); return;
    }
    if (v.st === 'end' && G.mode !== 'end') { S = { h: (v.s && v.s.h) | 0, g: (v.s && v.s.g) | 0 }; G.over = true; renderHud(); endScreen(v.w === me()); }
  }
  function lobby() {
    if (G.mode !== 'lobby') { G.mode = 'lobby'; setOn('lobby'); P = null; renderHud(); }
    const rd = R.rdy || {}, card = s => `<div class="${rd[s] ? 'r' : ''}"><b>${esc(String(R[s + 'n'] || '…'))}${s === G.side ? ' (Ty)' : ''}</b><small>${rd[s] ? '✓ Gotowy' : 'Czeka…'}</small></div>`;
    show(`<div class="ahc"><h1>LOBBY</h1><p>Mecz zacznie się, gdy obaj klikniecie „Gotowy”.</p><div class="ahlb">${card(G.side)}${card(other(G.side))}</div>
      <div class="ahrow"><button type="button" class="${rd[G.side] ? '' : 'rd'}" data-go="ready">${rd[G.side] ? 'Jednak nie' : 'Gotowy'}</button><button type="button" data-go="leave">Wyjdź</button></div></div>`);
  }
  // rn – numer rozdania (rośnie po każdym golu); stan krążka z innego rozdania jest pomijany
  const pkReset = (o, wait, rn) => ({ x: W / 2, y: o === 'h' ? H * .72 : H * .28, vx: 0, vy: 0, o, by: me(), t: firebase.database.ServerValue.TIMESTAMP, ps: now() + wait, r: 1, rn });
  function pkSend(k) {
    if (!room) return; sendP = pkAt = performance.now();
    const d = { x: +P.x.toFixed(4), y: +P.y.toFixed(4), vx: +P.vx.toFixed(4), vy: +P.vy.toFixed(4), o: owner, c: C, q: CK, n: ++sn, t: now(), rn: RN };
    if (k) { d.k = k; d.mx = +M.x.toFixed(4); d.my = +M.y.toFixed(4); }
    room.child('ps/' + G.side).set(d).catch(() => {});
  }
  function pkStart(p) { // krążek na środku połowy: początek meczu albo po golu
    if ((p.rn | 0) < RN) return;
    RN = p.rn | 0; pauseT = p.ps || 0; G.cd = S.h + S.g === 0; pkAt = performance.now();
    P = { x: p.x, y: p.y, vx: 0, vy: 0 }; E = { x: 0, y: 0 }; owner = p.o; C = CK = late = 0; trail = [];
  }
  function pkGot(p) { // stan krążka od przeciwnika
    if ((p.rn | 0) !== RN || !P || G.over) return;
    // ważniejsze jest nowsze przejęcie; przy remisie uderzenie wygrywa z oddaniem krążka, a z dwóch uderzeń – gospodarza
    if (p.c < C || (p.c === C && owner === G.side && (p.o === G.side || p.q < CK || (p.q === CK && G.side === 'h')))) return;
    pkAt = performance.now(); C = p.c; CK = p.q; owner = p.o;
    const sx = P.x + E.x, sy = P.y + E.y, lag = clamp((now() - p.t) / 1000, 0, .35); lagA += (lag - lagA) * .15;
    P = { x: p.x, y: p.y, vx: p.vx || 0, vy: p.vy || 0 };
    if (p.k === 'hit' || late > lag) late = lag; // uderzenie pokazujemy od miejsca, w którym padło
    if (lag > late && now() >= pauseT) step(lag - late, [], false);
    if (owner === G.side) late = 0; // od teraz liczymy my, od tego co widać na ekranie
    E = { x: sx - P.x, y: sy - P.y };
    if (p.k === 'hit') { O.tx = p.mx; O.ty = p.my; snd('hit', Math.min(1, Math.hypot(P.vx, P.vy) / MAXV)); }
  }
  function netGoal(scorer) {
    if (!room || G.over) return;
    const s = { h: S.h, g: S.g }; s[scorer]++;
    RN++; const u = { s, pk: pkReset(other(scorer), 1200, RN) };
    if (s[scorer] >= WIN) { u.st = 'end'; u.w = scorer === 'h' ? R.h : R.g; G.over = true; }
    owner = other(scorer); resetPuck(owner); pauseT = now() + 1200; G.cd = false;
    room.update(u).catch(() => {});
  }

  // ---------------- start / koniec ----------------
  function shut() {
    G.open = false; cancelAnimationFrame(G.raf); G.raf = 0; unlock();
    if (OUT) base().child('inv/' + OUT + '/' + me()).remove().catch(() => {});
    OUT = null; leaveRoom(); netClose(); G.mode = 'menu'; $('#ahInv').hidden = true;
  }
  function open(acc) { // acc – zaproszenie przyjęte z okienka na stronie
    build(); G.open = true; dlg.showModal(); fit(); netOpen(); menu();
    if (acc) answer(acc, true);
    G.last = performance.now(); cancelAnimationFrame(G.raf); G.raf = requestAnimationFrame(frame);
  }
  return { open };
})();
