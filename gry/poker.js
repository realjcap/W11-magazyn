// ===== POKER – Texas Hold'em bez limitu: z botami albo online ze znajomymi, na żetony bez wartości =====
// Ładowany dopiero po kliknięciu kafelka, po kasyno.js (KS). Korzysta z globalnych: hubOpen, db, ROOT, user, cap, esc, say, dlg, ahPresTick, firebase.
// Online: rozdaje i pilnuje licytacji przeglądarka gospodarza. Baza ROOT-pk/r/<uid gospodarza>: i – ustawienia stołu, p/<uid> – goście i ich wpisowe,
// s – to, co widać na stole, a/<uid> – ruchy gości, c/<uid> – karty na ręce (czyta je tylko właściciel). Zaproszenia i lista online: ROOT-ah, jak w Air Hockeyu.
// Boty widzą tylko swoje karty i stół: przed flopem oceniają układ startowy, potem losują możliwe karty rywali i liczą szansę wygranej.
// Żetony na stole: localStorage w11-pk-<konto>; przy wstaniu od stołu wracają do wspólnego portfela.
window.PK = (() => {
  const { START, wait, fmt, cardEl } = KS;
  const TABLES = [{ bb: 10, n: 'Kanciapa' }, { bb: 50, n: 'Rampa' }, { bb: 200, n: 'Biuro' }]; // wpisowe 50 dużych ciemnych, minimum 10
  // lo – jaki odsetek rąk gra, ag – jak często sam stawia, bl – jak często blefuje
  const BOTS = [{ n: 'Paleciak', i: '🛒', lo: .3, ag: .5, bl: .06 }, { n: 'Karton', i: '📦', lo: .42, ag: .3, bl: .03 }, { n: 'Taśma', i: '🧻', lo: .2, ag: .75, bl: .1 },
    { n: 'Skaner', i: '🔦', lo: .25, ag: .6, bl: .08 }, { n: 'Etykieta', i: '🏷️', lo: .36, ag: .65, bl: .14 }, { n: 'Kłódka', i: '🔒', lo: .15, ag: .5, bl: .03 }, { n: 'Nożyk', i: '🔪', lo: .34, ag: .85, bl: .18 }];
  let el, built = false, uid = '';
  let T = null, P = [], btn = 0, deck = [], board = [], curBet = 0, lastR = 0, street = 0, raises = 0;
  let mode = 'lobby', opp = 4, ask = null, turn = -1, quick = false; // mode: lobby, hand, wait (między rozdaniami)
  const q = s => el.querySelector(s);
  const me = () => P[0];
  let net = null, gen = 0, note = '', RES = null, inviting = false; // net – gra online: host (gospodarz) / guest (gość)
  const THINK = 30000, STOP = {}, isHost = () => !!net && net.host, isGuest = () => !!net && !net.host;
  // przerwa w rozdaniu; gdy w tym czasie ktoś zamknął stół, rozdanie się urywa
  const pz = async ms => { const g = gen; await wait(ms); if (g !== gen) throw STOP; };

  // ---------------- układy ----------------
  // wynik jako liczba: kategoria i kolejne karty, większa wygrywa
  function rank(cs) {
    const cnt = new Uint8Array(15), sc = [0, 0, 0, 0], sm = [0, 0, 0, 0]; let mask = 0;
    for (const c of cs) { const v = c.r || 13; cnt[v + 1]++; sc[c.s]++; sm[c.s] |= 1 << (v + 1); mask |= 1 << (v + 1); }
    const st = m => { if (m & 1 << 14) m |= 2; for (let h = 14; h >= 5; h--) if ((m >> (h - 4) & 31) === 31) return h; return 0; };
    const pack = (cat, a) => { let x = cat; for (let i = 0; i < 5; i++) x = x * 15 + (a[i] || 0); return x; };
    const top = (m, n) => { const a = []; for (let v = 14; v >= 2 && a.length < n; v--) if (m & 1 << v) a.push(v); return a; };
    const f = sc.findIndex(n => n >= 5);
    if (f >= 0) { const s = st(sm[f]); if (s) return pack(8, [s]); }
    let q4 = 0, t3 = [], p2 = [];
    for (let v = 14; v >= 2; v--) { if (cnt[v] === 4) q4 = q4 || v; else if (cnt[v] === 3) t3.push(v); else if (cnt[v] === 2) p2.push(v); }
    if (q4) return pack(7, [q4, ...top(mask & ~(1 << q4), 1)]);
    if (t3.length && (t3.length > 1 || p2.length)) return pack(6, [t3[0], Math.max(t3[1] || 0, p2[0] || 0)]);
    if (f >= 0) return pack(5, top(sm[f], 5));
    const s = st(mask); if (s) return pack(4, [s]);
    if (t3.length) return pack(3, [t3[0], ...top(mask & ~(1 << t3[0]), 2)]);
    if (p2.length > 1) return pack(2, [p2[0], p2[1], ...top(mask & ~(1 << p2[0]) & ~(1 << p2[1]), 1)]);
    if (p2.length) return pack(1, [p2[0], ...top(mask & ~(1 << p2[0]), 3)]);
    return pack(0, top(mask, 5));
  }
  const GPL = ['', '', 'dwójek', 'trójek', 'czwórek', 'piątek', 'szóstek', 'siódemek', 'ósemek', 'dziewiątek', 'dziesiątek', 'waletów', 'dam', 'króli', 'asów'];
  const GSG = ['', '', 'dwójki', 'trójki', 'czwórki', 'piątki', 'szóstki', 'siódemki', 'ósemki', 'dziewiątki', 'dziesiątki', 'waleta', 'damy', 'króla', 'asa'];
  const NOM = ['', '', 'dwójka', 'trójka', 'czwórka', 'piątka', 'szóstka', 'siódemka', 'ósemka', 'dziewiątka', 'dziesiątka', 'walet', 'dama', 'król', 'as'];
  function rname(x) {
    const a = []; for (let i = 0; i < 5; i++) { a.unshift(x % 15); x = Math.floor(x / 15); }
    return [() => 'Wysoka karta: ' + NOM[a[0]], () => 'Para ' + GPL[a[0]], () => 'Dwie pary: ' + GPL[a[0]] + ' i ' + GPL[a[1]], () => 'Trójka ' + GPL[a[0]], () => 'Strit do ' + GSG[a[0]],
      () => 'Kolor do ' + GSG[a[0]], () => 'Full: trójka ' + GPL[a[0]] + ', para ' + GPL[a[1]], () => 'Kareta ' + GPL[a[0]], () => a[0] === 14 ? 'Poker królewski' : 'Poker do ' + GSG[a[0]]][x]();
  }
  function best5(cs) { // które pięć kart tworzy układ (do podświetlenia)
    const w = rank(cs); if (cs.length <= 5) return cs;
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) { const f = cs.filter((_, k) => k !== i && k !== j); if (rank(f) === w) return f; }
    return cs;
  }

  // ---------------- boty ----------------
  function pre(a, b) { // siła dwóch kart startowych (wzór Chena)
    const v = c => c.r ? c.r + 1 : 14, p = v => v === 14 ? 10 : v === 13 ? 8 : v === 12 ? 7 : v === 11 ? 6 : v / 2, x = Math.max(v(a), v(b)), y = Math.min(v(a), v(b));
    if (x === y) return Math.max(5, p(x) * 2) + x / 100;
    const g = x - y - 1; return p(x) + (a.s === b.s ? 2 : 0) - [0, 1, 2, 4][Math.min(3, g)] - (g > 3 ? 1 : 0) + (g < 2 && x < 12 ? 1 : 0) + y / 100;
  }
  let PRE = null;
  function pct(a, b) { // jaki odsetek układów startowych jest lepszy: 0 – para asów, 1 – najgorsze
    if (!PRE) { PRE = []; const d = KS.deck(); for (let i = 0; i < 52; i++) for (let j = i + 1; j < 52; j++) PRE.push(pre(d[i], d[j])); PRE.sort((x, y) => y - x); }
    const s = pre(a, b); let l = 0, h = PRE.length; while (l < h) { const m = l + h >> 1; if (PRE[m] > s + 1e-9) l = m + 1; else h = m; } return l / PRE.length;
  }
  function equity(p, n) {
    const known = new Set([...p.cards, ...board].map(c => c.s * 13 + c.r)), rest = []; for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) if (!known.has(s * 13 + r)) rest.push({ s, r });
    const foes = P.filter(o => o !== p && !o.out && !o.folded).map(o => o.agg); let win = 0;
    for (let i = 0; i < n; i++) {
      let k = 0; const take = () => { const j = k + Math.floor(Math.random() * (rest.length - k)); [rest[k], rest[j]] = [rest[j], rest[k]]; return rest[k++]; };
      const hs = foes.map(g => { let a = take(), b = take(); if (g && Math.random() < .35 + .2 * g) { const c = take(), d = take(); if (pre(c, d) > pre(a, b)) { a = c; b = d; } } return [a, b]; }); // kto podbijał, ten zwykle ma coś lepszego
      const bd = board.slice(); while (bd.length < 5) bd.push(take());
      const m = rank(p.cards.concat(bd)); let tie = 1, ok = true;
      for (const h of hs) { const x = rank(h.concat(bd)); if (x > m) { ok = false; break; } if (x === m) tie++; }
      if (ok) win += 1 / tie;
    }
    return win / n;
  }
  const potNow = () => P.reduce((a, p) => a + p.put, 0);
  function think(p) {
    const B = p.b, R = Math.random, call = Math.min(curBet - p.bet, p.stack), pot = potNow(), alive = P.filter(o => !o.out && !o.folded).length, bb = T.bb;
    const to = x => ({ t: 'raise', to: Math.round(x / T.sb) * T.sb }), fold = { t: call ? 'fold' : 'call' }, stay = { t: 'call' };
    if (!street) {
      const x = pct(p.cards[0], p.cards[1]), seats = P.filter(o => !o.out).length, late = p.i === btn || seats < 4 ? .1 : 0;
      const wide = B.lo * (seats === 2 ? 1.9 : seats === 3 ? 1.4 : 1) + late, eff = p.stack + p.bet;
      if (eff <= 10 * bb && x < wide * .55 && raises < 3) return to(eff);
      if (!raises) {
        if (x < wide * .55 || (x < wide && R() < B.ag * .5) || R() < B.bl * .4) return to(bb * (2.5 + (R() < .4 ? .5 : 0)) + Math.max(0, pot - bb * 1.5));
        return x < wide || (call <= T.sb && x < .7) ? stay : fold;
      }
      const price = call / (pot + call), lim = wide * (raises === 1 ? .75 : raises === 2 ? .28 : .13) * (price < .28 ? 1.5 : 1);
      if (x < (raises === 1 ? .045 : .02) || (raises === 1 && R() < B.bl * .35)) return raises > 2 ? to(eff) : to(curBet * 3);
      return x < lim && (call < eff * .3 || x < .05) ? stay : fold;
    }
    const eq = equity(p, 260) + (R() - .5) * .05, fair = 1 / alive, raise = () => to(curBet + (pot + call) * (.45 + R() * .4));
    if (!call) return eq > Math.min(.8, fair * 1.45) && R() < .35 + B.ag * .6 || R() < B.bl * (alive < 4 ? 1 : .4) ? raise() : stay;
    const need = call / (pot + call) + .03 + (call > p.stack * .5 ? .05 : 0);
    if (eq > Math.max(.62, fair * 1.7) && raises < 3 && R() < .25 + B.ag * .6) return raise();
    if (eq > need) return stay;
    return raises < 2 && R() < B.bl * .35 ? raise() : fold;
  }

  // ---------------- licytacja ----------------
  const act = () => P.filter(p => !p.out && !p.folded);
  const can = p => !p.out && !p.folded && p.stack > 0;
  const nxt = i => { do i = (i + 1) % P.length; while (P[i].out); return i; };
  const minTo = () => curBet ? curBet + lastR : T.bb;
  const mayRaise = p => p.free && p.bet + p.stack > curBet && P.some(o => o !== p && can(o));
  function pay(p, n) { n = Math.min(n, p.stack); p.stack -= n; p.bet += n; p.put += n; if (p === me()) keep(); return n; }
  function apply(p, a) { // zwraca opis ruchu
    p.acted = true;
    if (a.t === 'raise' && mayRaise(p)) {
      const max = p.bet + p.stack, to = Math.min(max, Math.max(Math.round(a.to), minTo()));
      if (to > curBet) {
        const inc = to - curBet, first = !curBet; pay(p, to - p.bet);
        // niepełne podbicie za wszystko nie otwiera licytacji tym, którzy już zagrali
        if (inc >= lastR || first) { lastR = Math.max(inc, T.bb); P.forEach(o => { if (o !== p) { o.acted = false; o.free = true; } }); }
        curBet = to; p.free = false; p.agg++; raises++;
        return p.stack ? (first ? 'Stawia ' : 'Podbija do ') + fmt(to) : 'All-in ' + fmt(to);
      }
    }
    p.free = false;
    const need = curBet - p.bet;
    if (need <= 0) return 'Czeka';
    if (a.t === 'fold') { p.folded = true; return 'Pas'; }
    const n = pay(p, need); return p.stack ? 'Sprawdza ' + fmt(n) : 'All-in ' + fmt(p.bet);
  }
  async function betting(from) {
    let i = from;
    for (;;) {
      if (act().length < 2) return;
      const todo = P.filter(p => can(p) && (!p.acted || p.bet < curBet));
      if (!todo.length || (todo.length === 1 && P.filter(can).length === 1 && todo[0].bet >= curBet)) return;
      while (!todo.includes(P[i])) i = nxt(i);
      const p = P[i]; turn = i; draw();
      let a;
      if (p === me()) { KS.sfx('turn'); a = await new Promise(r => { ask = r; ui(); if (net) timer(p, r); }); ask = null; }
      else if (p.u) { a = await new Promise(r => { net.ask = { u: p.u, q: ++net.q, r }; pub(); timer(p, r); }); net.ask = null; }
      else { await pz(quick ? 130 : 550 + Math.random() * 500); a = think(p); }
      if (net) clearTimeout(net.tm); const t = p.gone ? 'Wyszedł' : apply(p, a); turn = -1; p.say = t; if (!P.some(o => !o.b && !o.out && !o.folded)) quick = true;
      if (el.open) KS.sfx(t === 'Pas' ? 'card' : t === 'Czeka' ? 'knock' : 'chip');
      draw(); ui(); i = nxt(i);
    }
  }
  function timer(p, r) { clearTimeout(net.tm); net.tm = setTimeout(() => r({ t: curBet > p.bet ? 'fold' : 'call' }), THINK); } // online: brak ruchu = pas albo czekanie
  function pots() { // pula główna i boczne: każda warstwa wpłat z listą uprawnionych
    const lv = [...new Set(act().map(p => p.put))].sort((a, b) => a - b), out = []; let prev = 0;
    lv.forEach((l, k) => {
      const top = k === lv.length - 1, sumL = P.reduce((a, p) => a + Math.max(0, Math.min(p.put, top ? Infinity : l) - prev), 0);
      out.push({ n: sumL, w: act().filter(p => p.put >= l) }); prev = l;
    });
    return out;
  }

  // ---------------- rozdanie ----------------
  async function deal1(p) { const c = deck.pop(); p.cards.push(c); c.el = cardEl(c, p !== me()); p.el.querySelector('.pkc').appendChild(c.el); if (el.open) { KS.fly(c.el, q('#pkS'), .5, .4); KS.sfx('card'); } await pz(quick ? 30 : 90); }
  async function flop(n) { for (let k = 0; k < n; k++) { const c = deck.pop(); board.push(c); c.el = cardEl(c, true); q('#pkB').appendChild(c.el); if (el.open) { KS.fly(c.el, q('#pkS'), .5, -.2); KS.sfx('card'); } await pz(140); c.up = true; c.el.open(); pub(); await pz(180); } }
  async function hand() {
    mode = 'hand'; quick = false; RES = null; msg('');
    P.forEach(p => { // bot bez żetonów wstaje, siada następny
      p.out = !p.b && p.stack < T.bb; if (p.b && p.stack < T.bb) { const free = BOTS.filter(b => !P.some(o => o.b === b)); p.b = free[KS.rnd(free.length)]; p.k = 'b' + BOTS.indexOf(p.b); p.stack = botStack(); face(p); }
      Object.assign(p, { cards: [], bet: 0, put: 0, folded: false, acted: false, free: true, agg: 0, say: p.out ? 'Bez żetonów' : '', win: false, hn: '' }); p.el.querySelector('.pkc').innerHTML = '';
    });
    q('#pkB').innerHTML = ''; board = []; deck = KS.deck(); street = 0; raises = 0; btn = nxt(btn);
    const cnt = P.filter(p => !p.out).length, hu = cnt === 2; if (net) net.h++;
    const sb = hu ? btn : nxt(btn), bb = nxt(sb);
    pay(P[sb], T.sb); P[sb].say = 'Mała ciemna'; pay(P[bb], T.bb); P[bb].say = 'Duża ciemna'; curBet = T.bb; lastR = T.bb; draw(); ui();
    for (let k = 0; k < 2; k++) for (let i = sb, n = 0; n < cnt; n++, i = nxt(i)) await deal1(P[i]);
    if (net) P.forEach(p => { if (p.u && p !== me() && !p.out) net.room.child('c/' + p.u).set({ h: net.h, c: p.cards.map(code) }).catch(() => {}); });
    draw();
    await betting(nxt(bb));
    for (street = 1; street < 4 && act().length > 1; street++) {
      back(); P.forEach(p => { p.bet = 0; p.acted = false; p.free = true; if (!p.folded && !p.out) p.say = p.stack ? '' : 'All-in'; }); curBet = 0; lastR = T.bb; raises = 0;
      if (P.filter(can).length < 2) { quick = true; await show(); await pz(500); }
      draw(); await flop(street === 1 ? 3 : 1); draw();
      await betting(nxt(btn));
      if (P.filter(can).length < 2) await pz(el.open ? 550 : 0);
    }
    back(); await finish();
  }
  function back() { // niesprawdzona nadwyżka wraca do stawiającego
    const s = P.slice().sort((a, b) => b.put - a.put), x = s[0].put - s[1].put;
    if (x > 0 && !s[0].folded) { s[0].put -= x; s[0].bet = Math.max(0, s[0].bet - x); s[0].stack += x; if (s[0] === me()) keep(); }
  }
  async function show() { for (const p of act()) for (const c of p.cards) { c.up = true; if (c.el.classList.contains('dn')) c.el.open(); } if (el.open) KS.sfx('card'); await pz(350); draw(); }
  async function finish() {
    const left = act(), before = me().stack, solo = left.length === 1, cnt = P.filter(p => !p.out).length;
    if (!solo) { await show(); left.forEach(p => { p.rk = rank(p.cards.concat(board)); p.hn = rname(p.rk); }); }
    const got = new Map();
    pots().forEach(o => {
      const top = solo ? 0 : Math.max(...o.w.map(p => p.rk)), w = solo ? left : o.w.filter(p => p.rk === top), one = Math.floor(o.n / w.length); let odd = o.n - one * w.length;
      for (let i = nxt(btn), n = 0; n < cnt; n++, i = nxt(i)) if (w.includes(P[i])) { const g = one + (odd-- > 0 ? 1 : 0); P[i].stack += g; got.set(P[i], (got.get(P[i]) || 0) + g); }
    });
    P.forEach(p => { p.bet = 0; if (!p.folded && !p.out) p.say = ''; });
    got.forEach((n, p) => { p.win = true; p.say = '+' + fmt(n); });
    if (!solo) { // karty spoza wygrywających układów ciemnieją
      const use = new Set([...got.keys()].flatMap(p => best5(p.cards.concat(board))));
      [...board, ...left.flatMap(p => p.cards)].forEach(c => { c.lo = !use.has(c); });
    }
    RES = { solo, w: [...got.keys()].sort((a, b) => b.rk - a.rk).map(p => p.k), t: solo ? '' : [...got.keys()].sort((a, b) => b.rk - a.rk)[0].hn };
    keep(); mode = 'wait'; turn = -1; street = 0; draw(true); ui(); result(me().stack - before);
    if (net) auto(7000);
  }
  function result(net_) { // opis wyniku, każdy gracz widzi siebie jako „Ty”
    if (!RES || !RES.w) return; const mine = RES.w.includes(me().k), nm = RES.w.map(k => { const p = P.find(o => o.k === k); return p ? (p === me() ? 'Ty' : pname(p)) : ''; }).filter(Boolean).join(' i ');
    let t = RES.solo ? (mine ? 'Reszta spasowała' : nm + ' zgarnia pulę bez pokazywania kart') : nm + ': ' + RES.t.replace(/^./, c => c.toLowerCase());
    if (mine && net_ > 0) t += '. Zgarniasz ' + fmt(net_);
    msg(t + '.', mine ? 'w' : ''); if (el.open) KS.sfx(mine ? 'win' : me().put && !me().folded ? 'lose' : 'push');
  }

  // ---------------- stół i portfel ----------------
  const botStack = () => T.bb * (40 + KS.rnd(41));
  function keep() { try { if (me().stack > 0) localStorage.setItem('w11-pk-' + uid, String(me().stack)); else localStorage.removeItem('w11-pk-' + uid); } catch (e) {} }
  function cash(n) { try { localStorage.removeItem('w11-pk-' + uid); } catch (e) {} if (n > 0 && Number.isFinite(n)) { const d = KS.load(uid); d.bank += n; KS.save(d, uid); } }
  function refund() { let n = 0; try { n = Number(localStorage.getItem('w11-pk-' + uid)); } catch (e) {} cash(n); } // żetony zostawione na stole po odświeżeniu strony
  const setT = k => { const t = TABLES[k]; T = { bb: t.bb, sb: t.bb / 2, n: t.n, buy: t.bb * 50 }; };
  function newBot() { const free = BOTS.filter(b => !P.some(o => o.b === b)), b = free[KS.rnd(free.length)]; return { b, k: 'b' + BOTS.indexOf(b), stack: botStack() }; }
  function buyIn() { const d = KS.load(uid), buy = Math.min(d.bank, T.buy); if (buy < T.bb * 10) return 0; d.bank -= buy; KS.save(d, uid); return buy; }
  function sit(k) {
    setT(k); const buy = buyIn(); if (!buy) { T = null; return; }
    P = [{ k: 'me', stack: buy }]; for (let i = 1; i <= opp; i++) P.push(newBot());
    note = ''; keep(); seats(); btn = KS.rnd(P.length); run(); status();
  }
  // koniec gry przy stole: żetony wracają do portfela (put – także to, co leży w puli przerwanego rozdania)
  function leave(txt, put) {
    gen++; const m = me(), n = net; let back = 0;
    if (m) back = m.stack + (put && mode === 'hand' ? m.put || 0 : 0);
    if (n) { back = n.host ? back : back + Math.max(0, (n.tb || 0) - (n.tc || 0)); net = null; netOff(n); }
    if (T && (m || n)) cash(back);
    ask = null; turn = -1; RES = null; T = null; P = []; board = []; mode = 'lobby'; inviting = false; note = txt || ''; q('#pkSe').innerHTML = ''; q('#pkB').innerHTML = ''; q('#pkPot').textContent = ''; status(); ui();
  }
  function rebuy() {
    const d = KS.load(uid), n = Math.min(d.bank, T.buy - me().stack); if (mode !== 'wait' || n <= 0 || (isGuest() && net.tb > net.tc)) return;
    d.bank -= n; KS.save(d, uid); KS.sfx('chip');
    if (isGuest()) { net.tb += n; net.room.child('p/' + uid + '/tb').set(net.tb).catch(() => {}); ui(); return; }
    me().stack += n; keep(); draw(true); ui(); if (net) auto(4000);
  }
  function run() {
    if (mode === 'hand' || !T || isGuest()) return;
    if (net) { clearTimeout(net.auto); net.auto = 0; arrange(); if (P.filter(p => p.b || p.stack >= T.bb).length < 2 || !P.some(p => !p.b && p.stack >= T.bb)) { mode = 'wait'; draw(true); ui(); msg('Czekamy na graczy z żetonami.'); return; } }
    else if (me().stack < T.bb) return;
    hand().catch(e => { if (e === STOP) return; console.error(e); mode = 'wait'; ui(); });
  }

  // ---------------- online ----------------
  const now = () => firebase.database.ServerValue.TIMESTAMP, room = h => db.ref(ROOT + '-pk/r/' + h), ah = p => db.ref(ROOT + '-ah/' + p);
  const nick = () => cap(String(user || 'gracz')).slice(0, 30), canNet = () => typeof db !== 'undefined' && !!db && uid !== 'x';
  const code = c => c.s * 13 + c.r, pname = p => p.b ? p.b.n : p.nm || 'Gracz';
  // stan na wspólnej liście online (tej samej co w Air Hockeyu)
  function status() { window.AH_ST = !el.open ? '' : mode === 'lobby' ? 'menu' : net ? (mode === 'room' ? 'lobby' : 'play') : 'bot'; if (typeof ahPresTick === 'function') ahPresTick(); }
  let ON = {}, onRef = null, sent = {}, tick = 0;
  function onList(on) {
    if (onRef) onRef.off(); onRef = null; clearInterval(tick); if (!on || !canNet()) return;
    onRef = ah('on'); onRef.on('value', s => { ON = s.val() || {}; friends(); }, () => {}); tick = setInterval(friends, 5000);
  }
  function friends() {
    const box = q('#pkFr'); if (!box) return; const t = Date.now(), here = net && net.p || {};
    const L = Object.entries(ON).filter(([u, v]) => u !== uid && v && !here[u] && t - (v.at || 0) < 50000).sort((a, b) => String(a[1].n).localeCompare(String(b[1].n), 'pl'));
    box.innerHTML = L.length ? L.map(([u, v]) => { const free = v.st === 'page' || v.st === 'menu', w = t - (sent[u] || 0) < 45000; return `<div><span><b>${esc(String(v.n || 'gracz').slice(0, 30))}</b><small>${v.st === 'page' ? 'na stronie' : v.st === 'menu' ? 'w menu gry' : 'w grze'}</small></span><button type="button" class="s" data-inv="${esc(u)}"${free && !w ? '' : ' disabled'}>${w ? 'Zaproszono' : 'Zaproś'}</button></div>`; }).join('') : '<p>Nikt inny nie ma teraz otwartej strony.</p>';
  }
  function invite(u) {
    sent[u] = Date.now(); friends();
    ah('inv/' + u + '/' + uid).set({ n: nick(), at: now(), g: 'pk' }).catch(() => { delete sent[u]; friends(); say('Nie udało się wysłać zaproszenia. Sprawdź reguły bazy.'); });
  }
  function netOff(n) {
    clearTimeout(n.tm); clearTimeout(n.auto); clearTimeout(n.pubT); n.refs.forEach(r => r.off()); Object.keys(sent).forEach(u => ah('inv/' + u + '/' + uid).remove().catch(() => {})); sent = {};
    const r = n.host ? n.room : n.room.child('p/' + uid); try { r.onDisconnect().cancel(); } catch (e) {} r.remove().catch(() => {});
  }
  function sub(path, cb) { const r = net.room.child(path); net.refs.push(r); r.on('value', s => { if (net && net.refs.includes(r)) cb(s.val()); }, () => {}); }

  // --- gospodarz ---
  async function host() {
    if (!canNet() || net) return; const n = net = { host: true, room: room(uid), refs: [], p: {}, cr: {}, q: 0, h: 0, k: 0, bots: 2 }; note = ''; setT(0); mode = 'room'; ui();
    try { await n.room.set({ i: info() }); n.room.onDisconnect().remove(); }
    catch (e) { if (net === n) { net = null; T = null; mode = 'lobby'; ui(); } return say('Nie udało się otworzyć stołu. Trzeba opublikować nowe reguły bazy (firebase-rules.json).'); }
    if (net !== n) return n.room.remove();
    sub('i', v => { if (!v) leave('Połączenie zostało zerwane, stół zamknięty.', true); });
    sub('p', guests); sub('a', v => { const a = net.ask, x = a && v && v[a.u]; if (x && x.q === a.q && /^(fold|call|raise)$/.test(x.t)) a.r({ t: x.t, to: Number(x.to) || 0 }); });
    status();
  }
  const info = () => ({ n: nick(), bb: T.bb, st: mode === 'room' ? 'lobby' : 'play', at: now() });
  function guests(v) {
    net.p = v || {};
    if (mode === 'hand') P.forEach(p => { // kto wyszedł w trakcie rozdania, pasuje
      if (!p.u || p === me() || net.p[p.u] || p.gone) return; p.gone = true;
      if (!p.folded && !p.out && act().length > 1) { p.folded = true; p.say = 'Wyszedł'; }
      if (net.ask && (net.ask.u === p.u || act().length < 2)) net.ask.r({ t: 'call' }); else if (ask && act().length < 2) { const r = ask; ask = null; r({ t: 'call' }); }
      draw(); ui();
    });
    else if (mode === 'wait') { arrange(); draw(true); ui(); if (!net.auto) auto(2500); }
    else ui();
    friends();
  }
  function arrange() { // między rozdaniami: nowi siadają, nieobecni wstają, boty ustępują miejsca
    const was = P.map(p => p.k).join(), b = P[btn];
    P = P.filter(p => p === me() || p.b || net.p[p.u]);
    Object.entries(net.p).forEach(([u, v]) => {
      const tb = Number(v && v.tb) || 0; let p = P.find(o => o.u === u); if (!(tb > 0)) return;
      if (!p) { if (P.filter(o => !o.b).length > 5) return; p = { u, k: u, nm: String(v.n || 'Gracz').slice(0, 30), stack: 0 }; const at = P.findIndex(o => o.b); at < 0 ? P.push(p) : P.splice(at, 0, p); net.cr[u] = 0; p.say = ''; }
      if (tb > net.cr[u]) { p.stack += tb - net.cr[u]; net.cr[u] = tb; }
    });
    Object.keys(net.cr).forEach(u => { if (!net.p[u]) delete net.cr[u]; });
    const want = Math.min(net.bots, 6 - P.filter(p => !p.b).length); while (P.filter(p => p.b).length > want) P.splice(P.findLastIndex(p => p.b), 1); while (P.filter(p => p.b).length < want) P.push(newBot());
    if (P.map(p => p.k).join() !== was) { P.forEach(p => { p.cards = []; p.put = 0; p.bet = 0; p.win = false; p.hn = ''; }); board = []; RES = null; net.k++; seats(); btn = Math.max(0, P.indexOf(b)); }
  }
  async function begin() {
    if (!isHost() || mode !== 'room' || !Object.keys(net.p).length) return; const buy = buyIn(); if (!buy) return say('Masz za mało żetonów na ten stół.');
    const n = net; mode = 'wait'; P = [{ u: uid, k: uid, nm: nick(), stack: buy }]; seats(); keep(); btn = 0; n.auto = 1; n.room.child('i').set(info()).catch(() => {}); status(); ui(); msg('Goście siadają do stołu…');
    for (let i = 0; i < 20 && net === n && Object.values(n.p).some(v => !(v && v.tb > 0)); i++) await wait(200);
    if (net === n) { arrange(); btn = KS.rnd(P.length); run(); }
  }
  function auto(ms) { clearTimeout(net.auto); net.auto = setTimeout(() => { net.auto = 0; run(); }, ms); }
  function pub() { // stan stołu dla gości, bez zakrytych kart
    if (!isHost() || !P.length || net.pubT) return;
    net.pubT = setTimeout(() => {
      if (!isHost()) return; net.pubT = 0; const up = c => ({ c: code(c), l: !!c.lo });
      net.room.child('s').set({ h: net.h, k: net.k, m: mode, st: street, b: P[btn] ? P[btn].k : '', tu: turn >= 0 ? P[turn].k : '', q: net.q, cb: curBet, lr: lastR, bd: board.filter(c => c.up).map(up), res: RES,
        ps: P.map(p => ({ k: p.k, n: pname(p), i: p.b ? p.b.i : '', s: p.stack, be: p.bet || 0, pt: p.put || 0, f: !!p.folded, o: !!p.out, fr: !!p.free, a: p.say || '', w: !!p.win, hn: p.hn || '', nc: (p.cards || []).length, tc: net.cr[p.u] || 0, cd: (p.cards || []).every(c => c.up) ? (p.cards || []).map(up) : null })) }).catch(() => {});
    }, 40);
  }

  // --- gość ---
  async function join(h) {
    leave('', true); if (!canNet()) return; ah('inv/' + uid + '/' + h).remove().catch(() => {}); const r = room(h);
    try {
      const i = (await r.child('i').once('value')).val(), p = (await r.child('p').once('value')).val() || {};
      if (!i || net) { note = 'Ten stół jest już zamknięty.'; return ui(); }
      if (Object.keys(p).length >= 5) { note = 'Przy tym stole nie ma już miejsca.'; return ui(); }
      if (KS.load(uid).bank < i.bb * 10) { note = 'Na ten stół potrzebujesz co najmniej ' + fmt(i.bb * 10) + ' żetonów.'; return ui(); }
      net = { host: false, room: r, refs: [], p: {}, hn: i.n, tb: 0, tc: 0, h: -1, k: -1, done: -1, c: null }; mode = 'room'; status(); ui();
      await r.child('p/' + uid).set({ n: nick(), tb: 0, at: now() }); r.child('p/' + uid).onDisconnect().remove();
    } catch (e) { net = null; mode = 'lobby'; note = 'Nie udało się dołączyć do stołu.'; return ui(); }
    if (!net) return;
    sub('p', v => { net.p = v || {}; if (!net.p[uid]) return leave('Stół został zamknięty. Żetony wróciły do Ciebie.', true); if (mode === 'room') ui(); });
    sub('i', v => {
      if (!v) return; const t = TABLES.findIndex(x => x.bb === v.bb); setT(Math.max(0, t));
      if (v.st === 'play' && !net.tb) { const b = buyIn(); if (!b) return leave('Masz za mało żetonów na ten stół.'); net.tb = b; try { localStorage.setItem('w11-pk-' + uid, String(b)); } catch (e) {} net.room.child('p/' + uid + '/tb').set(b).catch(() => {}); }
      if (mode === 'room') ui();
    });
    sub('c/' + uid, v => { net.c = v; if (net.s) take(net.s); }); sub('s', v => { if (v) take(v); });
  }
  function take(s) { // stan od gospodarza -> ten sam stół, tylko ja zawsze na dole
    net.s = s; const L = s.ps || [], at = L.findIndex(p => p.k === uid); if (at < 0 || !T) return;
    const V = L.map((_, i) => L[(at + i) % L.length]), fresh = net.h !== s.h, was = mode;
    if (net.k !== s.k || P.length !== V.length || P.some((p, i) => p.k !== V[i].k)) { net.k = s.k; P = V.map(v => ({ k: v.k, cards: [] })); P.forEach((p, i) => { p.nm = V[i].n; p.ic = V[i].i; }); board = []; seats(); }
    else if (fresh) { P.forEach(p => { p.cards = []; p.el.querySelector('.pkc').innerHTML = ''; }); board = []; q('#pkB').innerHTML = ''; }
    net.h = s.h; let snd = ''; const old = me().stack;
    P.forEach((p, i) => {
      const v = V[i]; if (v.a && v.a !== p.say && s.m === 'hand') snd = v.a === 'Pas' ? 'card' : v.a === 'Czeka' ? 'knock' : 'chip';
      Object.assign(p, { stack: v.s, bet: v.be, put: v.pt, folded: v.f, out: v.o, free: v.fr, say: v.a, win: v.w, hn: v.hn });
      const mine = !i && net.c && net.c.h === s.h ? net.c.c : null;
      while (p.cards.length < v.nc && (i || mine)) { const n = p.cards.length, c = mine ? { s: Math.floor(mine[n] / 13), r: mine[n] % 13 } : { s: 0, r: 0 }; c.el = cardEl(c, !mine); p.cards.push(c); p.el.querySelector('.pkc').appendChild(c.el); if (el.open) KS.fly(c.el, q('#pkS'), .5, .4); snd = snd || 'card'; }
      if (v.cd) p.cards.forEach((c, n) => { c.s = Math.floor(v.cd[n].c / 13); c.r = v.cd[n].c % 13; c.lo = v.cd[n].l; if (c.el.classList.contains('dn')) c.el.open(); });
    });
    (s.bd || []).forEach((v, n) => { let c = board[n]; if (!c) { c = { s: Math.floor(v.c / 13), r: v.c % 13 }; c.el = cardEl(c, true); board.push(c); q('#pkB').appendChild(c.el); setTimeout(() => c.el.open(), 60 + 90 * (n % 3)); snd = 'card'; } c.lo = v.l; });
    const n = net; n.tc = V[0].tc; street = s.st; curBet = s.cb; lastR = s.lr; btn = P.findIndex(p => p.k === s.b); turn = P.findIndex(p => p.k === s.tu); mode = s.m === 'hand' ? 'hand' : 'wait'; keep();
    const my = turn === 0 && mode === 'hand' && s.q !== n.done && !!me().cards.length;
    ask = my ? a => { n.done = s.q; ask = null; n.room.child('a/' + uid).set({ q: s.q, t: a.t, to: a.to || 0 }).catch(() => { n.done = -1; take(s); }); ui(); } : null;
    draw(mode === 'wait'); const key = [mode, my ? s.q : '', mode === 'wait' ? me().stack + '/' + n.tc : ''].join('|');
    if (key !== n.key) { n.key = key; ui(); if (my) KS.sfx('turn'); }
    if (snd && el.open && !my) KS.sfx(snd);
    if (was !== mode) status();
    RES = s.res || null; if (mode === 'hand') { if (n.shown !== 0) { n.shown = 0; msg(''); } } else if (RES && n.shown !== s.h) { n.shown = s.h; result(me().stack - old); }
  }

  // ---------------- wygląd ----------------
  const SEAT = { 1: ['pkt'], 2: ['pktl', 'pktr'], 3: ['pkl', 'pkt', 'pkr'], 4: ['pkl', 'pktl', 'pktr', 'pkr'], 5: ['pkl', 'pktl', 'pkt', 'pktr', 'pkr'] };
  const CSS = `
#pk{width:min(1080px,calc(100vw - 16px));max-width:none;padding:12px}
#pk .gh{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}#pk .gh h2{margin:0}
#pk .gbt{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:12px}
#pkT{position:relative;container-type:inline-size;height:min(calc(100dvh - 176px),700px);min-height:480px;border-radius:18px;overflow:hidden;color:#eceff5;font-family:system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:manipulation;display:flex;flex-direction:column;background:radial-gradient(ellipse at 50% 30%,#2b2f3d,#14161f 75%)}
#pkT:focus{outline:0}
#pkT button{font:700 15px/1.15 system-ui,sans-serif;cursor:pointer;margin:0}#pkT button:focus-visible,#pkT input:focus-visible{outline:3px solid #ffe08a;outline-offset:2px}
#pkT button:disabled{opacity:.35;cursor:default}
#pkS{position:relative;flex:1;min-height:0;--cw:clamp(34px,4.6cqw,46px)}
#pkS:before{content:"";position:absolute;inset:11% 7% 15%;border-radius:999px;background:radial-gradient(ellipse at 50% 40%,#22527f,#173a5e 60%,#102a46);box-shadow:0 0 0 9px #3a2415,0 0 0 11px #b98d4b,0 14px 34px rgba(0,0,0,.55),inset 0 0 40px rgba(0,0,0,.45)}
#pkMid{position:absolute;left:50%;top:47%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:8px;--cw:clamp(42px,6.8cqw,70px)}
#pkB{display:flex;gap:6px;height:calc(var(--cw)*1.42);min-width:calc(var(--cw)*5 + 24px);justify-content:center}
#pkPot{font:700 16px/1.3 system-ui,sans-serif;color:#ffe08a;font-variant-numeric:tabular-nums;min-height:21px;text-shadow:0 1px 3px rgba(0,0,0,.6)}
#pk .pks{position:absolute;transform:translateX(-50%);width:132px;display:flex;flex-direction:column;align-items:center;z-index:2}
#pk .pks.pkl{left:9%;top:42%}#pk .pks.pktl{left:23%;top:4%}#pk .pks.pkt{left:50%;top:2%}#pk .pks.pktr{left:77%;top:4%}#pk .pks.pkr{left:91%;top:42%}
#pk .pks.me{left:50%;top:auto;bottom:4px;transform:translateX(-50%);--cw:clamp(52px,7.4cqw,74px);width:210px}
#pk .pkc{display:flex;gap:3px;height:calc(var(--cw)*1.42);margin-bottom:-12px;transition:opacity .25s}
#pk .pks.me .pkc{margin-bottom:-14px;gap:5px}
#pk .pks.fo .pkc{opacity:.18}#pk .pks.fo .pkn{opacity:.55}
#pk .pkn{position:relative;box-sizing:border-box;width:100%;display:grid;grid-template-columns:auto 1fr;column-gap:7px;align-items:center;padding:5px 9px;border-radius:12px;background:#1d212d;border:2px solid #3b4256;box-shadow:0 4px 12px rgba(0,0,0,.45);z-index:1;transition:border-color .2s}
#pk .pkn i{grid-row:1/3;font-style:normal;font-size:21px}#pk .pkn b{font-size:13px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#pk .pkn span{font-size:13px;line-height:1.25;color:#ffe08a;font-variant-numeric:tabular-nums}
#pk .pks.on .pkn{border-color:#ffe08a;box-shadow:0 0 0 3px rgba(255,224,138,.28)}#pk .pks.wi .pkn{border-color:#4ade80;box-shadow:0 0 16px rgba(74,222,128,.45)}
#pk .pkn em{position:absolute;right:-9px;top:-9px;width:21px;height:21px;border-radius:50%;background:#fdfbf4;color:#1b1d22;font:800 12px/21px system-ui,sans-serif;text-align:center;box-shadow:0 2px 5px rgba(0,0,0,.5)}#pk .pkn em[hidden]{display:none}
#pk .pka{min-height:20px;margin-top:4px;padding:1px 9px;border-radius:10px;font:600 12px/18px system-ui,sans-serif;white-space:nowrap;background:rgba(8,10,16,.78);color:#dfe5f2}#pk .pka:empty{visibility:hidden}
#pk .pks.wi .pka{background:#4ade80;color:#06280f;font-weight:800}
#pk .pkh{font:600 11.5px/1.3 system-ui,sans-serif;color:#ffe08a;text-align:center;text-shadow:0 1px 3px #000}#pk .pkh:empty{display:none}
#pk .pks.me .pkh{font-size:13px}
#pkS .kdd.lo{filter:brightness(.5)}
#pkM{min-height:24px;text-align:center;font:700 15px/1.45 system-ui,sans-serif;padding:3px 12px 0}#pkM.w{color:#ffe08a}
#pkA{display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:flex-end;padding:4px 14px 14px;min-height:112px}
#pk .pkrow{display:flex;gap:8px;justify-content:center;align-items:center;width:100%;max-width:620px}
#pkA .a{flex:1;max-width:220px;min-height:48px;padding:8px 10px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff}
#pkA .a.go{background:#ffd45e;border-color:#ffd45e;color:#3a2700}#pkA .a:not(:disabled):hover{filter:brightness(1.12)}
#pkA .s{min-height:36px;padding:6px 11px;border-radius:9px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#dfe5f2;font-size:13px;white-space:nowrap}
#pkA input[type=range]{flex:1;min-width:70px;accent-color:#ffd45e;margin:0;height:30px}
#pkL{position:absolute;inset:0;z-index:5;overflow:auto;display:flex;padding:18px;background:radial-gradient(ellipse at 50% 20%,#1d4670,#101a2b 75%)}#pkL[hidden]{display:none}
#pkL>div{margin:auto;width:100%;max-width:520px;display:flex;flex-direction:column;gap:14px}
#pkL h3{margin:0;font-size:15px;font-weight:700}#pkL p{margin:0;font-size:14px;color:#b9c6da}#pkL p b{color:#ffe08a}
#pk .pkop{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}#pkL .pkop button{min-height:46px;border-radius:11px;border:2px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff}#pkL .pkop button.on{border-color:#ffd45e;background:rgba(255,212,94,.18)}
#pkL .pkop.o3{grid-template-columns:repeat(3,1fr)}
#pk .pkls{display:flex;flex-direction:column;gap:6px;max-height:210px;overflow:auto}#pk .pkls div{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-radius:11px;background:rgba(255,255,255,.07);font-size:14px}#pk .pkls small{color:#b9c6da;margin-left:8px;font-size:12px}
#pkL .s{min-height:34px;padding:6px 13px;border-radius:9px;border:0;background:#ffd45e;color:#3a2700;font-size:13px}
#pkL .pkbt{display:flex;gap:8px}#pkL .pkbt button{flex:1;min-height:48px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff}#pkL .pkbt button.go{background:#ffd45e;border-color:#ffd45e;color:#3a2700}
#pkL .pknt{padding:10px 13px;border-radius:11px;background:rgba(255,212,94,.16);color:#ffe9b0}
#pkAdd{position:absolute;left:14px;bottom:128px;z-index:4;min-height:36px;padding:6px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(10,13,22,.7);color:#fff}#pkT #pkAdd{font-size:13px}#pkAdd[hidden]{display:none}
#pk .tm .pks.on .pkn:after{content:"";position:absolute;left:8px;right:8px;bottom:0;height:3px;border-radius:2px;background:#ffe08a;transform-origin:left;animation:pktm 30s linear forwards}@keyframes pktm{to{transform:scaleX(0)}}
#pkL .tb{display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;padding:13px 15px;border-radius:13px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);color:#fff}#pkL .tb:not(:disabled):hover{border-color:#ffd45e}
#pkL .tb small{display:block;font-weight:500;font-size:12.5px;color:#b9c6da;margin-top:3px}#pkL .tb span:last-child{color:#ffe08a;white-space:nowrap}
@container (max-width:640px){#pkS{--cw:30px}#pkS:before{inset:13% 9% 17%}#pk .pks{width:94px}#pk .pkn{padding:4px 7px;column-gap:4px}#pk .pkn i{font-size:15px}#pk .pkn b,#pk .pkn span{font-size:11.5px}#pk .pks.pkl{left:15%;top:53%}#pk .pks.pktl{left:17%;top:13%}#pk .pks.pkt{top:1%}#pk .pks.pktr{left:83%;top:13%}#pk .pks.pkr{left:85%;top:53%}#pk .pks.me{width:150px;--cw:50px}#pk .pks.me .pkn b,#pk .pks.me .pkn span{font-size:13px}#pkMid{top:43%;--cw:40px;gap:5px}#pkB{gap:4px}#pk .pka{font-size:11px;padding:0 6px;margin-top:3px}#pk .pkh{font-size:10.5px}#pkA{padding:4px 10px 12px}#pkA .s{padding:6px 8px}}
@media(max-height:520px){#pk{padding:8px 12px}#pk .gh{display:none}#pkT{height:calc(100dvh - 86px);min-height:240px}#pk .pks.pktl,#pk .pks.pktr,#pk .pks.pkt{top:1%}#pk .pks.pkl,#pk .pks.pkr{top:44%}#pkS{--cw:26px}#pkMid{--cw:36px;top:45%;flex-direction:row}#pkPot{position:absolute;right:calc(100% + 8px);white-space:nowrap;font-size:14px}#pk .pks.me{--cw:38px;width:150px;bottom:0}#pk .pkn{padding:2px 8px}#pk .pkn i{font-size:15px}#pk .pks{width:112px}#pkA{min-height:0;padding:2px 12px 8px;flex-direction:row}#pk .pkrow{width:auto;flex:1}#pkA .a{min-height:38px;padding:4px 8px;font-size:13px}#pkM{font-size:13px;min-height:19px;padding-top:0}}`;
  function build() {
    if (built) return; built = true; KS.css(CSS);
    el = document.createElement('dialog'); el.id = 'pk';
    el.innerHTML = `<div class="gh"><h2>Poker</h2><button type="button" id="pkSn" class="e"></button></div>
      <div id="pkT" tabindex="-1"><div id="pkS"><div id="pkMid"><div id="pkPot"></div><div id="pkB"></div></div><div id="pkSe"></div></div><button type="button" id="pkAdd" hidden>+ Zaproś</button><div id="pkM" aria-live="polite"></div><div id="pkA"></div><div id="pkL"></div></div>
      <div class="gbt"><button type="button" id="pkHub" class="e">← Kasyno</button><span class="mu">Żetony są tylko do zabawy</span><button type="button" id="pkX">Zamknij</button></div>`;
    document.body.appendChild(el);
    // online w trakcie rozdania: najpierw pytanie, bo wyjście to pas (a u gospodarza koniec stołu)
    const bye = async then => {
      if (net && P.length && mode !== 'room' && !await dlg(net.host ? 'Zamknąć stół? Wszyscy goście wrócą do menu ze swoimi żetonami.' : 'Wstać od stołu? Żetony włożone do puli przepadną.', true, net.host ? 'Zamknij stół' : 'Wstań', 'Graj dalej')) return;
      if (net || mode === 'wait') leave('', net && net.host); if (el.open && then !== 'stay') el.close(); if (then === 'hub') hubOpen();
    };
    q('#pkX').onclick = () => bye(); q('#pkHub').onclick = () => bye('hub'); leaveAsk = () => bye('stay');
    el.addEventListener('cancel', e => { if (net) { e.preventDefault(); bye(); } });
    el.addEventListener('close', () => { if (el.open) return; onList(false); if (net) leave('', net.host); else if (mode === 'wait') leave(); status(); }); // solo: między rozdaniami zamknięcie = wstanie od stołu, w trakcie rozdanie czeka
    q('#pkAdd').onclick = () => { inviting = true; ui(); };
    q('#pkL').onclick = e => {
      const g = k => e.target.closest('[data-' + k + ']'); let b;
      if (b = g('o')) { opp = +b.dataset.o; ui(); } else if ((b = g('t')) && !b.disabled) sit(+b.dataset.t);
      else if (b = g('rf')) { const d = KS.load(uid); if (d.bank < 100) { d.bank = START; KS.save(d, uid); } ui(); }
      else if (g('host')) host();
      else if ((b = g('inv')) && !b.disabled) invite(b.dataset.inv);
      else if (b = g('nb')) { net.bots = +b.dataset.nb; ui(); }
      else if ((b = g('nt')) && !b.disabled) { setT(+b.dataset.nt); net.room.child('i').set(info()).catch(() => {}); ui(); }
      else if ((b = g('st')) && !b.disabled) begin();
      else if (g('bk')) { inviting = false; ui(); }
      else if (g('out')) leave('');
    };
    q('#pkA').onclick = e => { const b = e.target.closest('button[data-a]'); if (b && !b.disabled) click(b.dataset.a); };
    q('#pkA').oninput = e => { if (e.target.id === 'pkR') setTo(+e.target.value); };
    // klawisze: P – pas, C – czekaj / sprawdź, R – podbij, Enter – następne rozdanie
    document.addEventListener('keydown', e => {
      if (!el.open || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase(), a = mode === 'wait' ? { enter: 'next' }[k] : ask ? { p: 'fold', c: 'call', r: 'raise' }[k] : null;
      if (!a || (k === 'enter' && e.target.closest('button'))) return;
      const b = q('#pkA [data-a="' + a + '"]'); if (b && !b.disabled) { e.preventDefault(); click(a); }
    });
  }
  let rTo = 0, leaveAsk = null;
  function setTo(v) {
    const p = me(), max = p.bet + p.stack; rTo = Math.min(max, Math.max(Math.min(max, minTo()), v >= max - T.sb / 2 ? max : Math.round(v / T.sb) * T.sb));
    const r = q('#pkR'), b = q('#pkA [data-a=raise]'); if (r) r.value = rTo; if (b) b.textContent = rTo >= max ? 'All-in ' + fmt(max) : (curBet ? 'Podbij do ' : 'Postaw ') + fmt(rTo);
  }
  function click(a) {
    if (a === 'next') return run();
    if (a === 'leave') return net ? leaveAsk() : leave();
    if (a === 'rebuy') return rebuy();
    if (!ask) return;
    const pot = potNow(), p = me(), call = curBet - p.bet;
    if (a === 'half') return setTo(curBet + (pot + call) / 2);
    if (a === 'pot') return setTo(curBet + pot + call);
    if (a === 'max') return setTo(p.bet + p.stack);
    const r = ask; ask = null; r(a === 'raise' ? { t: 'raise', to: rTo } : { t: a });
  }
  function face(p) { p.el.querySelector('.pkn i').textContent = p === me() ? '🐗' : p.b ? p.b.i : p.ic || '👤'; p.el.querySelector('.pkn b').textContent = p === me() ? 'Ty' : pname(p); }
  function seats() {
    const box = q('#pkSe'); box.innerHTML = ''; q('#pkB').innerHTML = '';
    P.forEach((p, i) => {
      p.el = document.createElement('div'); p.el.className = 'pks ' + (i ? SEAT[P.length - 1][i - 1] : 'me'); p.pos = p.el.className;
      p.el.innerHTML = i ? '<div class="pkc"></div><div class="pkn"><i></i><b></b><span></span><em title="Rozdający" hidden>D</em></div><div class="pka"></div><div class="pkh"></div>' : '<div class="pka" style="margin:0 0 4px"></div><div class="pkh"></div><div class="pkc"></div><div class="pkn"><i></i><b></b><span></span><em title="Rozdający" hidden>D</em></div>';
      box.appendChild(p.el); face(p);
    });
  }
  function draw(end) { // stan stołu
    P.forEach((p, i) => {
      p.el.className = p.pos + (p.folded || p.out ? ' fo' : '') + (i === turn ? ' on' : '') + (p.win ? ' wi' : '');
      p.el.querySelector('.pkn span').textContent = fmt(p.stack); p.el.querySelector('.pkn em').hidden = i !== btn; p.el.querySelector('.pka').textContent = p.say || ''; p.el.querySelector('.pkh').textContent = p.hn || '';
      (p.cards || []).forEach(c => c.el.classList.toggle('lo', !!c.lo));
    });
    board.forEach(c => c.el.classList.toggle('lo', !!c.lo)); q('#pkS').classList.toggle('tm', !!net); pub();
    q('#pkPot').textContent = end || !potNow() ? '' : 'Pula ' + fmt(potNow());
    const m = me(); if (!end && m && !m.hn && m.cards && m.cards.length === 2 && !m.folded) m.el.querySelector('.pkh').textContent = rname(rank(m.cards.concat(board)));
  }
  function msg(t, c) { const m = q('#pkM'); m.textContent = t; m.className = c || ''; }
  function ui() {
    const L = q('#pkL'), A = q('#pkA'); L.hidden = !(mode === 'lobby' || mode === 'room' || inviting); q('#pkAdd').hidden = !isHost() || !L.hidden; pub();
    if (mode === 'room' || inviting) return roomUi(L);
    if (mode === 'lobby') {
      A.innerHTML = ''; msg(''); const d = KS.load(uid);
      L.innerHTML = `<div>${note ? `<p class="pknt">${esc(note)}</p>` : ''}${canNet() ? '<div class="pkbt"><button type="button" class="go" data-host="1">Zagraj online ze znajomymi</button></div>' : ''}<p>Twoje żetony: <b>${fmt(d.bank)}</b></p><h3>Gra z botami: liczba rywali</h3><div class="pkop">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-o="${n}" class="${n === opp ? 'on' : ''}" aria-pressed="${n === opp}">${n}</button>`).join('')}</div>
        <h3>Wybierz stół</h3>${TABLES.map((t, i) => { const buy = Math.min(d.bank, t.bb * 50), ok = d.bank >= t.bb * 10; return `<button type="button" class="tb" data-t="${i}"${ok ? '' : ' disabled'}><span>${t.n}<small>Ciemne ${fmt(t.bb / 2)} / ${fmt(t.bb)}</small></span><span>${ok ? 'Wchodzisz za ' + fmt(buy) : 'Od ' + fmt(t.bb * 10)}</span></button>`; }).join('')}
        ${d.bank < 100 ? `<button type="button" class="tb" data-rf="1"><span>Weź nowe ${fmt(START)} żetonów</span></button>` : ''}<p>Texas Hold’em bez limitu. Żetony ze stołu wracają do Ciebie, gdy wstaniesz.</p></div>`;
      return;
    }
    if (mode === 'wait') {
      const d = KS.load(uid), s = me().stack, ok = s >= T.bb, rb = isGuest() && net.tb > net.tc ? 0 : Math.min(d.bank, T.buy - s);
      A.innerHTML = `<div class="pkrow"><button type="button" class="a" data-a="leave">Wstań od stołu</button>${rb > 0 && s < T.buy * .6 ? `<button type="button" class="a${ok ? '' : ' go'}" data-a="rebuy">Dokup ${fmt(rb)}</button>` : ''}${ok && !isGuest() ? '<button type="button" class="a go" data-a="next">Następne rozdanie</button>' : ''}</div>`;
      return;
    }
    if (!ask) { A.innerHTML = ''; return; }
    const p = me(), call = Math.min(curBet - p.bet, p.stack), max = p.bet + p.stack, lo = Math.min(max, minTo()), mr = mayRaise(p);
    A.innerHTML = (mr && max > lo ? `<div class="pkrow"><button type="button" class="s" data-a="half">½ puli</button><button type="button" class="s" data-a="pot">Pula</button><input type="range" id="pkR" min="${lo}" max="${max}" step="1" aria-label="Wysokość stawki"><button type="button" class="s" data-a="max">Wszystko</button></div>` : '')
      + `<div class="pkrow"><button type="button" class="a" data-a="fold"${call ? '' : ' disabled'}>Pas</button><button type="button" class="a go" data-a="call">${call ? (call === p.stack ? 'Sprawdź za wszystko ' : 'Sprawdź ') + fmt(call) : 'Czekaj'}</button><button type="button" class="a" data-a="raise"${mr ? '' : ' disabled'}>Podbij</button></div>`;
    if (mr) setTo(lo);
  }
  function roomUi(L) { // poczekalnia stołu online i zapraszanie w trakcie gry
    const names = [net.host ? nick() + ' (Ty)' : net.hn, ...Object.entries(net.p).map(([u, v]) => String(v.n || 'Gracz').slice(0, 30) + (u === uid ? ' (Ty)' : ''))], top = L.scrollTop;
    const seat = `<h3>Przy stole</h3><div class="pkls">${names.map((n, i) => `<div><b>${esc(n)}</b>${i ? '' : '<small>gospodarz</small>'}</div>`).join('')}</div>`;
    if (!net.host) { L.innerHTML = `<div>${seat}<p>${net.tb ? 'Siadasz od następnego rozdania.' : 'Czekasz, aż gospodarz zacznie grę.'}</p><div class="pkbt"><button type="button" data-out="1">Wyjdź</button></div></div>`; return; }
    const d = KS.load(uid), fr = '<h3>Zaproś</h3><div class="pkls" id="pkFr"></div>', any = names.length > 1;
    L.innerHTML = inviting ? `<div>${seat}${fr}<p>Nowe osoby siadają od następnego rozdania.</p><div class="pkbt"><button type="button" class="go" data-bk="1">Wróć do stołu</button></div></div>`
      : `<div><h3>Stół</h3><div class="pkop o3">${TABLES.map((t, i) => `<button type="button" data-nt="${i}" class="${t.bb === T.bb ? 'on' : ''}"${d.bank >= t.bb * 10 ? '' : ' disabled'}>${fmt(t.bb / 2)} / ${fmt(t.bb)}</button>`).join('')}</div>
        <h3>Boty przy stole</h3><div class="pkop">${[0, 1, 2, 3, 4].map(n => `<button type="button" data-nb="${n}" class="${n === net.bots ? 'on' : ''}">${n}</button>`).join('')}</div>${seat}${fr}
        <div class="pkbt"><button type="button" data-out="1">Wyjdź</button><button type="button" class="go" data-st="1"${any ? '' : ' disabled'}>${any ? 'Zacznij grę' : 'Czekam na gości'}</button></div></div>`;
    L.scrollTop = top; friends();
  }
  function open(h) { // h – gospodarz, którego zaproszenie przyjęliśmy
    build(); KS.sndBtn(q('#pkSn')); const u = KS.uid();
    if (!T || (u !== uid && mode !== 'hand')) { uid = u; refund(); T = null; mode = 'lobby'; note = ''; }
    el.showModal(); q('#pkT').focus({ preventScroll: true }); onList(true); status(); ui(); if (h) join(h);
  }
  return { open };
})();
