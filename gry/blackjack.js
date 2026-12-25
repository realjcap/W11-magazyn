// ===== BLACKJACK – z krupierem, na żetony bez wartości =====
// Ładowany dopiero po kliknięciu kafelka, po kasyno.js (KS). Korzysta z globalnego hubOpen.
// Zasady: 6 talii, krupier dobiera do 16 i stoi na każdej 17, blackjack płaci 3:2, ubezpieczenie 2:1,
// podwojenie na dwóch kartach (także po rozdzieleniu), do 4 rąk, rozdzielone asy dostają po jednej karcie.
window.BJ = (() => {
  const { START, wait, fmt, cardEl } = KS, MIN = 10, DECKS = 6, MAXH = 4, CHIPS = [10, 50, 100, 500];
  let el, built = false, busy = false, uid = '';
  let D = null;                      // zapis: bank, rekord, statystyki
  let shoe = [], phase = 'bet';      // bet – stawianie, ins – pytanie o ubezpieczenie, play – gra, deal – krupier / animacje
  let bet = 0, hands = [], cur = 0, dealer = [], ins = 0;
  const q = s => el.querySelector(s);

  // ---------------- zapis ----------------
  function load() { D = KS.load(uid); }
  function save() { KS.save(D, uid); }

  // ---------------- karty ----------------
  function shuffle() { shoe = KS.deck(DECKS); }
  const draw = () => { if (!shoe.length) shuffle(); const c = shoe.pop(); return { s: c.s, r: c.r }; };
  const val = c => c.r === 0 ? 11 : Math.min(10, c.r + 1);
  function total(cs) { // suma i czy as liczy się jeszcze za 11
    let t = 0, a = 0; cs.forEach(c => { t += val(c); if (c.r === 0) a++; });
    while (t > 21 && a) { t -= 10; a--; }
    return { t, soft: a > 0 };
  }
  const isBJ = h => h.cards.length === 2 && !h.split && total(h.cards).t === 21;
  const dBJ = () => dealer.length === 2 && total(dealer).t === 21;

  // ---------------- wygląd ----------------
  const CSS = `
#bj{width:min(980px,calc(100vw - 16px));max-width:none;padding:12px}
#bj .gh{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}#bj .gh h2{margin:0}
#bj .gbt{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:12px}
#bjT{position:relative;container-type:inline-size;height:min(calc(100dvh - 176px),640px);min-height:440px;border-radius:18px;overflow:hidden;color:#f3eede;font-family:system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:manipulation;display:flex;flex-direction:column;
 background:radial-gradient(ellipse 90% 75% at 50% 30%,#1c6b4d,#0f4a35 55%,#08291e);box-shadow:inset 0 0 0 6px #3a2415,inset 0 0 0 8px #b98d4b,inset 0 0 60px 10px rgba(0,0,0,.45)}
#bjT button{font:700 15px/1.15 system-ui,sans-serif;cursor:pointer;margin:0}
#bjT button:focus-visible{outline:3px solid #ffe08a;outline-offset:2px}
#bjT:focus{outline:0}
#bjTop{display:flex;justify-content:space-between;align-items:flex-start;padding:18px 20px 0;font-size:12px;color:#b9d3c4;min-height:52px}
#bjTop b{display:block;font-size:22px;line-height:1.15;color:#ffe08a;font-variant-numeric:tabular-nums}
#bjTop div:last-child{text-align:right}
.bjs{--cw:clamp(58px,10cqw,92px);flex:1;min-height:0;display:flex;flex-direction:column;justify-content:space-evenly;align-items:center;padding:0 14px}
.bjs.h2{--cw:clamp(50px,8.5cqw,84px)}.bjs.h3{--cw:clamp(40px,7cqw,72px)}
#bjArc{font:600 clamp(11px,2.1cqw,16px)/1.4 Georgia,serif;letter-spacing:.14em;text-align:center;color:rgba(255,224,138,.62);text-transform:uppercase}
#bjArc small{display:block;font:500 11px/1.4 system-ui,sans-serif;letter-spacing:.02em;text-transform:none;color:rgba(243,238,222,.55)}
.bjrow{display:flex;justify-content:center;gap:clamp(6px,3cqw,34px);width:100%}
.bjh{position:relative;display:flex;flex-direction:column;align-items:center;gap:7px;padding:5px;border-radius:12px;transition:opacity .25s,background .25s}
.bjc{display:flex;height:calc(var(--cw)*1.42);min-width:var(--cw)}
.bjc .kdd+.kdd{margin-left:calc(var(--cw)*-.66)}
.bjh.act{background:rgba(255,224,138,.13);box-shadow:0 0 0 2px #ffe08a}
.bjh.wt{opacity:.62}
.bjv{min-width:34px;padding:3px 10px;border-radius:20px;background:rgba(0,0,0,.42);font:700 14px/1.3 system-ui,sans-serif;text-align:center;font-variant-numeric:tabular-nums;white-space:nowrap}
.bjv:empty{visibility:hidden}.bjv:empty:after{content:"0"}
.bjb{font:600 12.5px/1.3 system-ui,sans-serif;color:#ffe08a;white-space:nowrap}
.bjr{position:absolute;left:50%;top:calc(var(--cw)*.71 + 5px);transform:translate(-50%,-50%);padding:5px 12px;border-radius:9px;font:800 clamp(12px,2.4cqw,16px)/1.2 system-ui,sans-serif;white-space:nowrap;background:#23282b;color:#fff;box-shadow:0 4px 16px rgba(0,0,0,.5);animation:bjin .25s ease-out;z-index:3}
.bjr.w{background:#ffd45e;color:#3a2700}.bjr.l{background:#7b1f2a}
@keyframes bjin{from{opacity:0;transform:translate(-50%,-50%) scale(.7)}}
#bjM{min-height:24px;text-align:center;font:700 17px/1.4 system-ui,sans-serif;padding:0 14px}
#bjM.w{color:#ffe08a}
#bjA{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;padding:8px 14px 20px;min-height:98px;align-content:center}
#bjA .a{min-width:104px;min-height:48px;padding:8px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.22);background:rgba(0,0,0,.34);color:#fff}
#bjA .a small{display:block;font-size:11px;font-weight:500;opacity:.75;margin-top:2px}
#bjA .a.go{background:#ffd45e;border-color:#ffd45e;color:#3a2700}
#bjA .a:not(:disabled):hover{filter:brightness(1.15)}
#bjA button:disabled{opacity:.35;cursor:default}
.bjch{display:flex;gap:7px}
#bjA .chp{width:54px;height:54px;padding:0;border-radius:50%;border:5px dashed rgba(255,255,255,.88);color:#fff;background:var(--c);background-clip:padding-box;box-shadow:0 0 0 2px var(--c),0 4px 9px rgba(0,0,0,.45);font-size:14px;transition:transform .12s}
#bjA .chp:not(:disabled):hover{transform:translateY(-4px)}
.bjbet{display:flex;flex-direction:column;align-items:center;min-width:86px;font-size:12px;color:#b9d3c4}.bjbet b{font-size:24px;line-height:1.1;color:#ffe08a;font-variant-numeric:tabular-nums}
@container (max-width:560px){#bjTop{padding:15px 16px 0}#bjA{gap:7px;padding:6px 12px 18px}#bjA .a{min-width:calc(50% - 8px);flex:1}#bjA .a.sm,#bjA .bjbet~.a.go{min-width:0;flex:1 1 auto;padding:8px 9px;font-size:14px}.bjbet{min-width:58px}.bjch{width:100%;justify-content:center;gap:10px}}
@media(max-height:520px){#bj{padding:8px 12px}#bj .gh{margin-bottom:4px}#bjT{height:calc(100dvh - 128px);min-height:200px}#bjTop{position:absolute;left:0;right:0;pointer-events:none}#bjArc{display:none}.bjs,.bjs.h2,.bjs.h3{--cw:44px;flex-direction:row;justify-content:center;gap:28px;padding:0 90px}.bjrow{width:auto;gap:8px}#bjM{font-size:14px;min-height:20px}#bjA{min-height:62px;padding:4px 12px 14px;flex-wrap:nowrap}#bjA .a{min-width:0;min-height:42px;padding:6px 12px;font-size:14px}#bjA .chp{width:42px;height:42px;font-size:12px}.bjbet{min-width:60px}}
@media(prefers-reduced-motion:reduce){.bjr{animation:none}}`;

  function build() {
    if (built) return; built = true;
    KS.css(CSS);
    el = document.createElement('dialog'); el.id = 'bj';
    el.innerHTML = `<div class="gh"><h2>Blackjack</h2><button type="button" id="bjS" class="e"></button></div>
      <div id="bjT" tabindex="-1"><div id="bjTop"><div>Żetony<b id="bjBank"></b></div><div id="bjStat"></div></div>
        <div class="bjs" id="bjSt"><div class="bjrow" id="bjD"></div><div id="bjArc">Blackjack płaci 3 do 2<small>Krupier dobiera do 16 i stoi na 17</small></div><div class="bjrow" id="bjP"></div></div>
        <div id="bjM" aria-live="polite"></div><div id="bjA"></div></div>
      <div class="gbt"><button type="button" id="bjHub" class="e">← Kasyno</button><span class="mu">Żetony są tylko do zabawy</span><button type="button" id="bjX">Zamknij</button></div>`;
    document.body.appendChild(el);
    q('#bjX').onclick = () => el.close();
    q('#bjHub').onclick = () => { el.close(); hubOpen(); };
    q('#bjA').onclick = e => { const b = e.target.closest('button[data-a]'); if (b && !b.disabled) act(b.dataset.a); };
    // klawisze: Enter/spacja – rozdaj, D – dobierz, S – stój, P – podwój, R – rozdziel
    document.addEventListener('keydown', e => {
      if (!el.open || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase(), a = phase === 'bet' ? { enter: 'deal', ' ': 'deal' }[k] : phase === 'play' ? { d: 'hit', s: 'stand', p: 'dbl', r: 'split' }[k] : null;
      if (!a || (phase === 'bet' && e.target.closest('button'))) return;
      const b = q('#bjA [data-a="' + a + '"]'); if (b && !b.disabled) { e.preventDefault(); act(a); }
    });
  }
  const sfx = k => { if (el.open) KS.sfx(k); };

  // ---------------- stół ----------------
  function handEl() { const d = document.createElement('div'); d.className = 'bjh'; d.innerHTML = '<div class="bjc"></div><div class="bjv"></div><div class="bjb"></div>'; return d; }
  const fly = d => { if (el.open) KS.fly(d, q('#bjT'), .97, -.2); }; // z podajnika w prawym górnym rogu
  async function give(h, down) { // jedna karta dla ręki gracza albo krupiera (h = null)
    const c = draw(), box = h ? h.el : q('#bjD .bjh'); (h ? h.cards : dealer).push(c);
    c.el = cardEl(c, down); box.querySelector('.bjc').appendChild(c.el); fly(c.el); sfx('card');
    await wait(300); labels();
  }
  const vtxt = cs => { const x = total(cs); return x.soft && x.t < 21 ? (x.t - 10) + ' / ' + x.t : String(x.t); };
  function labels() {
    const up = dealer.filter(c => !c.el.classList.contains('dn')), dv = q('#bjD .bjv'); if (dv) dv.textContent = up.length ? 'Krupier: ' + (dealer.length > up.length ? val(up[0]) : total(up).t) : '';
    hands.forEach((h, i) => {
      h.el.querySelector('.bjv').textContent = h.cards.length ? (isBJ(h) ? 'Blackjack' : h.done ? total(h.cards).t : vtxt(h.cards)) : '';
      h.el.querySelector('.bjb').textContent = 'Stawka ' + fmt(h.bet);
      h.el.classList.toggle('act', phase === 'play' && i === cur && hands.length > 1); h.el.classList.toggle('wt', phase === 'play' && i !== cur && hands.length > 1);
    });
    q('#bjSt').className = 'bjs' + (hands.length > 2 ? ' h3' : hands.length > 1 ? ' h2' : '');
  }
  function msg(t, c) { const m = q('#bjM'); m.textContent = t; m.className = c || ''; }
  function top() {
    q('#bjBank').textContent = fmt(D.bank - (phase === 'bet' ? bet : 0));
    q('#bjStat').innerHTML = `Rekord<b>${fmt(D.best)}</b>`;
    q('#bjStat').title = `Rozdań: ${D.g}, wygranych: ${D.w}, blackjacków: ${D.bj}`;
  }
  const canDbl = h => h.cards.length === 2 && D.bank >= h.bet && !h.aces;
  const canSplit = h => h.cards.length === 2 && hands.length < MAXH && val(h.cards[0]) === val(h.cards[1]) && D.bank >= h.bet && !h.aces;
  function ui() {
    top(); labels(); const a = q('#bjA'), dis = x => x ? '' : ' disabled';
    if (phase === 'bet') {
      if (D.bank < MIN) { a.innerHTML = `<button type="button" class="a go" data-a="refill">Weź nowe ${fmt(START)} żetonów</button>`; return; }
      const left = D.bank - bet, C = { 10: '#2f6fb7', 50: '#b3402f', 100: '#23262b', 500: '#6b3fa0' };
      a.innerHTML = `<div class="bjch">${CHIPS.map(c => `<button type="button" class="chp" style="--c:${C[c]}" data-a="c${c}" aria-label="Dołóż ${c}"${dis(left >= c)}>${c}</button>`).join('')}</div>
        <div class="bjbet">Stawka<b>${fmt(bet)}</b></div>
        <button type="button" class="a sm" data-a="clr"${dis(bet)}>Wyczyść</button><button type="button" class="a sm" data-a="all"${dis(left >= MIN)}>Wszystko</button>
        <button type="button" class="a go" data-a="deal"${dis(bet >= MIN)}>Rozdaj</button>`;
    } else if (phase === 'ins') {
      a.innerHTML = `<button type="button" class="a" data-a="insy"${dis(D.bank >= hands[0].bet / 2)}>Ubezpiecz<small>za ${fmt(hands[0].bet / 2)}</small></button><button type="button" class="a go" data-a="insn">Bez ubezpieczenia</button>`;
    } else if (phase === 'play') {
      const h = hands[cur];
      a.innerHTML = `<button type="button" class="a go" data-a="hit">Dobierz</button><button type="button" class="a go" data-a="stand">Stój</button><button type="button" class="a" data-a="dbl"${dis(canDbl(h))}>Podwój<small>+${fmt(h.bet)}</small></button><button type="button" class="a" data-a="split"${dis(canSplit(h))}>Rozdziel<small>+${fmt(h.bet)}</small></button>`;
    } else a.innerHTML = '';
  }

  // ---------------- rozgrywka ----------------
  async function act(a) {
    if (busy) return; busy = true; load();
    try {
      if (phase === 'bet') {
        if (a === 'deal') await deal();
        else if (a === 'refill') { D.bank = START; bet = Math.min(50, START); save(); clean(); msg('Postaw żetony i kliknij „Rozdaj”.'); }
        else if (a === 'clr') bet = 0;
        else if (a === 'all') { bet = Math.floor(D.bank / MIN) * MIN; sfx('chip'); }
        else if (a[0] === 'c') { const c = +a.slice(1); if (bet + c <= D.bank) { bet += c; sfx('chip'); } }
      } else if (phase === 'ins') {
        if (a === 'insy') { ins = hands[0].bet / 2; D.bank -= ins; save(); sfx('chip'); }
        await afterIns();
      } else if (phase === 'play') {
        const h = hands[cur];
        if (a === 'hit') { await give(h); if (total(h.cards).t >= 21) await next(); }
        else if (a === 'stand') await next();
        else if (a === 'dbl' && canDbl(h)) { D.bank -= h.bet; h.bet *= 2; save(); sfx('chip'); top(); await give(h); await next(); }
        else if (a === 'split' && canSplit(h)) await split(h);
      }
    } finally { busy = false; ui(); }
  }
  function clean() { hands = []; dealer = []; ins = 0; q('#bjP').innerHTML = ''; q('#bjD').innerHTML = ''; }
  async function deal() {
    if (bet < MIN || bet > D.bank) return;
    clean(); phase = 'deal'; msg('');
    D.bank -= bet; D.bet = bet; D.g++; save(); // stawka schodzi od razu – odświeżenie strony w trakcie jej nie zwraca
    if (shoe.length < DECKS * 52 / 4) { shuffle(); msg('Krupier tasuje karty…'); await wait(500); }
    const h = { cards: [], bet, el: handEl() }; hands = [h]; cur = 0; q('#bjP').appendChild(h.el); q('#bjD').appendChild(handEl());
    ui(); await give(h); await give(null); await give(h); await give(null, true); msg('');
    if (dealer[0].r === 0) { phase = 'ins'; msg('Krupier ma asa. Ubezpieczasz się?'); return; }
    await afterIns();
  }
  async function afterIns() {
    phase = 'deal'; ui();
    if (dBJ() || isBJ(hands[0])) { await reveal(); return settle(); }
    if (ins) msg('Krupier nie ma blackjacka, ubezpieczenie przepada.'); else msg('');
    phase = 'play';
  }
  async function next() { // następna ręka po rozdzieleniu albo ruch krupiera
    hands[cur].done = true;
    while (++cur < hands.length) {
      const h = hands[cur]; labels();
      if (h.cards.length < 2) await give(h);
      if (h.aces || total(h.cards).t === 21) { h.done = true; continue; }
      return;
    }
    phase = 'deal'; ui(); msg('');
    await reveal();
    if (hands.some(h => total(h.cards).t <= 21)) while (total(dealer).t < 17) { await wait(250); await give(null); }
    settle();
  }
  async function split(h) {
    D.bank -= h.bet; save(); sfx('chip');
    const c = h.cards.pop(), aces = c.r === 0, n = { cards: [c], bet: h.bet, split: true, aces, el: handEl() };
    h.split = true; h.aces = aces; hands.splice(cur + 1, 0, n);
    h.el.after(n.el); n.el.querySelector('.bjc').appendChild(c.el); top(); labels(); await wait(250);
    await give(h);
    if (aces || total(h.cards).t === 21) await next();
  }
  async function reveal() {
    const c = dealer[1]; if (!c || !c.el.classList.contains('dn')) return;
    c.el.open(); sfx('card'); await wait(380); labels();
  }
  function settle() {
    load(); // portfel jest wspólny z pokerem – mógł się zmienić przy zamkniętym stole
    const d = total(dealer).t, db = dBJ(); let back = 0, put = ins;
    if (ins && db) back += ins * 3;
    hands.forEach(h => {
      const t = total(h.cards).t, bj = isBJ(h); let r, k = '';
      put += h.bet; h.done = true;
      if (t > 21) { r = 'Fura'; k = 'l'; }
      else if (bj && !db) { r = 'Blackjack!'; k = 'w'; back += h.bet * 2.5; D.bj++; }
      else if (db && !bj) { r = 'Przegrana'; k = 'l'; }
      else if (d > 21 || t > d) { r = 'Wygrana'; k = 'w'; back += h.bet * 2; }
      else if (t === d) { r = 'Remis'; back += h.bet; }
      else { r = 'Przegrana'; k = 'l'; }
      const b = document.createElement('div'); b.className = 'bjr ' + k; b.textContent = r; h.el.appendChild(b);
    });
    const net = back - put, bjw = hands.length === 1 && isBJ(hands[0]) && !db;
    D.bank += back; if (net > 0) D.w++; save();
    phase = 'bet'; bet = Math.min(D.bet, Math.floor(D.bank / MIN) * MIN);
    const dt = db ? 'Krupier ma blackjacka. ' : d > 21 ? 'Krupier ma furę. ' : '';
    msg(D.bank < MIN ? dt + 'Koniec żetonów.' : dt + (net > 0 ? 'Wygrywasz ' + fmt(net) + '.' : net < 0 ? 'Tracisz ' + fmt(-net) + '.' : 'Wychodzisz na zero.'), net > 0 ? 'w' : '');
    sfx(bjw ? 'bj' : net > 0 ? 'win' : net < 0 ? 'lose' : 'push');
  }

  function open() {
    build(); KS.sndBtn(q('#bjS')); const u = KS.uid();
    // nowe konto albo pierwsze otwarcie: świeży stół; w przeciwnym razie wracamy do przerwanego rozdania
    if (!D || (u !== uid && !busy)) { uid = u; load(); phase = 'bet'; clean(); bet = Math.min(D.bet, Math.floor(D.bank / MIN) * MIN); msg('Postaw żetony i kliknij „Rozdaj”.'); }
    else if (!busy) { load(); if (phase === 'bet') bet = Math.min(bet || D.bet, Math.floor(D.bank / MIN) * MIN); }
    el.showModal(); q('#bjT').focus({ preventScroll: true }); ui();
  }
  return { open };
})();
