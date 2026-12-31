// ===== OPERACJA DZIK – strzelanka 3D z oczu, 5 na 5, z podkładaniem bomby (etap 1: mecze z botami) =====
// Ładowana dopiero po kliknięciu kafelka. Korzysta z globalnych: hubOpen, lbMe, user, cap, esc, say. Silnik: Three.js z CDN.
// Ruch, strzały i boty liczą się na siatce mapy (kratka 1 m, w każdej lista brył w pionie), obraz jest osobno.
window.BMB = (() => {
  const CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/';
  let T = null, R = null, cv = null, scene = null, cam = null, vs = null, vcam = null, built = false, el = null, SKU = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], hyp = Math.hypot;
  const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
  const q = s => el.querySelector(s), D2 = Math.PI / 180;

  // ---------------- mapy: siatka co 1 m, najpierw wszystko jest ścianą, potem wycinamy podłogi i stawiamy rzeczy ----------------
  // [znak, x, z, szer, dł]; roof – zadaszenia [x, z, szer, dł, wysokość]; A i B – miejsca na bombę, atk / def – skąd startują drużyny
  const MAPS = {
    mag: {
      n: 'Magazyn', d: 'Regały, rampy i kanciapa', w: 88, h: 68, H: 7, th: 'mag',
      A: [10, 9, 10, 8], B: [68, 9, 10, 8], atk: [36, 60, 16, 5], def: [38, 6, 16, 4],
      via: { A: [[16, 40], [3, 34], [42, 36], [44, 20]], B: [[71, 47], [51, 40], [61, 28], [76, 30]] },
      roof: [[5, 3, 78, 51, 7]],
      ops: [[',', 8, 54, 72, 12], ['.', 8, 24, 16, 28], ['.', 30, 24, 28, 28], ['.', 64, 24, 16, 28],
        ['d', 14, 52, 4, 2], ['d', 41, 52, 6, 2], ['d', 70, 52, 4, 2],
        ['.', 24, 30, 6, 4], ['d', 24, 30, 1, 4], ['d', 29, 30, 1, 4], ['.', 24, 44, 6, 3], ['d', 24, 44, 1, 3], ['d', 29, 44, 1, 3],
        ['.', 58, 27, 6, 3], ['d', 58, 27, 1, 3], ['d', 63, 27, 1, 3], ['.', 58, 42, 6, 4], ['d', 58, 42, 1, 4], ['d', 63, 42, 1, 4],
        ['.', 6, 6, 22, 16], ['d', 12, 22, 4, 2], ['.', 34, 4, 24, 18], ['d', 38, 22, 4, 2], ['d', 50, 22, 4, 2],
        ['.', 28, 8, 6, 4], ['d', 28, 8, 1, 4], ['d', 33, 8, 1, 4], ['.', 64, 6, 18, 16], ['d', 69, 22, 4, 2], ['.', 58, 12, 6, 4], ['d', 58, 12, 1, 4], ['d', 63, 12, 1, 4],
        [',', 2, 10, 3, 48], [',', 2, 54, 6, 4], ['d', 5, 12, 1, 3],
        // lewa hala
        ['r', 10, 28, 2, 10], ['r', 17, 28, 2, 10], ['k', 20, 41, 2, 2], ['K', 9, 45, 2, 2], ['c', 14, 42, 2, 2], ['C', 21, 25, 2, 2],
        // środkowa hala
        ['r', 34, 27, 2, 10], ['r', 34, 41, 2, 8], ['r', 47, 31, 2, 12], ['r', 54, 27, 2, 9], ['r', 54, 40, 2, 9], ['k', 39, 38, 2, 2], ['C', 43, 30, 2, 2], ['c', 41, 45, 2, 2], ['k', 50, 45, 2, 2], ['c', 50, 29, 2, 2], ['K', 37, 47, 2, 2],
        // prawa hala i kanciapa
        ['#', 73, 24, 1, 10], ['#', 73, 33, 7, 1], ['d', 73, 29, 1, 2], ['w', 75, 33, 3, 1], ['w', 73, 25, 1, 2], ['d', 76, 22, 2, 2], ['o', 77, 26, 3, 1], ['o', 77, 31, 2, 1],
        ['r', 65, 35, 2, 10], ['r', 77, 38, 2, 10], ['c', 71, 45, 2, 2], ['C', 70, 36, 2, 2], ['k', 74, 41, 2, 2], ['l', 67, 29, 3, 1],
        // miejsce A
        ['C', 14, 12, 2, 2], ['c', 16, 12, 2, 2], ['k', 23, 16, 2, 2], ['K', 7, 18, 2, 2], ['k', 9, 18, 2, 2], ['1', 18, 6, 1, 3], ['2', 19, 6, 1, 3], ['3', 20, 6, 1, 3], ['4', 21, 6, 7, 2], ['4', 21, 8, 5, 1], ['l', 18, 18, 3, 1],
        // miejsce B
        ['K', 72, 11, 2, 2], ['c', 74, 11, 2, 2], ['k', 66, 17, 2, 2], ['l', 77, 17, 3, 1], ['1', 73, 6, 1, 3], ['2', 74, 6, 1, 3], ['3', 75, 6, 1, 3], ['4', 76, 6, 6, 3], ['c', 67, 7, 2, 2],
        // hala obrony
        ['k', 36, 14, 2, 2], ['c', 54, 17, 2, 2], ['r', 43, 13, 6, 2], ['l', 38, 19, 3, 1], ['l', 50, 19, 3, 1],
        // plac
        ['t', 10, 57, 3, 8], ['t', 28, 56, 3, 8], ['t', 60, 56, 3, 8], ['b', 70, 62, 6, 3], ['c', 50, 56, 2, 2], ['l', 19, 57, 4, 1], ['l', 66, 56, 4, 1], ['C', 24, 62, 2, 2], ['c', 3, 36, 2, 2], ['k', 2, 22, 2, 2]],
      lamps: [[16, 26], [16, 40], [16, 49], [38, 26], [38, 34], [44, 44], [51, 34], [51, 48], [42, 17], [51, 9], [40, 8], [16, 11], [24, 13], [11, 16], [69, 13], [77, 13], [73, 19], [70, 30], [71, 41], [71, 49], [77, 28], [31, 10], [61, 14], [27, 32], [27, 45], [61, 28], [61, 44]]
    },
    oaz: {
      n: 'Oaza', d: 'Pustynne miasteczko', w: 92, h: 72, H: 6, th: 'oaz',
      A: [38, 10, 11, 8], B: [68, 50, 11, 9], atk: [8, 59, 14, 7], def: [70, 10, 12, 6],
      via: { A: [[10, 36], [42, 34], [20, 17], [10, 24]], B: [[46, 61], [56, 52], [60, 61], [58, 35]] },
      roof: [[44, 40, 4, 18, 3.2], [48, 48, 4, 2, 3.2], [52, 46, 10, 8, 4]], lh: 2.7, lamps: [[46, 44], [46, 49], [46, 54], [55, 49], [59, 51]],
      ops: [[',', 4, 52, 24, 16], [',', 28, 58, 38, 8], [',', 62, 46, 24, 20], [',', 6, 20, 8, 32], [',', 6, 10, 24, 12], ['a', 30, 12, 2, 5], [',', 32, 6, 24, 18],
        [',', 20, 38, 8, 14], [',', 20, 32, 40, 8], [',', 40, 24, 5, 8], ['a', 40, 27, 5, 1], ['a', 60, 33, 2, 5], [',', 62, 22, 10, 20], [',', 62, 8, 24, 14], ['a', 56, 12, 6, 5], ['a', 64, 42, 5, 4],
        ['.', 44, 40, 4, 18], ['.', 48, 48, 4, 2], ['.', 52, 46, 10, 8], ['#', 61, 46, 1, 8], ['d', 61, 50, 1, 2], ['w', 61, 47, 1, 2], ['a', 20, 50, 8, 2],
        // plac startowy i północna uliczka
        ['C', 16, 54, 2, 2], ['c', 18, 54, 2, 2], ['l', 6, 55, 4, 1], ['e', 24, 63, 2, 2], ['c', 6, 38, 2, 2], ['C', 12, 29, 2, 2], ['b', 15, 14, 6, 2], ['c', 25, 19, 2, 2], ['e', 7, 11, 2, 2], ['c', 26, 10, 2, 2],
        // miejsce A
        ['C', 42, 12, 2, 2], ['c', 44, 12, 2, 2], ['c', 42, 14, 2, 2], ['4', 32, 6, 5, 4], ['3', 37, 6, 1, 4], ['2', 38, 6, 1, 4], ['1', 39, 6, 1, 4], ['e', 51, 7, 2, 2], ['l', 48, 20, 3, 1], ['c', 34, 21, 2, 2], ['K', 53, 21, 2, 2],
        // środek
        ['C', 31, 33, 2, 2], ['c', 33, 36, 2, 2], ['l', 39, 38, 4, 1], ['b', 50, 32, 6, 2], ['c', 54, 37, 2, 2], ['c', 21, 42, 2, 2], ['e', 21, 33, 2, 2],
        // obrona
        ['c', 68, 28, 2, 2], ['C', 62, 24, 2, 2], ['l', 65, 38, 3, 1], ['e', 83, 9, 2, 2], ['e', 74, 19, 2, 2],
        // targ
        ['m', 32, 58, 3, 2], ['m', 39, 64, 3, 2], ['m', 51, 58, 3, 2], ['m', 57, 64, 3, 2], ['k', 36, 58, 2, 2], ['c', 47, 64, 2, 2],
        // miejsce B
        ['C', 72, 53, 2, 2], ['c', 74, 53, 2, 2], ['c', 72, 55, 2, 2], ['4', 80, 46, 6, 4], ['3', 79, 46, 1, 4], ['2', 78, 46, 1, 4], ['1', 77, 46, 1, 4], ['b', 65, 47, 2, 5], ['e', 82, 62, 2, 2], ['l', 76, 62, 4, 1], ['k', 67, 63, 2, 2], ['o', 54, 46, 3, 1], ['c', 53, 51, 2, 2]]
    }
  };

  // ---------------- siatka mapy: bryły w kratkach, promienie, kolizje ----------------
  let M = null, W = 0, H = 0, grid = [], sol = [], roofY = null, floorY = null, navOk = null, navPen = null;
  const STEP = .5, RAD = .34, STAND = 1.78, CROUCH = 1.25;
  // bryły w pionie dla każdego znaku; st – można po tym wejść (schodki)
  const TY = {
    '#': h => [[0, h]], '.': () => null, ',': () => null, d: h => [[2.6, h]], a: h => [[3.1, h]], w: h => [[0, 1.05], [2.3, h]],
    c: () => [[0, 1.1]], C: () => [[0, 2.2]], k: () => [[0, 1.3]], K: () => [[0, 2.5]], r: () => [[0, 5]], l: () => [[0, .95]], t: () => [[0, 3.2]], b: () => [[0, 2.6]], o: () => [[0, .8]], m: () => [[0, 1], [2.35, 2.5]], e: () => [[0, .6]],
    1: () => [[0, .25]], 2: () => [[0, .5]], 3: () => [[0, .75]], 4: () => [[0, 1]]
  };
  const ci = (x, z) => z * W + x, inM = (x, z) => x >= 0 && z >= 0 && x < W && z < H;
  function buildGrid(k) {
    M = MAPS[k]; W = M.w; H = M.h; grid = Array(W * H).fill('#');
    M.ops.forEach(([c, x, z, w, h]) => { for (let j = z; j < z + h; j++) for (let i = x; i < x + w; i++) grid[ci(i, j)] = c; });
    sol = grid.map(c => TY[c](M.H)); roofY = new Float32Array(W * H).fill(60); floorY = new Float32Array(W * H); navOk = new Uint8Array(W * H); navPen = new Float32Array(W * H);
    M.roof.forEach(([x, z, w, h, y]) => { for (let j = z; j < z + h; j++) for (let i = x; i < x + w; i++) if (inM(i, j)) roofY[ci(i, j)] = y; });
    for (let i = 0; i < W * H; i++) { const c = grid[i]; floorY[i] = '1234'.includes(c) ? c * .25 : 0; navOk[i] = '.,da1234'.includes(c) ? 1 : 0; }
    for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) { let n = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (!navOk[ci(x + a, z + b)]) n++; navPen[ci(x, z)] = n ? .7 : 0; }
  }
  const inZone = (r, x, z, m = 0) => x >= r[0] - m && z >= r[1] - m && x < r[0] + r[2] + m && z < r[1] + r[3] + m;
  const siteOf = (x, z, m = 0) => inZone(M.A, x, z, m) ? 'A' : inZone(M.B, x, z, m) ? 'B' : '';
  const mid = r => ({ x: r[0] + r[2] / 2, z: r[1] + r[3] / 2 });

  // promień po kratkach: pierwsze trafienie w ścianę, rzecz, podłogę albo dach
  const RH = { t: 0, nx: 0, ny: 0, nz: 0, c: '' };
  function ray(ox, oy, oz, dx, dy, dz, max) {
    let x = Math.floor(ox), z = Math.floor(oz), t0 = 0, nx = 0, nz = 0; const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ix = dx ? Math.abs(1 / dx) : 1e9, iz = dz ? Math.abs(1 / dz) : 1e9;
    let tx = dx ? (dx > 0 ? x + 1 - ox : ox - x) * ix : 1e9, tz = dz ? (dz > 0 ? z + 1 - oz : oz - z) * iz : 1e9;
    for (let n = 0; n < 260; n++) {
      if (!inM(x, z)) break;
      const t1 = Math.min(tx, tz, max), i = ci(x, z), s = sol[i], ya = oy + dy * t0, yb = oy + dy * t1, ry = roofY[i]; let bt = 1e9, kind = 0;
      if (s) for (const [a, b] of s) {
        if (ya > a && ya < b) { if (t0 > 0 && t0 < bt) { bt = t0; kind = 1; } }
        else if (ya <= a && yb > a) { const t = (a - oy) / dy; if (t < bt) { bt = t; kind = 2; } }
        else if (ya >= b && yb < b) { const t = (b - oy) / dy; if (t < bt) { bt = t; kind = 3; } }
      }
      if (yb < 0) { const t = -oy / dy; if (t < bt) { bt = t; kind = 3; } }
      if (ya <= ry && yb > ry) { const t = (ry - oy) / dy; if (t < bt) { bt = t; kind = 2; } }
      if (bt <= max) { RH.t = bt; RH.nx = kind === 1 ? nx : 0; RH.nz = kind === 1 ? nz : 0; RH.ny = kind === 3 ? 1 : kind === 2 ? -1 : 0; RH.c = grid[i]; return RH; }
      if (t1 >= max) break;
      if (tx < tz) { t0 = tx; tx += ix; x += sx; nx = -sx; nz = 0; } else { t0 = tz; tz += iz; z += sz; nx = 0; nz = -sz; }
    }
    return null;
  }
  function los(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, d = hyp(dx, dy, dz); if (d < .01) return true; return !ray(ax, ay, az, dx / d, dy / d, dz / d, d - .02); }
  function clear(x, z, y, h, st) { // czy postać zmieści się w tym miejscu
    for (let j = Math.floor(z - RAD); j <= Math.floor(z + RAD); j++) for (let i = Math.floor(x - RAD); i <= Math.floor(x + RAD); i++) {
      if (!inM(i, j)) return false; const k = ci(i, j), s = sol[k]; if (s) for (const [a, b] of s) if (b > y + st && a < y + h) return false; if (roofY[k] < y + h) return false;
    } return true;
  }
  function ground(x, z, y) { // najwyższe podłoże pod stopami
    let g = 0; for (let j = Math.floor(z - RAD); j <= Math.floor(z + RAD); j++) for (let i = Math.floor(x - RAD); i <= Math.floor(x + RAD); i++) { const s = inM(i, j) && sol[ci(i, j)]; if (s) for (const [, b] of s) if (b <= y + .001 && b > g) g = b; } return g;
  }

  // ---------------- drogi dla botów: A* po kratkach ----------------
  const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  function nearNav(x, z) { x = Math.floor(x); z = Math.floor(z); for (let r = 0; r < 6; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && inM(x + a, z + b) && navOk[ci(x + a, z + b)]) return ci(x + a, z + b); return -1; }
  let aG = null, aF = null, aP = null, aS = null, aN = 0;
  function path(x0, z0, x1, z1) {
    const s = nearNav(x0, z0), e = nearNav(x1, z1); if (s < 0 || e < 0) return null;
    if (!aG || aG.length !== W * H) { aG = new Float32Array(W * H); aP = new Int32Array(W * H); aS = new Int32Array(W * H); aF = new Float32Array(W * H); aN = 0; } aN++;
    const ex = e % W, ez = (e / W) | 0, h = i => hyp(i % W - ex, ((i / W) | 0) - ez), Q = [s]; aG[s] = 0; aS[s] = aN; aP[s] = -1; aF[s] = h(s);
    const up = i => { while (i) { const p = (i - 1) >> 1; if (aF[Q[p]] <= aF[Q[i]]) break; [Q[p], Q[i]] = [Q[i], Q[p]]; i = p; } }, down = i => { for (;;) { let c = 2 * i + 1; if (c >= Q.length) break; if (c + 1 < Q.length && aF[Q[c + 1]] < aF[Q[c]]) c++; if (aF[Q[i]] <= aF[Q[c]]) break;[Q[c], Q[i]] = [Q[i], Q[c]]; i = c; } };
    while (Q.length) {
      const c = Q[0], l = Q.pop(); if (Q.length) { Q[0] = l; down(0); }
      if (c === e) { const P = []; for (let i = e; i >= 0; i = aP[i]) P.push({ x: i % W + .5, z: ((i / W) | 0) + .5 }); return P.reverse(); }
      const x = c % W, z = (c / W) | 0;
      for (const [a, b, w] of NB) {
        const X = x + a, Z = z + b, n = ci(X, Z); if (!inM(X, Z) || !navOk[n] || floorY[n] - floorY[c] > STEP) continue; if (a && b && (!navOk[ci(x + a, z)] || !navOk[ci(x, z + b)])) continue;
        const g = aG[c] + w + navPen[n]; if (aS[n] === aN && g >= aG[n]) continue; aS[n] = aN; aG[n] = g; aP[n] = c; aF[n] = g + h(n); Q.push(n); up(Q.length - 1);
      }
    }
    return null;
  }
  function straight(ax, az, bx, bz) { // czy da się przejść prosto
    const d = hyp(bx - ax, bz - az), n = Math.ceil(d / .35), px = -(bz - az) / (d || 1) * RAD, pz = (bx - ax) / (d || 1) * RAD; let f = floorY[ci(Math.floor(ax), Math.floor(az))];
    for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; for (const s of [0, 1, -1]) { const k = ci(Math.floor(x + px * s), Math.floor(z + pz * s)); if (!navOk[k]) return false; if (!s) { if (Math.abs(floorY[k] - f) > STEP) return false; f = floorY[k]; } } } return true;
  }

  // ---------------- bronie ----------------
  // sl – miejsce (1 długa, 2 pistolet, 3 nóż, 4 granaty, 5 bomba), sp – rozrzut stojąc, mv – dokładany w biegu, rc – odrzut, pen – ile obrażeń przechodzi przez kamizelkę, ro – spadek obrażeń z odległością
  // kc – kopnięcie broni w ręku; sc – luneta; zo – przybliżenie z celownika
  const WP = {
    noz: { n: 'Knife', sl: 3, dmg: 42, rate: .5, spd: 1.05, rw: 1500 },
    p9: { n: 'Glock', sl: 2, dmg: 27, rate: .15, mag: 15, res: 60, rel: 2.1, sp: .007, mv: .025, rc: .9, kc: 1, pen: .5, ro: .8, spd: 1, rw: 300, pr: 200 },
    lasi: { n: 'Five-SeveN', sl: 2, dmg: 31, rate: .15, mag: 20, res: 100, rel: 2.2, sp: .006, mv: .021, rc: 1, kc: 1, pen: .9, ro: .81, spd: 1, rw: 300, pr: 500 },
    ody: { n: 'Desert Eagle', sl: 2, dmg: 54, rate: .23, mag: 7, res: 35, rel: 2.2, sp: .006, mv: .05, rc: 3.2, kc: 2.1, pen: .85, ro: .84, spd: 1, rw: 300, pr: 700 },
    tur: { n: '.357 Magnum', sl: 2, dmg: 82, rate: .48, mag: 6, res: 24, rel: 2.7, sp: .004, mv: .07, rc: 5, kc: 2.6, pen: .93, ro: .88, spd: .97, rw: 300, pr: 600 },
    szer: { n: 'MAC-10', sl: 1, dmg: 29, rate: .075, mag: 30, res: 100, rel: 2.5, sp: .016, mv: .009, rc: .8, kc: .75, pen: .57, ro: .8, spd: .97, rw: 600, pr: 1050, au: 1 },
    pest: { n: 'MP5', sl: 1, dmg: 27, rate: .08, mag: 30, res: 120, rel: 2.4, sp: .012, mv: .013, rc: .65, kc: .7, pen: .6, ro: .84, spd: .98, rw: 600, pr: 1500, au: 1 },
    kuna: { n: 'P90', sl: 1, dmg: 26, rate: .07, mag: 50, res: 100, rel: 3.2, sp: .011, mv: .013, rc: .6, kc: .65, pen: .69, ro: .85, spd: .93, rw: 300, pr: 2350, au: 1 },
    locha: { n: 'M3 Super', sl: 1, dmg: 24, rate: .88, mag: 8, res: 32, rel: 3, sp: .042, mv: .01, rc: 5, kc: 3.4, pen: .5, ro: .62, spd: .9, rw: 900, pr: 1050, pel: 9, pump: 1 },
    taran: { n: 'XM1014', sl: 1, dmg: 19, rate: .28, mag: 7, res: 32, rel: 2.9, sp: .048, mv: .012, rc: 3.4, kc: 2.7, pen: .75, ro: .62, spd: .88, rw: 900, pr: 2000, pel: 7 },
    zbik: { n: 'FAMAS', sl: 1, dmg: 30, rate: .095, mag: 25, res: 90, rel: 2.9, sp: .006, mv: .045, rc: .95, kc: 1, pen: .7, ro: .96, spd: .9, rw: 300, pr: 1950, au: 1 },
    kiel: { n: 'AK-47', sl: 1, dmg: 36, rate: .1, mag: 30, res: 90, rel: 2.5, sp: .0055, mv: .055, rc: 1.2, kc: 1.35, pen: .78, ro: .98, spd: .89, rw: 300, pr: 2700, au: 1, side: 'atk' },
    szab: { n: 'M4A1', sl: 1, dmg: 32, rate: .09, mag: 30, res: 90, rel: 2.8, sp: .0045, mv: .05, rc: .92, kc: 1.05, pen: .72, ro: .97, spd: .92, rw: 300, pr: 2900, au: 1, side: 'def' },
    sok: { n: 'AUG', sl: 1, dmg: 29, rate: .095, mag: 30, res: 90, rel: 3.3, sp: .0042, mv: .05, rc: .85, kc: 1, pen: .9, ro: .98, spd: .88, rw: 300, pr: 3300, au: 1, zo: 1 },
    jast: { n: 'Scout', sl: 1, dmg: 88, rate: 1.2, mag: 10, res: 60, rel: 2.9, sp: .04, mv: .06, rc: 3.4, kc: 2.8, pen: .85, ro: .98, spd: .97, rw: 300, pr: 1700, sc: 1 },
    grzm: { n: 'AWP', sl: 1, dmg: 114, rate: 1.45, mag: 5, res: 30, rel: 3.6, sp: .09, mv: .14, rc: 5, kc: 4.4, pen: .97, ro: .99, spd: .82, rw: 100, pr: 4750, sc: 1 },
    he: { n: 'HE Grenade', sl: 4, pr: 300, spd: 1, thr: 1 }, fl: { n: 'Flashbang', sl: 4, pr: 200, spd: 1, thr: 1 }, sm: { n: 'Smoke Grenade', sl: 4, pr: 300, spd: 1, thr: 1 },
    bomba: { n: 'C4', sl: 5, spd: 1 }
  };
  // sklep: kolumny; kar – karabin swojej drużyny
  const SHOP = [['Sprzęt', ['vest', 'helm', 'kit']], ['Pistolety', ['p9', 'lasi', 'ody', 'tur']], ['Średnie', ['szer', 'pest', 'kuna', 'locha', 'taran']], ['Karabiny', ['zbik', 'kar', 'sok', 'jast', 'grzm']], ['Granaty', ['fl', 'sm', 'he']]];
  const GEAR = { vest: ['Kevlar', 650], helm: ['Kevlar + hełm', 1000], kit: ['Defuse Kit', 400] };
  const NADES = ['he', 'fl', 'sm'];

  // ---------------- dźwięk ----------------
  let ac = null, out = null, nbuf = null; const SET = { sens: 1, vol: .6, map: 'mag', lvl: 2, side: 'los', q: 0 };
  const skey = () => 'w11-bmb-' + ((typeof lbMe === 'function' && lbMe()) || 'x');
  let ST = { g: 0, w: 0, k: 0, d: 0 };
  function loadSet() { try { const o = JSON.parse(localStorage.getItem(skey())) || {}; Object.assign(SET, o.set || {}); ST = Object.assign({ g: 0, w: 0, k: 0, d: 0 }, o.st || {}); } catch (e) {} if (!MAPS[SET.map]) SET.map = 'mag'; }
  function saveSet() { try { localStorage.setItem(skey(), JSON.stringify({ set: SET, st: ST })); } catch (e) {} }
  function acInit() {
    try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); out.g = g; out.connect(g).connect(ac.destination); nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      if (ac.state === 'suspended') ac.resume(); out.g.gain.value = SET.vol;
    } catch (e) { ac = null; }
  }
  // nagrania (CC0, paczka game-sound-effects): jeden plik, wycinki [początek, długość]; reszta dźwięków powstaje w kodzie
  const SPR = {p9:[[0.05,0.8], [0.9,0.8]],lasi:[[1.75,0.7], [2.5,0.7]],ody:[[3.25,1.1], [4.4,1.1]],tur:[[5.55,1.1]],pest:[[6.7,0.6], [7.35,0.6], [8.0,0.6]],szer:[[8.65,0.6], [9.3,0.6], [9.95,0.6]],locha:[[10.6,1.3], [11.95,1.3]],taran:[[13.3,1.1], [14.45,1.1]],kiel:[[15.6,0.9], [16.55,0.9], [17.5,0.9]],zbik:[[18.45,0.8], [19.3,0.8]],szab:[[20.15,0.9], [21.1,0.9]],jast:[[22.05,1.5], [23.6,1.5]],grzm:[[25.15,2.2], [27.4,2.2]],rel1:[[29.65,0.44]],rel2:[[30.14,0.43]],pump:[[30.62,0.49]],knife:[[31.16,0.5], [31.71,0.5]],cas:[[32.26,0.293], [32.603,0.395], [33.048,0.288]],boom:[[33.386,0.777]],st_mag:[[34.213,0.103], [34.366,0.106], [34.522,0.11], [34.682,0.108], [34.839,0.111]],st_oaz:[[35.001,0.2], [35.251,0.2], [35.501,0.2], [35.751,0.2]],i_met:[[36.001,0.3], [36.351,0.249], [36.65,0.233]],i_wood:[[36.933,0.25], [37.233,0.25], [37.533,0.25]],i_con:[[37.833,0.3], [38.183,0.3], [38.533,0.3]],i_bod:[[38.883,0.242], [39.175,0.243], [39.468,0.228]],head:[[39.746,0.4], [40.196,0.349]]};
  let sbuf = null, sbP = null;
  function sndLoad() { if (!ac || sbP) return; sbP = fetch('gry/dzwieki/bronie.mp3?v=2').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { sbuf = b; }).catch(() => { sbP = null; }); }
  // k – rodzaj, (x, z) – miejsce na mapie; bez miejsca dźwięk słychać „u siebie”
  function snd(k, x, z, v = 1) {
    if (!ac || SET.vol <= 0) return; const c = camE(); let g0 = v, pan = 0, far = 0;
    if (x !== undefined && c && !(c.x === x && c.z === z)) { const dx = x - c.x, dz = z - c.z, d = hyp(dx, dz), mx = k === 'step' ? 24 : k === 'cas' ? 9 : k === 'boom' ? 160 : k[0] === 's' ? 110 : 45; if (d > mx) return; g0 *= Math.pow(1 - d / mx, 1.6); far = d / mx; const yw = G.fr ? G.fr.yaw : 0; pan = clamp((dx * Math.cos(yw) - dz * Math.sin(yw)) / (d + 3), -1, 1); }
    const t = ac.currentTime, P = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (P.pan) P.pan.value = pan; P.connect(out);
    const nz = (at, dur, f, type, vol, q0 = .7, f2) => { const s = ac.createBufferSource(), F = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nbuf; s.loop = true; F.type = type; F.Q.value = q0; F.frequency.setValueAtTime(f * (1 - far * .6), t + at); if (f2) F.frequency.exponentialRampToValueAtTime(f2, t + at + dur); g.gain.setValueAtTime(vol * g0, t + at); g.gain.exponentialRampToValueAtTime(.0008, t + at + dur); s.connect(F).connect(g).connect(P); s.start(t + at, Math.random() * .8); s.stop(t + at + dur + .02); };
    const tn = (at, dur, f, f2, vol, type = 'sine') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + at + dur); g.gain.setValueAtTime(vol * g0, t + at); g.gain.exponentialRampToValueAtTime(.0008, t + at + dur); o.connect(g).connect(P); o.start(t + at); o.stop(t + at + dur + .02); };
    const smp = (n, vol, rate = 1, at = 0) => { if (!sbuf || !SPR[n]) return false; const [a, d] = pick(SPR[n]), s = ac.createBufferSource(), F = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = sbuf; s.playbackRate.value = rate * rnd(.96, 1.04); F.type = 'lowpass'; F.frequency.value = 18000 * Math.pow(1 - far, 2.2) + 700; g.gain.value = vol * g0; s.connect(F).connect(g).connect(P); s.start(t + at, a, d); return true; };
    const shot = (len, f, lo, vv) => { const w = k === 's_sok' ? 'szab' : k.slice(2); if (smp(w, .95 * vv, { grzm: .86, ody: .86, tur: .82, kuna: 1.12, zbik: 1.12 }[w] || 1)) { tn(0, .09, lo, 42, .5 * vv); if (x === undefined || g0 > .75) nz(0, .02, 6000, 'highpass', .16 * vv); return; } nz(0, .035, 5200, 'highpass', .5 * vv); nz(0, len, f, 'lowpass', 1.1 * vv, .5, 260); tn(0, .11, lo, 45, .9 * vv); nz(.03, len * 2.2, 900, 'lowpass', .16 * vv, .4, 200); };
    if (k === 's_p9') shot(.13, 2600, 190, .55); else if (k === 's_ody') shot(.24, 2100, 130, .95); else if (k === 's_pest') shot(.11, 2900, 170, .5); else if (k === 's_locha') shot(.32, 1700, 100, 1.05);
    else if (k === 's_lasi') shot(.12, 2800, 200, .55); else if (k === 's_tur') shot(.28, 1900, 115, 1); else if (k === 's_szer') shot(.1, 3000, 175, .5); else if (k === 's_kuna') shot(.1, 3100, 165, .5); else if (k === 's_taran') shot(.28, 1800, 100, .95); else if (k === 's_zbik' || k === 's_sok') shot(.18, 2500, 130, .8); else if (k === 's_jast') shot(.4, 2100, 95, 1.05);
    else if (k === 's_kiel') shot(.2, 2200, 120, .85); else if (k === 's_szab') shot(.17, 3000, 150, .75); else if (k === 's_grzm') { shot(.5, 1900, 85, 1.25); nz(.05, 1.1, 700, 'lowpass', .3, .4, 120); }
    else if (k === 'step') { if (smp(M && M.th === 'oaz' ? 'st_oaz' : 'st_mag', 1)) return; nz(0, .07, 520, 'lowpass', .5, 1); nz(.015, .04, 2100, 'bandpass', .09, 1.2); }
    else if (k === 'dry') nz(0, .03, 3200, 'bandpass', .25, 3); else if (k === 'click') nz(0, .025, 2400, 'bandpass', .3, 4);
    else if (k === 'cas') smp('cas', .32); else if (k === 'tick') tn(0, .025, 1500, 1200, .05, 'triangle'); else if (k === 'pump') smp('pump', .85, .9, .2); else if (k === 'i_met' || k === 'i_wood' || k === 'i_con') smp(k, .55); else if (k === 'kill') { tn(0, .16, 150, 60, .5); tn(.02, .22, 1320, 0, .1, 'triangle'); } else if (k === 'rel1') { if (smp('rel1', .8)) return; nz(0, .04, 1800, 'bandpass', .35, 3); nz(.05, .06, 700, 'bandpass', .3, 2); } else if (k === 'rel2') { if (smp('rel2', .9)) return; nz(0, .05, 1300, 'bandpass', .45, 2); nz(.12, .04, 2600, 'bandpass', .4, 4); }
    else if (k === 'knife') smp('knife', .7) || nz(0, .13, 1500, 'bandpass', .3, 1.2, 4200); else if (k === 'stab') { nz(0, .1, 700, 'lowpass', .8); tn(0, .08, 170, 70, .4); }
    else if (k === 'hit') { smp('i_bod', .6, 1.2); tn(0, .05, 1500, 900, .16, 'triangle'); } else if (k === 'head') { smp('head', .8, 1.5); tn(0, .13, 2300, 1900, .16, 'triangle'); } else if (k === 'hurt') { nz(0, .12, 480, 'lowpass', .7); tn(0, .1, 130, 60, .35); }
    else if (k === 'wall') nz(0, .06, 2600, 'bandpass', .2, 1.5); else if (k === 'bounce') { tn(0, .05, 820, 500, .22, 'triangle'); nz(0, .03, 2500, 'bandpass', .2, 2); }
    else if (k === 'boom') { smp('boom', 1, .7); nz(0, .9, 1500, 'lowpass', 1.6, .4, 70); tn(0, .6, 95, 28, 1.3); nz(.1, 1.6, 420, 'lowpass', .5, .4, 60); } else if (k === 'flash') { nz(0, .25, 4200, 'lowpass', 1, .4, 700); tn(0, .5, 3400, 3300, .06); } else if (k === 'smoke') nz(0, 1.1, 3000, 'bandpass', .35, .6, 900);
    else if (k === 'beep') { tn(0, .09, 1950, 0, .28, 'square'); } else if (k === 'plant') { [0, .13, .26, .39].forEach((a, i) => tn(a, .07, 1300 + i * 160, 0, .16, 'square')); } else if (k === 'defuse') { nz(0, .05, 2600, 'bandpass', .35, 4); nz(.16, .05, 1900, 'bandpass', .3, 4); }
    else if (k === 'buy') { nz(0, .05, 2100, 'bandpass', .35, 3); tn(.06, .09, 1250, 0, .1, 'triangle'); } else if (k === 'no') tn(0, .13, 190, 150, .2, 'square');
    else if (k === 'win') [392, 523, 659, 784].forEach((f, i) => tn(i * .11, .3, f, 0, .16, 'triangle')); else if (k === 'lose') [392, 330, 262].forEach((f, i) => tn(i * .15, .35, f, 0, .16, 'triangle')); else if (k === 'start') { tn(0, .1, 620, 0, .16, 'square'); tn(.14, .2, 880, 0, .16, 'square'); }
  }

  // ---------------- materiały: tekstury ze zdjęć (Poly Haven, ambientCG – CC0) z folderu gry/bomba ----------------
  // k_d – kolor, k_n – wypukłości, k_a – cienie / szorstkość / metal; m – ile metrów ma jedna kopia
  const TX = {}, MT = {}, DIR = 'gry/bomba/', AV = 1; let TL = null;
  function ctex(k, w, h, f, lin) { if (TX[k]) return TX[k]; const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (!lin) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return TX[k] = t; }
  const noise = (g, w, h, n, a, dark = 1) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < dark * .6 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; const s = 1 + Math.random() * 3; g.fillRect(Math.random() * w, Math.random() * h, s, s); } };
  const MD = {
    mag_wall: { m: 3.2, n: 1.1 }, mag_low: { m: 3.4, t: 'conc', n: .8, r: .8 }, mag_in: { m: 4.2, n: .9, r: .72 }, mag_out: { m: 3, n: 1.2 },
    oaz_wall: { m: 6.2, n: 1.3 }, oaz_low: { m: 2.6, n: 1.5 }, oaz_in: { m: 3, n: 1 }, oaz_out: { m: 3.4, n: 1.4 }, oaz_wall2: { m: 4, n: 1.4 },
    planks: { m: 1.5, n: 1.3 }, metal: { m: 2.4, n: 1.2, r: .8 }, roof: { m: 2.6, n: 1 }, pmetal: { m: 2.2, n: 1, r: 1.25, e: .35 }, conc: { m: 2.6, n: 1 }, carton: { m: 1, n: 1 }, cloth: { m: 1.4, c: 1 }
  };
  const loadTex = (f, srgb) => TX[f] ? Promise.resolve(TX[f]) : TL.loadAsync(DIR + f + '.webp?v=' + AV).then(t => { t.wrapS = t.wrapT = T.RepeatWrapping; if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); return TX[f] = t; });
  const matsOf = th => ['planks', 'metal', 'roof', 'pmetal', 'conc', 'carton'].concat(th === 'mag' ? ['mag_wall', 'mag_in', 'mag_out'] : ['oaz_wall', 'oaz_low', 'oaz_in', 'oaz_out', 'oaz_wall2', 'bark']);
  function loadTextures(th) { TL = TL || new T.TextureLoader(); return Promise.all(matsOf(th).flatMap(k => [loadTex(k + '_d', true), loadTex(k + '_n'), loadTex(k + '_a')])); }
  // światło otoczenia i lampy są policzone wcześniej śledzeniem promieni (plik .bin: jasność w każdym rogu ścianki); słońce i cienie liczą się na żywo
  const BK = { value: 1 }, SPK = { value: 1 };
  function bakeShader(sh) {
    sh.uniforms.uBk = BK; sh.uniforms.uSp = SPK; sh.uniforms.uNz = { value: ctex('macro', 256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const X = Math.random() * w, Y = Math.random() * h, r = 8 + Math.random() * 46, c = Math.random() < .5 ? 0 : 255; for (const a of [0, -w, w]) for (const b of [0, -h, h]) { const x = X + a, y = Y + b, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${c},${c},.13)`); q.addColorStop(1, `rgba(${c},${c},${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } } }, true) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 bake; varying vec3 vBk; varying vec3 vWq;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBk = bake.rgb * bake.rgb * 4.; vWq = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBk; varying vec3 vWq; uniform float uBk; uniform float uSp; uniform sampler2D uNz;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat mcr = texture2D(uNz, vWq.xz * .045 + vWq.y * vec2(.06, .03)).r * texture2D(uNz, vWq.zx * .16 - vWq.y * vec2(.11, .17)).r; diffuseColor.rgb *= clamp(.42 + mcr * 2.35, .55, 1.4);') // plamy i zabrudzenia, żeby tekstura się nie powtarzała
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nirradiance = vBk * uBk; iblIrradiance = vec3(0.); radiance *= min(1.6, dot(vBk, vec3(.3, .55, .15)) * uSp);');
  }
  function mat(k) {
    if (MT[k]) return MT[k]; const d = MD[k], f = d.t || k, m = d.c ? new T.MeshStandardMaterial({ map: ctex(k, 256, 256, (g, w, h) => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#d9cdb4' : '#8f2f28'; g.fillRect(i * w / 6, 0, w / 6, h); } g.globalAlpha = .1; for (let i = 0; i < h; i += 2) { g.fillStyle = i % 4 ? '#000' : '#fff'; g.fillRect(0, i, w, 1); } for (let i = 0; i < w; i += 2) { g.fillStyle = i % 4 ? '#000' : '#fff'; g.fillRect(i, 0, 1, h); } g.globalAlpha = 1; noise(g, w, h, 1400, .1); }), roughness: .95, side: T.DoubleSide })
      : new T.MeshStandardMaterial({ map: TX[f + '_d'], normalMap: TX[f + '_n'], aoMap: TX[f + '_a'], roughnessMap: TX[f + '_a'], metalnessMap: TX[f + '_a'], roughness: d.r || 1, metalness: d.e === undefined ? 1 : d.e });
    if (m.normalMap) m.normalScale.set(d.n, d.n); if (m.aoMap) m.aoMap.channel = 0; m.vertexColors = true; m.shadowSide = T.DoubleSide; m.onBeforeCompile = bakeShader; m.customProgramCacheKey = () => 'bake1'; return MT[k] = m;
  }

  // ---------------- budowanie mapy: wszystko sklejone po jednym obiekcie na materiał ----------------
  let GB = {}; const lin = v => Math.pow(v, 2.2), mix = (a, b, t) => a + (b - a) * t;
  // czworokąt podzielony na kawałki ok. c metrów, żeby światło miało gdzie się układać
  function quad(mt, p, n, uv, col, c = 1) {
    const b = GB[mt] || (GB[mt] = { p: [], n: [], u: [], c: [], i: [] }), L = (a, z) => hyp(p[a][0] - p[z][0], p[a][1] - p[z][1], p[a][2] - p[z][2]), nx = Math.max(1, Math.round(L(0, 1) / c)), ny = Math.max(1, Math.round(L(1, 2) / c)), cc = [lin(col[0]), lin(col[1]), lin(col[2])], B2 = (A, s, t, k) => mix(mix(A[0][k], A[1][k], s), mix(A[3][k], A[2][k], s), t), o = b.p.length / 3;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const s = i / nx, t = j / ny; b.p.push(B2(p, s, t, 0), B2(p, s, t, 1), B2(p, s, t, 2)); b.n.push(...n); b.u.push(B2(uv, s, t, 0), B2(uv, s, t, 1)); b.c.push(...cc); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = o + j * (nx + 1) + i; b.i.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); }
  }
  // prostopadłościan; tint – kolor, no – pominięte ścianki, v – odmiana kartonu, rv – deski w pionie
  function bx(mt, x0, y0, z0, x1, y1, z1, o = {}) {
    const t = o.tint || [1, 1, 1], m = MD[mt].m, no = o.no || '', q = o.c, ca = o.v !== undefined, sx = o.ox || 0, U = (a, b) => ca ? [[.004, .004], [.496, .004], [.496, .496], [.004, .496]].map(([x, y]) => [x + (o.v % 2) * .5, y + ((o.v >> 1) % 2) * .5]) : null;
    const f = (a, b, c, d) => ca ? U() : (o.rv ? [[b, a], [b, c], [d, c], [d, a]] : [[a, b], [c, b], [c, d], [a, d]]).map(([x, y]) => [x / m + sx, y / m + sx]);
    if (!no.includes('s')) quad(mt, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], f(x0, y0, x1, y1), t, q);
    if (!no.includes('n')) quad(mt, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], f(-x1, y0, -x0, y1), t, q);
    if (!no.includes('e')) quad(mt, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], f(-z1, y0, -z0, y1), t, q);
    if (!no.includes('w')) quad(mt, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], f(z0, y0, z1, y1), t, q);
    if (!no.includes('t')) quad(mt, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], f(x0, -z1, x1, -z0), t, q);
    if (y0 > .01 && !no.includes('b')) quad(mt, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], f(x0, z0, x1, z1), t, q);
  }
  // skośna deska na boku skrzyni
  function diag(mt, ax, ay, az, bx2, by, bz, nx, nz, w, d, t) {
    const dx = bx2 - ax, dy = by - ay, dz = bz - az, L = hyp(dx, dy, dz), h = hyp(dx, dz), ux = dx / L, uy = dy / L, uz = dz / L, vx = -uy * (dx / h), vy = h / L, vz = -uy * (dz / h), H2 = w / 2, P = (s, v, k) => [ax + ux * s + vx * v + nx * k, ay + uy * s + vy * v, az + uz * s + vz * v + nz * k], m = MD[mt].m, flip = (dx * nz - dz * nx) < 0, Q = (a, n, l) => { const uv = [[0, 0], [L / m, 0], [L / m, l / m], [0, l / m]]; flip ? quad(mt, [a[1], a[0], a[3], a[2]], n, [uv[1], uv[0], uv[3], uv[2]], t) : quad(mt, a, n, uv, t); };
    Q([P(0, -H2, d), P(L, -H2, d), P(L, H2, d), P(0, H2, d)], [nx, 0, nz], w); Q([P(0, H2, d), P(L, H2, d), P(L, H2, 0), P(0, H2, 0)], [vx, vy, vz], d); Q([P(0, -H2, 0), P(L, -H2, 0), P(L, -H2, d), P(0, -H2, d)], [-vx, -vy, -vz], d);
  }
  function crate(x0, y0, z0, x1, y1, z1, sd) { // skrzynia: deski w środku, rama i skos na wierzchu
    const i = .035, w = .12, t = .9 + sd(1) * .2, A = [t, t, t], F = [t * .8, t * .76, t * .7], ox = sd(2), P = 'planks'; bx(P, x0 + i, y0 + i, z0 + i, x1 - i, y1 - i, z1 - i, { tint: A, ox, no: 'b' });
    for (const y of [y0, y1 - w]) { for (const z of [z0, z1 - w]) bx(P, x0, y, z, x1, y + w, z + w, { tint: F, ox: ox + y }); for (const x of [x0, x1 - w]) bx(P, x, y, z0 + w, x + w, y + w, z1 - w, { tint: F, ox: ox + x, no: 'ns' }); }
    for (const x of [x0, x1 - w]) for (const z of [z0, z1 - w]) bx(P, x, y0 + w, z, x + w, y1 - w, z + w, { tint: F, rv: 1, ox: ox + z, no: 'tb' });
    const s = sd(3) < .5, a = w * .8; for (const [z, n] of [[z1 - i, 1], [z0 + i, -1]]) diag(P, s ? x0 + a : x1 - a, y0 + a, z, s ? x1 - a : x0 + a, y1 - a, z, 0, n, w, .028, F); for (const [x, n] of [[x1 - i, 1], [x0 + i, -1]]) diag(P, x, y0 + a, s ? z0 + a : z1 - a, x, y1 - a, s ? z1 - a : z0 + a, n, 0, w, .028, F);
  }
  function pallet(x, z, w, h) { const t = [.95, .88, .78]; for (let a = 0; a < 3; a++) { const X = x + a * (w - .1) / 2; bx('planks', X, 0, z, X + .1, .1, z + h, { tint: [.7, .64, .56] }); } const n = Math.round(h / .24); for (let i = 0; i < n; i++) { const Z = z + i * (h - .16) / (n - 1); bx('planks', x, .1, Z, x + w, .13, Z + .16, { tint: t, ox: i * .31, no: 'b' }); } }
  const solid = (x, z) => !inM(x, z) || grid[ci(x, z)] === '#';
  function buildWorld() {
    GB = {}; const th = M.th, mg = th === 'mag', wl = th + '_wall', lw = th + '_low', G0 = new T.Group(), BLUE = [.3, .42, .54], ST = mg ? 'conc' : 'oaz_low';
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = grid[ci(x, z)]; if (c === '#') continue; const m = th + (roofY[ci(x, z)] < 50 ? '_in' : '_out'), u = MD[m].m;
      if (!'1234'.includes(c)) quad(m, [[x, 0, z + 1], [x + 1, 0, z + 1], [x + 1, 0, z], [x, 0, z]], [0, 1, 0], [[x / u, -(z + 1) / u], [(x + 1) / u, -(z + 1) / u], [(x + 1) / u, -z / u], [x / u, -z / u]], [1, 1, 1], .5);
      for (const [dx, dz, no] of [[0, -1, 's'], [0, 1, 'n'], [-1, 0, 'e'], [1, 0, 'w']]) if (solid(x + dx, z + dz)) { const X = x + dx, Z = z + dz, all = 'nsewtb'.replace(no, ''); if (mg) { bx(lw, X, 0, Z, X + 1, 1.2, Z + 1, { no: all, tint: BLUE, c: .6 }); bx(lw, X, 1.2, Z, X + 1, 1.28, Z + 1, { no: all, tint: [.86, .68, .2] }); bx(wl, X, 1.28, Z, X + 1, M.H, Z + 1, { no: all }); } else { bx(lw, X, 0, Z, X + 1, 1.05, Z + 1, { no: all, c: .55 }); bx(wl, X, 1.05, Z, X + 1, M.H, Z + 1, { no: all }); } }
    }
    const TINT = [[.62, .2, .15], [.17, .36, .55], [.24, .42, .28], [.72, .5, .17]]; let nb = 0;
    M.ops.forEach(([c, x, z, w, h]) => {
      const X = x + w, Z = z + h, sd = n => { const s = Math.sin((x * 12.9 + z * 78.2 + n * 37.7)) * 43758.5; return s - Math.floor(s); };
      if (c === 'c') crate(x + .02, 0, z + .02, X - .02, 1.1, Z - .02, sd); else if (c === 'C') { crate(x + .02, 0, z + .02, X - .02, 1.1, Z - .02, sd); crate(x + .05, 1.1, z + .05, X - .05, 2.2, Z - .05, n => sd(n + 9)); }
      else if (c === 'k' || c === 'K') { const n = c === 'k' ? 2 : 4, hh = c === 'k' ? 1.3 : 2.5, L = (hh - .14) / n; pallet(x, z, w, h); for (let l = 0; l < n; l++) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) box(x + a, .135 + l * L, z + b, L, sd, l * 4 + a * 2 + b); }
      else if (c === 'l') { const a = .15 * (w === 1), b = .15 * (h === 1), t = mg ? [.95, .95, .93] : [.95, .78, .56]; bx('conc', x + a, 0, z + b, X - a, .95, Z - b, { tint: t, c: .5 }); bx('conc', x + a * .3, 0, z + b * .3, X - a * .3, .16, Z - b * .3, { tint: t }); if (mg) bx('conc', x + a - .012, .7, z + b - .012, X - a + .012, .82, Z - b + .012, { tint: [.9, .66, .12], no: 'tb' }); }
      else if (c === 't') { const wh = [.88, .89, .9]; bx('metal', x + .05, .75, z + .05, X - .05, 3.2, Z - .05, { tint: wh }); for (const a of [x + .03, X - .13]) for (const b of [z + .03, Z - .13]) bx('pmetal', a, .7, b, a + .1, 3.22, b + .1, { tint: [.5, .53, .56] }); bx('pmetal', x + .3, .4, z + .3, X - .3, .75, Z - .1, { tint: [.2, .21, .23] }); for (const a of [z + .5, Z - 2.6, Z - 1.4]) for (const b of [x + .08, X - .45]) tyre(G0, b + .185, a + .45); bx('pmetal', x + .25, .95, z - .01, X - .25, 3, z + .05, { tint: [.74, .76, .78] }); bx('pmetal', x + w / 2 - .02, .95, z - .03, x + w / 2 + .02, 3, z + .05, { tint: [.25, .27, .3] }); for (const a of [.7, 2.2]) bx('pmetal', x + a, 1.1, z - .05, x + a + .05, 2.9, z, { tint: [.6, .62, .64] }); }
      else if (c === 'b') { const t = TINT[nb++ % 4], d = t.map(v => v * .72); bx('metal', x + .04, .05, z + .04, X - .04, 2.55, Z - .04, { tint: t }); for (const a of [0, 2.46]) { for (const b of [z - .01, Z - .13]) bx('pmetal', x - .01, a, b, X + .01, a + .14, b + .14, { tint: d }); for (const b of [x - .01, X - .13]) bx('pmetal', b, a, z, b + .14, a + .14, Z, { tint: d }); } for (const a of [x - .01, X - .13]) for (const b of [z - .01, Z - .13]) bx('pmetal', a, .1, b, a + .14, 2.5, b + .14, { tint: d }); }
      else if (c === 'o') { bx('planks', x, .74, z + .08, X, .8, Z - .08, { tint: [1.5, 1.35, 1.2] }); for (const a of [x + .05, X - .11]) bx('pmetal', a, 0, z + .15, a + .06, .74, Z - .15, { tint: [.3, .32, .35] }); bx('pmetal', x + w / 2 - .3, .92, z + h / 2 - .03, x + w / 2 + .3, 1.27, z + h / 2 + .01, { tint: [.1, .1, .11] }); bx('pmetal', x + w / 2 - .04, .8, z + h / 2 - .03, x + w / 2 + .04, .94, z + h / 2 + .01, { tint: [.12, .12, .13] }); bx('pmetal', x + .3, 0, z + .2, x + .8, .7, Z - .2, { tint: [.5, .53, .56] }); bx('conc', X - .7, .8, z + .3, X - .4, .83, z + .72, { tint: [1.2, 1.2, 1.2] }); }
      else if (c === 'm') { bx('planks', x, 0, z, X, .86, Z, { tint: [.9, .85, .8], rv: 1 }); bx('planks', x - .06, .86, z - .06, X + .06, .94, Z + .06, { tint: [1.1, 1, .9] }); quad('cloth', [[x - .3, 2.2, Z + .35], [X + .3, 2.2, Z + .35], [X + .3, 2.75, z + h / 2], [x - .3, 2.75, z + h / 2]], [0, .93, .37], [[0, 0], [(w + .6) / 1.4, 0], [(w + .6) / 1.4, 1], [0, 1]], [1, 1, 1], .6); quad('cloth', [[X + .3, 2.2, z - .35], [x - .3, 2.2, z - .35], [x - .3, 2.75, z + h / 2], [X + .3, 2.75, z + h / 2]], [0, .93, -.37], [[0, 0], [(w + .6) / 1.4, 0], [(w + .6) / 1.4, 1], [0, 1]], [1, 1, 1], .6); for (const a of [x + .02, X - .1]) for (const b of [z + .02, Z - .1]) bx('planks', a, .94, b, a + .08, 2.42, b + .08, { tint: [.75, .68, .6], rv: 1 }); for (let i = 0; i < w * 2; i++) stall(G0, x + i * .5 + .25, .94, z + h / 2, sd(i)); }
      else if (c === 'e') { const t = mg ? [.9, .9, .9] : [1.05, 1, .95]; for (const [a, b, d, e] of [[x, z, X, z + .18], [x, Z - .18, X, Z], [x, z + .18, x + .18, Z - .18], [X - .18, z + .18, X, Z - .18]]) bx(ST, a, 0, b, d, .6, e, { tint: t, c: .5 }); bx(mg ? 'conc' : 'oaz_out', x + .18, 0, z + .18, X - .18, .52, Z - .18, { tint: [.5, .42, .34], no: 'nsewb' }); if (!mg) palm(G0, x + w / 2, z + h / 2, sd(3)); }
      else if (c === 'r') rack(x, z, w, h, sd);
      else if (c >= '1' && c <= '4') { bx(ST, x, 0, z, X, c * .25 - .05, Z, { tint: mg ? [.82, .82, .82] : [1.1, 1.05, 1], no: 'tb', c: .6 }); bx('conc', x - .02, c * .25 - .05, z - .02, X + .02, c * .25, Z + .02, { tint: mg ? [.9, .9, .88] : [.98, .82, .6], c: .7 }); if (mg) { if (solid(x - 1, z) === false && w > 1) bx('conc', x - .025, c * .25 - .05, z, x + .06, c * .25 + .002, Z, { tint: [.9, .68, .12] }); } }
      else if (c === 'd' || c === 'a') { const y = c === 'd' ? 2.6 : 3.1; bx(wl, x, y, z, X, M.H, Z); // obramowanie przejścia
        const f = mg ? [.86, .62, .12]  : [1.1, .92, .76], fm = mg ? 'pmetal' : 'planks', g = mg ? .05 : .08; for (const [e0, e1, a] of solid(x - 1, z) ? [[z - g, z + .1, 0], [Z - .1, Z + g, 0]] : solid(x, z - 1) ? [[x - g, x + .1, 1], [X - .1, X + g, 1]] : []) { const P = (u0, u1, y0, y1, r) => a ? bx(fm, e0, y0, u0, e1, y1, u1, { tint: f, rv: r }) : bx(fm, u0, y0, e0, u1, y1, e1, { tint: f, rv: r }), s0 = a ? z : x, s1 = a ? Z : X; P(s0, s0 + .14, 0, y, 1); P(s1 - .14, s1, 0, y, 1); P(s0, s1, y - .16, y); } }
      else if (c === 'w') { bx(lw, x, 0, z, X, 1.05, Z, { tint: mg ? BLUE : [1, 1, 1], c: .6 }); bx(wl, x, 2.3, z, X, M.H, Z); bx('conc', x - .08, 1.05, z - .08, X + .08, 1.11, Z + .08, { tint: [.95, .93, .9] }); const l = w > h; for (let i = 0; i <= (l ? w : h); i++) { const a = Math.min(i, (l ? w : h) - .06); l ? bx('pmetal', x + a, 1.11, z + h / 2 - .04, x + a + .06, 2.3, z + h / 2 + .04, { tint: [.8, .8, .78] }) : bx('pmetal', x + w / 2 - .04, 1.11, z + a, x + w / 2 + .04, 2.3, z + a + .06, { tint: [.8, .8, .78] }); } }
    });
    // dachy: spód widoczny od środka, wierzch rzuca cień; w hali dźwigary i rury
    M.roof.forEach(([x, z, w, h, y]) => { bx(mg ? 'roof' : 'planks', x, y, z, x + w, y + .25, z + h, { tint: mg ? [.95, .97, 1] : [1.1, 1, .9] }); if (mg) { for (let a = x + 4; a < x + w; a += 8) { bx('pmetal', a, y - .42, z, a + .22, y - .36, z + h, { tint: [.42, .45, .5] }); bx('pmetal', a + .08, y - .36, z, a + .14, y - .06, z + h, { tint: [.42, .45, .5] }); bx('pmetal', a, y - .06, z, a + .22, y, z + h, { tint: [.42, .45, .5] }); } for (const Z of [13, 37, 47]) bx('pmetal', x, y - .8, Z, x + w, y - .62, Z + .18, { tint: [.72, .2, .16] }); } else for (let a = .6; a < h; a += 1.5) bx('planks', x, y - .2, z + a, x + w, y, z + a + .16, { tint: [.95, .85, .75] }); });
    if (!mg) skyline(); decor(G0); G.geo = [];
    let o = 0; for (const k of Object.keys(GB).sort()) { const b = GB[k], n = b.p.length / 3, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); g.setAttribute('bake', new T.BufferAttribute(bakeOf(o, n), 4, true)); if (G.keepGeo) G.geo.push({ k, n, p: b.p, nr: b.n, i: b.i }); o += n; const m = new T.Mesh(g, mat(k)); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; G0.add(m); }
    G.nv = o; GB = {}; return G0;
  }
  // jasność z pliku; bez pliku (albo gdy mapa się zmieniła) – równe światło
  const LB = { d: null, pr: null };
  async function loadBake(k) { LB.d = LB.pr = null; try { const r = await fetch(DIR + k + '.bin?v=' + AV); if (r.ok) LB.raw = new Uint8Array(await r.arrayBuffer()); else LB.raw = null; } catch (e) { LB.raw = null; } }
  const bakeOf = (o, n) => { const a = new Uint8Array(n * 4), r = LB.raw, ok = r && r.length > (o + n) * 3; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) a[i * 4 + k] = ok ? r[(o + i) * 3 + k] : 110; return a; };
  // światło w danym miejscu (dla postaci i broni): średnia z kratki, wygładzona między kratkami
  function probe(x, z) { const r = LB.raw; if (!r) return [.7, .7, .7, 1]; const b = r.length - W * H * 4; const X = clamp(x - .5, 0, W - 1.01), Z = clamp(z - .5, 0, H - 1.01), i = Math.floor(X), j = Math.floor(Z), u = X - i, v = Z - j, O = [0, 0, 0, 0]; let s = 0; for (const [a, c, w] of [[0, 0, (1 - u) * (1 - v)], [1, 0, u * (1 - v)], [0, 1, (1 - u) * v], [1, 1, u * v]]) { const q = b + ci(i + a, j + c) * 4; if (r[q + 3] === 255) continue; s += w; for (let k = 0; k < 3; k++) O[k] += w * (r[q + k] / 255) ** 2 * 4; O[3] += w * r[q + 3] / 200; } if (!s) return [.4, .4, .4, 0]; return O.map(q => q / s); }
  function box(x, y, z, L, sd, i) { const j = (sd(i + 30) - .5) * .05, k = (sd(i + 60) - .5) * .05, v = .84 + sd(i) * .26; bx('carton', x + .025 + j * .5, y, z + .025 + k * .5, x + .975 + j * .5, y + L - .012, z + .975 + k * .5, { v: Math.floor(sd(i + 90) * 4), tint: [v, v, v] }); }
  function rack(x, z, w, h, sd) { // regał paletowy: słupy ze stężeniami, belki, na półkach palety z kartonami
    const o = [.85, .36, .08], b = [.14, .26, .48], lx = w > h, L = lx ? w : h, P = (m, a0, y0, c0, a1, y1, c1, q) => lx ? bx(m, x + a0, y0, z + c0, x + a1, y1, z + c1, q) : bx(m, x + c0, y0, z + a0, x + c1, y1, z + a1, q);
    for (let i = 0; i <= L; i += 2) { const a = Math.min(i, L - .1); for (const s of [.04, 1.86]) P('pmetal', a, 0, s, a + .1, 5, s + .1, { tint: b }); for (let y = .5; y < 5; y += .9) P('pmetal', a + .03, y, .14, a + .07, y + .05, 1.86, { tint: b }); P('pmetal', a - .02, 0, -.02, a + .12, .35, .02, { tint: [.85, .62, .1] }); P('pmetal', a - .02, 0, 1.98, a + .12, .35, 2.02, { tint: [.85, .62, .1] }); }
    for (let l = 0; l < 3; l++) { const y = [.12, 1.75, 3.4][l], hh = [1.4, 1.4, 1.6][l]; if (l) for (const s of [.03, 1.87]) P('pmetal', 0, y - .15, s, L, y - .02, s + .1, { tint: o }); P('planks', .04, y - .03, .14, L - .04, y, 1.86, { tint: [.9, .84, .76] });
      for (let i = 0; i < L; i++) for (let s = 0; s < 2; s++) { const f = sd(l * 50 + i * 2 + s + 400), n = f < .1 && l ? 0 : f < .25 ? 1 : 2, k = hh / 2; for (let q = 0; q < n; q++) { const v = .8 + sd(l * 90 + i * 7 + s * 3 + q) * .28, j = (sd(i * 3 + q + s + l * 11) - .5) * .06, a = i + .05 + j * .4, c = s + .06 + j * .4 * (s ? -1 : 1) + (s ? 0 : .03); P('carton', a, y + q * k, c, a + .9, y + (q + 1) * k - .02, c + .85, { v: Math.floor(sd(i * 13 + q * 5 + l * 7 + s) * 4), tint: [v, v, v] }); } } }
  }
  const lit = (x, z, o) => { const p = probe(x, z), l = (p[0] + p[1] + p[2]) / 3, m = new T.MeshStandardMaterial(o); m.envMapIntensity = l * 1.1; return m; };
  function tyre(g, x, z) { const t = MT.tyre || (MT.tyre = new T.MeshStandardMaterial({ color: 0x17181a, roughness: .92 })), r = MT.rim || (MT.rim = new T.MeshStandardMaterial({ color: 0x9aa0a6, roughness: .45, metalness: .8 })), a = new T.Mesh(new T.CylinderGeometry(.44, .44, .3, 22), t), b = new T.Mesh(new T.CylinderGeometry(.25, .22, .32, 14), r); for (const m of [a, b]) { m.rotation.z = Math.PI / 2; m.position.set(x, .44, z); m.castShadow = true; g.add(m); } }
  function stall(g, x, y, z, s) { // owoce i worki na straganie
    const C = [[0xb8451a, .055], [0x8f1f18, .05], [0x5d7a24, .06], [0xc99a2c, .058]][Math.floor(s * 4)], n = 34, m = new T.InstancedMesh(new T.SphereGeometry(C[1], 10, 8), lit(x, z, { color: C[0], roughness: .5 }), n), o = new T.Object3D(); for (let i = 0; i < n; i++) { const l = i < 20 ? 0 : i < 30 ? 1 : 2, a = rnd(-.19, .19) * (1 - l * .25), b = rnd(-.55, .55) * (1 - l * .2); o.position.set(x + a, y + .06 + l * .075, z + b); o.rotation.set(rnd(0, 6), rnd(0, 6), 0); o.scale.setScalar(rnd(.88, 1.12)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.castShadow = m.receiveShadow = true; g.add(m); }
  function palm(g, x, z, s) {
    const tr = new T.MeshStandardMaterial({ map: TX.bark_d, normalMap: TX.bark_n, roughness: .95, color: 0xd8c4a4 }), lt = ctex('leaf', 128, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#6d7a34'; c.lineWidth = 5; c.beginPath(); c.moveTo(w / 2, h); c.lineTo(w / 2, 6); c.stroke(); for (let i = 0; i < 62; i++) { const t = i / 62, y = h - 20 - t * (h - 30), L = w * .5 * Math.sin(Math.PI * (.12 + t * .85)) ** .7; for (const k of [-1, 1]) { const g2 = 78 + Math.random() * 50; c.fillStyle = `rgb(${g2 * .72 | 0},${g2 | 0},${g2 * .34 | 0})`; c.beginPath(); c.moveTo(w / 2, y + 4); c.quadraticCurveTo(w / 2 + k * L * .6, y - 12, w / 2 + k * L, y - 34 - Math.random() * 12); c.quadraticCurveTo(w / 2 + k * L * .55, y - 2, w / 2, y - 4); c.fill(); } } }), lf = new T.MeshStandardMaterial({ map: lt, alphaTest: .4, side: T.DoubleSide, roughness: .7 }), P = new T.Group(), n = 9; let y = .45, dx = 0;
    for (let i = 0; i < n; i++) { const m = new T.Mesh(new T.CylinderGeometry(.135 - i * .006, .115 - i * .006, .56, 10), tr); m.position.set(dx, y + .27, 0); m.rotation.z = -.03 * i; P.add(m); y += .5; dx += .016 * i; }
    for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283 * 2.4 + s * 6, L = 2.2 + (i % 3) * .35, geo = new T.PlaneGeometry(.95, L, 2, 7); geo.translate(0, L / 2, 0); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const t = p.getY(k) / L; p.setZ(k, -t * t * (1.1 + (i % 4) * .3) + Math.abs(p.getX(k)) * -.35); } geo.computeVertexNormals(); const m = new T.Mesh(geo, lf); m.position.set(dx, y, 0); m.rotation.order = 'YXZ'; m.rotation.set(.45 + (i % 5) * .22, a, 0); P.add(m); }
    P.position.set(x, 0, z); P.rotation.y = s * 6; P.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); g.add(P);
  }
  function skyline() { // wyższe domy za murami, z attyką i belkami
    const used = new Uint8Array(W * H); let n = 0; for (let k = 0; k < 900 && n < 34; k++) { const w = 4 + (k * 7) % 6, h = 4 + (k * 5) % 6, x = 1 + (k * 37) % (W - w - 2), z = 1 + (k * 53) % (H - h - 2); let ok = true; for (let j = z; j < z + h && ok; j++) for (let i = x; i < x + w; i++) if (grid[ci(i, j)] !== '#' || roofY[ci(i, j)] < 50 || used[ci(i, j)]) { ok = false; break; } if (!ok) continue; n++; for (let j = z; j < z + h; j++) for (let i = x; i < x + w; i++) used[ci(i, j)] = 1; const y = 7.5 + (k * 13) % 5, v = .82 + (k % 5) * .07, mt = k % 2 ? 'oaz_wall' : 'oaz_wall2', t = [v, v * .97, v * .93]; bx(mt, x, 5.9, z, x + w, y, z + h, { tint: t, no: 'b', c: 1.6 }); for (const [a, b, c, d] of [[x - .1, z - .1, x + w + .1, z + .25], [x - .1, z + h - .25, x + w + .1, z + h + .1], [x - .1, z + .25, x + .25, z + h - .25], [x + w - .25, z + .25, x + w + .1, z + h - .25]]) bx('oaz_wall2', a, y, b, c, y + .55, d, { tint: t }); for (let a = .7; a < w; a += 1.1) { bx('planks', x + a, y - .5, z - .35, x + a + .13, y - .36, z, { tint: [.6, .52, .44] }); bx('planks', x + a, y - .5, z + h, x + a + .13, y - .36, z + h + .35, { tint: [.6, .52, .44] }); } }
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (grid[ci(x, z)] === '#' && !used[ci(x, z)]) { bx('oaz_wall2', x, 5.9, z, x + 1, 6, z + 1, { no: 'nsewb', c: 2 }); for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (!solid(x + dx, z + dz)) { const a = dx ? (dx > 0 ? x + .7 : x - .08) : x, b = dz ? (dz > 0 ? z + .7 : z - .08) : z; bx('oaz_wall2', a, 5.95, b, dx ? a + .38 : x + 1, 6.3, dz ? b + .38 : z + 1, { tint: [.95, .92, .88], c: 2 }); } }
  }
  function decal(g, x, y, z, w, h, ry, rx, tex, o = {}) { const m = new T.Mesh(new T.PlaneGeometry(w, h), lit(x + Math.sin(ry) * .6, z + Math.cos(ry) * .6, Object.assign({ map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false, roughness: .8 }, o))); m.rotation.order = 'YXZ'; m.rotation.set(rx, ry, 0); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; }
  const txt = (s, c, bg) => ctex('t' + s + c + bg, 256, 256, (g, w, h) => { if (bg) { g.strokeStyle = c; g.lineWidth = 16; g.strokeRect(14, 14, w - 28, h - 28); } g.fillStyle = c; g.font = '900 190px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, w / 2, h / 2 + 10); g.globalCompositeOperation = 'destination-out'; noise(g, w, h, 3200, .95); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .5})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 60, 1 + Math.random() * 3); } });
  function weld(g) {
    g.updateMatrixWorld(true); const by = new Map(); g.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.material.transparent || o.geometry.attributes.bake || o.geometry.attributes.color) return; const k = o.material.uuid + o.castShadow + o.receiveShadow; if (!by.has(k)) by.set(k, []); by.get(k).push(o); });
    by.forEach(L => { if (L.length < 2) return; let n = 0; const G2 = L.map(o => { const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(o.matrixWorld); n += q.attributes.position.count; return q; }), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let i = 0; G2.forEach(q => { P.set(q.attributes.position.array, i * 3); N.set(q.attributes.normal.array, i * 3); if (q.attributes.uv) U.set(q.attributes.uv.array, i * 2); i += q.attributes.position.count; q.dispose(); });
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(P, 3)); q.setAttribute('normal', new T.BufferAttribute(N, 3)); q.setAttribute('uv', new T.BufferAttribute(U, 2)); const m = new T.Mesh(q, L[0].material); m.castShadow = L[0].castShadow; m.receiveShadow = L[0].receiveShadow; m.matrixAutoUpdate = false; L.forEach(o => o.parent.remove(o)); g.add(m); });
  }
  function decor(g) {
    const mg = M.th === 'mag'; for (const s of ['A', 'B']) { const r = M[s], c = mid(r), t = ctex('line' + mg, 256, 32, (q, w, h) => { q.fillStyle = mg ? '#e0a818' : '#b0301c'; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'destination-out'; noise(q, w, h, 900, 1); }), lm = lit(c.x, c.z, { map: t, transparent: true, opacity: .85, polygonOffset: true, polygonOffsetFactor: -1, depthWrite: false, roughness: .7 });
      for (const [x, z, w, h] of [[r[0], r[1], r[2], .14], [r[0], r[1] + r[3] - .14, r[2], .14], [r[0], r[1], .14, r[3]], [r[0] + r[2] - .14, r[1], .14, r[3]]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), lm); m.rotation.x = -Math.PI / 2; m.position.set(x + w / 2, .012, z + h / 2); m.receiveShadow = true; g.add(m); }
      let bz = c.z; for (const dz of [2.4, -2.4, 0, 3, -3]) if (navOk[ci(Math.floor(c.x), Math.floor(c.z + dz))] && navOk[ci(Math.floor(c.x - 1), Math.floor(c.z + dz + .9))] && navOk[ci(Math.floor(c.x + 1), Math.floor(c.z + dz - .9))]) { bz = c.z + dz; break; } decal(g, c.x, .015, bz, 2.6, 2.6, 0, -Math.PI / 2, txt(s, mg ? '#e0a818' : '#b0301c', 1)); }
    // litery na ścianach w stronę miejsc
    const lt2 = mg ? '#e8b524' : '#a82c1a', S = mg ? [[23.98, 3, 34, -Math.PI / 2, 'A'], [30.02, 3, 40, Math.PI / 2, 'A'], [57.98, 3, 34, -Math.PI / 2, 'B']] : [[13.98, 3, 24, -Math.PI / 2, 'A'], [20.02, 3, 44, Math.PI / 2, 'A'], [36, 3.2, 58.02, 0, 'B']];
    S.forEach(([x, y, z, r, s]) => { if (solid(Math.floor(x + Math.sin(r + Math.PI) * .5), Math.floor(z + Math.cos(r + Math.PI) * .5))) decal(g, x + Math.sin(r) * .02, y, z + Math.cos(r) * .02, 1.8, 1.8, r, 0, txt(s, lt2, 1)); });
    if (M.lamps) { const a = new T.MeshBasicMaterial({ color: new T.Color(7, 6.5, 5.6) }), b = new T.MeshStandardMaterial({ color: 0x3a3f44, roughness: .6, metalness: .6, envMapIntensity: .3 }); M.lamps.forEach(([x, z]) => { const sh = new T.Mesh(GG.lsh || (GG.lsh = new T.CylinderGeometry(.09, .34, .24, 20, 1, true)), b), l = new T.Mesh(GG.lbu || (GG.lbu = new T.CircleGeometry(.29, 20)), a), c = new T.Mesh(GG.lca || (GG.lca = new T.CylinderGeometry(.012, .012, 1.2, 6)), b); b.side = T.DoubleSide; const y = (M.lh || 5.6) + .03; sh.position.set(x, y + .09, z); l.position.set(x, y, z); l.rotation.x = Math.PI / 2; c.position.set(x, y + .77, z); if (!mg) { sh.scale.setScalar(.6); l.scale.setScalar(.6); } g.add(l, sh, c); }); }
    if (!mg) { // drzwi i okna na ścianach
      const wd = (w, h, f) => { const G1 = new T.Group(), pm = lit(w, h, { map: TX.planks_d, normalMap: TX.planks_n, color: 0x9a8a78, roughness: .85 }); f(G1, (a, b, c, x, y, z, m) => { const q = new T.Mesh(new T.BoxGeometry(a, b, c), m || pm); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; G1.add(q); }); return G1; };
      let k = 0; for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 2; x++) for (const [dz, r] of [[1, 0], [-1, Math.PI]]) if (solid(x, z) && solid(x + 1, z) && !solid(x, z + dz) && !solid(x + 1, z + dz) && roofY[ci(x, z + dz)] > 50 && (x * 7 + z * 13) % 11 === 0) {
        const Z = dz > 0 ? z + 1 : z, door = k++ % 3 === 0 && navOk[ci(x, z + dz)] && navOk[ci(x + 1, z + dz)], col = [0x3f6a72, 0x5b4632, 0x7a3b2a][k % 3], pc = lit(x + 1, Z + dz * .6, { map: TX.planks_d, normalMap: TX.planks_n, color: col, roughness: .75 }); pc.color.multiplyScalar(2.6);
        const o = wd(x + 1, Z + dz * .6, (G1, B) => { if (door) { B(1.36, .16, .16, 0, 2.2, .02); for (const s of [-.6, .6]) B(.16, 2.12, .16, s, 1.06, .02); for (let i = 0; i < 4; i++) B(.255, 2.1, .06, -.39 + i * .26, 1.05, .01, pc); for (const y of [.4, 1.7]) B(1, .13, .03, 0, y, .05, pc); } else { B(1.34, .12, .22, 0, 3.42, .06); B(1.2, .12, .14, 0, 4.72, .03); for (const s of [-.56, .56]) B(.1, 1.24, .12, s, 4.08, .02); B(1, 1.2, .04, 0, 4.08, -.01, MT.dk || (MT.dk = new T.MeshStandardMaterial({ color: 0x0c0f12, roughness: .25, metalness: .1 }))); B(.05, 1.2, .06, 0, 4.08, .02); if (k % 2) for (const s of [-.92, .92]) { B(.56, 1.24, .05, s, 4.08, .04, pc); for (const y of [3.75, 4.4]) B(.5, .08, .03, s, y, .075, pc); } } }); o.position.set(x + 1, 0, Z); o.rotation.y = r; g.add(o); }
    }
  }

  // ---------------- modele broni (lufa w stronę -z); g – prawa dłoń, h – lewa dłoń, m – wylot lufy ----------------
  const gm = {}, GMAT = (c, e) => gm[c + (e || '')] || (gm[c + (e || '')] = new T.MeshStandardMaterial({ color: c, emissive: e || 0, emissiveIntensity: e ? 3 : 1, roughness: .55, metalness: .3 })), GG = {};
  // siatki broni: gry/modele/bronie.glb (z paczki @adatechnology/game-weapons-three, licencja MIT); [chwyt x, y, łoże x, y, długość, odsunięcie]
  // drewno matowe, stal błyszcząca, drobne rysy i przetarcia – liczone z koloru i położenia
  function gunShader(sh) {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vGp; float gh(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float gn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(gh(i), gh(i + vec3(1,0,0)), f.x), mix(gh(i + vec3(0,1,0)), gh(i + vec3(1,1,0)), f.x), f.y), mix(mix(gh(i + vec3(0,0,1)), gh(i + vec3(1,0,1)), f.x), mix(gh(i + vec3(0,1,1)), gh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float gsat = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)), gw = smoothstep(.035, .08, gsat);
float g1 = gn(vGp * vec3(70., 70., 14.)), g2 = gn(vGp * 320.), g3 = gn(vGp * vec3(420., 420., 26.));
diffuseColor.rgb *= mix(.8 + .4 * g1, .62 + .75 * gn(vGp * vec3(160., 160., 9.)) , gw); diffuseColor.rgb += (1. - gw) * smoothstep(.74, .95, g1 * .55 + g2 * .5) * .09;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(mix(.3 + .3 * g1 + .16 * g3, .62, gw), .2, 1.);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(.72, .02, gw);');
  }
  const GUN = {}, GPS = { p9: [.03, -.07, 0, 0, .2, .015], lasi: [.032, -.07, 0, 0, .208, .015], ody: [.05, -.075, 0, 0, .27, .015], tur: [.045, -.075, 0, 0, .292, .015], pest: [.275, -.075, .55, -.012, .7, .06], szer: [.275, -.085, .43, -.02, .548, .06], kuna: [.21, -.07, .33, -.055, .5, .06], locha: [.36, -.075, .69, -.02, .99, .06], taran: [.36, -.075, .66, -.02, 1.01, .06], kiel: [.32, -.075, .6, -.012, .88, .06], zbik: [.39, -.08, .6, -.02, .757, .06], szab: [.31, -.075, .6, -.012, .84, .06], sok: [.32, -.075, .53, -.05, .79, .06], jast: [.4, -.075, .68, -.012, 1.14, .06], grzm: [.385, -.075, .66, -.012, 1.2, .06], fl: 1, sm: 1, he: 1 };
  async function loadGuns(L) {
    if (GUN.kiel) return; const gl = await L.loadAsync('gry/modele/bronie.glb?v=2'); gl.scene.updateMatrixWorld(true); const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .55 }); m.onBeforeCompile = gunShader; m.customProgramCacheKey = () => 'gun1';
    gl.scene.traverse(o => { if (!o.isMesh) return; let n = o; while (n && !GPS[(n.name || '').split('__')[0]]) n = n.parent; if (!n) return; const [nk, np] = n.name.split('__'), p = GPS[nk], g = o.geometry; g.applyMatrix4(o.matrixWorld); if (p === 1) { g.scale(.85, .85, .85); g.translate(0, -.065, 0); } else { g.rotateY(Math.PI / 2); g.translate(0, -.05 - p[1], p[0] + p[5]); } (GUN[nk] = GUN[nk] || {})[np || 'm'] = new T.Mesh(g, m); });
  }
  function gunModel(k) {
    if (GUN[k]) { const g = new T.Group(), p = GPS[k], y = p[1] ? -.05 - p[1] : 0; const pt = {}; for (const n in GUN[k]) { const c = GUN[k][n].clone(); g.add(c); if (n !== 'm') { pt[n] = c; } } g.userData = p === 1 ? { g: [0, 0, 0], h: null, m: [0, 0, 0] } : { g: [0, p[5] < .05 ? -.045 : -.05, p[5]], h: p[2] ? [0, p[3] + y, -p[2] + p[0] + p[5]] : [-.012, -.055, 0], m: [0, y, -p[4] + p[0] + p[5]] }; g.userData.pt = pt; if (pt.mag) { const b = pt.mag.geometry; b.boundingBox || b.computeBoundingBox(); const c = b.boundingBox; g.userData.mc = [0, (c.min.y + c.max.y) / 2 - .02, (c.min.z + c.max.z) / 2]; g.userData.mu = c.max.y > .02 ? 1 : -1; } return g; }
    const g = new T.Group(), dk = GMAT('#23262a'), md = GMAT('#3a3e44'), lt = GMAT('#6d737a'), wd = GMAT('#7a4a22'), tan = GMAT('#8b7a58');
    const B = (w, h, l, m, x, y, z, rx = 0) => { const key = w + ',' + h + ',' + l, p = new T.Mesh(GG[key] || (GG[key] = new T.BoxGeometry(w, h, l)), m); p.position.set(x, y, z); p.rotation.x = rx; g.add(p); return p; };
    const C = (r, l, m, y, z, r2 = r) => { const key = 'c' + r + ',' + l + ',' + r2, p = new T.Mesh(GG[key] || (GG[key] = new T.CylinderGeometry(r, r2, l, 10)), m); p.rotation.x = Math.PI / 2; p.position.set(0, y, z); g.add(p); return p; };
    let G1 = [0, -.05, .06], H1 = [0, -.03, -.24], m = [0, .05, -.5];
    if (k === 'noz') { // nóż: wycięta klinga, jelec i żebrowana rękojeść
      if (!GG.kl) { const s = new T.Shape(); s.moveTo(0, -.013); s.lineTo(.13, -.013); s.quadraticCurveTo(.168, -.008, .188, .013); s.lineTo(.12, .013); s.lineTo(.112, .009); s.lineTo(0, .011); GG.kl = new T.ExtrudeGeometry(s, { depth: .0022, bevelEnabled: true, bevelThickness: .0016, bevelSize: .0022, bevelSegments: 1, steps: 1 }); GG.kl.rotateY(Math.PI / 2); GG.kl.translate(-.0011, 0, -.055); GG.kr = new T.CapsuleGeometry(.0135, .085, 4, 12); GG.kr.rotateX(Math.PI / 2); GG.kr.scale(.82, 1.12, 1); }
      g.add(new T.Mesh(GG.kl, new T.MeshStandardMaterial({ color: '#c3c8cc', metalness: .92, roughness: .26 }))); const r = new T.Mesh(GG.kr, new T.MeshStandardMaterial({ color: '#1d1f1c', roughness: .85 })); r.position.z = .002; g.add(r); B(.012, .044, .009, md, 0, 0, -.053); for (let i = 0; i < 5; i++) B(.0235, .0315, .004, dk, 0, 0, -.034 + i * .017); G1 = [0, 0, 0]; H1 = null; }
    else if (k === 'p9' || k === 'ody') { const o = k === 'ody', s = o ? 1.18 : 1; B(.032 * s, .036 * s, .2 * s, o ? lt : dk, 0, .045, -.07); B(.028 * s, .02, .17 * s, md, 0, .02, -.06); B(.03, .11, .045, o ? wd : dk, 0, -.04, .012, .22); B(.008, .03, .04, md, 0, 0, -.045); B(.006, .012, .008, lt, 0, .07 * s, -.16 * s); C(.008, .02, dk, .05, -.175 * s); G1 = [0, -.045, .015]; H1 = [-.012, -.055, 0]; m = [0, .05, -.2]; }
    else if (k === 'pest') { B(.05, .07, .26, dk, 0, .03, -.06); C(.014, .16, md, .035, -.26); B(.044, .05, .1, md, 0, .015, -.22); B(.03, .1, .042, dk, 0, -.05, .05, .2); B(.03, .17, .036, md, 0, -.09, -.09, -.12); B(.022, .022, .2, lt, 0, .035, .16); B(.03, .09, .02, dk, 0, .01, .26); B(.01, .03, .03, md, 0, .08, -.15); B(.02, .02, .05, md, 0, .075, .03); m = [0, .035, -.35]; }
    else if (k === 'locha') { B(.05, .07, .22, md, 0, .03, 0); C(.017, .46, dk, .05, -.33); C(.015, .4, md, .012, -.3); B(.05, .045, .15, wd, 0, .01, -.3); B(.04, .075, .24, wd, 0, -.01, .21, .14); B(.034, .08, .04, wd, 0, -.03, .08, .4); B(.008, .014, .01, lt, 0, .075, -.55); G1 = [0, -.03, .08]; H1 = [0, -.01, -.3]; m = [0, .05, -.57]; }
    else if (k === 'kiel') { B(.045, .065, .26, md, 0, .03, -.02); B(.04, .03, .22, dk, 0, .072, -.02); B(.046, .05, .17, wd, 0, .03, -.24); C(.011, .3, dk, .035, -.42); C(.009, .2, md, .066, -.3); B(.03, .1, .04, wd, 0, -.05, .06, .3); const a = B(.028, .1, .055, dk, 0, -.05, -.09, -.18); a.position.z = -.09; B(.028, .1, .052, dk, 0, -.125, -.118, -.5); B(.036, .07, .23, wd, 0, .005, .22, .1); B(.012, .05, .012, dk, 0, .075, -.53); B(.02, .02, .03, dk, 0, .09, -.12); H1 = [0, -.005, -.25]; m = [0, .035, -.58]; }
    else if (k === 'szab') { B(.045, .07, .24, dk, 0, .03, -.02); B(.05, .055, .22, md, 0, .035, -.24); C(.01, .2, dk, .04, -.44); C(.015, .05, md, .04, -.53); B(.03, .1, .038, dk, 0, -.05, .055, .28); B(.026, .14, .052, md, 0, -.075, -.075, -.14); C(.013, .14, dk, .035, .15); B(.036, .1, .09, dk, 0, .015, .25); B(.03, .02, .2, md, 0, .075, -.05); B(.034, .045, .1, dk, 0, .105, -.03); B(.012, .045, .012, dk, 0, .09, -.33); B(.03, .07, .03, md, 0, -.025, -.27); H1 = [0, -.01, -.24]; m = [0, .04, -.56]; }
    else if (k === 'grzm') { const gr = GMAT('#4c5a3c'); B(.05, .07, .34, gr, 0, .015, -.02); B(.046, .045, .24, gr, 0, .012, -.28); C(.013, .5, dk, .045, -.55); C(.02, .06, dk, .045, -.82); B(.044, .1, .2, gr, 0, -.005, .24); B(.034, .09, .045, gr, 0, -.045, .1, .35); B(.03, .06, .07, dk, 0, -.045, -.08); C(.026, .24, dk, .115, -.04); C(.034, .06, dk, .115, -.18, .026); C(.032, .05, dk, .115, .09); B(.018, .03, .03, md, 0, .075, -.1); B(.018, .03, .03, md, 0, .075, .02); B(.05, .012, .014, lt, .045, .05, .05); G1 = [0, -.045, .1]; H1 = [0, -.015, -.26]; m = [0, .045, -.86]; }
    else if (k === 'bomba') { B(.24, .1, .16, GMAT('#5d5f3a'), 0, 0, 0); for (const x of [-.07, 0, .07]) B(.055, .06, .15, GMAT('#a3332a'), x, .055, 0); B(.1, .03, .08, dk, 0, .095, .01); const d = B(.07, .006, .03, GMAT('#ff2a1a', '#c01000'), 0, .112, 0); g.userData.led = d; for (const x of [-.09, .09]) B(.012, .02, .17, tan, x, .09, 0); G1 = [.12, -.02, .04]; H1 = [-.12, -.02, .04]; }
    else { const c = { he: '#4e5b35', fl: '#9aa3a8', sm: '#6d7f86' }[k]; const p = C(.032, k === 'he' ? .07 : .11, GMAT(c), 0, 0); p.rotation.x = 0; if (k !== 'he') B(.068, .018, .068, GMAT(k === 'fl' ? '#3f6fb0' : '#d7d7d7'), 0, .02, 0); C(.014, .03, lt, .055, 0).rotation.x = 0; B(.012, .07, .014, lt, .02, .035, 0); G1 = [0, 0, 0]; H1 = null; }
    g.userData.g = G1; g.userData.h = H1; g.userData.m = m; return g;
  }

  // ---------------- postacie: model ze szkieletem, pozy liczone w kodzie ----------------
  const CHM = { atk: 'skorzana', def: 'granat' }, CHT = {}; let v1, v2, v3, v4, v5, q1, q2, q3, e1;
  let SIM = null; // upraszczanie siatek; bez biblioteki zostają pełne
  function low(g) { // ta sama siatka z mniejszą liczbą trójkątów
    if (!SIM || !g.index) return g; try { const p = g.attributes.position, P = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { P[i * 3] = p.getX(i); P[i * 3 + 1] = p.getY(i); P[i * 3 + 2] = p.getZ(i); } const I = new Uint32Array(g.index.array), n = Math.floor(I.length * .2 / 3) * 3, [r] = SIM.simplify(I, P, 3, n, .03); if (r.length < 30 || r.length >= I.length) return g; const q = new T.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new T.BufferAttribute(p.count < 65536 ? new Uint16Array(r) : r, 1)); q.boundingSphere = g.boundingSphere; return q; } catch (e) { return g; }
  }
  async function loadChars() {
    if (CHT.atk && CHT.def) return; try { const m = (await import('https://cdn.jsdelivr.net/npm/meshoptimizer@0.22.0/meshopt_simplifier.module.js')).MeshoptSimplifier; await m.ready; if (m.supported) SIM = m; } catch (e) {}
    const [{ GLTFLoader }, sk, { RoundedBoxGeometry }] = await Promise.all([import(CDN + 'examples/jsm/loaders/GLTFLoader.js'), import(CDN + 'examples/jsm/utils/SkeletonUtils.js'), import(CDN + 'examples/jsm/geometries/RoundedBoxGeometry.js')]); SKU = sk; const L = new GLTFLoader(); const gp = loadGuns(L).catch(e => console.warn('bronie', e)); // bez pliku zostają proste modele z kodu
    await Promise.all(Object.keys(CHM).map(async s => {
      const gl = await L.loadAsync(`gry/modele/ludzie/${CHM[s]}.glb?v=7c67bdc51c`), root = gl.scene, B = {}; root.updateMatrixWorld(true);
      root.traverse(o => { if (o.isBone) B[o.name] = o; if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; const n = (o.material && o.material.name) || ''; if (/zeby|jezyk/.test(n)) o.visible = false; if (o.material) { o.material.envMapIntensity = 1; o.material.metalness = 0; o.material.roughness = /cialo/.test(n) ? .58 : /buty/.test(n) ? .6 : s === 'atk' && /ubranie/.test(n) ? .62 : .88; if (o.material.map) o.material.map.anisotropy = 4; } } });
      const rest = {}; for (const n in B) { const b = B[n], pq = new T.Quaternion(); if (b.parent) b.parent.getWorldQuaternion(pq); rest[n] = { q0: b.quaternion.clone(), P: pq, Pi: pq.clone().invert() }; }
      // wyposażenie przypięte do kości: kamizelka, hełm albo kominiarka, opaska w kolorze drużyny
      const at = (bone, mesh, x, y, z) => { const b = B[bone]; if (!b) return; mesh.position.set(x, y, z); mesh.updateMatrix(); const m = b.matrixWorld.clone().invert().multiply(mesh.matrix); mesh.matrix.copy(m); mesh.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale); b.add(mesh); };
      const hp = new T.Vector3(), sp = new T.Vector3(); B.head.getWorldPosition(hp); B.spine_03.getWorldPosition(sp); const wv = ctex('weave', 64, 64, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = (x + y) % 2 ? '#a8a8a8' : '#585858'; g.fillRect(x * 4, y * 4, 3, 3); } }, true), MM = {}, Mt = c => { if (MM[c]) return MM[c]; const b = wv.clone(); b.repeat.set(5, 5); b.needsUpdate = true; return MM[c] = new T.MeshStandardMaterial({ color: c, roughness: .88, bumpMap: b, bumpScale: 1.6 }); }, box = (w, h, d, c) => new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * .32), Mt(c));
      const dome = (r, c, a = Math.PI / 2) => { const m = new T.Mesh(new T.SphereGeometry(r, 14, 9, 0, 6.3, 0, a), Mt(c)); return m; };
      const D = s === 'def', col = D ? '#20344f' : '#5c4a30', y = sp.y;
      at('spine_03', box(.37, .4, .07, col), 0, y - .03, sp.z + .185); at('spine_03', box(.37, .42, .07, col), 0, y - .03, sp.z - .085); for (const x of [-.13, .13]) at('spine_03', box(.07, .05, .29, col), x, y + .185, sp.z + .045);
      for (const x of [-.11, 0, .11]) at('spine_03', box(.09, .12, .05, D ? '#16263b' : '#43361f'), x, y - .14, sp.z + .24); at('spine_03', box(.24, .07, .012, D ? '#8fa2b6' : '#8d2f20'), 0, y + .06, sp.z - .127); if (!D) at('spine_03', box(.26, .3, .12, '#3b2f1c'), 0, y - .05, sp.z - .17);
      const hz = hp.z + .035, hy = hp.y + .105; if (D) { const b = dome(.118, '#1b1f24', 1.95); b.scale.set(1, 1.1, 1.14); at('head', b, 0, hy, hz - .02); at('head', box(.165, .1, .05, '#1b1f24'), 0, hy - .115, hz + .075); const h = dome(.137, '#22344a', 1.62); h.scale.set(1, 1.04, 1.17); at('head', h, 0, hy + .012, hz - .016); const gl = new T.Mesh(new RoundedBoxGeometry(.19, .062, .05, 4, .022), new T.MeshStandardMaterial({ color: '#0a0f14', roughness: .12, metalness: .4 })); at('head', gl, 0, hy - .012, hz + .1); for (const x of [-.13, .13]) at('head', box(.03, .09, .07, '#16202c'), x, hy - .03, hz - .02); } else { const h = dome(.119, '#2b2b2b', 1.95); h.scale.set(1, 1.1, 1.14); at('head', h, 0, hy, hz - .02); at('head', box(.17, .1, .05, '#2b2b2b'), 0, hy - .115, hz + .075); const op = new T.Mesh(new T.CylinderGeometry(.121, .123, .034, 18, 1, true), Mt('#b3261c')); op.scale.set(1.01, 1, 1.16); at('head', op, 0, hy + .03, hz - .02); }
      // układ dłoni w spoczynku: kierunek palców, bok od małego palca do wskazującego, oś zginania
      const HR = {}, wp = n => { const v = new T.Vector3(); B[n].getWorldPosition(v); return v; }; for (const k of ['l', 'r']) { const f = wp('middle_01_' + k).sub(wp('hand_' + k)).normalize(), a = wp('index_01_' + k).sub(wp('pinky_01_' + k)); a.addScaledVector(f, -a.dot(f)).normalize(); const n = f.clone().cross(a), pd = n.clone().multiplyScalar(k === 'r' ? -1 : 1), hq = new T.Quaternion(); B['hand_' + k].getWorldQuaternion(hq); HR[k] = { inv: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f, a, n)).invert(), ax: f.clone().cross(pd).normalize(), hq }; }
      root.traverse(o => { if (o.isSkinnedMesh && o.visible) o.userData.lo = low(o.geometry); }); CHT[s] = { root, rest, hy: hp.y, HR };
    })); await gp;
  }
  function vecs() { if (v1) return; v1 = new T.Vector3(); v2 = new T.Vector3(); v3 = new T.Vector3(); v4 = new T.Vector3(); v5 = new T.Vector3(); q1 = new T.Quaternion(); q2 = new T.Quaternion(); q3 = new T.Quaternion(); e1 = new T.Euler(); }
  function makeChar(side) {
    vecs(); const t = CHT[side], g = new T.Group(), root = SKU.clone(t.root), B = {}; const mats = new Map(), sk = [], src = []; t.root.traverse(o => { if (o.isSkinnedMesh) src.push(o.userData.lo); }); root.traverse(o => { if (o.isBone) B[o.name] = o; if (o.isSkinnedMesh) { o.userData = {}; sk.push([o, o.geometry, src[sk.length] || o.geometry]); } if (o.isMesh) { if (!mats.has(o.material)) mats.set(o.material, o.material.clone()); o.material = mats.get(o.material); o.receiveShadow = true; } }); g.add(root);
    const hold = new T.Group(); g.add(hold); const sh = new T.Mesh(GG.blob || (GG.blob = new T.PlaneGeometry(1.1, 1.1)), gm.blob || (gm.blob = new T.MeshBasicMaterial({ map: soft('0,0,0'), transparent: true, opacity: .5, depthWrite: false }))); sh.rotation.x = -Math.PI / 2; sh.position.y = .02; g.add(sh);
    return { g, root, B, sk, rest: t.rest, HR: t.HR, mats: [...mats.values()], hold, sh, k: '', w: null, ph: Math.random() * 6, fall: 0 };
  }
  function rot(ch, n, x, y = 0, z = 0) { const b = ch.B[n], s = ch.rest[n]; if (!b) return; q1.setFromEuler(e1.set(x, y, z, 'YXZ')); b.quaternion.copy(s.Pi).multiply(q1).multiply(s.P).multiply(s.q0); }
  function ik(ch, s, tgt) { // ręka sięga do broni: obrót ramienia i przedramienia
    const U = ch.B['upperarm_' + s], L = ch.B['lowerarm_' + s], Hh = ch.B['hand_' + s]; if (!U) return; U.updateWorldMatrix(true, false); L.updateWorldMatrix(false, false); Hh.updateWorldMatrix(false, false);
    const a = v1.setFromMatrixPosition(U.matrixWorld), b = v2.setFromMatrixPosition(L.matrixWorld), c = v3.setFromMatrixPosition(Hh.matrixWorld), l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = v4.copy(tgt).sub(a), D = clamp(d.length(), .12, (l1 + l2) * .995); d.normalize();
    const ca = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca); // łokieć w dół i na zewnątrz
    v5.set((s === 'l' ? 1 : -1) * .55, -1, 0).applyQuaternion(ch.g.getWorldQuaternion(q3)); v5.addScaledVector(d, -v5.dot(d)).normalize();
    const ex = a.x + d.x * l1 * ca + v5.x * l1 * sa, ey = a.y + d.y * l1 * ca + v5.y * l1 * sa, ez = a.z + d.z * l1 * ca + v5.z * l1 * sa;
    const turn = (bone, fx, fy, fz, tx, ty, tz) => { v5.set(fx, fy, fz).normalize(); d.set(tx, ty, tz).normalize(); q1.setFromUnitVectors(v5, d); bone.getWorldQuaternion(q2); bone.parent.getWorldQuaternion(q3); bone.quaternion.copy(q3.invert().multiply(q1).multiply(q2)); };
    const ax = a.x, ay = a.y, az = a.z; turn(U, b.x - ax, b.y - ay, b.z - az, ex - ax, ey - ay, ez - az); U.updateWorldMatrix(false, true);
    b.setFromMatrixPosition(L.matrixWorld); c.setFromMatrixPosition(Hh.matrixWorld); turn(L, c.x - b.x, c.y - b.y, c.z - b.z, tgt.x - b.x, tgt.y - b.y, tgt.z - b.z); L.updateWorldMatrix(false, true);
  }
  // dłoń na broni: ustawienie nadgarstka względem broni i palce zaciśnięte na chwycie
  const HP = { r: [[0, -.3, -1], [0, 1, -.3]], l: [[.72, .42, -.55], [-.55, 0, -.83]], l2: [[.35, -.2, -.9], [-.2, .95, -.25]], rn: [[-.25, -.1, -.96], [.1, .98, -.1]] };
  let hm4 = null; const hv = [];
  function grip(ch, s, p, gun, md) {
    if (!hm4) { hm4 = new T.Matrix4(); for (let i = 0; i < 5; i++) hv.push(new T.Vector3()); } const [f, a, n, t] = hv, P = HP[md || s]; gun.getWorldQuaternion(q1); f.set(...P[0]).normalize(); a.set(...P[1]); a.addScaledVector(f, -a.dot(f)).normalize(); if (gun.parent && gun.rotation.y > 3) q1.copy(gun.getWorldQuaternion(q1)); f.applyQuaternion(q1); a.applyQuaternion(q1); n.copy(f).cross(a);
    t.set(p[0], p[1], p[2]); gun.localToWorld(t); t.addScaledVector(f, -.085).addScaledVector(n, (s === 'r' ? 1 : -1) * .028); ik(ch, s, t); const D = q2.setFromRotationMatrix(hm4.makeBasis(f, a, n)), R0 = ch.HR[s], b = ch.B['hand_' + s]; q3.copy(D).multiply(R0.inv).multiply(R0.hq); b.parent.getWorldQuaternion(q1); b.quaternion.copy(q1.invert().multiply(q3)); b.updateWorldMatrix(false, true);
  }
  // ręka w widoku z oczu: bark zawsze w zasięgu broni, d – przesunięcie barku względem chwytu
  function armTo(ch, s, p, gun, md, d) { const G1 = ch.g; G1.position.set(0, 0, 0); G1.rotation.set(0, Math.PI, 0); G1.updateMatrixWorld(true); const a = new T.Vector3().setFromMatrixPosition(ch.B['upperarm_' + s].matrixWorld), par = G1.parent.parent; par.worldToLocal(a); const t = gun.localToWorld(new T.Vector3(...p)); par.worldToLocal(t); G1.position.set(t.x + d[0] - a.x, t.y + d[1] - a.y, t.z + d[2] - a.z); G1.updateMatrixWorld(true); grip(ch, s, p, gun, md); }
  function fingers(ch, s, A) { for (const [f, k] of [['index', 0], ['middle', 1], ['ring', 1], ['pinky', 1], ['thumb', 2]]) for (let i = 0; i < 3; i++) { const n = f + '_0' + (i + 1) + '_' + s, b = ch.B[n], r = ch.rest[n]; if (!b) continue; q1.setFromAxisAngle(ch.HR[s].ax, A[k][i]); b.quaternion.copy(r.Pi).multiply(q1).multiply(r.P).multiply(r.q0); } }
  const FG = { r: [[.35, .75, .5], [.95, 1.15, .8], [.25, .3, .4]], l: [[.45, .75, .5], [.5, .8, .55], [.1, .15, .2]], fist: [[1, 1.2, .8], [1.05, 1.25, .85], [.3, .4, .5]], open: [[.2, .25, .2], [.25, .3, .25], [.1, .1, .1]] };
  // ręce do widoku z oczu: z modelu postaci zostają tylko rękawy i dłonie
  const VA = {};
  function vmArms(sd) {
    if (VA[sd]) return VA[sd]; const g = new T.Group(), r = vmArm(sd, 'r'), l = vmArm(sd, 'l'); g.add(r.g, l.g); return VA[sd] = { g, r, l, mats: r.mats.concat(l.mats) };
  }
  function vmArm(sd, sk1) {
    const ch = makeChar(sd); ch.mats.forEach(m => { if (/ubranie/.test(m.name)) m.color.set(sd === 'atk' ? 0x7d5f48 : 0xb8c0cc); }); const OK = new RegExp('^(upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)_.*' + sk1 + '$'); ch.sh.visible = false; const kill = [];
    ch.root.traverse(o => { if (!o.isMesh) return; if (!o.isSkinnedMesh) { kill.push(o); return; } const g = o.geometry, sk = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index, arm = o.skeleton.bones.map(b => OK.test(b.name)), v = new Uint8Array(sk.count); for (let i = 0; i < sk.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (arm[sk.getComponent(i, k)]) w += sw.getComponent(i, k); v[i] = w > .6 ? 1 : 0; } const I = []; for (let i = 0; i < ix.count; i += 3) if (v[ix.getX(i)] && v[ix.getX(i + 1)] && v[ix.getX(i + 2)]) I.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); if (!I.length) { kill.push(o); return; } const n = new T.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(I); o.geometry = n; o.frustumCulled = false; o.receiveShadow = false; if (o.morphTargetInfluences) o.morphTargetInfluences = undefined; });
    kill.forEach(o => o.removeFromParent()); return ch;
  }
  function animChar(e, dt) {
    const ch = e.ch, g = ch.g; g.position.set(e.x, e.y, e.z); g.rotation.y = e.yaw + Math.PI;
    if (!e.alive) { ch.fall = Math.min(1, ch.fall + dt * 2.6); const f = ch.fall * ch.fall, s = e.fdir; ch.root.rotation.x = -s * f * 1.5; ch.root.position.y = .1 * f; ch.sh.visible = false; if (ch.w) ch.w.visible = false; const k = f * .5; rot(ch, 'upperarm_l', -.3 * k, 0, -.3); rot(ch, 'upperarm_r', .3 * k, 0, .3); rot(ch, 'thigh_l', -.12 * f, 0, .1 * f); rot(ch, 'thigh_r', .02, 0, -.12 * f); rot(ch, 'calf_l', .1 * f, 0, .1 * f); rot(ch, 'calf_r', .04, 0, -.12 * f); rot(ch, 'neck_01', k * .6); return; }
    ch.fall = 0; ch.root.rotation.x = 0; ch.sh.visible = e.gr;
    const w = cur(e), kk = w ? w.k : ''; if (ch.k !== kk) { if (ch.w) ch.hold.remove(ch.w); ch.w = kk ? gunModel(kk) : null; if (ch.w) { ch.w.rotation.y = Math.PI; ch.hold.add(ch.w); const two = ch.w.userData.h; fingers(ch, 'r', two ? FG.r : FG.fist); fingers(ch, 'l', two ? FG.l : FG.open); } ch.k = kk; }
    if ((ch.lt = (ch.lt || 0) - dt) <= 0) { ch.lt = .12; const p = probe(e.x, e.z), l = (p[0] + p[1] + p[2]) / 3 * ENVK; ch.mats.forEach(m => { m.envMapIntensity = l; }); }
    const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), vf = e.vx * fx + e.vz * fz, vs2 = e.vx * -fz + e.vz * fx, sp = hyp(e.vx, e.vz), c = e.cr; ch.ph += dt * sp * 1.72;
    const A = Math.min(1, sp / 4.5), s1 = Math.sin(ch.ph), s2 = Math.cos(ch.ph), dir = vf < -.5 ? -1 : 1, amp = .78 * A * (1 - c * .35), lat = clamp(vs2 / 5, -1, 1) * .3;
    const drop = c * .46 + (e.gr ? Math.abs(s2) * .035 * A : 0); ch.root.position.y = -drop;
    const leg = (s, k) => { const sw = (s ? s1 : -s1) * dir, lift = Math.max(0, (s ? s2 : -s2)); const k1 = k === 'l', th = -amp * sw + c * (k1 ? -1.4 : .12) - (e.gr ? 0 : .5), ca = .12 * A + lift * 1.15 * A + c * (k1 ? 1.5 : 1.38) + (e.gr ? 0 : .9); rot(ch, 'thigh_' + k, th, 0, lat * sw); rot(ch, 'calf_' + k, th + ca, 0, lat * sw); rot(ch, 'foot_' + k, Math.min(.3, th + ca - .1 - lift * .3 * A) * .4); }; leg(0, 'l'); leg(1, 'r');
    const fl2 = Math.max(0, 1 - (G.t - e.dT) * 4.5) * .28 * (e.fls || 0); const tw = -.32 + fl2, lean = .1 + c * .05 + .1 * A * dir; rot(ch, 'spine_01', lean, tw * .4); rot(ch, 'spine_02', lean * 1.1, tw * .7); rot(ch, 'spine_03', lean * 1.15 - e.pitch * .35, tw); rot(ch, 'neck_01', -e.pitch * .5, tw * .4); rot(ch, 'head', -e.pitch * .85 - Math.abs(fl2) * 1.3, fl2);
    const sl = w ? WP[kk].sl : 3, hy = ch.root.position.y; ch.hold.rotation.x = -e.pitch; const rk = Math.max(0, 1 - (G.t - e.shotT) * 9) * .05, rl = e.rel > 0 ? 1 : 0;
    if (sl === 1) ch.hold.position.set(-.1, 1.37 + hy - lean * .12, .3 - rk + c * .12); else if (sl === 2) ch.hold.position.set(-.06, 1.42 + hy - lean * .12, .47 - rk + c * .1); else if (sl === 3) { const st = Math.max(0, 1 - (G.t - e.shotT) * 4); ch.hold.position.set(-.2, 1.2 + hy + st * .1, .3 + st * .25); } else if (sl === 4) ch.hold.position.set(-.24, 1.38 + hy, .2); else ch.hold.position.set(0, 1.08 + hy, .34);
    if (rl) ch.hold.rotation.x += .35;
    g.updateMatrixWorld(true); if (ch.w) { const u = ch.w.userData; grip(ch, 'r', u.g, ch.w, sl === 3 || sl === 4 ? 'rn' : 'r'); if (u.h) grip(ch, 'l', rl ? [0, -.12 - .1 * Math.sin(G.t * 9), -.05] : u.h, ch.w, sl === 2 ? 'l2' : 'l'); else { rot(ch, 'upperarm_l', -.35, 0, -.75); rot(ch, 'lowerarm_l', -.95, .2, -.5); rot(ch, 'hand_l', 0); } }
  }

  // ---------------- efekty: smugi, dziury, iskry, dym ----------------
  function soft(rgb) { return ctex('soft' + rgb, 64, 64, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(.5, `rgba(${rgb},.5)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, w, h); }); }
  // kłęby dymu i kurzu – nieregularna plama zamiast równego kółka
  const smk = () => ctex('smk', 128, 128, (g, w, h) => { for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 38, x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r, s = 9 + Math.random() * 20, c = 205 + Math.random() * 50 | 0, q2 = g.createRadialGradient(x, y, 0, x, y, s); q2.addColorStop(0, `rgba(${c},${c},${c},.3)`); q2.addColorStop(1, `rgba(${c},${c},${c},0)`); g.fillStyle = q2; g.fillRect(x - s, y - s, 2 * s, 2 * s); } });
  // drobne bryły z fizyką: łuski i odpryski
  function pool(n, geo, mt, col) { const m = new T.InstancedMesh(geo, mt, n), L = []; m.frustumCulled = false; const z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) { m.setMatrixAt(i, z); if (col) m.setColorAt(i, new T.Color(1, 1, 1)); L.push({ t: 0 }); } scene.add(m); return { m, L, i: 0, o: new T.Object3D() }; }
  function bit(P, o, col) { const k = P.i++ % P.L.length; P.L[k] = Object.assign({ t: 1, s: 1, rx: Math.random() * 6, ry: Math.random() * 6, wx: rnd(-18, 18), wy: rnd(-18, 18), g: 9.8, b: 0 }, o); if (col) { P.m.setColorAt(k, new T.Color(col)); P.m.instanceColor.needsUpdate = true; } }
  function poolTick(P, dt) { let ch = false; P.L.forEach((b, i) => { if (b.t <= 0) return; ch = true; b.t -= dt; if (!b.st) { b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rx += b.wx * dt; b.ry += b.wy * dt; const f = ground(b.x, b.z, b.y + .25) + .006; if (b.y < f) { b.y = f; if (b.cas && !b.b) snd('cas', b.x, b.z); b.b++; if (b.vy < -.8 && b.b < 4) { b.vy *= -.36; b.vx *= .55; b.vz *= .55; b.wx *= .6; } else { b.st = 1; b.rx = Math.PI / 2; } } } const o = P.o; o.position.set(b.x, b.y, b.z); o.rotation.set(b.rx, b.ry, 0); o.scale.setScalar(b.t <= 0 ? 0 : b.s * Math.min(1, b.t * 4)); o.updateMatrix(); P.m.setMatrixAt(i, o.matrix); }); if (ch) P.m.instanceMatrix.needsUpdate = true; }
  function casing(e) { const c = camE(); if (!c || hyp(c.x - e.x, c.z - e.z) > 16) return; const own = e === c, s = Math.sin(e.yaw), k = Math.cos(e.yaw), f = own ? .42 : .5, r = own ? .17 : .12, sh = WP[cur(e).k].pel, v = rnd(1.5, 2.3); bit(FX.cs, { x: e.x - s * f + k * r, y: e.y + eyeH(e) - (own ? .1 : .2), z: e.z - k * f - s * r, vx: k * v + e.vx + rnd(-.3, .3), vy: rnd(1.4, 2.2), vz: -s * v + e.vz + rnd(-.3, .3), t: 6, cas: 1, s: sh ? 1.7 : WP[cur(e).k].sl === 2 ? .8 : 1 }, sh ? '#a02018' : '#c9973f'); }
  const FX = { tr: [], pf: [], dc: null, dn: 0, sm: [] };
  function fxInit() {
    FX.tr = []; FX.pf = []; FX.sm = []; FX.dn = 0;
    for (let i = 0; i < 26; i++) { const m = new T.Mesh(GG.tr || (GG.tr = new T.BoxGeometry(.018, .018, 1)), new T.MeshBasicMaterial({ color: new T.Color(5, 3.8, 1.8), transparent: true, opacity: .7, depthWrite: false })); m.visible = false; scene.add(m); FX.tr.push({ m, t: 0 }); }
    for (let i = 0; i < 70; i++) { const m = new T.Sprite(new T.SpriteMaterial({ map: smk(), transparent: true, depthWrite: false })); m.visible = false; scene.add(m); FX.pf.push({ m, t: 0, l: 1, vx: 0, vy: 0, vz: 0, s: 1, gr: 0, o: 1 }); }
    const t = ctex('hole', 64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 30); r.addColorStop(0, 'rgba(6,5,4,1)'); r.addColorStop(.2, 'rgba(14,12,10,1)'); r.addColorStop(.32, 'rgba(70,64,58,.85)'); r.addColorStop(.62, 'rgba(120,112,104,.3)'); r.addColorStop(1, 'rgba(120,112,104,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(20,16,12,.55)'; for (let i = 0; i < 7; i++) { let a = Math.random() * 6.28, x = 32 + Math.cos(a) * 8, y = 32 + Math.sin(a) * 8; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { a += rnd(-.5, .5); g.lineTo(x += Math.cos(a) * 6, y += Math.sin(a) * 6); } g.stroke(); } }), bt = ctex('splat', 128, 128, (g, w, h) => { for (let i = 0; i < 70; i++) { const a = Math.random() * 6.28, r = Math.random() ** 1.7 * 58, s = Math.max(1, (9 - r * .13) * Math.random() * 1.5); g.fillStyle = `rgba(${80 + Math.random() * 40 | 0},6,4,${.55 + Math.random() * .4})`; g.beginPath(); g.ellipse(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, s * 1.4, s, a, 0, 7); g.fill(); } });
    FX.cs = pool(48, new T.CylinderGeometry(.0055, .0055, .026, 8), new T.MeshStandardMaterial({ roughness: .28, metalness: .9 }), 1); FX.ch = pool(110, new T.IcosahedronGeometry(.013, 0), new T.MeshStandardMaterial({ roughness: .95 }), 1);
    FX.bl = new T.InstancedMesh(new T.PlaneGeometry(.8, .8), new T.MeshStandardMaterial({ map: bt, transparent: true, depthWrite: false, roughness: .35, polygonOffset: true, polygonOffsetFactor: -4 }), 40); FX.bl.frustumCulled = false; FX.bn = 0; { const z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 40; i++) FX.bl.setMatrixAt(i, z); } scene.add(FX.bl);
    FX.dc = new T.InstancedMesh(new T.PlaneGeometry(.15, .15), new T.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), 140); FX.dc.frustumCulled = false; const z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 140; i++) FX.dc.setMatrixAt(i, z); scene.add(FX.dc);
  }
  function puff(x, y, z, o) { const p = FX.pf.reduce((a, b) => a.t < b.t ? a : b); Object.assign(p, { t: o.l, l: o.l, vx: 0, vy: 0, vz: 0, s: .2, gr: 1, o: .8, g: 0 }, o); p.m.position.set(x, y, z); p.m.material.color.set(o.c || '#fff'); if (o.add) p.m.material.color.multiplyScalar(5); else p.m.material.color.multiplyScalar(PUFK); { const mp = o.add ? soft('255,255,255') : smk(); if (p.m.material.map !== mp) p.m.material.map = mp; p.m.material.rotation = Math.random() * 6; } p.m.material.blending = o.add ? T.AdditiveBlending : T.NormalBlending; p.m.visible = true; }
  function hole(x, y, z, n, bl) { if (!FX.dm) { FX.dm = new T.Object3D(); } const d = FX.dm; d.position.set(x + n.nx * .012, y + n.ny * .012, z + n.nz * .012); d.lookAt(x + n.nx, y + n.ny, z + n.nz); d.rotateZ(Math.random() * 6); if (bl) d.scale.setScalar(bl); else d.scale.setScalar(rnd(.8, 1.2)); d.updateMatrix(); if (bl) { FX.bl.setMatrixAt(FX.bn++ % 40, d.matrix); FX.bl.instanceMatrix.needsUpdate = true; } else { FX.dc.setMatrixAt(FX.dn++ % 140, d.matrix); FX.dc.instanceMatrix.needsUpdate = true; } }
  function impact(x, y, z, n, c, q2 = 1) { // ślad, kurz i odpryski zależnie od materiału
    hole(x, y, z, n); const met = 'tb'.includes(c) || c === 'r' && Math.random() < .3, wood = 'cCo'.includes(c), box2 = 'kKr'.includes(c) && !met, w = wood ? '#8a6238' : box2 ? '#b98a55' : M.th === 'oaz' ? '#dcc190' : '#bdbdbb';
    if (met) { puff(x, y, z, { l: .09, s: .3, gr: 0, o: 1, c: '#ffd890', add: 1 }); for (let i = 0; i < 5; i++) puff(x, y, z, { l: rnd(.12, .3), s: .035, gr: 0, o: 1, c: '#ffb050', add: 1, vx: n.nx * 3 + rnd(-2.6, 2.6), vy: n.ny * 3 + rnd(-.5, 3), vz: n.nz * 3 + rnd(-2.6, 2.6), g: 9 }); }
    for (let i = 0; i < 3 * q2; i++) puff(x + n.nx * .05, y + n.ny * .05, z + n.nz * .05, { l: rnd(.45, .9), s: .12, gr: met ? .5 : 1.25, o: met ? .3 : .55, c: w, vx: n.nx * rnd(.5, 1.7) + rnd(-.35, .35), vy: n.ny * rnd(.5, 1.7) + rnd(0, .5), vz: n.nz * rnd(.5, 1.7) + rnd(-.35, .35) });
    if (!met) for (let i = 0; i < 6 * q2; i++) bit(FX.ch, { x: x + n.nx * .03, y: y + n.ny * .03, z: z + n.nz * .03, vx: n.nx * rnd(.8, 3) + rnd(-1.3, 1.3), vy: n.ny * rnd(.8, 3) + rnd(0, 2.2), vz: n.nz * rnd(.8, 3) + rnd(-1.3, 1.3), t: rnd(.7, 1.6), s: rnd(.4, 1.25) }, w);
  }
  const hitS = c => 'tbr'.includes(c) ? 'i_met' : 'cCokKm'.includes(c) ? 'i_wood' : 'i_con';
  function blood(x, y, z, dx, dy, dz) { for (let i = 0; i < 3; i++) puff(x, y, z, { l: rnd(.22, .42), s: .12, gr: .75, o: .6, c: '#6e0f0b', vx: dx * rnd(.5, 2) + rnd(-.5, .5), vy: rnd(-.2, .7), vz: dz * rnd(.5, 2) + rnd(-.5, .5), g: 2 }); for (let i = 0; i < 5; i++) bit(FX.ch, { x, y, z, vx: dx * rnd(1, 4) + rnd(-1, 1), vy: rnd(-.3, 1.8), vz: dz * rnd(1, 4) + rnd(-1, 1), t: rnd(.4, .9), s: rnd(.3, .7) }, '#5a0a08'); const r = ray(x, y, z, dx, dy - .12, dz, 3.4); if (r && Math.random() < .7) hole(x + dx * r.t, y + (dy - .12) * r.t, z + dz * r.t, { nx: r.nx, ny: r.ny, nz: r.nz }, rnd(.5, 1.1)); }
  function tracer(ax, ay, az, bx2, by, bz) { const t = FX.tr.reduce((a, b) => a.t < b.t ? a : b), d = hyp(bx2 - ax, by - ay, bz - az); if (d < 2) return; const s = Math.min(1, 1.2 / d); ax += (bx2 - ax) * s; ay += (by - ay) * s; az += (bz - az) * s; t.m.position.set((ax + bx2) / 2, (ay + by) / 2, (az + bz) / 2); t.m.lookAt(bx2, by, bz); t.m.scale.set(1, 1, hyp(bx2 - ax, by - ay, bz - az)); t.t = .06; t.m.visible = true; }
  function fxTick(dt) {
    if (dt) { poolTick(FX.cs, dt); poolTick(FX.ch, dt); }
    for (const t of FX.tr) if (t.t > 0) { t.t -= dt; t.m.material.opacity = Math.max(0, t.t / .06) * .6; if (t.t <= 0) t.m.visible = false; }
    for (const p of FX.pf) if (p.t > 0) { p.t -= dt; const a = Math.max(0, p.t / p.l); p.vy -= (p.g || 0) * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt; const s = p.s + (1 - a) * p.gr; p.m.scale.set(s, s, 1); p.m.material.opacity = p.o * a; if (p.t <= 0) p.m.visible = false; }
    for (let i = FX.sm.length - 1; i >= 0; i--) { const s = FX.sm[i]; s.t += dt; const k = Math.min(1, s.t / 1.1), out2 = clamp((s.life - s.t) / 2.5, 0, 1); s.r = 3.7 * Math.sqrt(k); s.on = s.t > .5 && s.life - s.t > 1.2; s.p.forEach(a => { a.m.position.set(s.x + a.x * k, s.y + .3 + a.y * k, s.z + a.z * k); a.m.material.opacity = .93 * out2 * Math.min(1, k * 1.6); a.m.scale.setScalar((1.2 + 2.3 * k)); a.m.material.rotation += dt * a.r; }); if (s.t > s.life) { s.p.forEach(a => scene.remove(a.m)); FX.sm.splice(i, 1); } }
  }
  function smokeAt(x, y, z) { const p = []; for (let i = 0; i < 24; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 2.7, v = .72 + Math.random() * .16, m = new T.Sprite(new T.SpriteMaterial({ map: smk(), transparent: true, depthWrite: false, color: new T.Color(v * PUFK, v * PUFK, v * 1.02 * PUFK) })); m.material.rotation = Math.random() * 6; scene.add(m); p.push({ m, x: Math.cos(a) * r, z: Math.sin(a) * r, y: Math.random() * 2.3, r: rnd(-.25, .25) }); } FX.sm.push({ x, y, z, t: 0, life: 16, r: 0, on: false, p }); }
  // czy odcinek przechodzi przez chmurę dymu
  function smoked(ax, ay, az, bx2, by, bz) { for (const s of FX.sm) { if (!s.on) continue; const dx = bx2 - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1, t = clamp(((s.x - ax) * dx + (s.y + 1.2 - ay) * dy + (s.z - az) * dz) / L, 0, 1); if (hyp(ax + dx * t - s.x, (ay + dy * t - s.y - 1.2) * .9, az + dz * t - s.z) < s.r * .82) return true; } return false; }

  // ---------------- stan meczu ----------------
  // sd[druzyna] – strona, po której gra: 'atk' podkłada, 'def' broni; ph: buy – zakupy, live – runda, end – po rundzie, over – koniec meczu
  const WINS = 8, HALF = 7, T_BUY = 8, T_RND = 105, T_BOMB = 38, T_PLANT = 3.1, T_DEF = 8;
  const SN = { atk: 'Terroryści', def: 'Antyterroryści' }, SE = { atk: 'Terrorists', def: 'Counter-Terrorists' };
  const G = { on: false, raf: 0, last: 0, t: 0, ph: 'off', pt: 0, rn: 0, sc: [0, 0], sd: ['atk', 'def'], ls: [0, 0], E: [], me: null, spec: 0, bomb: null, drops: [], nades: [], lvl: 2, run: false, fr: null, buyT: 0, fast: 1, flash: 0, tb: {} };
  const NAMES = ['Bolo', 'Maniek', 'Siwy', 'Kojak', 'Lolo', 'Ziutek', 'Bodzio', 'Kazik', 'Tolek', 'Gustaw', 'Majster', 'Fazi'];
  const cur = e => e.sl === 4 ? (e.nd.length ? { k: e.nd[Math.min(e.ni, e.nd.length - 1)] } : null) : e.sl === 5 ? (e.bomb ? { k: 'bomba' } : null) : e.w[e.sl];
  const side = e => G.sd[e.tm], camE = () => { const m = G.me; if (!m) return null; if (m.alive) return m; const L = G.E.filter(e => e.alive && e.tm === m.tm); return L.length ? L[G.spec % L.length] : m; };
  const eyeH = e => 1.62 - e.cr * .52, hgt = e => STAND - e.cr * (STAND - CROUCH), mk = k => ({ k, mag: WP[k].mag || 0, res: WP[k].res || 0 });

  function newEnt(n, tm, bot) { return { n, tm, me: !bot, bot: bot ? { skill: 1 } : null, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, cr: 0, gr: true, hp: 100, ar: 0, hel: false, kit: false, alive: false, money: 800, w: [null, null, null, mk('noz')], nd: [], ni: 0, sl: 2, ls: 3, bomb: false, cd: 0, rel: 0, heat: 0, shotT: -9, dT: 0, k: 0, d: 0, blind: 0, act: 0, stepD: 0, zoom: 0, cmd: {}, ch: null, fdir: 1, dmgBy: {} }; }
  function reset(e) { e.w[1] = null; e.w[2] = mk('p9'); e.nd = []; e.ar = 0; e.hel = e.kit = false; }
  function startMatch() {
    clearWorld(); G.E = []; G.rn = 0; G.sc = [0, 0]; G.ls = [0, 0]; G.lvl = SET.lvl; const s = SET.side === 'los' ? pick(['atk', 'def']) : SET.side; G.sd = s === 'atk' ? ['atk', 'def'] : ['def', 'atk'];
    const nm = NAMES.slice().sort(() => Math.random() - .5); G.me = newEnt(typeof user !== 'undefined' && user && typeof cap === 'function' ? cap(user).slice(0, 14) : 'Ty', 0, false); G.E.push(G.me);
    for (let i = 0; i < 9; i++) G.E.push(newEnt(nm[i], i < 4 ? 0 : 1, true)); G.E.forEach(e => { reset(e); if (e.bot) e.bot.skill = rnd(.85, 1.15); }); makeChars(); ST.g++; saveSet(); newRound();
  }
  function makeChars() { G.E.forEach(e => { if (e.ch) scene.remove(e.ch.g); e.ch = makeChar(side(e)); scene.add(e.ch.g); }); }
  function clearWorld() { G.drops.forEach(d => scene.remove(d.m)); G.nades.forEach(d => scene.remove(d.m)); FX.sm.forEach(s => s.p.forEach(a => scene.remove(a.m))); FX.sm = []; G.drops = []; G.nades = []; if (G.bomb && G.bomb.m) scene.remove(G.bomb.m); G.bomb = null; (G.E || []).forEach(e => { if (e.ch && !G.keep) scene.remove(e.ch.g); }); if (FX.dc) { const z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 140; i++) FX.dc.setMatrixAt(i, z); FX.dc.instanceMatrix.needsUpdate = true; } }
  function newRound() {
    G.keep = true; clearWorld(); G.keep = false; G.rn++;
    if (G.rn === HALF + 1) { G.sd.reverse(); G.ls = [0, 0]; G.E.forEach(e => { e.money = 800; reset(e); }); makeChars(); big('Zmiana stron', 'Grasz teraz jako ' + SN[side(G.me)]); }
    G.E.forEach(e => { if (!e.alive) reset(e); }); // kto zginął, zaczyna od pistoletu
    for (const s of ['atk', 'def']) { // rozstawienie na starcie
      const r = M[s], L = G.E.filter(e => side(e) === s), P = []; for (let z = r[1]; z < r[1] + r[3]; z += 2) for (let x = r[0]; x < r[0] + r[2]; x += 2) if (navOk[ci(x, z)] && clear(x + .5, z + .5, 0, 1.8, .1)) P.push([x + .5, z + .5]); P.sort(() => Math.random() - .5); const o = mid(M[s === 'atk' ? 'def' : 'atk']);
      L.forEach((e, i) => { const p = P[i % P.length]; Object.assign(e, { x: p[0], z: p[1], y: 0, vx: 0, vy: 0, vz: 0, hp: 100, alive: true, bomb: false, cd: 0, rel: 0, heat: 0, cr: 0, blind: 0, act: 0, zoom: 0, pitch: 0, yaw: Math.atan2(-(o.x - p[0]), -(o.z - p[1])), cmd: {}, dmgBy: {} }); e.w.forEach(w => { if (w && WP[w.k].mag) { w.mag = WP[w.k].mag; w.res = WP[w.k].res; } }); e.sl = e.w[1] ? 1 : 2; if (e.ch) { e.ch.fall = 0; if (e.ch.w) e.ch.w.visible = true; } });
    }
    const A = G.E.filter(e => side(e) === 'atk'), b = pick(A); b.bomb = true; G.bomb = { st: 'carry', by: b }; G.ph = 'buy'; G.pt = T_BUY; G.buyT = T_BUY + 15; G.fast = 1; G.plN = 0; G.bo = []; tbNew(); G.E.forEach(e => { if (e.bot) { botBuy(e); botNew(e); } });
    snd('start'); if (G.me.bomb) note('Masz bombę. Podłóż ją w miejscu A albo B.'); hudAll();
  }
  function endRound(win, why) { // win – strona, która wygrała
    if (G.ph !== 'live') return; G.ph = 'end'; G.pt = 5.5; const tm = G.sd.indexOf(win); G.sc[tm]++;
    G.E.forEach(e => { if (e.tm === tm) e.money += why === 'bomba' || why === 'rozbr' ? 3500 : 3250; else { e.money += 1400 + 500 * Math.min(4, G.ls[e.tm]) + (side(e) === 'atk' && G.plN ? 800 : 0); } e.money = Math.min(16000, e.money); }); G.ls[tm] = 0; G.ls[1 - tm]++;
    const w = tm === G.me.tm; snd(w ? 'win' : 'lose'); big({ bomba: 'Target Successfully Bombed!', rozbr: 'The bomb has been defused!', czas: 'Target has been saved!', kill: SE[win] + ' Win!' }[why], G.sc[G.me.tm] + ' : ' + G.sc[1 - G.me.tm], win); voice(why === 'rozbr' ? 'Bomb has been defused' : SE[win].replace('-', ' ') + ' win');
    if (G.sc[tm] >= WINS) { G.over = w; ST.w += w ? 1 : 0; saveSet(); }
  }
  function checkEnd() {
    if (G.ph !== 'live') return; const a = G.E.some(e => e.alive && side(e) === 'atk'), d = G.E.some(e => e.alive && side(e) === 'def'), pl = G.bomb && G.bomb.st === 'plant';
    if (!d) endRound('atk', 'kill'); else if (!a && !pl) endRound('def', 'kill');
  }

  // ---------------- zakupy ----------------
  const inBuy = e => e.alive && (G.ph === 'buy' || (G.ph === 'live' && G.buyT > 0)) && inZone(M[side(e)], e.x, e.z, 5);
  function buy(e, it) {
    if (it === 'kar') it = side(e) === 'atk' ? 'kiel' : 'szab'; if (!inBuy(e)) return false; let p = WP[it] ? WP[it].pr : GEAR[it] && GEAR[it][1]; if (!p) return false;
    if (it === 'helm' && e.ar >= 100) p = 350; if ((it === 'vest' && e.ar >= 100) || (it === 'helm' && e.ar >= 100 && e.hel) || (it === 'kit' && (e.kit || side(e) !== 'def'))) return false; if (WP[it] && WP[it].sl < 3 && e.w[WP[it].sl] && e.w[WP[it].sl].k === it) return false;
    if (WP[it] && WP[it].sl === 4 && (e.nd.length >= 4 || e.nd.filter(n => n === it).length >= (it === 'fl' ? 2 : 1))) return false; if (e.money < p) return false; e.money -= p; if (e.me) G.bo.push([it, p]);
    if (it === 'vest') e.ar = 100; else if (it === 'helm') { e.ar = 100; e.hel = true; } else if (it === 'kit') e.kit = true; else if (WP[it].sl === 4) e.nd.push(it); else { const s = WP[it].sl; if (e.w[s] && (s === 1)) dropW(e, s); e.w[s] = mk(it); sel(e, s, true); } if (e.me) snd('buy'); return true;
  }
  function refund(e, it) { // zwrot rzeczy kupionej w tej rundzie
    const i = G.bo.findIndex(b => b[0] === it); if (i < 0 || !inBuy(e)) return false; const w = WP[it]; if (w && w.sl < 3) { const c = e.w[w.sl]; if (!c || c.k !== it || c.mag < w.mag) return false; e.w[w.sl] = w.sl === 2 ? mk('p9') : null; sel(e, e.w[1] ? 1 : 2, true); } else if (w) { const k = e.nd.indexOf(it); if (k < 0) return false; e.nd.splice(k, 1); if (e.sl === 4) sel(e, e.w[1] ? 1 : 2, true); } else if (it === 'kit') e.kit = false; else { if (e.ar < 100) return false; if (it === 'helm') { e.hel = false; if (G.bo[i][1] > 400) e.ar = 0; } else { if (e.hel) return false; e.ar = 0; } }
    e.money += G.bo[i][1]; G.bo.splice(i, 1); snd('buy'); return true;
  }
  function botBuy(e) {
    const m = () => e.money, p = !e.w[1]; if (p) { if (m() >= 5900 && Math.random() < .22) buy(e, 'grzm'); else if (m() >= (side(e) === 'atk' ? 3350 : 3550)) buy(e, m() > 5000 && Math.random() < .2 ? 'sok' : 'kar'); else if (G.rn > 1 && m() >= 2950 && Math.random() < .5) buy(e, pick(['zbik', 'zbik', 'kuna', 'jast'])); else if (G.rn > 1 && m() >= 2050 && Math.random() < .75) buy(e, pick(['pest', 'pest', 'szer', 'locha', 'jast'])); else if (G.rn > 1 && m() < 3500 && Math.random() < .5) buy(e, pick(['ody', 'lasi', 'tur'])); }
    if (m() >= 1000 && (G.rn > 1 || Math.random() < .4) && (e.w[1] || m() > 2500 || G.rn === 1)) buy(e, 'helm') || buy(e, 'vest'); else if (m() >= 650 && G.rn === 1) buy(e, 'vest'); if (side(e) === 'def' && m() >= 400 && G.rn > 1 && Math.random() < .5) buy(e, 'kit'); for (const n of ['he', 'fl']) if (m() > 900 && Math.random() < .5) buy(e, n); sel(e, e.w[1] ? 1 : 2, true);
  }

  // ---------------- wybór broni, upuszczanie, podnoszenie ----------------
  function sel(e, s, force) { if (s === 4 && !e.nd.length) return; if (s === 5 && !e.bomb) return; if (s < 4 && !e.w[s]) return; if (e.sl === s && !force) { if (s === 4 && e.nd.length > 1) e.ni = (e.ni + 1) % e.nd.length; else return; } else { if (e.sl !== s) e.ls = e.sl; e.ni = 0; } e.sl = s; e.rel = 0; e.zoom = 0; e.cd = Math.max(e.cd, .42); e.heat = 0; e.drawT = G.t; if (e.me) snd('click'); }
  function dropM(k, w, x, y, z, vx, vz) { const m = gunModel(k); m.rotation.set(0, Math.random() * 6, k === 'bomba' ? 0 : Math.PI / 2); m.scale.setScalar(k === 'bomba' ? 1.2 : 1.15); scene.add(m); const d = { k, w, x, y, z, vx, vy: 2, vz, m, t: G.t }; G.drops.push(d); return d; }
  function dropW(e, s) { const w = e.w[s]; if (!w || s > 2) return; e.w[s] = null; dropM(w.k, w, e.x, e.y + 1, e.z, -Math.sin(e.yaw) * 3 + rnd(-.5, .5), -Math.cos(e.yaw) * 3 + rnd(-.5, .5)); if (e.sl === s) sel(e, e.w[1] ? 1 : e.w[2] ? 2 : 3, true); }
  function dropBomb(e) { if (!e.bomb) return; e.bomb = false; if (e.sl === 5) sel(e, e.w[1] ? 1 : e.w[2] ? 2 : 3, true); const d = dropM('bomba', null, e.x, e.y + .8, e.z, -Math.sin(e.yaw) * 2.5, -Math.cos(e.yaw) * 2.5); G.bomb = { st: 'drop', d }; if (side(G.me) === 'atk') note('Bomba upuszczona'); }
  function dropsTick(dt) {
    for (let i = G.drops.length - 1; i >= 0; i--) {
      const d = G.drops[i]; if (d.y > 0 || d.vy) { d.vy -= 14 * dt; const nx = d.x + d.vx * dt, nz = d.z + d.vz * dt; if (clear(nx, nz, d.y, .1, .05)) { d.x = nx; d.z = nz; } else d.vx = d.vz = 0; const g = ground(d.x, d.z, d.y + .3); d.y += d.vy * dt; if (d.y <= g + .03) { d.y = g + .03; d.vy = d.vx = d.vz = 0; } d.m.position.set(d.x, d.y + (d.k === 'bomba' ? .06 : .02), d.z); }
      if (G.t - d.t < .7) continue;
      for (const e of G.E) { if (!e.alive || hyp(e.x - d.x, e.z - d.z) > .95 || Math.abs(e.y - d.y) > 1.2) continue;
        if (d.k === 'bomba') { if (side(e) !== 'atk') continue; e.bomb = true; G.bomb = { st: 'carry', by: e }; if (e.me) { note('Masz bombę'); snd('buy'); } }
        else { const s = WP[d.k].sl; if (e.w[s]) { if (!(e.me && e.cmd.use && !e.swp && s === 1) && !(e.bot && s === 1 && WP[d.k].pr > (WP[e.w[s].k].pr || 0) + 600)) continue; e.swp = true; dropW(e, s); } e.w[s] = d.w; if (e.me) snd('click'); if (e.bot || s === 1) sel(e, s, true); }
        scene.remove(d.m); G.drops.splice(i, 1); break; }
    }
  }

  // ---------------- ruch ----------------
  function moveEnt(e, dt) {
    const c = e.cmd, w = cur(e), frz = G.ph === 'buy' || e.act > 0; e.cr = clamp(e.cr + (c.cr || (e.cr > .05 && !clear(e.x, e.z, e.y, STAND, .1)) ? dt : -dt) * 6, 0, 1);
    let ms = 5.75 * (w ? WP[w.k].spd : 1) * (e.zoom ? .55 : 1); if (c.walk) ms *= .52; ms *= 1 - e.cr * .62; if (G.t - e.dT < .25) ms *= .55; if (frz) ms = 0;
    const s = Math.sin(e.yaw), k = Math.cos(e.yaw); let wx = -s * (c.f || 0) + k * (c.s || 0), wz = -k * (c.f || 0) - s * (c.s || 0); const wl = hyp(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
    if (e.gr) { const sp = hyp(e.vx, e.vz), dr = Math.max(sp, 1.6) * 6.2 * dt, f = sp > 0 ? Math.max(0, sp - dr) / sp : 0; e.vx *= f; e.vz *= f; }
    if (wl > 0 && ms > 0) { const L = hyp(wx, wz), ux = wx / L, uz = wz / L, tgt = ms * Math.min(1, L), lim = e.gr ? tgt : Math.min(tgt, .9), add = lim - (e.vx * ux + e.vz * uz); if (add > 0) { const a = Math.min(add, (e.gr ? 11 : 9) * tgt * dt); e.vx += ux * a; e.vz += uz * a; } }
    if (c.jump && e.gr && !frz && !e.jh) { e.vy = 6.1; e.gr = false; e.jh = true; } if (!c.jump) e.jh = false;
    const h = hgt(e), st = e.gr ? STEP : .18; let nx = e.x + e.vx * dt, nz = e.z + e.vz * dt;
    if (clear(nx, e.z, e.y, h, st)) e.x = nx; else e.vx = 0; if (clear(e.x, nz, e.y, h, st)) e.z = nz; else e.vz = 0;
    const g = ground(e.x, e.z, e.y + st + .01);
    if (e.gr) { if (g > e.y) { e.sm = (e.sm || 0) + g - e.y; e.y = g; } else if (g < e.y - STEP) { e.gr = false; e.vy = 0; } else if (g < e.y) { e.sm = (e.sm || 0) + g - e.y; e.y = g; } }
    if (!e.gr) { e.vy -= 16.2 * dt; const ny = e.y + e.vy * dt; if (e.vy > 0 && !clear(e.x, e.z, ny, h, .18)) e.vy = 0; else e.y = ny; if (e.vy <= 0 && e.y <= g) { if (e.vy < -9.5) hurt(e, null, Math.round((-e.vy - 9.5) * 11), 'upadek', false); if (e.vy < -3) { snd('step', e.x, e.z, .8); e.land = Math.min(.12, -e.vy * .012); } e.y = g; e.vy = 0; e.gr = true; } }
    e.sm = (e.sm || 0) * Math.exp(-dt * 13); e.land = (e.land || 0) * Math.exp(-dt * 9); const sp = hyp(e.vx, e.vz); if (e.gr && sp > 3.4 && e.cr < .4) { e.stepD += sp * dt; if (e.stepD > 2.15) { e.stepD = 0; snd('step', e.x, e.z, e.me ? .28 : .75); hear(e, 15, .5); } }
  }
  // postacie nie wchodzą w siebie
  function sepTick() { const L = G.E; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (!a.alive || !b.alive || Math.abs(a.y - b.y) > 1.6) continue; const dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz) || .01; if (d < .7) { const p = (.7 - d) / 2, ux = dx / d, uz = dz / d; if (clear(a.x - ux * p, a.z - uz * p, a.y, hgt(a), .3)) { a.x -= ux * p; a.z -= uz * p; } if (clear(b.x + ux * p, b.z + uz * p, b.y, hgt(b), .3)) { b.x += ux * p; b.z += uz * p; } } } }

  // ---------------- strzelanie ----------------
  // trafienie postaci: głowa – kula, tułów i nogi – walce
  function hitEnt(e, ox, oy, oz, dx, dy, dz, max) {
    const h = hgt(e), hx = e.x - Math.sin(e.yaw) * .06, hz = e.z - Math.cos(e.yaw) * .06, hy = e.y + h - .15; let best = max, part = 0;
    { const cx = ox - hx, cy = oy - hy, cz = oz - hz, b = cx * dx + cy * dy + cz * dz, c = cx * cx + cy * cy + cz * cz - .155 * .155, D = b * b - c; if (D > 0) { const t = -b - Math.sqrt(D); if (t > 0 && t < best) { best = t; part = 3; } } }
    const a = dx * dx + dz * dz; if (a > 1e-6) for (const [r, y0, y1, p] of [[.27, h * .46, h - .27, 2], [.21, 0, h * .46, 1]]) { const cx = ox - e.x, cz = oz - e.z, b = (cx * dx + cz * dz) / a, c = (cx * cx + cz * cz - r * r) / a, D = b * b - c; if (D <= 0) continue; const t = -b - Math.sqrt(D), y = oy + dy * t - e.y; if (t > 0 && t < best && y >= y0 && y <= y1) { best = t; part = p; } }
    return part ? { t: best, part } : null;
  }
  function aimDir(yaw, pitch) { const c = Math.cos(pitch); return [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c]; }
  const recY = (W2, h) => Math.min(h, 9) * W2.rc * D2 * .62, recX = (W2, h) => h > 5 ? Math.sin((h - 5) * .62) * W2.rc * D2 * 1.5 : Math.sin(h * 1.3) * W2.rc * D2 * .2;
  function spread(e, W2) { const sp = hyp(e.vx, e.vz), m = clamp((sp - 1.6) / 3.4, 0, 1); let s = W2.sp * (W2.sc ? (e.zoom ? .012 : 1) : 1 - e.cr * .3) + W2.mv * m * m * (e.zoom ? .7 : 1) + (e.gr ? 0 : .09) + Math.min(e.heat, 12) * .0011 * (W2.sl === 1 ? 1 : 2.2); return s; }
  function fire(e) {
    const w = cur(e); if (!w) return; const W2 = WP[w.k];
    if (w.k === 'noz') { e.cd = W2.rate; e.shotT = G.t; snd('knife', e.x, e.z, .7); const [dx, dy, dz] = aimDir(e.yaw, e.pitch); let b = null; for (const o of G.E) if (o.alive && o.tm !== e.tm) { const ex = o.x - e.x, ez = o.z - e.z, d = hyp(ex, ez); if (d < 1.75 && (ex * dx + ez * dz) / (d || 1) > .72 && Math.abs(o.y - e.y) < 1.4 && los(e.x, e.y + eyeH(e), e.z, o.x, o.y + 1, o.z)) b = o; } if (b) { const bk = -Math.sin(b.yaw) * dx - Math.cos(b.yaw) * dz > .55; snd('stab', b.x, b.z); hurt(b, e, bk ? 150 : W2.dmg, 'noz', false); } else { const r = ray(e.x, e.y + eyeH(e), e.z, dx, dy, dz, 1.6); if (r) snd('wall', e.x, e.z, .8); } return; }
    if (w.mag <= 0) { if (e.me && !e.dry) { snd('dry'); e.dry = true; } reload(e); return; } w.mag--; e.cd = W2.rate + Math.min(0, e.cd); e.shotT = G.t; e.sn = (e.sn || 0) + 1; if (W2.pump) snd('pump', e.x, e.z, .8); if (w.k !== 'tur') casing(e); if (e.rel) e.rel = 0; const ox = e.x, oy = e.y + eyeH(e), oz = e.z, S = spread(e, W2), n = W2.pel || 1; snd('s_' + w.k, e.x, e.z, e.me ? .8 : 1); hear(e, 42, 1);
    const ry = e.yaw - recX(W2, e.heat), rp = e.pitch + recY(W2, e.heat); let hitAny = 0; const mz = muzzle(e);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * S, [dx, dy, dz] = aimDir(ry + Math.cos(a) * r, clamp(rp + Math.sin(a) * r, -1.55, 1.55)), wl = ray(ox, oy, oz, dx, dy, dz, 200), wt = wl ? wl.t : 200, wn = wl && { nx: wl.nx, ny: wl.ny, nz: wl.nz }, wc = wl && wl.c; let b = null, bh = null;
      for (const o of G.E) if (o.alive && o !== e && o.tm !== e.tm) { const h = hitEnt(o, ox, oy, oz, dx, dy, dz, bh ? bh.t : wt); if (h) { b = o; bh = h; } } const t = bh ? bh.t : wt, X = ox + dx * t, Y = oy + dy * t, Z = oz + dz * t;
      if (i < 4 && (n > 1 ? i < 3 : Math.random() < .75)) tracer(mz.x, mz.y, mz.z, X, Y, Z);
      if (b) { hitAny = Math.max(hitAny, bh.part); let d = W2.dmg * Math.pow(W2.ro, t / 12.7) * [0, .75, 1, 4][bh.part]; if (i < 4) blood(X, Y, Z, dx, dy, dz); hurt(b, e, d, w.k, bh.part === 3); } else if (wl) { impact(X, Y, Z, wn, wc, n > 1 ? .5 : 1); if (i === 0) snd(hitS(wc), X, Z, .8); }
    }
    if (e.me && hitAny) { snd(hitAny === 3 ? 'head' : 'hit'); if (G.hm !== G.t) G.hmk = hitAny === 3 ? 1 : 0; G.hm = G.t; } e.heat += W2.pel || W2.sc ? 1 : 1; if (W2.sc) { e.zoomW = e.zoom; e.zoom = 0; } flashAt(e, mz);
  }
  function muzzle(e) { if (e === camE() && G.vm) { const m = G.vm.userData.m; const s = Math.sin(e.yaw), k = Math.cos(e.yaw), p = Math.sin(e.pitch), cp = Math.cos(e.pitch), f = .75, r = e.zoom ? 0 : .13, d = -.12; return { x: e.x - s * cp * f + k * r, y: e.y + eyeH(e) + p * f + d, z: e.z - k * cp * f - s * r }; } const [dx, dy, dz] = aimDir(e.yaw, e.pitch); return { x: e.x + dx * .85 + Math.cos(e.yaw) * .1, y: e.y + eyeH(e) - .2 + dy * .85, z: e.z + dz * .85 - Math.sin(e.yaw) * .1 }; }
  function flashAt(e, m) { if (G.fl) { G.fl.position.set(m.x, m.y + .05, m.z); G.flT = .05; } if (e === camE()) { G.mf = .038; if (!e.zoom) { const f = aimDir(e.yaw, e.pitch); puff(m.x + f[0] * .15, m.y, m.z + f[2] * .15, { l: rnd(.35, .6), s: .07, gr: .55, o: .13, c: '#cfcfcf', vx: f[0] * 1.4 + e.vx * .8, vy: .35, vz: f[2] * 1.4 + e.vz * .8 }); } } else puff(m.x, m.y, m.z, { l: .06, s: .55, gr: 0, o: 1, c: '#ffd27a', add: 1 }); }
  function reload(e) { const w = cur(e); if (!w || !WP[w.k].rel || e.rel > 0 || w.mag >= WP[w.k].mag || w.res <= 0) return; e.rel = WP[w.k].rel; e.rel0 = G.t; e.zoom = 0; snd('rel1', e.x, e.z, .7); }
  function hurt(e, by, d, k, head) {
    if (!e.alive || G.ph === 'buy') return; const W2 = WP[k]; d = Math.round(d); if (e.ar > 0 && k !== 'upadek' && k !== 'bomba' && (!head || e.hel)) { const p = W2 && W2.pen ? W2.pen : .6, t = Math.max(1, Math.round(d * p)); e.ar = Math.max(0, e.ar - Math.round((d - t) * .5)); d = t; }
    if (d <= 0) return; e.hp -= d; e.dT = G.t; e.fls = Math.random() < .5 ? -1 : 1; if (by) e.dmgBy[by.n] = (e.dmgBy[by.n] || 0) + d; if (e.me) { snd('hurt'); if (by) { G.dmg = { t: G.t, a: Math.atan2(-(by.x - e.x), -(by.z - e.z)) }; } G.red = 1; } if (e.bot && by && by.tm !== e.tm) { e.bot.hurtBy = by; e.bot.hurtT = G.t; }
    if (e.hp <= 0) die(e, by, k, head);
  }
  function die(e, by, k, head) {
    e.hp = 0; e.alive = false; e.d++; e.zoom = 0; e.act = 0; e.fdir = by ? (-Math.sin(e.yaw) * (by.x - e.x) - Math.cos(e.yaw) * (by.z - e.z) > 0 ? 1 : -1) : 1; e.vx = e.vz = 0; if (e.ch) { e.ch.fall = 0; }
    if (e.y > 0) e.y = ground(e.x, e.z, e.y + .1); if (e.bomb) dropBomb(e); const s = e.w[1] ? 1 : e.w[2] && e.w[2].k !== 'p9' ? 2 : 0; if (s) { const w = e.w[s]; e.w[s] = null; dropM(w.k, w, e.x, e.y + .9, e.z, rnd(-1, 1), rnd(-1, 1)); }
    if (by && by !== e) { by.k += by.tm === e.tm ? -1 : 1; if (by.tm !== e.tm) by.money = Math.min(16000, by.money + ((WP[k] && WP[k].rw) || 300)); if (by.me) { ST.k++; killMsg(e, head, (WP[k] && WP[k].rw) || 300); } } if (e.me) { ST.d++; G.killer = by && by !== e ? by.n : ''; G.spec = 0; saveSet(); } feed(by, e, k, head); if (by && by.bot && by.tm === G.me.tm && by.tm !== e.tm && Math.random() < .35) radio(by, 'Enemy down.');
    if (side(e) === side(G.me) && e.bot && G.ph === 'live') G.tb.lost = G.t; checkEnd();
  }

  // ---------------- granaty ----------------
  function throwN(e, k, pow = 1) {
    const i = e.nd.indexOf(k); if (i < 0) return; e.nd.splice(i, 1); const [dx, dy, dz] = aimDir(e.yaw, clamp(e.pitch + .14, -1.5, 1.5)), v = 15.5 * pow, m = gunModel(k); scene.add(m); if (e.tm === G.me.tm) radio(e, 'Fire in the hole!', !e.me || 1); G.nades.push({ k, by: e, x: e.x + dx * .4, y: e.y + eyeH(e) + .05, z: e.z + dz * .4, vx: dx * v + e.vx * .7, vy: dy * v + 1, vz: dz * v + e.vz * .7, t: 0, m, rs: 0 }); snd('knife', e.x, e.z, .5); e.cd = .7; e.shotT = G.t; if (!e.nd.length || e.me) sel(e, e.w[1] ? 1 : 2, true);
  }
  function nadesTick(dt) {
    for (let i = G.nades.length - 1; i >= 0; i--) {
      const n = G.nades[i]; n.t += dt; n.vy -= 13 * dt; let v = hyp(n.vx, n.vy, n.vz), left = v * dt;
      for (let k = 0; k < 3 && left > 1e-4 && v > .05; k++) { const dx = n.vx / v, dy = n.vy / v, dz = n.vz / v, r = ray(n.x, n.y, n.z, dx, dy, dz, left + .05); if (!r) { n.x += dx * left; n.y += dy * left; n.z += dz * left; break; } const t = Math.max(0, r.t - .05); n.x += dx * t; n.y += dy * t; n.z += dz * t; left -= t; const d = n.vx * r.nx + n.vy * r.ny + n.vz * r.nz; if (d >= 0) break; if (-d > 1.5) snd('bounce', n.x, n.z, .8); n.vx = (n.vx - 1.45 * d * r.nx) * (r.ny ? .72 : .8); n.vy = n.vy - 1.42 * d * r.ny; n.vz = (n.vz - 1.45 * d * r.nz) * (r.ny ? .72 : .8); if (r.ny > 0 && Math.abs(n.vy) < .9) n.vy = 0; v = hyp(n.vx, n.vy, n.vz); }
      n.m.position.set(n.x, n.y, n.z); n.m.rotation.x += dt * v * 2; n.m.rotation.z += dt * v;
      if ((n.k === 'sm' && (n.t > 4 || (n.t > 1.4 && v < .9))) || (n.k !== 'sm' && n.t > 1.65)) { scene.remove(n.m); G.nades.splice(i, 1); if (n.k === 'he') boom(n.x, n.y, n.z, 9, 104, n.by, 'he'); else if (n.k === 'sm') { smokeAt(n.x, n.y, n.z); snd('smoke', n.x, n.z); } else flash(n); }
    }
  }
  function boom(x, y, z, r, dmg, by, k) {
    snd('boom', x, z, k === 'bomba' ? 2 : 1); const s = k === 'bomba' ? 4 : 1; puff(x, y + .4, z, { l: .22, s: 2.5 * s, gr: 3 * s, o: 1, c: '#fff0c0', add: 1 }); for (let i = 0; i < 10; i++) puff(x + rnd(-.5, .5) * s, y + .4, z + rnd(-.5, .5) * s, { l: rnd(.5, 1.1) * (s > 1 ? 1.8 : 1), s: .8 * s, gr: 2.2 * s, o: .75, c: i < 4 ? '#ff9a3c' : '#4c463f', vx: rnd(-3, 3) * s, vy: rnd(.5, 4) * s, vz: rnd(-3, 3) * s }); if (G.me) G.shake = Math.max(G.shake || 0, clamp(1 - hyp(camE().x - x, camE().z - z) / (r * 2.2), 0, 1));
    for (const e of G.E) if (e.alive) { const d = hyp(e.x - x, e.y + .9 - y, e.z - z); if (d < r && (k === 'bomba' || e === by || e.tm !== (by && by.tm))) { if (k === 'bomba' || los(x, y + .25, z, e.x, e.y + .9, e.z) || los(x, y + .25, z, e.x, e.y + 1.55, e.z)) hurt(e, by, dmg * Math.pow(1 - d / r, k === 'bomba' ? .7 : 1.15), k, false); } }
  }
  function flash(n) { snd('flash', n.x, n.z); puff(n.x, n.y + .1, n.z, { l: .12, s: 4, gr: 3, o: 1, c: '#ffffff', add: 1 }); for (const e of G.E) if (e.alive) { const ex = e.x, ey = e.y + eyeH(e), ez = e.z, d = hyp(ex - n.x, ey - n.y, ez - n.z); if (d > 30 || !los(n.x, n.y + .1, n.z, ex, ey, ez) || smoked(n.x, n.y, n.z, ex, ey, ez)) continue; const [dx, dy, dz] = aimDir(e.yaw, e.pitch), c = ((n.x - ex) * dx + (n.y - ey) * dy + (n.z - ez) * dz) / (d || 1), s = (c > .35 ? 1 : c > -.2 ? .5 : .16) * clamp(1.25 - d / 30, .1, 1); e.blind = Math.max(e.blind, 3.6 * s); if (e.me) G.flash = Math.max(G.flash, s * 1.5 + .1); } }

  // ---------------- bomba ----------------
  function bombTick(dt) {
    const b = G.bomb; if (!b || b.st !== 'plant') return; b.t -= dt; b.bp -= dt; if (b.bp <= 0 && b.t > 0) { b.bp = clamp(b.t / T_BOMB, .06, 1) * 1.05; snd('beep', b.x, b.z, 1.2); b.on = .1; } b.on -= dt; if (b.m.userData.led) b.m.userData.led.material = GMAT(b.on > 0 ? '#ff2a1a' : '#400806', b.on > 0 ? '#ff2010' : 0);
    if (b.t <= 0) { b.st = 'gone'; scene.remove(b.m); endRound('atk', 'bomba'); boom(b.x, b.y, b.z, 24, 380, null, 'bomba'); }
  }
  const canPlant = e => e.bomb && e.alive && e.gr && G.ph === 'live' && siteOf(e.x, e.z, 0), canDef = e => side(e) === 'def' && e.alive && e.gr && (G.ph === 'live') && G.bomb && G.bomb.st === 'plant' && hyp(e.x - G.bomb.x, e.z - G.bomb.z) < 1.5 && Math.abs(e.y - G.bomb.y) < 1.2;
  function useTick(e, dt) { // podkładanie i rozbrajanie: trzeba trzymać przycisk
    const u = e.cmd.use || (e.sl === 5 && e.cmd.fire);
    if (u && canPlant(e)) { if (!e.act) { e.actT = T_PLANT; if (e.me) snd('plant'); } e.act += dt; if (e.act >= T_PLANT) { e.act = 0; e.bomb = false; if (e.sl === 5) sel(e, e.w[1] ? 1 : 2, true); const m = gunModel('bomba'); m.scale.setScalar(1.2); m.position.set(e.x, e.y + .07, e.z); scene.add(m); G.bomb = { st: 'plant', x: e.x, y: e.y, z: e.z, t: T_BOMB, bp: 0, on: 0, m, by: e, s: siteOf(e.x, e.z, 1) }; G.plN = 1; e.money = Math.min(16000, e.money + 300); snd('plant', e.x, e.z); big('The bomb has been planted!', '', 'atk'); voice('Bomb has been planted'); G.E.forEach(o => { if (o.bot) o.bot.think = 0; }); } }
    else if (u && canDef(e)) { const n = e.kit ? T_DEF / 2 : T_DEF; if (!e.act) { e.actT = n; snd('defuse', e.x, e.z); } e.act += dt; if (e.act >= n) { e.act = 0; G.bomb.st = 'safe'; e.money = Math.min(16000, e.money + 300); snd('defuse', e.x, e.z); endRound('def', 'rozbr'); } }
    else e.act = 0;
  }

  function click() { // kliknięcie: strzał w tej samej chwili, bez czekania na następną klatkę
    const e = G.me, w = cur(e), W2 = w && WP[w.k]; if (!G.run || !e.alive || !w) return; e.bufT = G.t; e.pf = true; if (G.ph === 'buy' || e.act > 0 || W2.thr || w.k === 'bomba' || e.cd > 0 || (e.rel > 0 && w.mag <= 0)) return; e.fh = true; e.bufT = -9; fire(e);
  }
  function weaponTick(e, dt) {
    e.cd = Math.max(-dt, e.cd - dt); e.blind = Math.max(0, e.blind - dt); const w = cur(e), W2 = w && WP[w.k], c = e.cmd; if (!w) { sel(e, e.w[1] ? 1 : e.w[2] ? 2 : 3, true); return; } if (G.t - e.shotT > .16) e.heat = Math.max(0, e.heat - dt * (e.heat > 4 ? 17 : 11));
    if (e.rel > 0) { const b = e.rel; e.rel -= dt; if (b > .5 && e.rel <= .5) snd('rel2', e.x, e.z, .7); if (e.rel <= 0) { e.rel = 0; const n = Math.min(W2.mag - w.mag, w.res); w.mag += n; w.res -= n; } }
    if (!c.fire) { e.dry = false; if (e.pin) { const k = e.pin; e.pin = ''; if (G.ph !== 'buy') throwN(e, k); return; } e.fh = false; }
    if (G.ph === 'buy' || e.act > 0) return; if (W2.thr) { if (c.fire && e.cd <= 0 && !e.pin) { e.pin = w.k; if (e.me) snd('click'); } return; } if (w.k === 'bomba') return;
    if (e.me && c.fire && !e.pf) e.bufT = G.t; e.pf = c.fire; if ((c.fire || G.t - (e.bufT || -9) < .16) && e.cd <= 0 && !(e.rel > 0 && w.mag <= 0) && (W2.au || !e.fh || (e.me && G.t - (e.bufT || -9) < .16) || w.k === 'noz')) { e.fh = true; e.bufT = -9; fire(e); } if (c.rel) reload(e); if (e.zoomW && e.cd <= 0 && !e.rel) { e.zoom = e.zoomW; e.zoomW = 0; }
  }

  // ---------------- boty ----------------
  // re – czas reakcji (s), tu – obrót (°/s), er / mi – błąd celowania na początku i po chwili (°), hs – jak często celuje w głowę
  const LV = { 1: { n: 'Łatwy', re: .8, tu: 210, er: 6, mi: 2, hs: .06 }, 2: { n: 'Średni', re: .48, tu: 340, er: 3.8, mi: 1.1, hs: .25 }, 3: { n: 'Trudny', re: .27, tu: 540, er: 2.3, mi: .55, hs: .45 } };
  let SP = {};
  // miejsca do pilnowania: przy osłonie, z widokiem na drogę, którą przyjdzie przeciwnik
  function makeSpots() {
    const find = (cx, cz, r, foe, n) => { const O = [], F = mid(M[foe]); for (let k = 0; k < 260 && O.length < n; k++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r, x = Math.floor(cx + Math.cos(a) * d), z = Math.floor(cz + Math.sin(a) * d); if (!inM(x, z) || !navOk[ci(x, z)] || (k < 170 && !navPen[ci(x, z)]) || O.some(o => hyp(o.x - x, o.z - z) < 2.6)) continue; const P = path(x + .5, z + .5, F.x, F.z); if (!P || P.length < 8) continue; const y = floorY[ci(x, z)] + 1.5; let L = null; for (let i = 5; i < Math.min(P.length, 46); i++) if (los(x + .5, y, z + .5, P[i].x, 1.4, P[i].z)) L = P[i]; if (!L || hyp(L.x - x, L.z - z) < 5) continue; O.push({ x: x + .5, z: z + .5, lx: L.x, lz: L.z }); } return O; };
    SP = {}; for (const s of ['A', 'B']) { const c = mid(M[s]); SP[s] = { def: find(c.x, c.z, 10, 'atk', 9), atk: find(c.x, c.z, 11, 'def', 9) }; if (!SP[s].def.length) SP[s].def = [{ x: c.x, z: c.z, lx: c.x, lz: c.z + 5 }]; if (!SP[s].atk.length) SP[s].atk = SP[s].def; }
    const a = mid(M.def), b = mid(M.atk), P = path(a.x, a.z, b.x, b.z) || [a], m = P[Math.floor(P.length * .36)]; SP.mid = { def: find(m.x, m.z, 8, 'atk', 5) }; if (!SP.mid.def.length) SP.mid = SP.A;
  }
  function tbNew() { const s = pick(['A', 'B']), z = M[s], C = []; for (let j = z[1] + 1; j < z[1] + z[3] - 1; j++) for (let i = z[0] + 1; i < z[0] + z[2] - 1; i++) if (navOk[ci(i, j)]) C.push({ x: i + .5, z: j + .5 }); G.tb = { s, pl: pick(C), al: null, info: { atk: null, def: null } }; let i = 0; G.E.filter(e => e.bot && side(e) === 'def').sort(() => Math.random() - .5).forEach(e => { e.post = ['A', 'B', 'mid', 'A', 'B'][i++]; }); }
  const plantAt = s => { if (G.tb.s === s) return G.tb.pl; const z = M[s]; let p = mid(z); const n = nearNav(p.x, p.z); p = { x: n % W + .5, z: ((n / W) | 0) + .5 }; return p; };
  function botNew(e) { const b = e.bot; Object.assign(b, { P: null, i: 0, gx: -1, gz: -1, tg: null, see: {}, seen: null, em: 5, ex: 0, ey: 0, ew: 0, think: rnd(0, .3), per: Math.random() * .1, hold: null, via: null, stk: 0, st: 0, px: e.x, pz: e.z, hurtT: -9, hurtBy: null, heard: null, th: null, wait: 0, str: 0, strT: 0, lk: rnd(0, 6), pause: 0 }); if (side(e) === 'atk') { const v = M.via[G.tb.s]; b.via = Math.random() < .45 ? v[0] : pick(v); b.wait = e.bomb ? 2.5 : rnd(0, 1.2); } }
  function hear(from, r, p) { for (const e of G.E) if (e.bot && e.alive && e.tm !== from.tm && hyp(e.x - from.x, e.z - from.z) < r && Math.random() < p) e.bot.heard = { x: from.x, z: from.z, t: G.t }; }
  function canSee(e, o, all) {
    const dx = o.x - e.x, dz = o.z - e.z, d = hyp(dx, dz); if (d > 95) return false; if (!all && d > 3) { const a = Math.abs(wrap(Math.atan2(-dx, -dz) - e.yaw)); if (a > 58 * D2) return false; }
    const ey = e.y + eyeH(e), h = hgt(o); if (!los(e.x, ey, e.z, o.x, o.y + h - .15, o.z) && !los(e.x, ey, e.z, o.x, o.y + h * .6, o.z)) return false; return !smoked(e.x, ey, e.z, o.x, o.y + 1.2, o.z);
  }
  function perceive(e) {
    const b = e.bot, L = LV[G.lvl]; let best = null, bd = 1e9; if (e.blind > .5) { b.see = {}; b.tg = null; return; }
    for (const o of G.E) if (o.alive && o.tm !== e.tm) {
      const hit = b.hurtBy === o && G.t - b.hurtT < 1.2; if (!canSee(e, o, hit)) { delete b.see[o.n]; continue; } if (b.see[o.n] === undefined) b.see[o.n] = G.t; const d = hyp(o.x - e.x, o.z - e.z);
      if (G.t - b.see[o.n] < L.re * b.skill * (hit ? .8 : 1) * (d > 40 ? 1.3 : 1) * (b.tg ? .5 : 1) * (b.done && !e.act ? .55 : 1)) continue; o.spT = G.t; const s = d - (o === b.tg ? 6 : 0) - (o.act ? 12 : 0); if (s < bd) { bd = s; best = o; } }
    if (best !== b.tg) { if (best) { b.em = L.er * b.skill * (b.done ? .7 : 1); b.head = Math.random() < L.hs; b.ew = 0; b.t0 = G.t; } b.tg = best; }
    if (best) { b.seen = { x: best.x, z: best.z, y: best.y, t: G.t }; const T1 = G.tb, me2 = side(e); T1.info[me2] = { x: best.x, z: best.z, t: G.t }; if (me2 === 'def') { const a = mid(M.A), c = mid(M.B), da = hyp(best.x - a.x, best.z - a.z), dc = hyp(best.x - c.x, best.z - c.z); if (Math.min(da, dc) < 30) T1.al = { s: da < dc ? 'A' : 'B', t: G.t, n: (T1.al && G.t - T1.al.t < 6 ? T1.al.n : 0) + 1 }; } }
  }
  function goal(e, x, z) { const b = e.bot; if (hyp(b.gx - x, b.gz - z) < .6 && b.P) return; b.gx = x; b.gz = z; b.P = path(e.x, e.z, x, z); b.i = 0; b.done = false; }
  function takeSpot(e, L) { const free = L.filter(s => !G.E.some(o => o !== e && o.bot && o.alive && o.tm === e.tm && o.bot.hold === s)); return pick(free.length ? free : L); }
  function botThink(e) { // co teraz robić
    const b = e.bot, s = side(e), B = G.bomb, T1 = G.tb, mates = G.E.filter(o => o.alive && o.tm === e.tm); b.use = false; b.run = true;
    const hold = (L, k) => { if (b.hk !== k || !b.hold || (b.done && G.t > b.ht)) { b.hk = k; b.hold = takeSpot(e, L); b.ht = G.t + rnd(12, 24); } goal(e, b.hold.x, b.hold.z); };
    if (s === 'atk') {
      if (B.st === 'plant') { b.via = null; const df = G.E.find(o => o.alive && o.tm !== e.tm && o.act > 0); if (df && hyp(e.x - B.x, e.z - B.z) < 30) return goal(e, B.x, B.z); if (B.t < 5) { const o = mid(M.atk); return goal(e, o.x, o.z); } return hold(SP[B.s].atk, 'p' + B.s); }
      if (B.st === 'drop') { const L = mates.filter(o => o.bot).sort((p, r) => hyp(p.x - B.d.x, p.z - B.d.z) - hyp(r.x - B.d.x, r.z - B.d.z)); if (L.indexOf(e) < 2) return goal(e, B.d.x, B.d.z); }
      if (B.st === 'carry' && B.by.me && siteOf(B.by.x, B.by.z, 7)) T1.s = siteOf(B.by.x, B.by.z, 7); if (G.pt < 40) b.via = null;
      if (b.via) { if (hyp(e.x - b.via[0], e.z - b.via[1]) < 3.5) b.via = null; else return goal(e, b.via[0], b.via[1]); }
      if (e.bomb) { const p = plantAt(T1.s); goal(e, p.x, p.z); if (siteOf(e.x, e.z) && (hyp(e.x - p.x, e.z - p.z) < 1.1 || (b.seen && G.t - b.seen.t < 6) || G.pt < 12)) b.use = true; return; } return hold(SP[T1.s].atk, 'a' + T1.s);
    }
    if (B.st === 'plant') {
      const need = (e.kit ? T_DEF / 2 : T_DEF) + .3, d = hyp(e.x - B.x, e.z - B.z), dfr = G.E.find(o => o.alive && o.tm === e.tm && o.act > 0); if (B.t < need && !e.act && B.t < 9 && !dfr) { const o = mid(M.def); return goal(e, o.x, o.z); }
      const L = mates.filter(o => o.bot).sort((p, r) => hyp(p.x - B.x, p.z - B.z) - hyp(r.x - B.x, r.z - B.z)), foes = G.E.some(o => o.alive && o.tm !== e.tm); if (!dfr ? (L[0] === e && (d < 14 || B.t < 22 || !foes)) || !foes : dfr === e) { goal(e, B.x, B.z); if (d < 1.3) b.use = true; return; } return hold(SP[B.s].def, 'd' + B.s);
    }
    let p = e.post || 'mid'; if (T1.al && G.t - T1.al.t < 14 && p !== T1.al.s) { if (p === 'mid' || (T1.al.n > 4 && G.E.filter(o => o.alive && o.bot && o.tm === e.tm && o.post === p).indexOf(e) === 0) || T1.al.n > 14) p = T1.al.s; } if (B.st === 'drop' && B.d && T1.info.def && G.t - T1.info.def.t < 20 && p === 'mid') return goal(e, B.d.x, B.d.z); return hold(SP[p].def, 'h' + p);
  }
  function turnTo(e, yaw, pitch, dt, k = 1) { const L = LV[G.lvl], mx = L.tu * D2 * k * dt, a = wrap(yaw - e.yaw), p = pitch - e.pitch, f = Math.min(1, dt * 11); e.yaw = wrap(e.yaw + clamp(a * f * 1.6, -mx, mx)); e.pitch = clamp(e.pitch + clamp(p * f * 1.6, -mx, mx), -1.4, 1.4); return hyp(a, p); }
  function botTick(e, dt) {
    const b = e.bot, c = e.cmd, L = LV[G.lvl]; c.f = c.s = 0; c.fire = c.jump = c.use = c.rel = c.cr = c.walk = false; if (G.ph === 'buy' || G.ph === 'over') return; b.wait -= dt; b.per -= dt; if (b.per <= 0) { b.per = .1; perceive(e); } b.think -= dt; if (b.think <= 0) { b.think = rnd(.3, .5); botThink(e); }
    let w = cur(e), W2 = w && WP[w.k], t = b.tg; const ey = e.y + eyeH(e); if (t && !t.alive) t = b.tg = null;
    if (e.act > 0 && t && hyp(t.x - e.x, t.z - e.z) < 25 && G.bomb.st === 'plant' && G.bomb.t > 11) b.use = false; if (b.use && (!t || e.act > (e.actT || 9) * .6)) { c.use = true; if (e.act > 0) { c.cr = side(e) === 'def'; return; } }
    // granat w miejsce, gdzie przed chwilą był przeciwnik
    if (b.th) { const h = b.th, d = hyp(h.x - e.x, h.z - e.z); if (G.t > h.t || t && G.t - b.t0 > .3 && !e.pin || !e.nd.includes(h.k)) { b.th = null; if (e.pin) e.pin = ''; sel(e, e.w[1] ? 1 : 2); } else { if (e.sl !== 4) { sel(e, 4); e.ni = e.nd.indexOf(h.k); } const a = turnTo(e, Math.atan2(-(h.x - e.x), -(h.z - e.z)), .5 * Math.asin(clamp(13 * d / 240, 0, .98)) - .1, dt); if (e.cd <= 0 && a < .06) c.fire = !e.pin; else c.fire = !!e.pin; return; } }
    else if (!t && b.seen && G.t - b.seen.t > .6 && G.t - b.seen.t < 3 && e.nd.length && !e.act && b.ng !== b.seen.t) { b.ng = b.seen.t; const d = hyp(b.seen.x - e.x, b.seen.z - e.z); if (d > 8 && d < 19 && Math.random() < .45) b.th = { k: e.nd[0], x: b.seen.x, z: b.seen.z, t: G.t + 2.2 }; }
    if (e.sl > 3 && !b.th) sel(e, e.w[1] ? 1 : 2); if (e.sl === 3 && (e.w[1] || e.w[2])) sel(e, e.w[1] ? 1 : 2);
    let mx = 0, mz = 0, walkIt = true;
    if (t && e.blind < .5) { // walka
      const d = hyp(t.x - e.x, t.z - e.z), ts = hyp(t.vx, t.vz); b.em += (L.mi * b.skill * (1 + ts * .13) * (W2 && W2.sc ? .5 : 1) - b.em) * Math.min(1, dt * 2.1); b.ew -= dt; if (b.ew <= 0) { b.ew = rnd(.18, .42); const a = Math.random() * 6.283, r = Math.sqrt(Math.random()); b.ex = Math.cos(a) * r; b.ey = Math.sin(a) * r * .7; }
      const h = hgt(t), ty = t.y + (b.head && d < 32 ? h - .16 : h * .66), yw = Math.atan2(-(t.x - e.x), -(t.z - e.z)) + b.ex * b.em * D2, pt = Math.atan2(ty - ey, d) + b.ey * b.em * D2 - (W2 && W2.rc ? recY(W2, e.heat) * .72 : 0), a = turnTo(e, yw, pt, dt);
      if (w && W2.mag && w.mag <= 0) { if (e.sl === 1 && e.w[2] && e.w[2].mag > 0 && d < 18) sel(e, 2); else { c.rel = true; reload(e); } }
      if (W2 && W2.sc && d > 7 && !e.zoom && e.cd <= 0 && !e.rel) e.zoom = 1; const lim = d > 28 ? 3 : d > 14 ? 6 : 16; if (e.heat > lim) b.pause = 1; if (e.heat < 1.2) b.pause = 0;
      if (a < Math.max(.035, .5 / d) + .01 && !b.pause && !(W2 && W2.sc && G.t - b.t0 < .35)) c.fire = W2.au ? true : !e.fh; if (W2 && !W2.au && !W2.sc && d > 20 && e.heat > 1.5) c.fire = false;
      b.strT -= dt; if (b.strT <= 0) { b.strT = rnd(.35, .9); b.str = d < 6 ? pick([-1, 1]) : Math.random() < .5 ? 0 : pick([-1, 1]); b.duck = d > 13 && Math.random() < .3; } c.cr = b.duck; const go = (W2 && W2.pel && d > 9) || e.sl === 3 || (w && ['pest', 'szer', 'kuna'].includes(w.k) && d > 24); walkIt = go; if (!go && (b.pause || W2.sp > .01 || d < 9 || e.rel)) { const X = Math.cos(e.yaw) * b.str, Z = -Math.sin(e.yaw) * b.str; if (navOk[ci(Math.floor(e.x + X * .9), Math.floor(e.z + Z * .9))]) { mx = X; mz = Z; } }
      if (go) goal(e, t.x, t.z);
    } else {
      if (w && W2.mag && (w.mag < W2.mag * .4) && w.res > 0 && !(b.seen && G.t - b.seen.t < 1)) c.rel = true; if (e.sl === 2 && e.w[1] && !(e.w[1].mag <= 0 && e.w[1].res <= 0)) sel(e, 1); if (e.zoom) e.zoom = 0;
      // gdzie patrzeć: ostatnio widziany, kto strzelił, skąd hałas, pilnowany kierunek albo droga przed sobą
      let lx = null, lz = null; const near = (p, s) => p && G.t - p.t < s; if (b.hurtBy && G.t - b.hurtT < 1.4) { lx = b.hurtBy.x; lz = b.hurtBy.z; } else if (near(b.seen, 1.8)) { lx = b.seen.x; lz = b.seen.z; walkIt = side(e) === 'atk' || e.bomb; } else if (near(b.heard, 1.6) && hyp(b.heard.x - e.x, b.heard.z - e.z) < 26) { lx = b.heard.x; lz = b.heard.z; } else if (b.done && b.hold) { b.lk += dt * .5; lx = b.hold.lx + Math.sin(b.lk) * 1.6; lz = b.hold.lz + Math.cos(b.lk * .8) * 1.6; }
      else if (b.P && b.P.length) { const p = b.P[Math.min(b.P.length - 1, b.i + 7)]; lx = p.x; lz = p.z; if (hyp(lx - e.x, lz - e.z) < 1.5 && b.hold) { lx = b.hold.lx; lz = b.hold.lz; } }
      if (lx !== null) turnTo(e, Math.atan2(-(lx - e.x), -(lz - e.z)), 0, dt, .62);
    }
    if (walkIt && b.wait <= 0 && b.P && !b.done) { // marsz po drodze
      const P = b.P; while (b.i < P.length - 1 && hyp(P[b.i].x - e.x, P[b.i].z - e.z) < .6) b.i++; let k = b.i; for (let n = Math.min(P.length - 1, b.i + 9); n > b.i; n--) if (straight(e.x, e.z, P[n].x, P[n].z)) { k = n; break; } if (k > b.i) b.i = k; const p = P[k], dx = p.x - e.x, dz = p.z - e.z, d = hyp(dx, dz); if (k === P.length - 1 && d < .45) b.done = true; else { mx = dx / d; mz = dz / d; }
      b.st += dt; if (b.st > .7) { if (hyp(e.x - b.px, e.z - b.pz) < .35 && G.ph === 'live') { b.stk++; b.P = path(e.x, e.z, b.gx, b.gz); b.i = 0; b.uns = G.t + .35; b.ua = Math.random() * 6.283; } else b.stk = 0; b.st = 0; b.px = e.x; b.pz = e.z; }
    } else { b.st = 0; b.px = e.x; b.pz = e.z; }
    if (b.uns > G.t) { mx = Math.cos(b.ua); mz = Math.sin(b.ua); c.jump = b.stk > 1; }
    if (mx || mz) { const s = Math.sin(e.yaw), k = Math.cos(e.yaw); c.f = -(mx * s + mz * k); c.s = mx * k - mz * s; } if (b.done && b.hold && !t && b.hk && 'hp'.includes(b.hk[0])) c.cr = b.ht % 2 > 1.2;
  }

  // ---------------- radio: napis na czacie i głos z przeglądarki ----------------
  let vcs = null;
  function voice(t) { try { const S = window.speechSynthesis; if (!S || SET.vol <= 0 || !G.on) return; if (!vcs || !vcs.length) vcs = S.getVoices().filter(v => /^en/i.test(v.lang)); const u = new SpeechSynthesisUtterance(t), v = vcs.find(x => /David|Mark|Guy|Daniel|\bMale/i.test(x.name)) || vcs[0]; if (!v) return; u.voice = v; u.lang = v.lang; u.rate = 1.2; u.pitch = .75; u.volume = Math.min(1, SET.vol * .9); if (S.speaking) S.cancel(); S.speak(u); } catch (e) {} }
  function radio(e, t, loud) { if (!e || !G.me || (!loud && G.t - (G.rdT || -9) < 7)) return; G.rdT = G.t; const d = document.createElement('div'), c = q('#bmbCh'); d.innerHTML = `<b class="${side(e)}">${EC(e.n)}</b> (RADIO): ${EC(t)}`; c.appendChild(d); while (c.children.length > 5) c.firstChild.remove(); setTimeout(() => d.remove(), 7000); if (e !== G.me || loud) voice(t); }

  // ---------------- krok gry ----------------
  function tick(dt) {
    G.t += dt; if (G.ph === 'off' || G.ph === 'over') return; const B = G.bomb;
    if (G.ph === 'buy') { G.pt -= dt; if (G.pt <= 0) { G.ph = 'live'; G.pt = T_RND; const L = G.E.filter(e => e.bot && e.tm === G.me.tm); radio(pick(L), pick(['Go go go!', 'Follow me.', 'Stick together, team.']), 1); } } else if (G.ph === 'live') { G.buyT -= dt; if (B.st !== 'plant') { G.pt -= dt; if (G.pt <= 0) { G.pt = 0; endRound('def', 'czas'); } } }
    else if (G.ph === 'end') { G.pt -= dt; if (G.pt <= 0) { if (Math.max(...G.sc) >= WINS) { G.ph = 'over'; unlock(); showEnd(); return; } newRound(); return; } }
    for (const e of G.E) { if (!e.alive) continue; if (e.bot) botTick(e, dt); else input(e); moveEnt(e, dt); if (!e.alive) continue; useTick(e, dt); if (e.alive) weaponTick(e, dt); } sepTick(); dropsTick(dt); nadesTick(dt); bombTick(dt);
  }

  // ---------------- sterowanie ----------------
  const K = {}; let mb = 0;
  function input(e) { const c = e.cmd; c.f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0); c.s = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0); c.jump = !!K.Space; c.walk = !!(K.ShiftLeft || K.ShiftRight); c.cr = !!K.KeyC; c.use = !!K.KeyE; if (!c.use) e.swp = false; c.fire = !!mb; c.rel = !!K.KeyR; if (!G.locked) { c.f = c.s = 0; c.fire = c.use = c.jump = false; } }
  const lockOk = () => document.pointerLockElement === cv;
  function lock() { acInit(); try { const p = cv.requestPointerLock({ unadjustedMovement: true }); p && p.catch && p.catch(() => { try { const r = cv.requestPointerLock(); r && r.catch && r.catch(() => {}); } catch (e) {} }); } catch (e) {} } function unlock() { try { document.pointerLockElement && document.exitPointerLock(); } catch (e) {} }
  function onKey(e) {
    if (!el.open || !G.on) return; if (e.target.closest && e.target.closest('input')) return; const k = e.code; if (G.locked && (k === 'Tab' || k === 'Space' || k.startsWith('Arrow') || k === 'KeyF' || k === 'Quote' || k === 'Slash' || k === 'F1')) e.preventDefault(); if (!G.locked) return; if (e.repeat) return; K[k] = true; const m = G.me;
    if (k === 'Tab') { board(true); return; } if (!m.alive) { if (k === 'Space') { G.fast = G.fast > 1 ? 1 : 4; hudAll(); } return; }
    if (k === 'KeyB') { shop(q('#bmbShop').hidden); return; }
    if (!q('#bmbShop').hidden) { const n = k.startsWith('Digit') ? +k[5] : k.startsWith('Numpad') ? +k[6] : 0; if (n) { if (!G.sk) { if (n <= SHOP.length) G.sk = n; } else { const it = SHOP[G.sk - 1][1][n - 1]; if (it) shopDo(it); G.sk = 0; } shop(true); return; } if (k === 'Enter') { autoBuy(m); shop(true); hudAll(); return; } }
    else if (/^Digit[1-5]$/.test(k)) { sel(m, +k[5]); } if (k === 'KeyF' && !m.rel && !m.zoom) G.insp = 2.6; if (k === 'KeyQ') sel(m, m.ls); if (k === 'KeyG') { if (m.sl === 5) dropBomb(m); else dropW(m, m.sl); }
  }
  function autoBuy(m) { if (!m.w[1]) buy(m, m.money >= (side(m) === 'atk' ? 2700 : 2900) ? 'kar' : m.money >= 1950 ? 'zbik' : m.money >= 1500 ? 'pest' : ''); buy(m, 'helm') || buy(m, 'vest'); if (side(m) === 'def') buy(m, 'kit'); for (const n of ['he', 'fl', 'sm']) buy(m, n); }
  function wheel(e) { if (!G.locked || !G.me.alive) return; e.preventDefault(); const L = [1, 2, 3, 4, 5].filter(s => s === 4 ? G.me.nd.length : s === 5 ? G.me.bomb : G.me.w[s]); let i = L.indexOf(G.me.sl); i = (i + (e.deltaY > 0 ? 1 : -1) + L.length) % L.length; sel(G.me, L[i]); }
  function onMouse(e) { if (!G.locked || !G.me.alive) return; const x = e.movementX, y = e.movementY; if (Math.abs(x) > 600 || Math.abs(y) > 600) return; if (!q('#bmbShop').hidden) { shopMove(x, y); return; } const s = .0021 * SET.sens * (G.me.zoom ? (WP[cur(G.me).k].zo ? .62 : G.me.zoom === 2 ? .16 : .36) : 1); G.me.yaw = wrap(G.me.yaw - x * s); G.me.pitch = clamp(G.me.pitch - y * s, -1.5, 1.5); }

  // ---------------- obraz ----------------
  // jakość: 3 – zacienienie zakamarków, poświata, wygładzanie; 2 – bez zacienienia; 1 – sam obraz (słabe komputery). Biblioteki: postprocessing, n8ao
  let PP = null, AOm = null, comp = null, envS = null, envI = null, Q = 3;
  async function loadPost() { if (PP) return; try { PP = await import('postprocessing'); AOm = await import('n8ao'); } catch (e) { console.warn('efekty', e); } }
  function makeComp() {
    if (comp) { comp.dispose(); comp = null; } if (scene) R.toneMappingExposure = LM[M.th].ex * (!PP || Q < 2 ? .5 : 1); if (!PP || Q < 2 || !scene) { R.toneMapping = T.ACESFilmicToneMapping; return; } R.toneMapping = T.NoToneMapping;
    comp = new PP.EffectComposer(R, { frameBufferType: T.HalfFloatType, multisampling: 0 }); comp.addPass(new PP.RenderPass(scene, cam)); const w = q('#bmbW').clientWidth, h = q('#bmbW').clientHeight;
    if (Q > 2 && AOm) { const a = new AOm.N8AOPostPass(scene, cam, w, h), c = a.configuration; c.aoRadius = 1.1; c.distanceFalloff = .8; c.intensity = 2.6; c.gammaCorrection = false; c.halfRes = true; a.setQualityMode('Low'); comp.addPass(a); }
    const v = new PP.RenderPass(vs, vcam); v.ignoreBackground = true; v.clear = true; v.clearPass.setClearFlags(false, true, false); G.vpass = v; comp.addPass(v);
    const tm = new PP.ToneMappingEffect({ mode: PP.ToneMappingMode.AGX === undefined ? PP.ToneMappingMode.ACES_FILMIC : PP.ToneMappingMode.AGX }), bl = new PP.BloomEffect({ mipmapBlur: true, luminanceThreshold: 1.6, luminanceSmoothing: .5, intensity: .55, radius: .7 });
    comp.addPass(new PP.EffectPass(cam, new PP.SMAAEffect({ preset: PP.SMAAPreset.MEDIUM }), bl, tm, new PP.HueSaturationEffect({ saturation: M.th === 'mag' ? .12 : .16 }), new PP.BrightnessContrastEffect({ contrast: .16 }), new PP.VignetteEffect({ offset: .22, darkness: .22 }))); comp.setSize(w, h);
  }
  function setQ(n) { Q = clamp(n, 1, 3); tier(); makeComp(); fit(); }
  // poziom niski: ściany bez map wypukłości i odbić, ostry cień, bez światła od strzału
  function tier() {
    if (!scene) return; const lo = Q < 2, env = G.env; R.shadowMap.type = lo ? T.BasicShadowMap : Q < 3 ? T.PCFShadowMap : T.PCFSoftShadowMap; scene.environment = lo ? null : env; G.fl.visible = !lo; const seen = new Set(), one = m => { if (seen.has(m) || !m.isMeshStandardMaterial) return; seen.add(m); if (m.customProgramCacheKey && m.vertexColors && MT_HAS(m)) { const o = m.userData.mp || (m.userData.mp = [m.normalMap, m.roughnessMap, m.metalnessMap, m.aoMap, m.metalness]); m.normalMap = lo ? null : o[0]; m.roughnessMap = lo ? null : o[1]; m.metalnessMap = lo ? null : o[2]; m.aoMap = lo ? null : o[3]; m.metalness = lo && o[2] ? 0 : o[4]; } else m.envMap = lo ? env : null; m.needsUpdate = true; };
    scene.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(one); });
  }
  const MT_HAS = m => Object.values(MT).includes(m) && m.customProgramCacheKey() === 'bake1';
  const gname = () => { try { const g = R.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)).slice(0, 90); } catch (e) { return ''; } };
  const sync = () => { const g = R.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, sync.b || (sync.b = new Uint8Array(4))); };
  // wszystko, co pojawi się w walce, rysujemy raz przed startem – potem nic się nie dogrywa przy pierwszym strzale
  function warm() {
    const back = [], on = (o, k, v) => { if (o[k] !== v) { back.push([o, k, o[k]]); o[k] = v; } }, tmp = []; Object.keys(WP).forEach(k => { try { const m = vmOf(k); if (m && m !== G.vm) { G.vg.add(m); tmp.push(m); } } catch (e) {} }); for (const s of [scene, vs]) s.traverse(o => { on(o, 'visible', true); if (o.isMesh || o.isSprite) on(o, 'frustumCulled', false); });
    const z = new T.Matrix4().makeScale(0, 0, 0); [FX.cs.m, FX.ch.m].forEach(m => m.setMatrixAt(0, z)); R.setRenderTarget(null); const v = G.vpass; if (comp) { if (v) v.enabled = true; comp.render(.016); } else { R.clear(); R.render(scene, cam); R.clearDepth(); R.render(vs, vcam); } sync(); tmp.forEach(m => G.vg.remove(m)); back.reverse().forEach(([o, k, x]) => { o[k] = x; });
  }
  const bench = () => { warm(); draw(0); sync(); const t = performance.now(); for (let i = 0; i < 5; i++) { draw(0); sync(); } return (performance.now() - t) / 5; };
  const rest = () => new Promise(r => setTimeout(r, 0));
  // rozdzielczość: 1 piksel gry = 1 piksel ekranu, na dużych monitorach z limitem
  const nat = q2 => { const w = q('#bmbW').clientWidth || 1280, h = q('#bmbW').clientHeight || 720, d = devicePixelRatio || 1; return Math.min(d, Math.max(Math.min(1, d), Math.sqrt([0, 2.3e6, 3.8e6, 6e6][q2] / (w * h)))); };
  const prMin = () => G.pr0 * (SET.q ? 1 : Q > 1 ? .85 : .6); // grafika wybrana ręcznie nie traci ostrości
  async function tune() { // dobór grafiki do komputera: krótki pomiar, wynik zapamiętany
    const g = gname(), go = async n => { await rest(); G.pr = G.pr0 = nat(n); setQ(n); return bench(); }; let t; if (SET.q) t = await go(SET.q);
    else if (SET.aq && SET.aq.g === g) { t = await go(SET.aq.q); if (t > 20 && Q > 1) t = await go(1); }
    else { t = await go(1); if (t < 5) { const t2 = await go(2); if (t2 < 5.5) { t = await go(3); if (t > 12) t = await go(2); } else t = t2 < 12 ? t2 : await go(1); } }
    if (!SET.q) SET.aq = { g, q: Q }; saveSet(); if (t > 12) { G.pr = Math.max(prMin(), G.pr * Math.sqrt(11 / t)); fit(); draw(0); } slow = 0; fpN = fpT = 0; G.qdn = 0; calm();
  }
  function calm() { G.last = 0; G.shake = 0; G.sn0 = G.me && G.me.sn; G.yw = G.pw = undefined; SPN.forEach(k => { V[k][0] = V[k][1] = 0; }); } // po dłuższym liczeniu czas i kamera ruszają od zera
  function initR() {
    if (R) return; vecs(); R = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); R.autoClear = false; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; G.pr = G.pr0 = Math.min(1, devicePixelRatio || 1);
    cam = new T.PerspectiveCamera(72, 1.6, .06, 260); cam.rotation.order = 'YXZ'; vs = new T.Scene(); vcam = new T.PerspectiveCamera(52, 1.6, .01, 6); G.vsun = new T.DirectionalLight(0xffffff, 0); vs.add(G.vsun, G.vsun.target); G.vfl = new T.PointLight(0xffb060, 0, 3, 1.6); G.vg = new T.Group(); vs.add(G.vg); G.vg.add(G.vfl);
    const fl = new T.Mesh(new T.PlaneGeometry(.34, .34), new T.MeshBasicMaterial({ map: ctex('mzf', 128, 128, (g, w, h) => { g.translate(w / 2, h / 2); const r = g.createRadialGradient(0, 0, 0, 0, 0, 34); r.addColorStop(0, 'rgba(255,250,225,1)'); r.addColorStop(.4, 'rgba(255,200,110,.75)'); r.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = r; g.fillRect(-64, -64, 128, 128); for (let i = 0; i < 9; i++) { g.rotate(6.283 / 9 + .1); const L = 34 + (i * 37 % 26); const q2 = g.createLinearGradient(0, 0, L, 0); q2.addColorStop(0, 'rgba(255,235,180,.95)'); q2.addColorStop(1, 'rgba(255,130,40,0)'); g.fillStyle = q2; g.beginPath(); g.moveTo(0, -6); g.quadraticCurveTo(L * .5, -5, L, 0); g.quadraticCurveTo(L * .5, 5, 0, 6); g.fill(); } }), color: new T.Color(6, 5, 4), transparent: true, blending: T.AdditiveBlending, depthWrite: false })); fl.visible = false; G.vg.add(fl); G.vf = fl; new ResizeObserver(() => { fit(); if (G.on && scene && G.E.length) draw(0); }).observe(q('#bmbW'));
  }
  function fit() { if (!R) return; const w = q('#bmbW').clientWidth, h = q('#bmbW').clientHeight; if (!w || !h) return; R.setPixelRatio(G.pr); R.setSize(w, h, false); if (comp) comp.setSize(w, h, false); cam.aspect = vcam.aspect = w / h; cam.updateProjectionMatrix(); vcam.updateProjectionMatrix(); }
  // światło mapy: su – słońce [kolor, siła], bk – jasność otoczenia, ex – ekspozycja, bg – jasność nieba
  const LM = { mag: { su: [0xffe9cc, 9], sp: [-34, 60, 40], bk: 3.1, sk: .8, ex: 1.15, bg: 1.7, fog: 0xb9c3c9, fd: 130, env: 1.5, rot: 1.2 }, oaz: { su: [0xffe2b4, 10.5], sp: [-34, 60, 26], bk: 3.2, sk: 1, ex: .95, bg: 2, fog: 0xd9c8a4, fd: 170, env: 1.1, rot: 2.2 } };
  let ENVK = 1, PUFK = 1;
  async function loadMap(k) {
    if (G.mapK === k && scene) return; const th = MAPS[k].th, { RGBELoader } = await import(CDN + 'examples/jsm/loaders/RGBELoader.js'), hl = new RGBELoader(), pm = new T.PMREMGenerator(R), hdr = async f => { const t = await hl.loadAsync(DIR + f + '.hdr?v=' + AV); t.mapping = T.EquirectangularReflectionMapping; const e = pm.fromEquirectangular(t).texture; t.dispose(); return e; };
    TL = TL || new T.TextureLoader(); const [es, ei, sky] = await Promise.all([hdr(th + '_sky'), th === 'mag' ? hdr('hala') : null, TL.loadAsync(DIR + th + '_sky.webp?v=' + AV), loadTextures(th), loadBake(k)]); pm.dispose();
    if (scene) scene.traverse(o => { if (o.geometry && !Object.values(GG).includes(o.geometry)) o.geometry.dispose(); }); G.mapK = k; buildGrid(k); const L = LM[th]; scene = new T.Scene(); sky.mapping = T.EquirectangularReflectionMapping; sky.colorSpace = T.SRGBColorSpace; scene.background = sky; scene.backgroundIntensity = L.bg; scene.fog = new T.Fog(L.fog, 40, L.fd + 60); G.env = scene.environment = ei || es; vs.environment = es; ENVK = L.env; PUFK = th === 'mag' ? .8 : 1.6; BK.value = L.bk; SPK.value = L.sk; R.toneMappingExposure = L.ex;
    const s = new T.DirectionalLight(L.su[0], L.su[1]); s.position.set(W / 2 + L.sp[0], L.sp[1], H / 2 + L.sp[2]); s.target.position.set(W / 2, 0, H / 2); s.castShadow = true; const c = s.shadow.camera; c.left = -62; c.right = 62; c.top = 62; c.bottom = -62; c.near = 5; c.far = 170; s.shadow.mapSize.set(4096, 4096); s.shadow.bias = -.0005; s.shadow.normalBias = .035; scene.add(s, s.target); G.sun = s; G.vsun.color.set(L.su[0]); G.fl = new T.PointLight(0xffb060, 0, 11, 1.7); scene.add(G.fl);
    const wr = buildWorld(); weld(wr); scene.add(wr); if (th !== 'mag') { const g = new T.Mesh(new T.PlaneGeometry(500, 500), new T.MeshStandardMaterial({ color: 0xb08d5c, roughness: 1 })); g.rotation.x = -Math.PI / 2; g.position.set(W / 2, -.05, H / 2); scene.add(g); } fxInit(); R.shadowMap.needsUpdate = true; makeSpots(); makeRadar(); G.E = [];
  }
  // sprężyny: odrzut broni, bezwładność przy obracaniu, lekkie szarpnięcie kamery
  const SPN = ['z', 'p', 'r', 'y', 'u', 'sx', 'sy', 'tl', 'cp', 'cr', 'fv'], V = {}; SPN.forEach(k => { V[k] = [0, 0]; });
  const spr = (k, w, c, dt, to = 0) => { dt = clamp(dt, 0, .1); const s = V[k], n = Math.max(1, Math.ceil(dt / .005)), h = dt / n; for (let i = 0; i < n; i++) { s[1] += (-(s[0] - to) * w * w - s[1] * 2 * c * w) * h; s[0] += s[1] * h; } return s[0]; }, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  function kickV(W2, e) { const K2 = W2.kc || 1, j = Math.min(K2, 3.2); V.z[1] += .95 * K2; V.p[1] += 1.25 * K2; V.u[1] += .1 * K2; V.y[1] += rnd(-.45, .45) * j; V.r[1] += rnd(-1, 1) * j; V.cp[1] += .1 * j; V.cr[1] += rnd(-.28, .28) * j; V.fv[1] += (e.zoom ? 8 : 26) * j; }
  const VMC = {}, vmOf = k => { if (VMC[k]) return VMC[k]; const m = gunModel(k); if (!m) return null; m.traverse(o => { if (o.isMesh) o.material = o.material.clone(); }); return VMC[k] = m; };
  function camera(dt) {
    const e = camE(); if (!e) return; const w = cur(e), W2 = w && WP[w.k]; if (G.fr !== e) { G.fr = e; G.vr = 0; G.sn0 = e.sn; G.yw = e.yaw; G.pw = e.pitch; SPN.forEach(k => { V[k][0] = V[k][1] = 0; }); } if (G.sn0 !== e.sn) { G.sn0 = e.sn; if (W2 && W2.rc) kickV(W2, e); }
    const D = G.run ? dt : 0; G.vr = (G.vr || 0) + (e.heat - (G.vr || 0)) * Math.min(1, dt * 24); const rp = W2 && W2.rc ? recY(W2, G.vr) : 0, ry = W2 && W2.rc ? recX(W2, G.vr) : 0; G.shake = Math.max(0, (G.shake || 0) - dt * 1.4); const sh = (G.shake || 0) ** 2 * .09, sv = Math.sin(e.yaw), kv = Math.cos(e.yaw), str = e.gr ? clamp((e.vx * kv - e.vz * sv) / 5.5, -1, 1) : 0;
    spr('cp', 22, .6, D); spr('cr', 20, .45, D); spr('fv', 19, .8, D); spr('tl', 9, 1, D, str); cam.position.set(e.x, e.y + eyeH(e) - (e.sm || 0) - (e.land || 0), e.z); cam.rotation.set(clamp(e.pitch + rp + V.cp[0] + rnd(-sh, sh), -1.56, 1.56), e.yaw - ry + rnd(-sh, sh), V.cr[0] - V.tl[0] * .008 + rnd(-sh, sh)); const fv = e.zoom ? (W2 && W2.zo ? 46 : e.zoom === 2 ? 11 : 26) : 72; G.fb = G.fb || 72; G.fb += (fv - G.fb) * Math.min(1, dt * 26); const fn = G.fb - V.fv[0]; if (Math.abs(cam.fov - fn) > .02) { cam.fov = fn; cam.updateProjectionMatrix(); }
    // broń w ręku
    const g = G.vg, k = w ? w.k : ''; if (G.vk0 !== k) { if (G.vm) g.remove(G.vm); G.vm = k ? vmOf(k) : null; G.vk0 = k; G.insp = 0; if (G.vm) g.add(G.vm); } if (!G.vm) return; const sl = W2.sl, sp = hyp(e.vx, e.vz), A = e.gr ? Math.min(1, sp / 5) : 0; G.bob = (G.bob || 0) + D * sp * 1.75; const t = G.t - e.shotT, dr = clamp(1 - (G.t - (e.drawT || 0)) / .38, 0, 1), dr2 = dr * dr;
    const dy0 = clamp(wrap(e.yaw - (G.yw === undefined ? e.yaw : G.yw)), -.2, .2), dp0 = clamp(e.pitch - (G.pw === undefined ? e.pitch : G.pw), -.2, .2); G.yw = e.yaw; G.pw = e.pitch; const iv = dt > 0 ? 1 / Math.max(dt, .008) : 0; spr('sx', 13, .75, dt, clamp(dy0 * iv * .0085, -.055, .055)); spr('sy', 13, .75, dt, clamp(-dp0 * iv * .0085, -.045, .045)); spr('z', 21, .62, D); spr('p', 18, .55, D); spr('r', 17, .4, D); spr('y', 17, .5, D); spr('u', 18, .6, D);
    let x = .165, y = -.165, z = -.47, ax = .015, ay = .05, az = 0; if (sl === 2) { x = .13; y = -.145; z = -.46; } if (sl === 3) { x = .19; y = -.16; z = -.44; ax = .5; const s = clamp(1 - t / .32, 0, 1); ay = .5 - Math.sin(s * 3.14) * 1.5; x -= Math.sin(s * 3.14) * .16; z -= Math.sin(s * 3.14) * .12; } if (sl === 4) { x = .19; y = -.16 + (e.pin ? .03 : 0); z = -.46 + (e.pin ? .06 : 0); ax = e.pin ? .5 : .1; } if (sl === 5) { x = .03; y = -.23; z = -.54; ax = .55; }
    const br = Math.sin(G.t * 1.7) * .0016; x += Math.cos(G.bob) * .0075 * A + V.sx[0] * .55; y += -Math.abs(Math.sin(G.bob)) * .0095 * A - dr2 * .24 - (e.land || 0) * .35 + br + V.u[0] + V.sy[0] * .5 - (e.gr ? 0 : clamp(e.vy, -6, 6) * .0035) - e.cr * .006; z += V.z[0]; ax += V.p[0] - dr2 * .9 + V.sy[0] * .9; ay += V.y[0] + V.sx[0] * 1.1 + dr2 * .3; az += V.r[0] * .5 - V.tl[0] * .05 + V.sx[0] * .9 + Math.cos(G.bob) * .008 * A;
    if (sl < 3 && W2.sc && t < W2.rate && !e.rel) { const b = ss(.25, .45, t) - ss(.85, 1.1, t); az -= b * .16; ax += b * .05; y -= b * .012; }
    // przeładowanie: przechył, wyjęcie i włożenie magazynka, przeciągnięcie zamka
    const u = G.vm.userData, pt = u.pt || {}; let hl = u.h, md = sl === 2 ? 'l2' : 'l', po = 0; if (e.rel > 0) { const p = 1 - e.rel / W2.rel, s = ss(0, .14, p) - ss(.86, 1, p); y += (sl === 2 ? .02 : .05) * s; x -= .045 * s; ax += (sl === 2 ? .34 : .3) * s; az -= (sl === 2 ? .12 : .34) * s; ay += .16 * s; const mu = u.mu || -1;
      if (pt.mag) { po = ss(.17, .34, p) - ss(.44, .64, p); const mv = [0, mu * po * .3, po * .07]; pt.mag.position.set(0, mv[1], mv[2]); pt.mag.visible = !(p > .34 && p < .44); const hm2 = ss(.04, .16, p) - ss(.68, .8, p), c = u.mc; hl = [0, 1, 2].map(i => u.h[i] + (c[i] + mv[i] - u.h[i]) * hm2); if (p > .64 && G.rj !== e.rel0) { G.rj = e.rel0; V.u[1] += .32; V.p[1] += .7; V.r[1] += .8; } }
      else { const c = .5 - .5 * Math.cos(p * 6.283 * 4), b = [0, -.055, (u.g[2] + u.h[2]) / 2]; hl = [0, 1, 2].map(i => b[i] + [-.06, -.26, .12][i] * (1 - c) * s + (u.h[i] - b[i]) * (1 - s)); V.p[1] += c > .97 ? .05 : 0; }
    } else { G.rj = 0; if (pt.mag) { pt.mag.position.set(0, 0, 0); pt.mag.visible = true; } }
    const pb = e.rel > 0 ? ss(.74, .82, 1 - e.rel / W2.rel) - ss(.86, .89, 1 - e.rel / W2.rel) : 0, cyc = W2.rc && !W2.sc && !W2.pump ? clamp(1 - Math.abs(t - .028) / .034, 0, 1) : 0; if (pt.slide) pt.slide.position.z = Math.max(pb, cyc, w.mag === 0 && !(e.rel > 0 && 1 - e.rel / W2.rel > .84) ? 1 : 0) * .034; if (pt.bolt) { const b2 = W2.sc && !e.rel ? ss(.4, .58, t) - ss(.72, .92, t) : 0; pt.bolt.position.z = Math.max(pb, cyc) * .045 + b2 * .075; pt.bolt.position.y = b2 * .012; } if (pt.pump) { const b2 = ss(.24, .4, t) - ss(.46, .62, t); pt.pump.position.z = b2 * .085; if (!e.rel) { hl = [u.h[0], u.h[1], u.h[2] + b2 * .085]; ax += b2 * .035; az -= b2 * .06; } }
    if (G.insp > 0) { G.insp -= dt; if (mb || e.rel > 0 || e.zoom) G.insp = 0; const p = 1 - G.insp / 2.6, s = ss(0, .2, p) - ss(.82, 1, p), v = ss(.42, .58, p); x -= .09 * s; y += .035 * s; ay += s * (.75 - 1.5 * v); az += s * (-.55 + 1.15 * v); ax += s * .16; } if (e.act) y -= .2;
    G.vm.position.set(x, y, z); G.vm.rotation.set(ax, ay, az); const vis = !e.zoom || !!W2.zo; G.vm.visible = vis; const f = G.vf; G.mf = (G.mf || 0) - dt; const fv2 = G.mf > 0 && vis && W2.rc; f.visible = !!fv2; const m = v5.set(...u.m).applyEuler(G.vm.rotation).add(G.vm.position); if (fv2) { f.position.copy(m); f.position.z -= .02; f.rotation.z = Math.random() * 6; f.scale.setScalar(rnd(.8, 1.2) * (.55 + .2 * Math.min(W2.kc || 1, 4))); } G.vfl.intensity = fv2 ? 1.1 + .5 * Math.min(W2.kc || 1, 3) : 0; G.vfl.position.set(x, y + .06, m.z + .1);
    // ręce, światło miejsca i słońce na broni
    G.vg.quaternion.copy(cam.quaternion); vcam.quaternion.copy(cam.quaternion); G.vg.updateMatrixWorld(true); const A2 = vmArms(side(e)); if (G.va !== A2) { if (G.va) g.remove(G.va.g); G.va = A2; g.add(A2.g); } A2.g.visible = vis; if (vis) { if (A2.fk !== k) { A2.fk = k; fingers(A2.r, 'r', u.h ? FG.r : FG.fist); fingers(A2.l, 'l', u.h ? FG.l : FG.open); } armTo(A2.r, 'r', u.g, G.vm, sl > 2 && sl < 5 ? 'rn' : 'r', [.13, -.24, .4]); A2.l.g.visible = !!u.h; if (hl) armTo(A2.l, 'l', hl, G.vm, md, sl === 2 ? [-.24, -.24, .36] : [-.27, -.27, .3]); }
    if ((G.lt = (G.lt || 0) - dt) <= 0) { G.lt = .08; const p = probe(e.x, e.z), l = (p[0] + p[1] + p[2]) / 3 * ENVK * (M.th === 'mag' ? 2.5 : 1), d = G.sun.position, tx = G.sun.target.position, dx = d.x - tx.x, dy = d.y, dz = d.z - tx.z, n = hyp(dx, dy, dz); G.lv = l; G.sv = los(e.x, e.y + 1.4, e.z, e.x + dx / n * 60, e.y + 1.4 + dy / n * 60, e.z + dz / n * 60) ? 1 : 0; G.vsun.position.set(dx, dy, dz); }
    G.lc = (G.lc === undefined ? G.lv : G.lc) + (G.lv - (G.lc || 0)) * Math.min(1, dt * 7); G.sc2 = (G.sc2 || 0) + (G.sv - (G.sc2 || 0)) * Math.min(1, dt * 9); G.vsun.intensity = G.sun.intensity * .8 * G.sc2; const setL = o => { if (o.isMesh && o.material && o.material.envMapIntensity !== undefined) o.material.envMapIntensity = G.lc * 1.15; }; G.vm.traverse(setL); A2.mats.forEach(q2 => { q2.envMapIntensity = G.lc; });
  }
  let FRU = null;
  function draw(dt) {
    camera(dt); const f = G.fr; cam.updateMatrixWorld(); FRU = FRU || [new T.Frustum(), new T.Matrix4(), new T.Sphere(new T.Vector3(), 1.7)]; FRU[0].setFromProjectionMatrix(FRU[1].multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const e of G.E) if (e.ch) { FRU[2].center.set(e.x, e.y + 1, e.z); const d = hyp(e.x - cam.position.x, e.z - cam.position.z), v = !(e === f && e.alive) && FRU[0].intersectsSphere(FRU[2]); e.ch.g.visible = v; if (v) { const lo = d > (e.ch.lo ? 7 : 8.5); if (lo !== e.ch.lo) { e.ch.lo = lo; e.ch.sk.forEach(s => { s[0].geometry = lo ? s[2] : s[1]; }); } e.at = (e.at || 0) + dt; if (d < 28 || e.at > .05 || !e.alive && e.ch.fall < 1) { animChar(e, e.at); e.at = 0; } } }
    if (!G.run) dt = 0; fxTick(dt); G.fl.intensity = (G.flT = (G.flT || 0) - (G.run ? .016 : 0)) > 0 ? 20 : 0; const own = !!(f && f.alive); if (comp) { G.vpass.enabled = own; comp.render(.016); } else { R.clear(); R.render(scene, cam); if (own) { R.clearDepth(); R.render(vs, vcam); } }
  }
  let slow = 0, fpN = 0, fpT = 0;
  function frame(t) {
    G.raf = requestAnimationFrame(frame); const raw = G.last && t > G.last ? (t - G.last) / 1000 : .016, dt = Math.min(.1, raw); G.last = t; if (!G.on || !scene) return; // czas klatki nigdy nie jest ujemny
    pace(raw);
    if (G.run) { const n = G.fast; for (let k = 0; k < n; k++) { const s = Math.max(1, Math.ceil(dt / .0168)); for (let i = 0; i < s; i++) tick(dt / s); } } draw(dt); hudTick(dt);
  }
  // za mało klatek: najpierw trochę mniejsza rozdzielczość, potem na początku rundy niższa jakość; zmiana zawsze przed rysowaniem, żeby ekran nie mrugał
  function pace(raw) {
    if (raw < 1) { fpT += raw; fpN++; } if (fpT > .8) { const a = fpT / fpN; $t('#bmbNg', `fps ${Math.round(1 / a)} · ${Math.round(a * 1000)} ms · ${['', 'niska', 'średnia', 'wysoka'][Q]} ${Math.round(G.pr / G.pr0 * 100)}%`); fpT = fpN = 0; if (a > .022 && G.run) { slow++; if (slow > 1 && G.pr > prMin() + .01) { G.pr = Math.max(prMin(), G.pr * .88); fit(); } else if (Q > 1 && slow > 4) { if (!SET.q) G.qdn = 1; else if (a > .03 && !G.hint) { G.hint = 1; note('Mało klatek na tej grafice. W menu ustaw Grafika: Auto'); } } } else slow = 0; }
    if (G.qdn && G.ph === 'buy' && G.run) { G.qdn = 0; slow = 0; G.pr = G.pr0 = nat(Q - 1); setQ(Q - 1); warm(); SET.aq = { g: gname(), q: Q }; saveSet(); calm(); }
  }

  // ---------------- napisy i liczniki na ekranie ----------------
  function makeRadar() { const s = 5, c = document.createElement('canvas'); c.width = W * s; c.height = H * s; const g = c.getContext('2d'); for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { const k = grid[ci(x, z)]; if (k === '#') continue; g.fillStyle = '.,da'.includes(k) ? (roofY[ci(x, z)] < 50 ? '#3f8a3f' : '#4f9a4a') : '1234'.includes(k) ? '#74b068' : '#1c4a1e'; g.fillRect(x * s, z * s, s, s); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 34px Arial'; for (const k of ['A', 'B']) { const r = M[k], m = mid(r); g.fillStyle = 'rgba(255,190,40,.22)'; g.fillRect(r[0] * s, r[1] * s, r[2] * s, r[3] * s); g.fillStyle = '#ffd34d'; g.fillText(k, m.x * s, m.z * s); } G.rd = c; }
  function radar() {
    const c = q('#bmbR'), g = c.getContext('2d'), n = c.width, e = G.fr, s = n / 50; if (!e) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n); g.save(); g.beginPath(); g.arc(n / 2, n / 2, n / 2 - 3, 0, 7); g.fillStyle = 'rgba(10,46,12,.42)'; g.fill(); g.save(); g.clip(); g.translate(n / 2, n / 2); g.rotate(e.yaw); g.scale(s, s); g.translate(-e.x, -e.z); g.globalAlpha = .34; g.drawImage(G.rd, 0, 0, W, H); g.globalAlpha = 1;
    const dot = (x, z, col, r = .8) => { const dx = x - e.x, dz = z - e.z, d = hyp(dx, dz), k = d > 23 ? 23 / d : 1; g.fillStyle = col; g.save(); g.translate(e.x + dx * k, e.z + dz * k); g.rotate(-e.yaw); g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); }, b = G.bomb;
    for (const o of G.E) if (o.alive && o !== e && o.tm === G.me.tm) dot(o.x, o.z, o.bomb ? '#ff9a1a' : '#4dff4d'); if (b && b.st === 'plant') dot(b.x, b.z, G.t % .6 < .3 ? '#ff2a1a' : '#ff9a1a', 1.1); else if (b && b.st === 'drop' && side(G.me) === 'atk') dot(b.d.x, b.d.z, '#ff9a1a', 1);
    g.restore(); g.strokeStyle = 'rgba(70,220,70,.55)'; g.lineWidth = 2; g.stroke(); g.lineWidth = 1; g.beginPath(); g.moveTo(n / 2, 6); g.lineTo(n / 2, n - 6); g.moveTo(6, n / 2); g.lineTo(n - 6, n / 2); g.stroke(); g.restore();
  }
  const EC = s => typeof esc === 'function' ? esc(s) : String(s).replace(/[<&]/g, ''), $t = (s, v) => { const d = q(s); if (d.textContent !== String(v)) d.textContent = v; }, $h = (s, v) => { const d = q(s); if (d.hidden !== v) d.hidden = v; };
  let hT = 0, bigT = 0, noteT = 0;
  function big(a, b, s) { const d = q('#bmbB'); d.innerHTML = `<b>${EC(a)}</b><span>${EC(b || '')}</span>`; d.className = s || ''; d.hidden = false; bigT = 4.6; } function note(s) { $t('#bmbNt', s); $h('#bmbNt', false); noteT = 3.5; }
  function feed(by, e, k, hd) { const d = document.createElement('div'), c = o => side(o); d.innerHTML = (by && by !== e ? `<b class="${c(by)}">${EC(by.n)}</b>` : '') + `<i>${ICO.includes(k) ? ico(k) : EC(WP[k] ? WP[k].n : k)}${hd ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M12 1v7M12 16v7M1 12h7M16 12h7" stroke="#fff" stroke-width="2.4"/></svg>' : ''}</i><b class="${c(e)}">${EC(e.n)}</b>`; if (by === G.me || e === G.me) d.className = 'm'; const f = q('#bmbF'); f.appendChild(d); while (f.children.length > 5) f.firstChild.remove(); setTimeout(() => d.remove(), 6500); }
  function hudAll() { hT = 0; }
  function hudTick(dt) {
    const m = G.me, e = G.fr || m; if (!m) return; if (bigT > 0 && (bigT -= dt) <= 0) $h('#bmbB', true); if (noteT > 0 && (noteT -= dt) <= 0) $h('#bmbNt', true); G.flash = Math.max(0, G.flash - dt * (G.flash > 1 ? .55 : .42) * (G.run ? 1 : 0)); q('#bmbFl').style.opacity = m.alive ? clamp(G.flash, 0, 1) : 0; G.red = Math.max(0, (G.red || 0) - dt * 2.2); q('#bmbRd').style.opacity = G.red * .75;
    const w = cur(e), W2 = w && WP[w.k], al = e.alive, z = al && e.zoom; $h('#bmbSc', !(z && W2 && W2.sc)); const x = q('#bmbX'); $h('#bmbX', !al || !W2 || !!W2.sc || W2.sl === 5); if (W2 && !x.hidden) { const px = Math.tan((W2.sp ? spread(e, W2) : .012)) / Math.tan(36 * D2) * q('#bmbW').clientHeight / 2 + 3; x.style.setProperty('--g', px.toFixed(1) + 'px'); }
    const dg = q('#bmbDg'), dv = G.dmg && G.t - G.dmg.t < 1 && m.alive; $h('#bmbDg', !dv); if (dv) dg.style.transform = `rotate(${(-wrap(G.dmg.a - m.yaw) * 180 / Math.PI).toFixed(0)}deg)`; const ac2 = al && e.act > 0; $h('#bmbU', !ac2); if (ac2) { q('#bmbU i').style.width = clamp(e.act / e.actT * 100, 0, 100) + '%'; $t('#bmbU span', side(e) === 'atk' ? 'Podkładanie bomby' : 'Rozbrajanie'); }
    radar(); if (!q('#bmbShop').hidden) { const s = Math.max(0, Math.ceil(G.ph === 'buy' ? G.pt + 15 : G.buyT)); $t('#bmbSt', 'zostało ' + s + ' s'); } hT -= dt; if (hT > 0) return; hT = .1; const B = G.bomb, pt = B && B.st === 'plant', s = Math.max(0, Math.ceil(G.pt)); $h('#bmbTm', !!pt || G.ph === 'end'); $t('#bmbTm span', Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')); q('#bmbTm').className = s < 20 && G.ph === 'live' ? 'r' : '';
    $h('#bmbHp', !m.alive); $h('#bmbAm', !m.alive); $h('#bmbMn', !m.alive); if (m.alive) { $t('#bmbHp b', e.hp); q('#bmbHp').classList.toggle('l', e.hp <= 25); $t('#bmbAr', e.ar); q('#bmbHp').classList.toggle('hh', !!e.hel); const nd = W2 && W2.sl === 4; $t('#bmbMg', W2 && W2.mag ? w.mag : nd ? e.nd.filter(k => k === w.k).length : ''); $t('#bmbRs', W2 && W2.mag ? w.res : ''); $h('#bmbAm', !(W2 && W2.mag || nd)); q('#bmbAm').classList.toggle('n', !!nd); }
    const sk = m.alive ? e.sl + (w ? w.k : '') + e.nd.join() + !!e.w[1] + !!e.bomb : ''; if (G.sk2 !== sk) { G.sk2 = sk; if (sk) { q('#bmbSl').innerHTML = [1, 2, 3, 4, 5].map(i => { const L = i === 4 ? e.nd : i === 5 ? (e.bomb ? ['bomba'] : []) : e.w[i] ? [e.w[i].k] : []; return `<div class="${e.sl === i ? 'on' : ''}"><u>${i}</u>${L.map(k => `<span class="${w && e.sl === i && w.k === k ? 'c' : ''}">${ICO.includes(k) && e.sl === i ? ico(k) : ''}${WP[k].n}</span>`).join('')}</div>`; }).join(''); G.slT = 1.8; } }
    G.slT = (G.slT || 0) - .1; $h('#bmbSl', !(G.slT > 0 && al)); $t('#bmbMo', '$ ' + m.money); if (G.mo0 !== undefined && G.mo0 !== m.money) { const d = m.money - G.mo0, x = q('#bmbMd'); x.textContent = (d > 0 ? '+ ' : '- ') + Math.abs(d); x.className = d > 0 ? '' : 'm'; G.mdT = 2.4; } G.mo0 = m.money; G.mdT = (G.mdT || 0) - .1; $h('#bmbMd', !(G.mdT > 0));
    const can = inBuy(m); $h('#bmbBh', !can || !q('#bmbShop').hidden); if (!can && !q('#bmbShop').hidden) shop(false); const c4 = q('#bmbC4'), cv2 = pt || (al && e.bomb); $h('#bmbC4', !cv2); if (cv2) c4.className = pt ? 'p' : canPlant(e) ? 'z' : ''; $h('#bmbKt', !(al && e.kit)); const sv = !m.alive && G.ph !== 'over'; $h('#bmbSp', !sv); if (sv) q('#bmbSp').innerHTML = (e !== m ? `<b>${EC(e.n)} (${e.hp})</b>` : '<b>&nbsp;</b>') + `<small>${G.killer ? 'Zabił Cię ' + EC(G.killer) + '. ' : ''}Klik: następny gracz. Spacja: ${G.fast > 1 ? 'normalne tempo' : 'przyspiesz'}.</small>`;
    let tip = ''; if (m.alive && !m.act && G.ph === 'live') { if (canPlant(m)) tip = 'Przytrzymaj E, żeby podłożyć bombę'; else if (canDef(m)) tip = 'Przytrzymaj E, żeby rozbroić'; else { const dr = G.drops.find(o => o.k !== 'bomba' && WP[o.k].sl === 1 && m.w[1] && hyp(o.x - m.x, o.z - m.z) < 1.1); if (dr) tip = 'E – zamień na: ' + WP[dr.k].n; } } $t('#bmbTp', tip);
  }
  // sklep: kolumny z kartami; mysz jest przechwycona przez grę, więc kursor rysujemy sami
  const DS = { vest: 'Zmniejsza obrażenia tułowia', helm: 'Chroni też głowę', kit: 'Rozbrajanie 2 razy szybciej', fl: 'Oślepia patrzących', sm: 'Zasłona dymna', he: 'Wybucha po chwili', p9: 'Startowy, celny', lasi: 'Dobrze przebija kamizelkę', ody: 'Mocny, w głowę zabija', tur: 'Rewolwer, 6 mocnych strzałów', szer: 'Tani i bardzo szybki', pest: 'Celna w biegu', kuna: '50 naboi w magazynku', locha: 'Strzelba, tylko z bliska', taran: 'Strzelba samopowtarzalna', zbik: 'Tani karabin', kiel: 'Mocny, w głowę zabija', szab: 'Celny, mały odrzut', sok: 'Przybliżenie prawym przyciskiem', jast: 'Lekka snajperka', grzm: 'Snajperka, zabija jednym strzałem' };
  const ICO = ['p9', 'lasi', 'ody', 'tur', 'szer', 'pest', 'kuna', 'locha', 'taran', 'zbik', 'kiel', 'szab', 'sok', 'jast', 'grzm', 'fl', 'sm', 'he'], GI = { vest: '<path d="M22 8l6 5h8l6-5 8 5-3 11 3 4v26H14V28l3-4-3-11z"/><path d="M20 33h10v9H20zm14 0h10v9H34z" opacity=".35"/>', helm: '<path d="M10 38C10 20 20 10 33 10s22 9 22 24v5H42l-4-7H26l-3 6z"/><path d="M20 42c3 9 20 12 27 0" fill="none" stroke-width="3"/>', kit: '<path d="M29 30L12 8l5-2 16 19L49 6l5 2-17 22 11 21a5 5 0 0 1-9 3l-6-17-6 17a5 5 0 0 1-9-3z"/>' };
  const ico = k => { const i = ICO.indexOf(k); return i < 0 ? `<svg viewBox="0 0 64 60" class="ic">${GI[k] || ''}</svg>` : `<i class="ic" style="background-position:${(i % 3) * 50}% ${Math.floor(i / 3) * 20}%"></i>`; };
  function shopDo(it) { if (!buy(G.me, it)) snd('no'); hudAll(); }
  function shopMove(dx, dy) { const w = q('#bmbW').clientWidth, h = q('#bmbW').clientHeight; G.cx = clamp((G.cx === undefined ? w / 2 : G.cx) + dx, 0, w - 2); G.cy = clamp((G.cy === undefined ? h / 2 : G.cy) + dy, 0, h - 2); const c = q('#bmbCu'); c.style.transform = `translate(${G.cx}px,${G.cy}px)`; const r = q('#bmbW').getBoundingClientRect(), o = document.elementFromPoint(r.left + G.cx, r.top + G.cy), b = o && o.closest && o.closest('#bmbShop [data-it]'), it = b ? b.dataset.it : ''; if (it !== G.sh) { G.sh = it; if (it) snd('tick'); shopHov(); } }
  function shopHov() {
    q('#bmbShop').querySelectorAll('[data-it]').forEach(b => b.classList.toggle('o', b.dataset.it === G.sh)); const k = G.sh === 'kar' ? (side(G.me) === 'atk' ? 'kiel' : 'szab') : G.sh, w = WP[k], d = q('#bmbShop .inf'); if (!d) return; if (!k) { d.innerHTML = '<p>Najedź na kartę. Lewy przycisk kupuje, prawy oddaje rzecz kupioną w tej rundzie.</p>'; return; }
    const bar = (n, v) => `<span>${n}<i><b style="width:${Math.round(clamp(v, .04, 1) * 100)}%"></b></i></span>`; d.innerHTML = `<h4>${w ? w.n : GEAR[k][0]}</h4><p>${DS[k] || ''}</p>` + (w && w.sl < 3 ? '<div>' + bar('Obrażenia', w.dmg * (w.pel || 1) / 130) + bar('Szybkość', .075 / w.rate) + bar('Celność', w.sc ? 1 : 1 - w.sp / .055) + bar('Przebicie', w.pen) + bar('Ruch', (w.spd - .75) / .25) + '</div>' : '');
  }
  function shop(on) {
    const m = G.me; if (on && !inBuy(m)) { note(G.ph === 'live' ? 'Kupować można tylko na starcie, na początku rundy' : 'Sklep zamknięty'); on = false; } const sb = q('#bmbShop'), was = sb.hidden; $h('#bmbShop', !on); $h('#bmbCu', !on); if (!on) { G.sk = 0; G.sh = ''; return; } if (was) { G.sk = 0; mb = 0; } const at = side(m) === 'atk';
    sb.innerHTML = `<div class="hd"><h3>Kup ekwipunek</h3><b id="bmbSt"></b><em>$ ${m.money}</em></div><div class="gr">` + SHOP.map(([n, L], ci2) => `<section class="${G.sk === ci2 + 1 ? 's' : ''}"><h4><kbd>${ci2 + 1}</kbd>${n}</h4>` + L.map((id, i) => {
      const r = id === 'kar' ? (at ? 'kiel' : 'szab') : id, w = WP[r]; let p = w ? w.pr : GEAR[r][1]; if (r === 'helm' && m.ar >= 100) p = 350; const cn = w && w.sl === 4 ? m.nd.filter(x => x === r).length : 0, has = w ? (w.sl < 3 ? m.w[w.sl] && m.w[w.sl].k === r : cn >= (r === 'fl' ? 2 : 1)) : r === 'vest' ? m.ar >= 100 : r === 'helm' ? m.ar >= 100 && m.hel : m.kit, no = r === 'kit' && at, bk = G.bo.some(b => b[0] === r);
      return `<div data-it="${r}" class="${has ? 'h' : no || p > m.money ? 'n' : ''}"><u>${i + 1}</u>${ico(r)}<span>${w ? w.n : GEAR[r][0]}${cn > 1 ? ' × ' + cn : ''}</span><b>${no ? 'tylko CT' : has ? (bk ? 'oddaj: prawy' : 'masz') : '$ ' + p}</b></div>`; }).join('') + '</section>').join('') + '</div><div class="inf"></div><p class="kl"><kbd>1–5</kbd> kolumna, potem numer karty · <kbd>Enter</kbd> kup automatycznie · <kbd>B</kbd> zamknij</p>';
    shopMove(0, 0); shopHov();
  }
  function killMsg() { snd('kill'); }
  function table() { const a = G.sd.indexOf('atk'); return [a, 1 - a].map(t => `<table class="${G.sd[t]}"><tr><th>${SN[G.sd[t]]} &nbsp;-&nbsp; ${G.sc[t]}</th><th></th><th>Score</th><th>Deaths</th><th>Money</th></tr>` + G.E.filter(e => e.tm === t).sort((x, y) => y.k - x.k || x.d - y.d).map(e => `<tr class="${e.me ? 'me' : ''}${e.alive ? '' : ' x'}"><td>${EC(e.n)}</td><td>${e.alive ? (e.bomb && t === G.me.tm ? 'Bomb' : '') : 'Dead'}</td><td>${e.k}</td><td>${e.d}</td><td>${t === G.me.tm ? e.money : ''}</td></tr>`).join('') + '</table>').join(''); }
  function board(on) { $h('#bmbBd', !on); if (on) q('#bmbBd').innerHTML = `<h3>${MAPS[SET.map].n} <span>runda ${G.rn}</span></h3>` + table(); }

  // ---------------- menu ----------------
  function preview(k, c) { const m = MAPS[k], g = c.getContext('2d'), s = Math.min(c.width / m.w, c.height / m.h), ox = (c.width - m.w * s) / 2, oz = (c.height - m.h * s) / 2, C = m.th === 'mag' ? ['#8b969c', '#5e666b', '#e08a2a'] : ['#a58a5e', '#d8bd87', '#8a5a2c']; g.fillStyle = m.th === 'mag' ? '#1d252b' : '#5c4424'; g.fillRect(0, 0, c.width, c.height); m.ops.forEach(([t, x, z, w, h]) => { g.fillStyle = t === '#' ? (m.th === 'mag' ? '#1d252b' : '#5c4424') : t === '.' ? C[0] : ',da1234'.includes(t) ? (t === ',' ? C[1] : C[0]) : C[2]; g.fillRect(ox + x * s, oz + z * s, w * s + .5, h * s + .5); }); g.font = '900 26px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const a of ['A', 'B']) { const r = mid(m[a]); g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(a, ox + r.x * s, oz + r.z * s); g.fillStyle = '#ffd34d'; g.fillText(a, ox + r.x * s, oz + r.z * s); } }
  const KEYS = 'W A S D – ruch · mysz – celowanie i strzał · prawy przycisk – luneta · spacja – skok · C – kucanie · Shift – cichy chód · R – przeładowanie · 1–5 lub kółko – broń · F – obejrzyj broń · Q – poprzednia · G – wyrzuć · E – bomba, podnoszenie · B – sklep · Tab – wyniki · Esc – pauza';
  const seg = (n, v, L) => `<div class="sg" data-n="${n}">${L.map(([k, t]) => `<button type="button" data-v="${k}" aria-pressed="${String(k) === String(v)}">${t}</button>`).join('')}</div>`;
  const slid = () => `<label>Czułość myszy <b id="bmbSv">${SET.sens.toFixed(2)}</b><input type="range" id="bmbSs" min="0.2" max="4" step="0.05" value="${SET.sens}"></label><label>Głośność <b id="bmbVv">${Math.round(SET.vol * 100)}%</b><input type="range" id="bmbVs" min="0" max="1" step="0.05" value="${SET.vol}"></label>`;
  function menu() {
    G.on = false; G.run = false; G.ph = 'off'; unlock(); $h('#bmbHud', true); const o = q('#bmbO'); o.hidden = false;
    o.innerHTML = `<h1>OPERACJA DZIK</h1><div class="mn"><h2>Nowa gra</h2><p>5 na 5 z botami. Terroryści podkładają bombę, antyterroryści im przeszkadzają. Do ${WINS} wygranych rund, po ${HALF} rundach zmiana stron.</p><div class="mp">${Object.keys(MAPS).map(k => `<button type="button" data-map="${k}" aria-pressed="${k === SET.map}"><canvas width="300" height="220"></canvas><b>${MAPS[k].n}</b><small>${MAPS[k].d}</small></button>`).join('')}</div>
      <div class="rw"><div><h4>Boty</h4>${seg('lvl', SET.lvl, [[1, 'Łatwe'], [2, 'Średnie'], [3, 'Trudne']])}</div><div><h4>Zaczynasz jako</h4>${seg('side', SET.side, [['los', 'Losowo'], ['atk', 'Terroryści'], ['def', 'Antyterroryści']])}</div></div><div class="rw"><div><h4>Grafika</h4>${seg('q', SET.q, [[0, 'Auto'], [3, 'Wysoka'], [2, 'Średnia'], [1, 'Niska']])}</div></div><div class="rw">${slid()}</div>
      <div class="bt"><button type="button" class="go" data-a="start">Graj</button><button type="button" data-a="hub">← Game Hub</button><button type="button" data-a="close">Zamknij</button></div><p class="ks">${KEYS}</p>${ST.g ? `<p class="ks">Mecze: ${ST.g} · wygrane: ${ST.w} · zabici: ${ST.k} · śmierci: ${ST.d}</p>` : ''}<p class="er" id="bmbEr"></p></div>`; o.querySelectorAll('[data-map]').forEach(b => preview(b.dataset.map, b.querySelector('canvas')));
  }
  function pause() { if (!G.on || G.ph === 'over') return; G.run = false; for (const k in K) K[k] = false; mb = 0; shop(false); board(false); const o = q('#bmbO'); o.hidden = false; o.innerHTML = `<div class="mn sm"><h2>Pauza</h2><div class="bt"><button type="button" class="go" data-a="resume">Wróć do gry</button><button type="button" data-a="fs">${document.fullscreenElement ? 'Zamknij pełny ekran' : 'Pełny ekran'}</button><button type="button" data-a="menu">Zakończ mecz</button></div><div class="rw">${slid()}</div><p class="ks">${KEYS}</p></div>`; }
  function showEnd() { const o = q('#bmbO'), w = G.over, a = G.me.tm; G.run = false; $h('#bmbHud', true); o.hidden = false; snd(w ? 'win' : 'lose'); o.innerHTML = `<div class="mn sm"><h2>${w ? 'Wygrana' : 'Przegrana'} ${G.sc[a]} : ${G.sc[1 - a]}</h2>${table()}<div class="bt"><button type="button" class="go" data-a="start">Jeszcze raz</button><button type="button" data-a="menu">Menu</button></div></div>`; }
  async function start() {
    if (G.busy) return; G.busy = true; acInit(); sndLoad(); const b = q('#bmbO [data-a="start"]'); if (b) { b.disabled = true; b.textContent = 'Wczytuję…'; } lock();
    try { T = T || await import(CDN + 'build/three.module.min.js'); initR(); await Promise.all([loadChars(), loadPost()]); if (!el.open) return; await loadMap(SET.map); if (!el.open) return; G.on = true; G.vk0 = null; startMatch(); fit(); if (b) b.textContent = 'Dopasowuję grafikę…'; await rest(); await tune(); if (!el.open) return; q('#bmbO').hidden = true; $h('#bmbHud', false); G.locked = lockOk(); if (G.locked) G.run = true; else pause(); }
    catch (e) { console.warn('BMB', e); menu(); $t('#bmbEr', 'Nie udało się wczytać gry. Sprawdź internet i spróbuj jeszcze raz.'); } finally { G.busy = false; }
  }
  function act(a) { if (a === 'start') start(); else if (a === 'resume') lock(); else if (a === 'menu') menu(); else if (a === 'close') el.close(); else if (a === 'hub') { el.close(); hubOpen(); } else if (a === 'fs') { document.fullscreenElement ? document.exitFullscreen() : q('#bmbW').requestFullscreen && q('#bmbW').requestFullscreen().then(pause).catch(() => {}); } }

  const CSS = `
#bmb{--a:#ffb000;--b1:#8c9284;--b2:#292c21;position:fixed;inset:0;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;transform:none;padding:0;border:0;border-radius:0;background:#14170f;color:#d8ded3;font:13px/1.4 Verdana,Tahoma,sans-serif;overflow:hidden}
#bmbW{position:absolute;inset:0;overflow:hidden;user-select:none;-webkit-user-select:none}#bmbC{display:block;width:100%;height:100%}
#bmb [hidden]{display:none!important}#bmbHud>*{position:absolute;pointer-events:none}#bmbHud svg{fill:var(--a);stroke:var(--a);stroke-width:0}
#bmbHp,#bmbTm,#bmbMn,#bmbAm{display:flex;align-items:center;gap:9px;bottom:14px;color:var(--a);font:700 clamp(24px,3.7vh,34px)/1 Verdana,Tahoma,sans-serif;font-variant-numeric:tabular-nums;opacity:.94;text-shadow:0 0 3px rgba(0,0,0,.75),0 1px 2px rgba(0,0,0,.8)}#bmbHp svg,#bmbTm svg,#bmbAm svg{height:.86em;width:auto;filter:drop-shadow(0 0 2px rgba(0,0,0,.75))}#bmbHp b{font-weight:700;min-width:2.2em}#bmbAr{font-weight:700}
#bmbHp{left:20px}#bmbHp.l{color:#ff3b1f}#bmbHp.l svg:first-child{fill:#ff3b1f}#bmbHp:not(.hh) .ar{opacity:.62}#bmbTm{left:50%;transform:translateX(-50%)}#bmbTm.r{color:#ff3b1f}#bmbTm.r svg{stroke:#ff3b1f}
#bmbAm{right:22px}#bmbAm.n i,#bmbAm.n svg{display:none}#bmbAm i{width:2px;height:1em;background:var(--a);opacity:.7}#bmbMn{right:22px;bottom:calc(14px + 6.6vh);flex-direction:column;align-items:flex-end;gap:7px}#bmbMd{color:#3ce04a}#bmbMd.m{color:#ff3b1f}
#bmbNg{left:50%;transform:translateX(-50%);bottom:1px;font-size:10px;color:#ddd;opacity:.7;text-shadow:0 1px 1px #000;white-space:nowrap}#bmbR{left:12px;top:12px;width:172px;height:172px}
#bmbF{right:16px;top:16px;display:flex;flex-direction:column;align-items:flex-end;gap:5px;font-size:13px}#bmbF div{display:flex;align-items:center;gap:8px;text-shadow:0 1px 2px #000,0 0 1px #000}#bmbF div>i{display:inline-flex;align-items:center;gap:6px;font-style:normal;color:var(--a);font-size:12px}#bmbF .atk,#bmbCh .atk{color:#ff4b3e}#bmbF .def,#bmbCh .def{color:#9bcbff}#bmbF .ic{width:58px;height:24px;filter:brightness(0) invert(66%) sepia(92%) saturate(1500%) hue-rotate(2deg) drop-shadow(0 1px 1px rgba(0,0,0,.6))}#bmbF svg{width:16px;height:16px}
#bmbCh{left:20px;bottom:21%;font-size:13px;line-height:1.55;color:var(--a);text-shadow:0 1px 2px #000,0 0 1px #000}
#bmbSl{left:210px;top:12px;display:flex;gap:6px;color:var(--a);font-size:12px;align-items:flex-start}#bmbSl div{min-width:26px;padding:3px;display:flex;flex-direction:column;gap:3px}#bmbSl u{text-decoration:none;font-weight:700;width:18px;text-align:center;background:rgba(255,176,0,.24)}#bmbSl div:not(.on) span{display:none}#bmbSl span{width:150px;padding:4px 8px;box-sizing:border-box;background:rgba(40,28,0,.42);border:1px solid rgba(255,176,0,.25)}#bmbSl span.c{border-color:var(--a);background:rgba(90,62,0,.5)}#bmbSl .ic{width:130px;height:54px;filter:brightness(0) invert(66%) sepia(92%) saturate(1500%) hue-rotate(2deg)}
#bmbBh,#bmbC4,#bmbKt{left:20px;width:46px}#bmbBh{top:50%}#bmbC4{top:42%}#bmbKt{top:58%}#bmbBh svg,#bmbKt svg,#bmbC4 svg:first-child{fill:#3ce04a;stroke:#3ce04a}#bmbC4 svg{stroke-width:0!important}#bmbC4.p svg{fill:#ff2a12;animation:bmbbl .45s infinite alternate}#bmbC4.z svg{animation:bmbbl .3s infinite alternate}@keyframes bmbbl{to{opacity:.2}}
#bmbX{left:50%;top:50%;--g:6px}#bmbX i{position:absolute;background:#32fa32}#bmbX i:nth-child(1),#bmbX i:nth-child(2){width:10px;height:1.5px;top:-.75px}#bmbX i:nth-child(3),#bmbX i:nth-child(4){width:1.5px;height:10px;left:-.75px}#bmbX i:nth-child(1){left:var(--g)}#bmbX i:nth-child(2){right:var(--g)}#bmbX i:nth-child(3){top:var(--g)}#bmbX i:nth-child(4){bottom:var(--g)}
#bmbDg{left:50%;top:50%;width:240px;height:240px;margin:-120px}#bmbDg:before{content:"";position:absolute;left:50%;top:0;width:84px;height:26px;margin-left:-42px;background:linear-gradient(180deg,rgba(255,30,10,.85),rgba(255,30,10,0));clip-path:polygon(0 60%,50% 0,100% 60%,82% 100%,50% 50%,18% 100%)}
#bmbFl,#bmbRd{inset:0;opacity:0}#bmbFl{background:#fff;z-index:4}#bmbRd{box-shadow:inset 0 0 90px rgba(210,20,10,.7)}
#bmbSc{inset:0;background:radial-gradient(circle at 50% 50%,transparent 0 45vh,#000 45.4vh)}#bmbSc:before,#bmbSc:after{content:"";position:absolute;background:#000}#bmbSc:before{left:0;right:0;top:50%;height:1px}#bmbSc:after{top:0;bottom:0;left:50%;width:1px}
#bmbU{left:50%;top:62%;transform:translateX(-50%);width:300px;color:var(--a);font-size:13px;text-shadow:0 1px 2px #000}#bmbU div{height:12px;border:1px solid var(--a);padding:2px;margin-top:5px;box-sizing:content-box}#bmbU i{display:block;height:100%;background:var(--a)}
#bmbB{left:50%;top:27%;transform:translateX(-50%);text-align:center;white-space:nowrap;color:#fff;text-shadow:0 1px 3px #000,0 0 2px #000}#bmbB b{display:block;font-size:19px}#bmbB span{font-size:15px;color:var(--a)}
#bmbNt,#bmbTp{left:50%;transform:translateX(-50%);text-align:center;text-shadow:0 1px 3px #000,0 0 2px #000;color:#fff;font-size:14px}#bmbNt{bottom:20%;color:var(--a)}#bmbTp{top:56%;white-space:nowrap}
#bmbSp{left:0;right:0;bottom:0;height:11vh;background:rgba(0,0,0,.72);text-align:center;display:flex;flex-direction:column;justify-content:center;gap:5px;z-index:1}#bmbSp:before{content:"";position:fixed;left:0;right:0;top:0;height:11vh;background:rgba(0,0,0,.72);z-index:-1}#bmbSp b{color:var(--a);font-size:17px}#bmbSp small{font-size:12px;color:#c5ccbd}
#bmb i.ic,#bmb svg.ic{display:block}#bmb i.ic{background:url(gry/bomba/ikony.webp?v=1) 0 0/300% 600% no-repeat}
#bmbShop{inset:0!important;pointer-events:auto!important;cursor:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;padding:24px 20px;box-sizing:border-box;background:rgba(10,12,7,.6);z-index:3;font-size:12px}#bmbShop>*{width:min(1120px,96%);box-sizing:border-box}
#bmbShop .hd{display:flex;align-items:center;gap:18px;padding:9px 14px;background:#4c5844;border:1px solid;border-color:var(--b1) var(--b2) var(--b2) var(--b1)}#bmbShop .hd h3{margin:0;font-size:17px;color:#fff}#bmbShop .hd b{flex:1;font-weight:400;color:#c4b550}#bmbShop .hd em{font:700 23px/1 Verdana,sans-serif;color:var(--a);font-variant-numeric:tabular-nums}
#bmbShop .gr{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;padding:10px;background:rgba(76,88,68,.9);border:1px solid;border-color:var(--b1) var(--b2) var(--b2) var(--b1)}#bmbShop section{display:flex;flex-direction:column;gap:6px;min-width:0}#bmbShop section h4{margin:0 0 1px;font-size:13px;color:#d8ded3;display:flex;gap:7px;align-items:center}#bmbShop section.s h4{color:#c4b550}
#bmbShop section div{position:relative;height:clamp(68px,11.4vh,96px);border:1px solid;border-color:var(--b2) var(--b1) var(--b1) var(--b2);background:#3e4637;box-sizing:border-box;overflow:hidden}#bmbShop section.s div{background:#465040}#bmbShop section div .ic{position:absolute;left:9%;right:9%;top:5px;width:82%;height:calc(100% - 28px);margin:auto}#bmbShop i.ic{aspect-ratio:2.4;width:auto!important;left:0!important;right:0!important}#bmbShop svg.ic{fill:#cfd6c8;stroke:#cfd6c8;padding:5px 0;box-sizing:border-box}
#bmbShop section u{position:absolute;left:7px;top:5px;font:700 11px/1 Verdana,sans-serif;text-decoration:none;color:#97a08c;z-index:1}#bmbShop section span,#bmbShop section b{position:absolute;bottom:5px;white-space:nowrap}#bmbShop section span{left:8px;color:#eef1ea}#bmbShop section b{right:8px;color:var(--a)}
#bmbShop section .o{background:#958831;border-color:#c4b550}#bmbShop section .o b,#bmbShop section .o u{color:#fff}#bmbShop section .h{border-color:#c4b550;background:#5a6149}#bmbShop section .h b{color:#dfe4d9;font-weight:400;font-size:11px}#bmbShop section .h.o{background:#a3963d}#bmbShop section .n .ic{opacity:.28}#bmbShop section .n span{color:#8c9582}#bmbShop section .n b{color:#ff7a5c}
#bmbShop .inf{min-height:56px;padding:8px 14px;background:#4c5844;border:1px solid;border-color:var(--b1) var(--b2) var(--b2) var(--b1);display:flex;align-items:center;gap:20px}#bmbShop .inf h4{margin:0;font-size:15px;min-width:120px;color:#fff}#bmbShop .inf p{margin:0;flex:1}#bmbShop .inf div{display:flex;gap:14px}#bmbShop .inf span{font-size:11px;color:#c3cbb9;width:84px}#bmbShop .inf i{display:block;height:7px;margin-top:4px;background:#2f3528}#bmbShop .inf i b{display:block;height:100%;background:#c4b550}#bmbShop .kl{margin:0;font-size:12px;text-align:center}
#bmbCu{left:0;top:0;z-index:5;width:20px;height:24px;background:#fff;clip-path:polygon(0 0,0 82%,26% 62%,44% 100%,62% 92%,45% 56%,80% 54%)}
#bmb kbd{display:inline-block;min-width:18px;padding:1px 5px;border:1px solid var(--b2);border-radius:0;background:#2f3528;color:#c4b550;font:700 11px/1.4 Verdana,sans-serif;text-align:center;box-sizing:border-box;box-shadow:none}
#bmbBd{left:50%;top:50%;transform:translate(-50%,-50%);width:min(660px,92vw);padding:14px 18px;background:rgba(0,0,0,.66);border:1px solid rgba(255,176,0,.35);z-index:2}#bmbBd h3{margin:0 0 10px;font-size:15px;color:var(--a);display:flex;justify-content:space-between}#bmbBd h3 span{font-weight:400}
#bmb table{width:100%;border-collapse:collapse;font-size:13px;margin:0 0 14px;background:none}#bmb th{font-size:12px;text-align:right;color:inherit;padding:4px 8px;border:0;border-bottom:1px solid;background:none;font-weight:700}#bmb td{padding:3px 8px;text-align:right;border:0;background:none;color:inherit;font-variant-numeric:tabular-nums}#bmb th:first-child,#bmb td:first-child{text-align:left}#bmb td:nth-child(2){text-align:left;width:60px}#bmb table.atk{color:#ff5b4c}#bmb table.def{color:#9bcbff}#bmb tr.me td{background:rgba(255,255,255,.16)}#bmb tr.x td{opacity:.55}
#bmbO{position:absolute;inset:0;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:14px;overflow:auto;padding:20px;box-sizing:border-box;background:linear-gradient(180deg,rgba(38,44,30,.88),rgba(12,14,9,.95))}
#bmbO>h1{margin:0;width:min(820px,100%);font:900 clamp(28px,4.6vw,46px)/1 'Arial Black',Verdana,sans-serif;letter-spacing:.02em;color:#fff;text-shadow:2px 2px 0 #000}
#bmb .mn{width:min(820px,100%);box-sizing:border-box;display:flex;flex-direction:column;gap:12px;padding:0 14px 14px;background:#4c5844;border:1px solid;border-color:var(--b1) var(--b2) var(--b2) var(--b1)}#bmb .mn.sm{width:min(620px,100%)}#bmb .mn h2{margin:0 -14px;padding:8px 14px;font-size:14px;color:#fff;border-bottom:1px solid var(--b2)}#bmb .mn h4{margin:0 0 5px;font-size:12px;color:#c4b550;font-weight:400}#bmb .mn p{margin:0;color:#d8ded3;max-width:none}#bmb .mn p.ks{font-size:11.5px;color:#b3bca9}#bmb .mn p.er{color:#ffb3a0}#bmb .mn p.er:empty{display:none}#bmb .mn table{background:#3e4637}
#bmb .mp{display:grid;grid-template-columns:1fr 1fr;gap:10px}#bmb .mp button{display:grid;grid-template-columns:auto 1fr;grid-template-rows:1fr 1fr;column-gap:12px;text-align:left;padding:8px;border:1px solid;border-color:var(--b2) var(--b1) var(--b1) var(--b2);border-radius:0;background:#3e4637;color:#d8ded3;cursor:pointer;font:inherit}#bmb .mp canvas{grid-row:1/3;width:136px;height:100px}#bmb .mp b{align-self:end;font-size:14px}#bmb .mp small{font-size:12px;color:#b3bca9}#bmb .mp button[aria-pressed=true]{background:#958831;border-color:#c4b550;color:#fff}#bmb .mp button[aria-pressed=true] small{color:#f1edcf}
#bmb .rw{display:grid;grid-template-columns:1fr 1fr;gap:12px 18px}#bmb .sg{display:flex;padding:0;background:#3e4637;border:1px solid;border-color:var(--b2) var(--b1) var(--b1) var(--b2)}#bmb .sg button{flex:1;padding:7px 5px;border:0;border-radius:0;background:transparent;color:#d8ded3;font:12px Verdana,sans-serif;cursor:pointer}#bmb .sg button[aria-pressed=true]{background:#958831;color:#fff}
#bmb label{font-size:12px;color:#d8ded3;display:block}#bmb label b{color:#c4b550;float:right}#bmb input[type=range]{width:100%;accent-color:#c4b550;margin:6px 0 0;padding:0}
#bmb .bt{display:flex;flex-wrap:wrap;gap:8px}#bmb .bt button{padding:8px 18px;border:1px solid;border-color:var(--b1) var(--b2) var(--b2) var(--b1);border-radius:0;background:#4c5844;color:#fff;font:13px Verdana,sans-serif;cursor:pointer}#bmb .bt button:hover{background:#5a6850}#bmb .bt button:active{border-color:var(--b2) var(--b1) var(--b1) var(--b2)}#bmb .bt .go{min-width:140px;color:#c4b550;font-weight:700}#bmb .bt button:disabled{opacity:.6}#bmb button:focus-visible{outline:1px dotted #fff;outline-offset:-4px}
@media(max-width:700px){#bmb .mp,#bmb .rw{grid-template-columns:1fr}}`;
  function build() {
    if (built) return; built = true; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); el = document.createElement('dialog'); el.id = 'bmb';
    el.innerHTML = `<div id="bmbW"><canvas id="bmbC" tabindex="-1"></canvas><div id="bmbHud" hidden><div id="bmbRd"></div><div id="bmbSc" hidden></div><div id="bmbX"><i></i><i></i><i></i><i></i></div><div id="bmbDg" hidden></div>
      <canvas id="bmbR" width="230" height="230"></canvas><div id="bmbF"></div><div id="bmbCh"></div><div id="bmbSl" hidden></div>
      <div id="bmbBh" hidden><svg viewBox="0 0 32 28"><path d="M1 3h5l4 14h15l4-11H9" fill="none" stroke-width="3"/><circle cx="12" cy="23" r="3"/><circle cx="23" cy="23" r="3"/></svg></div><div id="bmbC4" hidden><svg viewBox="0 0 32 24"><path d="M2 5h28v17H2zM8 1h4v4H8zM20 1h4v4h-4z"/><path d="M6 9h9v5H6zM18 9h8v2h-8zM18 13h8v2h-8zM6 17h20v2H6z" fill="#10160c"/></svg></div><div id="bmbKt" hidden><svg viewBox="0 0 32 28"><path d="M4 2l12 13L28 2l1 3-11 13 5 8-4 1-3-6-3 6-4-1 5-8L3 5z"/></svg></div>
      <div id="bmbHp"><svg viewBox="0 0 24 24"><path d="M8 1h8v7h7v8h-7v7H8v-7H1V8h7z"/></svg><b></b><svg class="ar" viewBox="0 0 24 24"><path d="M12 1l9 3v8c0 6-4 9-9 11-5-2-9-5-9-11V4z"/></svg><span id="bmbAr"></span></div><div id="bmbTm"><svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="9" fill="none" stroke-width="2.6"/><path d="M12 8v5l4 3M9 1h6" fill="none" stroke-width="2.6"/></svg><span></span></div>
      <div id="bmbNg"></div><div id="bmbMn"><span id="bmbMd" hidden></span><span id="bmbMo"></span></div><div id="bmbAm"><span id="bmbMg"></span><i></i><span id="bmbRs"></span><svg viewBox="0 0 14 26"><path d="M3 26V11c0-5 2-8 4-11 2 3 4 6 4 11v15z"/></svg></div>
      <div id="bmbU" hidden><span></span><div><i></i></div></div><div id="bmbTp"></div><div id="bmbNt" hidden></div><div id="bmbB" hidden></div><div id="bmbSp" hidden></div><div id="bmbShop" hidden></div><div id="bmbCu" hidden></div><div id="bmbBd" hidden></div><div id="bmbFl"></div></div><div id="bmbO"></div></div>`; document.body.appendChild(el); cv = q('#bmbC');
    q('#bmbO').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a) return act(b.dataset.a); if (b.dataset.map) { SET.map = b.dataset.map; q('#bmbO').querySelectorAll('[data-map]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); } const s = b.closest('.sg'); if (s) { const n = s.dataset.n; SET[n] = n === 'lvl' || n === 'q' ? +b.dataset.v : b.dataset.v; s.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); } saveSet(); });
    q('#bmbO').addEventListener('input', e => { if (e.target.id === 'bmbSs') { SET.sens = +e.target.value; $t('#bmbSv', SET.sens.toFixed(2)); } if (e.target.id === 'bmbVs') { SET.vol = +e.target.value; $t('#bmbVv', Math.round(SET.vol * 100) + '%'); if (ac) out.g.gain.value = SET.vol; } saveSet(); });
    document.addEventListener('keydown', onKey); document.addEventListener('keyup', e => { K[e.code] = false; if (e.code === 'Tab' && el.open) board(false); }); addEventListener('blur', () => { for (const k in K) K[k] = false; mb = 0; });
    cv.addEventListener('mousedown', e => { if (!G.on || !G.locked) return; e.preventDefault(); if (!G.me.alive) { if (e.button === 0) G.spec++; return; } if (!q('#bmbShop').hidden) { if (G.sh) { if (e.button === 0) shopDo(G.sh); else if (e.button === 2) { if (!refund(G.me, G.sh)) snd('no'); hudAll(); } shop(true); } return; } if (e.button === 0) { mb = 1; click(); } if (e.button === 2) { const m = G.me, w = cur(m); if (w && (WP[w.k].sc || WP[w.k].zo) && !m.rel) { m.zoom = (m.zoom + 1) % (WP[w.k].zo ? 2 : 3); m.zoomW = 0; snd('click'); } } }); addEventListener('mouseup', e => { if (e.button === 0) { mb = 0; if (G.me) G.me.pf = false; } }); cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('wheel', wheel, { passive: false });
    document.addEventListener('mousemove', onMouse); document.addEventListener('pointerlockchange', () => { if (!built) return; const l = lockOk(); G.locked = l; if (!G.on || G.ph === 'over') return; if (l) { G.run = true; q('#bmbO').hidden = true; } else if (el.open) pause(); });
    el.addEventListener('cancel', e => { if (G.on && G.ph !== 'over') e.preventDefault(); }); el.addEventListener('close', () => { cancelAnimationFrame(G.raf); G.raf = 0; G.on = G.run = false; unlock(); try { speechSynthesis.cancel(); } catch (e) {} if (document.fullscreenElement) document.exitFullscreen(); saveSet(); if (ac) ac.suspend(); });
  }
  function open() {
    if (!matchMedia('(any-pointer:fine)').matches) { say('Ta gra działa tylko na komputerze, z myszką i klawiaturą.'); return; }
    build(); loadSet(); el.showModal(); menu(); G.last = performance.now(); cancelAnimationFrame(G.raf); G.raf = requestAnimationFrame(frame);
  }
  return { open };
})();
