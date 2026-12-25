// ===== KASYNO – wspólne rzeczy gier karcianych: portfel żetonów, talia, karty na stole, dźwięki =====
// Żetony są bez wartości. Portfel, rekord i statystyki: localStorage, osobno dla każdego konta.
window.KS = (() => {
  const START = 1000;
  const SU = ['♠', '♥', '♦', '♣'], RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const FIG = { J: 'Walet', Q: 'Dama', K: 'Król' }, SUN = ['pik', 'kier', 'karo', 'trefl'];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');
  const uid = () => (typeof lbMe === 'function' && lbMe()) || 'x';

  // ---------------- portfel ----------------
  function load(u) {
    let s = null; try { s = JSON.parse(localStorage.getItem('w11-bj-' + (u || uid()))); } catch (e) {}
    const n = (v, d) => Number.isFinite(v) && v >= 0 ? v : d; s = s || {};
    return { bank: n(s.bank, START), best: n(s.best, START), g: n(s.g, 0), w: n(s.w, 0), bj: n(s.bj, 0), bet: n(s.bet, 50), pg: n(s.pg, 0), pw: n(s.pw, 0) };
  }
  function save(d, u) { d.best = Math.max(d.best, d.bank); try { localStorage.setItem('w11-bj-' + (u || uid()), JSON.stringify(d)); } catch (e) {} }

  // ---------------- talia ----------------
  function rnd(n) { const a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n; do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; }
  function deck(k = 1) {
    const d = []; for (let i = 0; i < k; i++) for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) d.push({ s, r });
    for (let i = d.length - 1; i > 0; i--) { const j = rnd(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }

  // ---------------- karty: rozmiar z --cw ----------------
  const CSS = `
.kdd{position:relative;flex:none;width:var(--cw);height:calc(var(--cw)*1.42);perspective:700px}
.kdd>i{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .32s ease;font-style:normal}
.kdd.dn>i{transform:rotateY(180deg)}
.kdf,.kdb{position:absolute;inset:0;border-radius:calc(var(--cw)*.09);backface-visibility:hidden;-webkit-backface-visibility:hidden;box-shadow:0 2px 7px rgba(0,0,0,.4)}
.kdf{background:#fdfbf4;color:#1b1d22}.kdf.kdr{color:#c4202f}
.kdf b{position:absolute;left:7%;top:4%;font:800 calc(var(--cw)*.29)/.95 Georgia,serif;text-align:center;min-width:24%;letter-spacing:-.05em}
.kdf b s{display:block;text-decoration:none;font:400 calc(var(--cw)*.23)/1 system-ui,sans-serif;letter-spacing:0}
.kdf u{position:absolute;right:9%;bottom:5%;text-decoration:none;font:400 calc(var(--cw)*.6)/1 system-ui,sans-serif}
.kdf.fg u{right:7%;bottom:6%;width:58%;height:56%;display:flex;align-items:center;justify-content:center;font:700 calc(var(--cw)*.5)/1 Georgia,serif;border:1.5px solid currentColor;border-radius:calc(var(--cw)*.06);background:color-mix(in srgb,currentColor 9%,transparent)}
.kdb{transform:rotateY(180deg);background:repeating-linear-gradient(45deg,#7d1a26 0 5px,#8e2331 5px 10px);border:calc(var(--cw)*.05) solid #fdfbf4;box-sizing:border-box}
.kdb:after{content:"";position:absolute;inset:22% 8%;background:#fdfbf4;-webkit-mask:var(--boarm) center/contain no-repeat;mask:var(--boarm) center/contain no-repeat;opacity:.92}
@media(prefers-reduced-motion:reduce){.kdd>i{transition:none}}`;
  const css = t => { const st = document.createElement('style'); st.textContent = t; document.head.appendChild(st); };
  css(CSS);
  function cardEl(c, down) {
    const d = document.createElement('div'); d.className = 'kdd' + (down ? ' dn' : '');
    const r = RK[c.r], name = (c.r === 0 ? 'As' : FIG[r] || r) + ' ' + SUN[c.s];
    // zakryta karta nie zdradza wartości w kodzie strony – twarz dostaje dopiero przy odkryciu
    d.innerHTML = `<i><span class="kdf"></span><span class="kdb"></span></i>`; d.setAttribute('role', 'img');
    d.face = () => { const f = d.querySelector('.kdf'); f.className = 'kdf' + (c.s === 1 || c.s === 2 ? ' kdr' : '') + (FIG[r] ? ' fg' : ''); f.innerHTML = `<b>${r}<s>${SU[c.s]}\uFE0E</s></b><u>${FIG[r] ? r : SU[c.s] + '\uFE0E'}</u>`; d.setAttribute('aria-label', name); };
    d.open = () => { d.face(); void d.offsetWidth; d.classList.remove('dn'); };
    if (down) d.setAttribute('aria-label', 'Zakryta karta'); else d.face();
    return d;
  }
  // karta nadlatuje z punktu (fx, fy) – ułamki szerokości i wysokości stołu
  function fly(d, table, fx, fy) {
    if (!d.animate || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const t = table.getBoundingClientRect(), r = d.getBoundingClientRect(); if (!t.width) return;
    d.animate([{ transform: `translate(${t.left + t.width * fx - r.left}px,${t.top + t.height * fy - r.top}px) rotate(24deg)` }, { transform: 'none' }], { duration: 270, easing: 'cubic-bezier(.2,.7,.3,1)' });
  }

  // ---------------- dźwięk: jeden przełącznik dla całego kasyna ----------------
  let ac = null, snd = true; try { snd = localStorage.getItem('w11-bj-snd') !== '0'; } catch (e) {}
  function sfx(k) {
    if (!snd) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime;
      if (k === 'card') { // szelest karty
        const n = Math.floor(ac.sampleRate * .07), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 2600; g.gain.value = .22; s.connect(f).connect(g).connect(ac.destination); s.start(t); return;
      }
      const T = { chip: [[1900, 0, .05], [2500, .04, .06]], turn: [[740, 0, .1], [988, .09, .14]], knock: [[190, 0, .05], [170, .09, .05]], win: [[523, 0, .14], [659, .1, .14], [784, .2, .28]], bj: [[523, 0, .12], [659, .09, .12], [784, .18, .12], [1047, .27, .4]], lose: [[294, 0, .16], [220, .14, .28]], push: [[440, 0, .14]] }[k] || [];
      T.forEach(([f, at, dur]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.1, t + at); g.gain.exponentialRampToValueAtTime(.001, t + at + dur); o.connect(g).connect(ac.destination); o.start(t + at); o.stop(t + at + dur + .02); });
    } catch (e) {}
  }
  function sndBtn(b) {
    const f = () => { b.textContent = snd ? '🔊 Dźwięk' : '🔇 Dźwięk'; }; f();
    b.onclick = () => { snd = !snd; try { localStorage.setItem('w11-bj-snd', snd ? '1' : '0'); } catch (e) {} f(); };
    return f;
  }
  return { START, wait, fmt, uid, load, save, rnd, deck, css, cardEl, fly, sfx, sndBtn };
})();
