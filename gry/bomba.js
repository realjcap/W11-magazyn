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
      roof: [[44, 40, 4, 18, 3.2], [48, 48, 4, 2, 3.2], [52, 46, 10, 8, 4]],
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
  const WP = {
    noz: { n: 'Nóż do kartonów', sl: 3, dmg: 42, rate: .5, spd: 1.05, rw: 1500 },
    p9: { n: 'Pistolet P9', sl: 2, dmg: 27, rate: .15, mag: 15, res: 60, rel: 2.1, sp: .007, mv: .025, rc: .8, pen: .5, ro: .8, spd: 1, rw: 300 },
    ody: { n: 'Odyniec', sl: 2, dmg: 54, rate: .25, mag: 7, res: 35, rel: 2.2, sp: .006, mv: .05, rc: 3, pen: .8, ro: .84, spd: 1, rw: 300, pr: 650 },
    pest: { n: 'Pestka', sl: 1, dmg: 26, rate: .08, mag: 30, res: 120, rel: 2.4, sp: .013, mv: .014, rc: .65, pen: .5, ro: .82, spd: 1, rw: 600, pr: 1500, au: 1 },
    locha: { n: 'Locha', sl: 1, dmg: 19, rate: .88, mag: 7, res: 32, rel: 3, sp: .052, mv: .012, rc: 4.5, pen: .5, ro: .6, spd: .93, rw: 900, pr: 1700, pel: 9 },
    kiel: { n: 'Kieł', sl: 1, dmg: 36, rate: .1, mag: 30, res: 90, rel: 2.5, sp: .0055, mv: .055, rc: 1.15, pen: .78, ro: .97, spd: .89, rw: 300, pr: 2500, au: 1, side: 'atk' },
    szab: { n: 'Szabla', sl: 1, dmg: 32, rate: .09, mag: 30, res: 90, rel: 2.8, sp: .0045, mv: .05, rc: .9, pen: .72, ro: .97, spd: .92, rw: 300, pr: 3100, au: 1, side: 'def' },
    grzm: { n: 'Grzmot', sl: 1, dmg: 112, rate: 1.45, mag: 10, res: 30, rel: 3.4, sp: .09, mv: .14, rc: 5, pen: .97, ro: .99, spd: .82, rw: 150, pr: 4750, sc: 1 },
    he: { n: 'Granat', sl: 4, pr: 300, spd: 1, thr: 1 }, fl: { n: 'Błyskowy', sl: 4, pr: 200, spd: 1, thr: 1 }, sm: { n: 'Dymny', sl: 4, pr: 300, spd: 1, thr: 1 },
    bomba: { n: 'Bomba', sl: 5, spd: 1 }
  };
  const SHOP = [['1', 'ody'], ['2', 'pest'], ['3', 'locha'], ['4', 'kar'], ['5', 'grzm'], ['6', 'vest'], ['7', 'helm'], ['8', 'he'], ['9', 'fl'], ['0', 'sm'], ['K', 'kit']];
  const GEAR = { vest: ['Kamizelka', 650], helm: ['Kamizelka i hełm', 1000], kit: ['Zestaw saperski', 400] };
  const NADES = ['he', 'fl', 'sm'];

  // ---------------- dźwięk ----------------
  let ac = null, out = null, nbuf = null; const SET = { sens: 1, vol: .6, map: 'mag', lvl: 2, side: 'los' };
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
  const SPR = {p9:[[0.05,0.32], [0.43,0.32]],ody:[[0.81,0.498]],pest:[[1.368,0.164], [1.592,0.107]],szab:[[1.759,0.118], [1.937,0.187]],kiel:[[2.184,0.498], [2.742,0.5]],locha:[[3.302,0.9]],grzm:[[4.262,1.398]],rel1:[[5.719,0.44]],rel2:[[6.219,0.43]],knife:[[6.709,0.5]],cas:[[7.269,0.294], [7.623,0.396]],boom:[[8.079,0.777]],st_mag:[[8.916,0.103], [9.079,0.106], [9.245,0.11], [9.415,0.108], [9.582,0.111]],st_oaz:[[9.754,0.2], [10.014,0.2], [10.274,0.2], [10.534,0.2]]};
  let sbuf = null, sbP = null;
  function sndLoad() { if (!ac || sbP) return; sbP = fetch('gry/dzwieki/bronie.mp3?v=1').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { sbuf = b; }).catch(() => { sbP = null; }); }
  // k – rodzaj, (x, z) – miejsce na mapie; bez miejsca dźwięk słychać „u siebie”
  function snd(k, x, z, v = 1) {
    if (!ac || SET.vol <= 0) return; const c = camE(); let g0 = v, pan = 0, far = 0;
    if (x !== undefined && c && !(c.x === x && c.z === z)) { const dx = x - c.x, dz = z - c.z, d = hyp(dx, dz), mx = k === 'step' ? 24 : k === 'boom' ? 160 : k[0] === 's' ? 110 : 45; if (d > mx) return; g0 *= Math.pow(1 - d / mx, 1.6); far = d / mx; const yw = G.fr ? G.fr.yaw : 0; pan = clamp((dx * Math.cos(yw) - dz * Math.sin(yw)) / (d + 3), -1, 1); }
    const t = ac.currentTime, P = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (P.pan) P.pan.value = pan; P.connect(out);
    const nz = (at, dur, f, type, vol, q0 = .7, f2) => { const s = ac.createBufferSource(), F = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nbuf; s.loop = true; F.type = type; F.Q.value = q0; F.frequency.setValueAtTime(f * (1 - far * .6), t + at); if (f2) F.frequency.exponentialRampToValueAtTime(f2, t + at + dur); g.gain.setValueAtTime(vol * g0, t + at); g.gain.exponentialRampToValueAtTime(.0008, t + at + dur); s.connect(F).connect(g).connect(P); s.start(t + at, Math.random() * .8); s.stop(t + at + dur + .02); };
    const tn = (at, dur, f, f2, vol, type = 'sine') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + at + dur); g.gain.setValueAtTime(vol * g0, t + at); g.gain.exponentialRampToValueAtTime(.0008, t + at + dur); o.connect(g).connect(P); o.start(t + at); o.stop(t + at + dur + .02); };
    const smp = (n, vol, rate = 1, at = 0) => { if (!sbuf || !SPR[n]) return false; const [a, d] = pick(SPR[n]), s = ac.createBufferSource(), F = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = sbuf; s.playbackRate.value = rate * rnd(.96, 1.04); F.type = 'lowpass'; F.frequency.value = 18000 * Math.pow(1 - far, 2.2) + 700; g.gain.value = vol * g0; s.connect(F).connect(g).connect(P); s.start(t + at, a, d); return true; };
    const shot = (len, f, lo, vv) => { const w = k.slice(2); if (smp(w, .95 * vv, { grzm: .8, locha: .82, kiel: .92, ody: .85 }[w] || 1)) { tn(0, .1, lo, 42, .55 * vv); nz(.03, len * 2, 800, 'lowpass', .12 * vv, .4, 180); return; } nz(0, .035, 5200, 'highpass', .5 * vv); nz(0, len, f, 'lowpass', 1.1 * vv, .5, 260); tn(0, .11, lo, 45, .9 * vv); nz(.03, len * 2.2, 900, 'lowpass', .16 * vv, .4, 200); };
    if (k === 's_p9') shot(.13, 2600, 190, .55); else if (k === 's_ody') shot(.24, 2100, 130, .95); else if (k === 's_pest') shot(.11, 2900, 170, .5); else if (k === 's_locha') shot(.32, 1700, 100, 1.05);
    else if (k === 's_kiel') shot(.2, 2200, 120, .85); else if (k === 's_szab') shot(.17, 3000, 150, .75); else if (k === 's_grzm') { shot(.5, 1900, 85, 1.25); nz(.05, 1.1, 700, 'lowpass', .3, .4, 120); }
    else if (k === 'step') { if (smp(M && M.th === 'oaz' ? 'st_oaz' : 'st_mag', 1)) return; nz(0, .07, 520, 'lowpass', .5, 1); nz(.015, .04, 2100, 'bandpass', .09, 1.2); }
    else if (k === 'dry') nz(0, .03, 3200, 'bandpass', .25, 3); else if (k === 'click') nz(0, .025, 2400, 'bandpass', .3, 4);
    else if (k === 'cas') smp('cas', .5, 1, .32); else if (k === 'rel1') { if (smp('rel1', .8)) return; nz(0, .04, 1800, 'bandpass', .35, 3); nz(.05, .06, 700, 'bandpass', .3, 2); } else if (k === 'rel2') { if (smp('rel2', .9)) return; nz(0, .05, 1300, 'bandpass', .45, 2); nz(.12, .04, 2600, 'bandpass', .4, 4); }
    else if (k === 'knife') smp('knife', .7) || nz(0, .13, 1500, 'bandpass', .3, 1.2, 4200); else if (k === 'stab') { nz(0, .1, 700, 'lowpass', .8); tn(0, .08, 170, 70, .4); }
    else if (k === 'hit') { tn(0, .05, 1500, 900, .16, 'triangle'); } else if (k === 'head') { tn(0, .16, 2300, 1900, .28, 'triangle'); nz(0, .04, 4200, 'highpass', .2); } else if (k === 'hurt') { nz(0, .12, 480, 'lowpass', .7); tn(0, .1, 130, 60, .35); }
    else if (k === 'wall') nz(0, .06, 2600, 'bandpass', .2, 1.5); else if (k === 'bounce') { tn(0, .05, 820, 500, .22, 'triangle'); nz(0, .03, 2500, 'bandpass', .2, 2); }
    else if (k === 'boom') { smp('boom', 1, .7); nz(0, .9, 1500, 'lowpass', 1.6, .4, 70); tn(0, .6, 95, 28, 1.3); nz(.1, 1.6, 420, 'lowpass', .5, .4, 60); } else if (k === 'flash') { nz(0, .25, 4200, 'lowpass', 1, .4, 700); tn(0, .5, 3400, 3300, .06); } else if (k === 'smoke') nz(0, 1.1, 3000, 'bandpass', .35, .6, 900);
    else if (k === 'beep') { tn(0, .09, 1950, 0, .28, 'square'); } else if (k === 'plant') { [0, .13, .26, .39].forEach((a, i) => tn(a, .07, 1300 + i * 160, 0, .16, 'square')); } else if (k === 'defuse') { nz(0, .05, 2600, 'bandpass', .35, 4); nz(.16, .05, 1900, 'bandpass', .3, 4); }
    else if (k === 'buy') { nz(0, .05, 2100, 'bandpass', .35, 3); tn(.06, .09, 1250, 0, .1, 'triangle'); } else if (k === 'no') tn(0, .13, 190, 150, .2, 'square');
    else if (k === 'win') [392, 523, 659, 784].forEach((f, i) => tn(i * .11, .3, f, 0, .16, 'triangle')); else if (k === 'lose') [392, 330, 262].forEach((f, i) => tn(i * .15, .35, f, 0, .16, 'triangle')); else if (k === 'start') { tn(0, .1, 620, 0, .16, 'square'); tn(.14, .2, 880, 0, .16, 'square'); }
  }

  // ---------------- tekstury i materiały (rysowane w kodzie) ----------------
  const TX = {}, MT = {};
  function ctex(k, w, h, f) { if (TX[k]) return TX[k]; const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return TX[k] = t; }
  const noise = (g, w, h, n, a, dark = 1) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < dark * .6 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; const s = 1 + Math.random() * 3; g.fillRect(Math.random() * w, Math.random() * h, s, s); } };
  const blot = (g, w, h, n, c) => { for (let i = 0; i < n; i++) { const X = Math.random() * w, Y = Math.random() * h, r = 25 + Math.random() * 75; for (const a of [0, -w, w]) for (const b of [0, -h, h]) { const x = X + a, y = Y + b; if (x + r < 0 || x - r > w || y + r < 0 || y - r > h) continue; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } } };
  // m – ile metrów ma jedna kopia tekstury
  const MD = {
    mag_wall: [4, (g, w, h) => { g.fillStyle = '#aeb4b8'; g.fillRect(0, 0, w, h); blot(g, w, h, 14, 'rgba(60,70,80,.12)'); noise(g, w, h, 2600, .06); g.fillStyle = 'rgba(0,0,0,.22)'; for (let i = 0; i < 4; i++) g.fillRect(i * w / 4, 0, 2, h); g.fillRect(0, h / 2, w, 2); g.fillStyle = 'rgba(255,255,255,.2)'; for (let i = 0; i < 4; i++) g.fillRect(i * w / 4 + 2, 0, 1, h); }],
    mag_low: [4, (g, w, h) => { g.fillStyle = '#3d5a73'; g.fillRect(0, 0, w, h); blot(g, w, h, 12, 'rgba(0,0,0,.14)'); noise(g, w, h, 2200, .07); g.fillStyle = '#e8b21e'; g.fillRect(0, 0, w, 12); g.fillStyle = '#20262c'; for (let i = -1; i < 16; i++) { g.beginPath(); g.moveTo(i * 32, 12); g.lineTo(i * 32 + 12, 0); g.lineTo(i * 32 + 28, 0); g.lineTo(i * 32 + 16, 12); g.fill(); } }],
    mag_in: [4, (g, w, h) => { g.fillStyle = '#8f9496'; g.fillRect(0, 0, w, h); blot(g, w, h, 26, 'rgba(40,45,50,.14)'); blot(g, w, h, 8, 'rgba(255,255,255,.08)'); noise(g, w, h, 4200, .07); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); g.strokeStyle = 'rgba(30,30,30,.18)'; g.lineWidth = 7; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 60 + Math.random() * 90, Math.random() * 6, Math.random() * 6); g.stroke(); } }],
    mag_out: [5, (g, w, h) => { g.fillStyle = '#5a5d60'; g.fillRect(0, 0, w, h); blot(g, w, h, 18, 'rgba(0,0,0,.18)'); noise(g, w, h, 9000, .16); }],
    oaz_wall: [4, (g, w, h) => { g.fillStyle = '#d8b987'; g.fillRect(0, 0, w, h); blot(g, w, h, 22, 'rgba(130,90,45,.16)'); blot(g, w, h, 12, 'rgba(255,240,205,.2)'); noise(g, w, h, 3600, .07); g.strokeStyle = 'rgba(90,60,30,.35)'; g.lineWidth = 1.2; for (let i = 0; i < 6; i++) { let x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x += Math.random() * 30 - 15, y += Math.random() * 26); g.stroke(); } for (let i = 0; i < 5; i++) { const x = Math.random() * w, y = Math.random() * h; g.fillStyle = 'rgba(165,110,65,.5)'; for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) g.fillRect(x + a * 22 + (b % 2) * 11, y + b * 11, 20, 9); } }],
    oaz_low: [4, (g, w, h) => { g.fillStyle = '#a9804f'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = -1; x < 9; x++) { const l = Math.random() * 30 - 15; g.fillStyle = `rgb(${176 + l},${134 + l},${86 + l})`; g.fillRect(x * w / 8 + (y % 2) * w / 16 + 2, y * h / 8 + 2, w / 8 - 4, h / 8 - 4); } noise(g, w, h, 3000, .08); }],
    oaz_in: [4, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const l = Math.random() * 22 - 11; g.fillStyle = `rgb(${160 + l},${128 + l},${92 + l})`; g.fillRect(x * w / 8, y * h / 8, w / 8 - 2, h / 8 - 2); } noise(g, w, h, 3000, .09); }],
    oaz_out: [6, (g, w, h) => { g.fillStyle = '#d3b27c'; g.fillRect(0, 0, w, h); blot(g, w, h, 30, 'rgba(120,85,45,.14)'); blot(g, w, h, 18, 'rgba(255,235,190,.2)'); noise(g, w, h, 9000, .1); g.fillStyle = 'rgba(110,85,55,.5)'; for (let i = 0; i < 50; i++) { g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 1.5 + Math.random() * 3, Math.random() * 3, 0, 7); g.fill(); } }],
    crate: [2, (g, w, h) => { g.fillStyle = '#6d4a26'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { const l = Math.random() * 26 - 13; g.fillStyle = `rgb(${158 + l},${113 + l},${64 + l * .7})`; g.fillRect(0, i * h / 6 + 1.5, w, h / 6 - 3); g.strokeStyle = 'rgba(70,40,15,.28)'; for (let k = 0; k < 5; k++) { const y = (i + Math.random()) * h / 6; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 5, w * .6, y - 5, w, y); g.stroke(); } } g.fillStyle = '#86592c'; const b = w * .1; g.fillRect(0, 0, w, b); g.fillRect(0, h - b, w, b); g.fillRect(0, 0, b, h); g.fillRect(w - b, 0, b, h); g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 4); g.fillRect(-w * .62, -b / 2, w * 1.24, b); g.restore(); g.strokeStyle = 'rgba(40,20,5,.55)'; g.lineWidth = 2; g.strokeRect(b, b, w - 2 * b, h - 2 * b); g.fillStyle = '#d9d2c4'; for (const x of [b / 2, w - b / 2]) for (const y of [b / 2, h - b / 2]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } noise(g, w, h, 1500, .08); }],
    carton: [1, (g, w, h) => { g.fillStyle = '#b98a55'; g.fillRect(0, 0, w, h); noise(g, w, h, 900, .06); g.fillStyle = '#d6b483'; g.fillRect(w * .43, 0, w * .14, h); g.strokeStyle = 'rgba(70,40,15,.6)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); g.fillStyle = '#efe9dc'; g.fillRect(w * .64, h * .55, w * .26, h * .28); g.fillStyle = '#333'; for (let i = 0; i < 9; i++) g.fillRect(w * .66 + i * w * .024, h * .6, 1 + Math.random() * 3, h * .12); }],
    metal: [2.6, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { const x = i * w / 12, gr = g.createLinearGradient(x, 0, x + w / 12, 0); gr.addColorStop(0, 'rgba(0,0,0,.42)'); gr.addColorStop(.3, 'rgba(0,0,0,.05)'); gr.addColorStop(.7, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = gr; g.fillRect(x, 0, w / 12, h); } blot(g, w, h, 6, 'rgba(120,60,20,.16)'); noise(g, w, h, 1200, .07); }],
    plain: [2, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); noise(g, w, h, 1400, .09); blot(g, w, h, 6, 'rgba(0,0,0,.08)'); }],
    cloth: [1, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#f0e6d2' : '#b63a32'; g.fillRect(i * w / 4, 0, w / 4, h); } noise(g, w, h, 700, .06); }],
    roof: [3, (g, w, h) => { g.fillStyle = '#6e757a'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 6; i++) g.fillRect(i * w / 6, 0, 5, h); noise(g, w, h, 900, .06); }]
  };
  const mat = k => MT[k] || (MT[k] = new T.MeshLambertMaterial({ map: ctex(k, 512, 512, MD[k][1]), vertexColors: true }));

  // ---------------- budowanie mapy: ściany i rzeczy sklejone po jednym obiekcie na materiał ----------------
  let GB = {};
  function quad(mt, p, n, uv, col) { const b = GB[mt] || (GB[mt] = { p: [], n: [], u: [], c: [], i: [] }), k = b.p.length / 3; for (let i = 0; i < 4; i++) { b.p.push(...p[i]); b.n.push(...n); b.u.push(uv[i][0], uv[i][1]); const c = col[i]; b.c.push(c[0], c[1], c[2]); } b.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  // prostopadłościan; tint – kolor, fit – tekstura dopasowana do ścianki (skrzynie, kartony), ao – przyciemnienie dołu
  function bx(mt, x0, y0, z0, x1, y1, z1, o = {}) {
    const t = o.tint || [1, 1, 1], m = MD[mt][0], lo = o.ao ? .55 : 1, sh = (k, y) => { const v = k * (o.ao ? lo + (1 - lo) * Math.min(1, (y - (o.y0 || 0)) / 1.3) : 1); return [t[0] * v, t[1] * v, t[2] * v]; }, U = d => o.fit ? Math.max(1, Math.round(d / m)) : d / m, V = o.fit ? [0, Math.max(1, Math.round((y1 - y0) / m))] : [y0 / m, y1 / m];
    const ys = o.ao && y1 - y0 > 1.8 && !o.fit ? [y0, y0 + 1.3, y1] : [y0, y1];
    for (let s = 0; s < ys.length - 1; s++) {
      const a = ys[s], b = ys[s + 1], va = V[0] + (V[1] - V[0]) * (a - y0) / (y1 - y0), vb = V[0] + (V[1] - V[0]) * (b - y0) / (y1 - y0), ux = o.fit ? [0, U(x1 - x0)] : [x0 / m, x1 / m], uz = o.fit ? [0, U(z1 - z0)] : [z0 / m, z1 / m], A = sh(.94, a), B = sh(.94, b), A2 = sh(.86, a), B2 = sh(.86, b);
      if (!(o.no || '').includes('s')) quad(mt, [[x0, a, z1], [x1, a, z1], [x1, b, z1], [x0, b, z1]], [0, 0, 1], [[ux[0], va], [ux[1], va], [ux[1], vb], [ux[0], vb]], [A, A, B, B]);
      if (!(o.no || '').includes('n')) quad(mt, [[x1, a, z0], [x0, a, z0], [x0, b, z0], [x1, b, z0]], [0, 0, -1], [[ux[1], va], [ux[0], va], [ux[0], vb], [ux[1], vb]], [A, A, B, B]);
      if (!(o.no || '').includes('e')) quad(mt, [[x1, a, z1], [x1, a, z0], [x1, b, z0], [x1, b, z1]], [1, 0, 0], [[uz[1], va], [uz[0], va], [uz[0], vb], [uz[1], vb]], [A2, A2, B2, B2]);
      if (!(o.no || '').includes('w')) quad(mt, [[x0, a, z0], [x0, a, z1], [x0, b, z1], [x0, b, z0]], [-1, 0, 0], [[uz[0], va], [uz[1], va], [uz[1], vb], [uz[0], vb]], [A2, A2, B2, B2]);
    }
    const c = sh(1.05, y1), d = sh(.6, y0), f = o.fit;
    if (!(o.no || '').includes('t')) quad(mt, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], f ? [[0, 0], [U(x1 - x0), 0], [U(x1 - x0), U(z1 - z0)], [0, U(z1 - z0)]] : [[x0 / m, z1 / m], [x1 / m, z1 / m], [x1 / m, z0 / m], [x0 / m, z0 / m]], [c, c, c, c]);
    if (y0 > .01 && !(o.no || '').includes('b')) quad(mt, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [[x0 / m, z0 / m], [x1 / m, z0 / m], [x1 / m, z1 / m], [x0 / m, z1 / m]], [d, d, d, d]);
  }
  const solid = (x, z) => !inM(x, z) || grid[ci(x, z)] === '#';
  function buildWorld() {
    GB = {}; const th = M.th, wl = th + '_wall', lw = th + '_low', G0 = new T.Group(), tall = c => '#rtbCK'.includes(c);
    // jasność podłogi: ciemniej przy ścianach i rzeczach, jaśniej pod lampami
    const lamp = (x, z) => { let v = 0; for (const [a, b] of M.lamps || []) { const d = hyp(x - a, z - b); if (d < 7) v += .55 * (1 - d / 7) ** 2; } return Math.min(.6, v); };
    const occ = (x, z) => !inM(x, z) ? 1 : tall(grid[ci(x, z)]) ? 1 : 'cklo'.includes(grid[ci(x, z)]) ? .6 : 0, cor = (x, z) => 1 - .16 * (occ(x, z) + occ(x - 1, z) + occ(x, z - 1) + occ(x - 1, z - 1)) + lamp(x, z);
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = grid[ci(x, z)]; if (c === '#') continue; const inn = roofY[ci(x, z)] < 50, m = th + (inn ? '_in' : '_out'), u = MD[m][0], C = [[x, z + 1], [x + 1, z + 1], [x + 1, z], [x, z]], k = inn ? .92 : 1;
      if (!'1234'.includes(c)) quad(m, C.map(([a, b]) => [a, 0, b]), [0, 1, 0], C.map(([a, b]) => [a / u, b / u]), C.map(([a, b]) => { const v = cor(a, b) * k; return [v, v, v]; }));
      // ściany: ścianka tylko tam, gdzie obok jest podłoga
      const wy = M.H; for (const [dx, dz, no] of [[0, -1, 's'], [0, 1, 'n'], [-1, 0, 'e'], [1, 0, 'w']]) if (solid(x + dx, z + dz)) { const X = x + dx, Z = z + dz, all = 'nsewtb'.replace(no, ''); bx(lw, X, 0, Z, X + 1, 1.2, Z + 1, { ao: 1, no: all }); bx(wl, X, 1.2, Z, X + 1, wy, Z + 1, { no: all }); }
    }
    const done = new Uint8Array(W * H), TINT = [[.78, .24, .18], [.2, .42, .66], [.25, .5, .32], [.82, .6, .18]]; let nb = 0;
    M.ops.forEach(([c, x, z, w, h]) => {
      const X = x + w, Z = z + h, sd = n => { const s = Math.sin((x * 12.9 + z * 78.2 + n * 37.7)) * 43758.5; return s - Math.floor(s); };
      if (c === 'c') bx('crate', x + .02, 0, z + .02, X - .02, 1.1, Z - .02, { fit: 1 }); else if (c === 'C') { bx('crate', x + .02, 0, z + .02, X - .02, 1.1, Z - .02, { fit: 1, no: 't' }); bx('crate', x + .02, 1.1, z + .02, X - .02, 2.2, Z - .02, { fit: 1, tint: [.93, .93, .9] }); }
      else if (c === 'k' || c === 'K') { const n = c === 'k' ? 2 : 4, hh = c === 'k' ? 1.3 : 2.5, L = (hh - .14) / n; bx('crate', x, 0, z, X, .14, Z, { tint: [.8, .75, .7] }); for (let l = 0; l < n; l++) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const v = .86 + sd(l * 4 + a * 2 + b) * .2; bx('carton', x + a + .02, .14 + l * L, z + b + .02, x + a + .98, .13 + (l + 1) * L, z + b + .98, { fit: 1, tint: [v, v, v] }); } }
      else if (c === 'l') { bx('plain', x + .15 * (w === 1), 0, z + .15 * (h === 1), X - .15 * (w === 1), .95, Z - .15 * (h === 1), { tint: th === 'mag' ? [.82, .82, .8] : [.8, .68, .5], ao: 1 }); if (th === 'mag') bx('plain', x + .1 * (w === 1), .72, z + .1 * (h === 1), X - .1 * (w === 1), .84, Z - .1 * (h === 1), { tint: [.95, .72, .1], no: 'b' }); }
      else if (c === 't') { const wh = [.93, .94, .95]; bx('metal', x + .05, .75, z + .05, X - .05, 3.2, Z - .05, { tint: wh }); bx('plain', x + .3, .4, z + .3, X - .3, .75, Z - .1, { tint: [.16, .17, .19] }); for (const a of [z + .5, Z - 2.6, Z - 1.4]) for (const b of [x + .08, X - .45]) bx('plain', b, 0, a, b + .37, .85, a + .9, { tint: [.09, .09, .1] }); bx('plain', x + .25, .95, z, X - .25, 3, z + .06, { tint: [.7, .72, .75] }); bx('plain', x + w / 2 - .03, .95, z - .02, x + w / 2 + .03, 3, z + .06, { tint: [.25, .27, .3] }); }
      else if (c === 'b') { const t = TINT[nb++ % 4]; bx('metal', x, 0, z, X, 2.6, Z, { tint: t, ao: 1 }); for (const a of [0, 2.48]) { bx('plain', x - .03, a, z - .03, X + .03, a + .12, z + .09, { tint: t.map(v => v * .7) }); bx('plain', x - .03, a, Z - .09, X + .03, a + .12, Z + .03, { tint: t.map(v => v * .7) }); } }
      else if (c === 'o') { bx('plain', x, .74, z + .08, X, .8, Z - .08, { tint: [.62, .45, .28] }); for (const a of [x + .05, X - .13]) bx('plain', a, 0, z + .15, a + .08, .74, Z - .15, { tint: [.3, .32, .35] }); bx('plain', x + w / 2 - .35, .82, z + h / 2 - .04, x + w / 2 + .35, 1.22, z + h / 2 + .02, { tint: [.1, .11, .13] }); bx('plain', x + .3, 0, z + .2, x + .8, .7, Z - .2, { tint: [.45, .47, .5] }); }
      else if (c === 'm') { bx('crate', x, 0, z, X, 1, Z, { fit: 1, tint: [.95, .9, .85] }); bx('cloth', x - .2, 2.35, z - .2, X + .2, 2.45, Z + .2); for (const a of [x + .05, X - .13]) for (const b of [z + .05, Z - .13]) bx('plain', a, 1, b, a + .08, 2.35, b + .08, { tint: [.42, .3, .18] }); for (let i = 0; i < w * 2; i++) { const cc = [[.85, .45, .1], [.75, .15, .12], [.35, .55, .15], [.9, .75, .25]][Math.floor(sd(i) * 4)]; bx('plain', x + .1 + i * .5, 1, z + .3, x + .5 + i * .5, 1.14, Z - .3, { tint: cc }); } }
      else if (c === 'e') { bx('plain', x, 0, z, X, .6, Z, { tint: th === 'mag' ? [.6, .6, .6] : [.78, .62, .42], ao: 1 }); bx('plain', x + .15, .6, z + .15, X - .15, .63, Z - .15, { tint: [.35, .24, .14] }); palm(G0, x + w / 2, z + h / 2, sd(3)); }
      else if (c === 'r') rack(x, z, w, h, sd);
      else if (c >= '1' && c <= '4') bx('plain', x, 0, z, X, c * .25, Z, { tint: th === 'mag' ? [.62, .64, .66] : [.82, .68, .48], no: 'b' });
      else if (c === 'd' || c === 'a') { const y = c === 'd' ? 2.6 : 3.1; bx(wl, x, y, z, X, M.H, Z); // obramowanie przejścia
        const f = th === 'mag' ? [.9, .7, .1] : [.55, .38, .22]; for (const [e0, e1, a] of solid(x - 1, z) ? [[z - .05, z + .1, 0], [Z - .1, Z + .05, 0]] : solid(x, z - 1) ? [[x - .05, x + .1, 1], [X - .1, X + .05, 1]] : []) { const P = (u0, u1, y0, y1) => a ? bx('plain', e0, y0, u0, e1, y1, u1, { tint: f }) : bx('plain', u0, y0, e0, u1, y1, e1, { tint: f }), s0 = a ? z : x, s1 = a ? Z : X; P(s0, s0 + .12, 0, y); P(s1 - .12, s1, 0, y); P(s0, s1, y - .12, y); } }
      else if (c === 'w') { bx(lw, x, 0, z, X, 1.05, Z, { ao: 1 }); bx(wl, x, 2.3, z, X, M.H, Z); bx('plain', x - .08, 1.05, z - .08, X + .08, 1.11, Z + .08, { tint: [.85, .85, .82] }); }
    });
    // dachy: spód widoczny od środka, wierzch rzuca cień
    M.roof.forEach(([x, z, w, h, y]) => { bx('roof', x, y, z, x + w, y + .25, z + h, { tint: th === 'mag' ? [1.25, 1.27, 1.3] : [1.25, 1, .72] }); if (th === 'mag') for (let a = x + 4; a < x + w; a += 8) bx('plain', a, y - .35, z, a + .25, y, z + h, { tint: [.5, .53, .57] }); });
    if (th === 'oaz') skyline(); decor(G0);
    for (const k in GB) { const b = GB[k], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); const m = new T.Mesh(g, mat(k)); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; G0.add(m); }
    GB = {}; return G0;
  }
  function rack(x, z, w, h, sd) { // regał paletowy: słupy, belki, na półkach kartony
    const o = [.95, .42, .08], b = [.13, .28, .55], lx = w > h, L = lx ? w : h; for (let i = 0; i <= L; i += 2) for (const s of [.04, 1.84]) { const a = Math.min(i, L - .12); lx ? bx('plain', x + a, 0, z + s, x + a + .12, 5, z + s + .12, { tint: b }) : bx('plain', x + s, 0, z + a, x + s + .12, 5, z + a + .12, { tint: b }); }
    for (let l = 0; l < 3; l++) { const y = [.12, 1.75, 3.4][l], hh = [1.45, 1.45, 1.6][l]; if (l) for (const s of [.02, 1.86]) lx ? bx('plain', x, y - .14, z + s, x + w, y, z + s + .12, { tint: o }) : bx('plain', x + s, y - .14, z, x + s + .12, y, z + h, { tint: o }); lx ? bx('crate', x, y - .02 - .1 * !l, z + .1, x + w, y, z + 1.9, { tint: [.75, .7, .65] }) : bx('crate', x + .1, y - .02 - .1 * !l, z, x + 1.9, y, z + h, { tint: [.75, .7, .65] });
      for (let i = 0; i < L; i++) for (let s = 0; s < 2; s++) { const v = .74 + sd(l * 50 + i * 2 + s) * .3, k = hh / 2; for (let n = 0; n < 2; n++) { const a = i + .05, c = s + .06; lx ? bx('carton', x + a, y + n * k, z + c, x + a + .92, y + (n + 1) * k - .02, z + c + .88, { fit: 1, tint: [v, v, v] }) : bx('carton', x + c, y + n * k, z + a, x + c + .88, y + (n + 1) * k - .02, z + a + .92, { fit: 1, tint: [v, v, v] }); } } }
  }
  function palm(g, x, z, s) { const tr = new T.MeshLambertMaterial({ color: 0x8a6a44 }), lf = new T.MeshLambertMaterial({ color: 0x4d7a2e, side: T.DoubleSide }), P = new T.Group(), n = 5; let y = .6, dx = 0; for (let i = 0; i < n; i++) { const m = new T.Mesh(new T.CylinderGeometry(.11 - i * .008, .14 - i * .008, .95, 7), tr); m.position.set(dx, y + .45, 0); m.rotation.z = -.05 * i; P.add(m); y += .9; dx += .05 * i; } for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + s, geo = new T.PlaneGeometry(.55, 2.3, 1, 4); geo.translate(0, 1.15, 0); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const t = p.getY(k) / 2.3; p.setZ(k, -t * t * 1.25); p.setX(k, p.getX(k) * (1 - t * .8)); } geo.computeVertexNormals(); const m = new T.Mesh(geo, lf); m.position.set(dx, y, 0); m.rotation.order = 'YXZ'; m.rotation.set(1.05, a, 0); m.rotation.x = 1.15 + (i % 2) * .25; P.add(m); } P.position.set(x, 0, z); P.rotation.y = s * 6; P.traverse(m => { if (m.isMesh) m.castShadow = true; }); g.add(P); }
  function skyline() { // wyższe domy za ścianami, żeby miasteczko nie kończyło się na murze
    let n = 0; for (let k = 0; k < 900 && n < 34; k++) { const w = 4 + (k * 7) % 6, h = 4 + (k * 5) % 6, x = 1 + (k * 37) % (W - w - 2), z = 1 + (k * 53) % (H - h - 2); let ok = true; for (let j = z; j < z + h && ok; j++) for (let i = x; i < x + w; i++) if (grid[ci(i, j)] !== '#' || roofY[ci(i, j)] < 50 || sol[ci(i, j)].u) { ok = false; break; } if (!ok) continue; n++; for (let j = z; j < z + h; j++) for (let i = x; i < x + w; i++) sol[ci(i, j)].u = 1; const y = 7.5 + (k * 13) % 5, v = .86 + (k % 5) * .06; bx('oaz_wall', x, 6, z, x + w, y, z + h, { tint: [v, v * .97, v * .92] }); bx('plain', x - .15, y, z - .15, x + w + .15, y + .25, z + h + .15, { tint: [.72, .55, .36] }); }
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (grid[ci(x, z)] === '#') bx('oaz_wall', x, 5.9, z, x + 1, 6, z + 1, { no: 'nsewb', tint: [.95, .92, .86] });
  }
  function decal(g, x, y, z, w, h, ry, rx, tex, o = {}) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial(Object.assign({ map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }, o))); m.rotation.order = 'YXZ'; m.rotation.set(rx, ry, 0); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; }
  const txt = (s, c, bg) => ctex('t' + s + c + bg, 256, 256, (g, w, h) => { if (bg) { g.strokeStyle = c; g.lineWidth = 16; g.strokeRect(14, 14, w - 28, h - 28); } g.fillStyle = c; g.font = '900 190px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, w / 2, h / 2 + 10); g.globalCompositeOperation = 'destination-out'; noise(g, w, h, 1600, .9); });
  function decor(g) {
    for (const s of ['A', 'B']) { const r = M[s], c = mid(r), t = new T.MeshLambertMaterial({ color: M.th === 'mag' ? 0xf0b81c : 0xc43a22, transparent: true, opacity: .75, polygonOffset: true, polygonOffsetFactor: -1, depthWrite: false });
      for (const [x, z, w, h] of [[r[0], r[1], r[2], .14], [r[0], r[1] + r[3] - .14, r[2], .14], [r[0], r[1], .14, r[3]], [r[0] + r[2] - .14, r[1], .14, r[3]]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), t); m.rotation.x = -Math.PI / 2; m.position.set(x + w / 2, .012, z + h / 2); m.receiveShadow = true; g.add(m); }
      let bz = c.z; for (const dz of [2.4, -2.4, 0, 3, -3]) if (navOk[ci(Math.floor(c.x), Math.floor(c.z + dz))] && navOk[ci(Math.floor(c.x - 1), Math.floor(c.z + dz + .9))] && navOk[ci(Math.floor(c.x + 1), Math.floor(c.z + dz - .9))]) { bz = c.z + dz; break; } decal(g, c.x, .015, bz, 2.6, 2.6, 0, -Math.PI / 2, txt(s, M.th === 'mag' ? '#f0b81c' : '#c43a22', 1)); }
    // litery i strzałki na ścianach w stronę miejsc
    const lt = M.th === 'mag' ? '#f5c62a' : '#b5301c', S = M.th === 'mag' ? [[23.98, 3, 34, -Math.PI / 2, '←A'], [30.02, 3, 40, Math.PI / 2, 'A→'], [63.98 - 6, 3, 34, -Math.PI / 2, 'B→'], [34, 3, 22, 0, '']] : [[13.98, 3, 24, -Math.PI / 2, 'A'], [20.02, 3, 44, Math.PI / 2, 'A'], [36, 3.2, 58.02 - .0, 0, 'B'], [59.98, 3, 32.6, -Math.PI / 2, '']];
    S.forEach(([x, y, z, r, s]) => { if (s && solid(Math.floor(x + Math.sin(r + Math.PI) * .5), Math.floor(z + Math.cos(r + Math.PI) * .5))) decal(g, x + Math.sin(r) * .02, y, z + Math.cos(r) * .02, 1.8, 1.8, r, 0, txt(s.replace(/[←→]/, ''), lt, 1)); });
    if (M.lamps) { const a = new T.MeshBasicMaterial({ color: 0xfff6dc }), b = new T.MeshLambertMaterial({ color: 0x50555a }); M.lamps.forEach(([x, z]) => { const l = new T.Mesh(new T.BoxGeometry(1.7, .06, .3), a), h = new T.Mesh(new T.BoxGeometry(1.8, .12, .42), b); l.position.set(x, 5.6, z); h.position.set(x, 5.69, z); g.add(l, h); for (const s of [-.7, .7]) { const c = new T.Mesh(new T.BoxGeometry(.02, 1.3, .02), b); c.position.set(x + s, 6.35, z); g.add(c); } }); }
    if (M.th === 'oaz') { // drzwi i okiennice na ścianach
      const dr = ctex('door', 128, 256, (c, w, h) => { c.fillStyle = '#3f6a72'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 4; for (let i = 0; i < 4; i++) c.strokeRect(12 + (i % 2) * 54, 14 + (i >> 1) * 120, 48, 106); noise(c, w, h, 900, .12); c.fillStyle = '#d8b35a'; c.fillRect(98, 128, 10, 16); }), wn = ctex('win', 128, 128, (c, w, h) => { c.fillStyle = '#7b5733'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b2329'; c.fillRect(12, 12, w - 24, h - 24); c.fillStyle = '#7b5733'; c.fillRect(w / 2 - 4, 0, 8, h); c.fillRect(0, h / 2 - 4, w, 8); c.fillStyle = 'rgba(160,200,220,.18)'; c.fillRect(14, 14, 44, 44); });
      let k = 0; for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 2; x++) for (const [dz, r] of [[1, 0], [-1, Math.PI]]) if (solid(x, z) && solid(x + 1, z) && !solid(x, z + dz) && !solid(x + 1, z + dz) && roofY[ci(x, z + dz)] > 50 && (x * 7 + z * 13) % 11 === 0) { const Z = dz > 0 ? z + 1.02 : z - .02; if (k++ % 3 === 0 && navOk[ci(x, z + dz)] && navOk[ci(x + 1, z + dz)]) decal(g, x + 1, 1.05, Z, 1.05, 2.1, r, 0, dr, { transparent: false }); else decal(g, x + 1, 4.1, Z, 1.1, 1.2, r, 0, wn, { transparent: false }); }
    }
  }

  // ---------------- modele broni (lufa w stronę -z); g – prawa dłoń, h – lewa dłoń, m – wylot lufy ----------------
  const gm = {}, GMAT = (c, e) => gm[c + (e || '')] || (gm[c + (e || '')] = new T.MeshLambertMaterial({ color: c, emissive: e || 0 })), GG = {};
  // siatki broni: gry/modele/bronie.glb (z paczki @adatechnology/game-weapons-three, licencja MIT); [chwyt x, y, łoże x, y, długość, odsunięcie]
  const GUN = {}, GPS = { p9: [.03, -.07, 0, 0, .2, .015], ody: [.05, -.075, 0, 0, .27, .015], pest: [.275, -.075, .55, -.012, .7, .06], locha: [.36, -.075, .69, -.02, .99, .06], kiel: [.32, -.075, .6, -.012, .88, .06], szab: [.31, -.075, .6, -.012, .84, .06], grzm: [.385, -.075, .66, -.012, 1.2, .06], fl: 1, sm: 1 };
  async function loadGuns(L) {
    if (GUN.kiel) return; const gl = await L.loadAsync('gry/modele/bronie.glb?v=1'); gl.scene.updateMatrixWorld(true); const m = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x3c3c3c, shininess: 30 });
    gl.scene.traverse(o => { if (!o.isMesh) return; let n = o; while (n && !GPS[n.name]) n = n.parent; if (!n) return; const p = GPS[n.name], g = o.geometry; g.applyMatrix4(o.matrixWorld); if (p === 1) { g.scale(.85, .85, .85); g.translate(0, -.065, 0); } else { g.rotateY(Math.PI / 2); g.translate(0, -.05 - p[1], p[0] + p[5]); } GUN[n.name] = new T.Mesh(g, m); });
  }
  function gunModel(k) {
    if (GUN[k]) { const g = new T.Group(), p = GPS[k], y = p[1] ? -.05 - p[1] : 0; g.add(GUN[k].clone()); g.userData = p === 1 ? { g: [0, 0, 0], h: null, m: [0, 0, 0] } : { g: [0, p[5] < .05 ? -.045 : -.05, p[5]], h: p[2] ? [0, p[3] + y, -p[2] + p[0] + p[5]] : [-.012, -.055, 0], m: [0, y, -p[4] + p[0] + p[5]] }; return g; }
    const g = new T.Group(), dk = GMAT('#23262a'), md = GMAT('#3a3e44'), lt = GMAT('#6d737a'), wd = GMAT('#7a4a22'), tan = GMAT('#8b7a58');
    const B = (w, h, l, m, x, y, z, rx = 0) => { const key = w + ',' + h + ',' + l, p = new T.Mesh(GG[key] || (GG[key] = new T.BoxGeometry(w, h, l)), m); p.position.set(x, y, z); p.rotation.x = rx; g.add(p); return p; };
    const C = (r, l, m, y, z, r2 = r) => { const key = 'c' + r + ',' + l + ',' + r2, p = new T.Mesh(GG[key] || (GG[key] = new T.CylinderGeometry(r, r2, l, 10)), m); p.rotation.x = Math.PI / 2; p.position.set(0, y, z); g.add(p); return p; };
    let G1 = [0, -.05, .06], H1 = [0, -.03, -.24], m = [0, .05, -.5];
    if (k === 'noz') { B(.03, .035, .13, GMAT('#d9a21b'), 0, 0, -.02); B(.034, .012, .08, dk, 0, .012, -.02); B(.006, .024, .1, lt, 0, .002, -.13); G1 = [0, 0, 0]; H1 = null; }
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
  async function loadChars() {
    if (CHT.atk && CHT.def) return;
    const [{ GLTFLoader }, sk] = await Promise.all([import(CDN + 'examples/jsm/loaders/GLTFLoader.js'), import(CDN + 'examples/jsm/utils/SkeletonUtils.js')]); SKU = sk; const L = new GLTFLoader(); const gp = loadGuns(L).catch(e => console.warn('bronie', e)); // bez pliku zostają proste modele z kodu
    await Promise.all(Object.keys(CHM).map(async s => {
      const gl = await L.loadAsync(`gry/modele/ludzie/${CHM[s]}.glb?v=7c67bdc51c`), root = gl.scene, B = {}; root.updateMatrixWorld(true);
      root.traverse(o => { if (o.isBone) B[o.name] = o; if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; const n = (o.material && o.material.name) || ''; if (/zeby|jezyk/.test(n)) o.visible = false; const m = o.material; if (m && !m.userData.l) { o.material = new T.MeshLambertMaterial({ map: m.map, color: m.color, name: n }); } } });
      const rest = {}; for (const n in B) { const b = B[n], pq = new T.Quaternion(); if (b.parent) b.parent.getWorldQuaternion(pq); rest[n] = { q0: b.quaternion.clone(), P: pq, Pi: pq.clone().invert() }; }
      // wyposażenie przypięte do kości: kamizelka, hełm albo kominiarka, opaska w kolorze drużyny
      const at = (bone, mesh, x, y, z) => { const b = B[bone]; if (!b) return; mesh.position.set(x, y, z); mesh.updateMatrix(); const m = b.matrixWorld.clone().invert().multiply(mesh.matrix); mesh.matrix.copy(m); mesh.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale); b.add(mesh); };
      const hp = new T.Vector3(), sp = new T.Vector3(); B.head.getWorldPosition(hp); B.spine_03.getWorldPosition(sp); const Mt = c => GMAT(c), box = (w, h, d, c) => new T.Mesh(new T.BoxGeometry(w, h, d), Mt(c));
      const dome = (r, c, a = Math.PI / 2) => { const m = new T.Mesh(new T.SphereGeometry(r, 14, 9, 0, 6.3, 0, a), Mt(c)); return m; };
      const D = s === 'def', col = D ? '#20344f' : '#5c4a30', y = sp.y;
      at('spine_03', box(.37, .4, .07, col), 0, y - .03, sp.z + .185); at('spine_03', box(.37, .42, .07, col), 0, y - .03, sp.z - .085); for (const x of [-.13, .13]) at('spine_03', box(.07, .05, .29, col), x, y + .185, sp.z + .045);
      for (const x of [-.11, 0, .11]) at('spine_03', box(.09, .12, .05, D ? '#16263b' : '#43361f'), x, y - .14, sp.z + .24); at('spine_03', box(.24, .07, .012, D ? '#f2f5f8' : '#c43a22'), 0, y + .06, sp.z - .127); if (!D) at('spine_03', box(.26, .3, .12, '#3b2f1c'), 0, y - .05, sp.z - .17);
      const hz = hp.z + .035, hy = hp.y + .105; if (D) { const h = dome(.128, '#1b2a3d', 1.75); h.scale.set(1, 1.02, 1.18); at('head', h, 0, hy, hz - .012); at('head', box(.2, .05, .02, '#0d1319'), 0, hy + .02, hz + .135); } else { const h = dome(.119, '#2b2b2b', 1.95); h.scale.set(1, 1.1, 1.14); at('head', h, 0, hy, hz - .02); at('head', box(.17, .1, .05, '#2b2b2b'), 0, hy - .115, hz + .075); const op = new T.Mesh(new T.CylinderGeometry(.121, .123, .034, 18, 1, true), Mt('#b3261c')); op.scale.set(1.01, 1, 1.16); at('head', op, 0, hy + .03, hz - .02); }
      CHT[s] = { root, rest, hy: hp.y };
    })); await gp;
  }
  function vecs() { if (v1) return; v1 = new T.Vector3(); v2 = new T.Vector3(); v3 = new T.Vector3(); v4 = new T.Vector3(); v5 = new T.Vector3(); q1 = new T.Quaternion(); q2 = new T.Quaternion(); q3 = new T.Quaternion(); e1 = new T.Euler(); }
  function makeChar(side) {
    vecs(); const t = CHT[side], g = new T.Group(), root = SKU.clone(t.root), B = {}; root.traverse(o => { if (o.isBone) B[o.name] = o; }); g.add(root);
    const hold = new T.Group(); g.add(hold); const sh = new T.Mesh(GG.blob || (GG.blob = new T.PlaneGeometry(1.1, 1.1)), gm.blob || (gm.blob = new T.MeshBasicMaterial({ map: soft('0,0,0'), transparent: true, opacity: .5, depthWrite: false }))); sh.rotation.x = -Math.PI / 2; sh.position.y = .02; g.add(sh);
    return { g, root, B, rest: t.rest, hold, sh, k: '', w: null, ph: Math.random() * 6, fall: 0 };
  }
  function rot(ch, n, x, y = 0, z = 0) { const b = ch.B[n], s = ch.rest[n]; if (!b) return; q1.setFromEuler(e1.set(x, y, z, 'YXZ')); b.quaternion.copy(s.Pi).multiply(q1).multiply(s.P).multiply(s.q0); }
  function ik(ch, s, tgt) { // ręka sięga do broni: obrót ramienia i przedramienia
    const U = ch.B['upperarm_' + s], L = ch.B['lowerarm_' + s], Hh = ch.B['hand_' + s]; if (!U) return; U.updateWorldMatrix(true, false); L.updateWorldMatrix(false, false); Hh.updateWorldMatrix(false, false);
    const a = v1.setFromMatrixPosition(U.matrixWorld), b = v2.setFromMatrixPosition(L.matrixWorld), c = v3.setFromMatrixPosition(Hh.matrixWorld), l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = v4.copy(tgt).sub(a), D = clamp(d.length(), .12, (l1 + l2) * .995); d.normalize();
    const ca = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca), yw = ch.g.rotation.y; // łokieć w dół i na zewnątrz
    v5.set((s === 'l' ? 1 : -1) * Math.cos(yw) * .55, -1, (s === 'l' ? -1 : 1) * Math.sin(yw) * .55); v5.addScaledVector(d, -v5.dot(d)).normalize();
    const ex = a.x + d.x * l1 * ca + v5.x * l1 * sa, ey = a.y + d.y * l1 * ca + v5.y * l1 * sa, ez = a.z + d.z * l1 * ca + v5.z * l1 * sa;
    const turn = (bone, fx, fy, fz, tx, ty, tz) => { v5.set(fx, fy, fz).normalize(); d.set(tx, ty, tz).normalize(); q1.setFromUnitVectors(v5, d); bone.getWorldQuaternion(q2); bone.parent.getWorldQuaternion(q3); bone.quaternion.copy(q3.invert().multiply(q1).multiply(q2)); };
    const ax = a.x, ay = a.y, az = a.z; turn(U, b.x - ax, b.y - ay, b.z - az, ex - ax, ey - ay, ez - az); U.updateWorldMatrix(false, true);
    b.setFromMatrixPosition(L.matrixWorld); c.setFromMatrixPosition(Hh.matrixWorld); turn(L, c.x - b.x, c.y - b.y, c.z - b.z, tgt.x - b.x, tgt.y - b.y, tgt.z - b.z); L.updateWorldMatrix(false, true);
  }
  function animChar(e, dt) {
    const ch = e.ch, g = ch.g; g.position.set(e.x, e.y, e.z); g.rotation.y = e.yaw + Math.PI;
    if (!e.alive) { ch.fall = Math.min(1, ch.fall + dt * 2.6); const f = ch.fall * ch.fall, s = e.fdir; ch.root.rotation.x = -s * f * 1.5; ch.root.position.y = .1 * f; ch.sh.visible = false; if (ch.w) ch.w.visible = false; const k = f * .5; rot(ch, 'upperarm_l', -.3 * k, 0, -.3); rot(ch, 'upperarm_r', .3 * k, 0, .3); rot(ch, 'thigh_l', -.12 * f, 0, .1 * f); rot(ch, 'thigh_r', .02, 0, -.12 * f); rot(ch, 'calf_l', .1 * f, 0, .1 * f); rot(ch, 'calf_r', .04, 0, -.12 * f); rot(ch, 'neck_01', k * .6); return; }
    ch.fall = 0; ch.root.rotation.x = 0; ch.sh.visible = e.gr;
    const w = cur(e), kk = w ? w.k : ''; if (ch.k !== kk) { if (ch.w) ch.hold.remove(ch.w); ch.w = kk ? gunModel(kk) : null; if (ch.w) { ch.w.rotation.y = Math.PI; ch.hold.add(ch.w); } ch.k = kk; }
    const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), vf = e.vx * fx + e.vz * fz, vs2 = e.vx * -fz + e.vz * fx, sp = hyp(e.vx, e.vz), c = e.cr; ch.ph += dt * sp * 1.72;
    const A = Math.min(1, sp / 4.5), s1 = Math.sin(ch.ph), s2 = Math.cos(ch.ph), dir = vf < -.5 ? -1 : 1, amp = .78 * A * (1 - c * .35), lat = clamp(vs2 / 5, -1, 1) * .3;
    const drop = c * .46 + (e.gr ? Math.abs(s2) * .035 * A : 0); ch.root.position.y = -drop;
    const leg = (s, k) => { const sw = (s ? s1 : -s1) * dir, lift = Math.max(0, (s ? s2 : -s2)); const k1 = k === 'l', th = -amp * sw + c * (k1 ? -1.4 : .12) - (e.gr ? 0 : .5), ca = .12 * A + lift * 1.15 * A + c * (k1 ? 1.5 : 1.38) + (e.gr ? 0 : .9); rot(ch, 'thigh_' + k, th, 0, lat * sw); rot(ch, 'calf_' + k, th + ca, 0, lat * sw); rot(ch, 'foot_' + k, Math.min(.3, th + ca - .1 - lift * .3 * A) * .4); }; leg(0, 'l'); leg(1, 'r');
    const tw = -.32, lean = .1 + c * .05 + .1 * A * dir; rot(ch, 'spine_01', lean, tw * .4); rot(ch, 'spine_02', lean * 1.1, tw * .7); rot(ch, 'spine_03', lean * 1.15 - e.pitch * .35, tw); rot(ch, 'neck_01', -e.pitch * .5, tw * .4); rot(ch, 'head', -e.pitch * .85, 0);
    const sl = w ? WP[kk].sl : 3, hy = ch.root.position.y; ch.hold.rotation.x = -e.pitch; const rk = Math.max(0, 1 - (G.t - e.shotT) * 9) * .05, rl = e.rel > 0 ? 1 : 0;
    if (sl === 1) ch.hold.position.set(-.1, 1.37 + hy - lean * .12, .3 - rk + c * .12); else if (sl === 2) ch.hold.position.set(-.06, 1.42 + hy - lean * .12, .47 - rk + c * .1); else if (sl === 3) { const st = Math.max(0, 1 - (G.t - e.shotT) * 4); ch.hold.position.set(-.2, 1.2 + hy + st * .1, .3 + st * .25); } else if (sl === 4) ch.hold.position.set(-.24, 1.38 + hy, .2); else ch.hold.position.set(0, 1.08 + hy, .34);
    if (rl) ch.hold.rotation.x += .35;
    g.updateMatrixWorld(true); if (ch.w) { const u = ch.w.userData; ik(ch, 'r', ch.w.localToWorld(new T.Vector3(u.g[0], u.g[1], u.g[2] + .03))); if (u.h) { const p = new T.Vector3(...u.h); if (rl) p.set(0, -.12 - .1 * Math.sin(G.t * 9), -.05); ik(ch, 'l', ch.w.localToWorld(p)); } else { rot(ch, 'upperarm_l', -.35, 0, -.75); rot(ch, 'lowerarm_l', -.95, .2, -.5); } }
  }

  // ---------------- efekty: smugi, dziury, iskry, dym ----------------
  function soft(rgb) { return ctex('soft' + rgb, 64, 64, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(.5, `rgba(${rgb},.5)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, w, h); }); }
  const FX = { tr: [], pf: [], dc: null, dn: 0, sm: [] };
  function fxInit() {
    FX.tr = []; FX.pf = []; FX.sm = []; FX.dn = 0;
    for (let i = 0; i < 26; i++) { const m = new T.Mesh(GG.tr || (GG.tr = new T.BoxGeometry(.018, .018, 1)), new T.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: .7, depthWrite: false })); m.visible = false; scene.add(m); FX.tr.push({ m, t: 0 }); }
    for (let i = 0; i < 70; i++) { const m = new T.Sprite(new T.SpriteMaterial({ map: soft('255,255,255'), transparent: true, depthWrite: false })); m.visible = false; scene.add(m); FX.pf.push({ m, t: 0, l: 1, vx: 0, vy: 0, vz: 0, s: 1, gr: 0, o: 1 }); }
    const t = ctex('hole', 32, 32, (g, w, h) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 15); r.addColorStop(0, 'rgba(10,8,6,1)'); r.addColorStop(.35, 'rgba(25,20,16,.95)'); r.addColorStop(.5, 'rgba(90,80,70,.5)'); r.addColorStop(1, 'rgba(120,110,100,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
    FX.dc = new T.InstancedMesh(new T.PlaneGeometry(.13, .13), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), 140); FX.dc.frustumCulled = false; const z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 140; i++) FX.dc.setMatrixAt(i, z); scene.add(FX.dc);
  }
  function puff(x, y, z, o) { const p = FX.pf.reduce((a, b) => a.t < b.t ? a : b); Object.assign(p, { t: o.l, l: o.l, vx: 0, vy: 0, vz: 0, s: .2, gr: 1, o: .8, g: 0 }, o); p.m.position.set(x, y, z); p.m.material.color.set(o.c || '#fff'); p.m.material.blending = o.add ? T.AdditiveBlending : T.NormalBlending; p.m.visible = true; }
  function hole(x, y, z, n) { if (!FX.dm) { FX.dm = new T.Object3D(); } const d = FX.dm; d.position.set(x + n.nx * .012, y + n.ny * .012, z + n.nz * .012); d.lookAt(x + n.nx, y + n.ny, z + n.nz); d.rotateZ(Math.random() * 6); d.updateMatrix(); FX.dc.setMatrixAt(FX.dn++ % 140, d.matrix); FX.dc.instanceMatrix.needsUpdate = true; }
  function impact(x, y, z, n, c) { hole(x, y, z, n); const w = 'cCkKmo'.includes(c) ? '#b98a55' : M.th === 'oaz' ? '#dcc190' : '#c4c4c4'; for (let i = 0; i < 2; i++) puff(x + n.nx * .06, y + n.ny * .06, z + n.nz * .06, { l: .35 + Math.random() * .2, s: .1, gr: 1.1, o: .65, c: w, vx: n.nx * .9 + rnd(-.4, .4), vy: n.ny * .9 + rnd(.1, .6), vz: n.nz * .9 + rnd(-.4, .4) }); if ('rtb'.includes(c)) puff(x, y, z, { l: .1, s: .18, gr: 0, o: 1, c: '#ffd890', add: 1 }); }
  function tracer(ax, ay, az, bx2, by, bz) { const t = FX.tr.reduce((a, b) => a.t < b.t ? a : b), d = hyp(bx2 - ax, by - ay, bz - az); if (d < 2) return; const s = Math.min(1, 1.2 / d); ax += (bx2 - ax) * s; ay += (by - ay) * s; az += (bz - az) * s; t.m.position.set((ax + bx2) / 2, (ay + by) / 2, (az + bz) / 2); t.m.lookAt(bx2, by, bz); t.m.scale.set(1, 1, hyp(bx2 - ax, by - ay, bz - az)); t.t = .06; t.m.visible = true; }
  function fxTick(dt) {
    for (const t of FX.tr) if (t.t > 0) { t.t -= dt; t.m.material.opacity = Math.max(0, t.t / .06) * .6; if (t.t <= 0) t.m.visible = false; }
    for (const p of FX.pf) if (p.t > 0) { p.t -= dt; const a = Math.max(0, p.t / p.l); p.vy -= (p.g || 0) * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt; const s = p.s + (1 - a) * p.gr; p.m.scale.set(s, s, 1); p.m.material.opacity = p.o * a; if (p.t <= 0) p.m.visible = false; }
    for (let i = FX.sm.length - 1; i >= 0; i--) { const s = FX.sm[i]; s.t += dt; const k = Math.min(1, s.t / 1.1), out2 = clamp((s.life - s.t) / 2.5, 0, 1); s.r = 3.7 * Math.sqrt(k); s.on = s.t > .5 && s.life - s.t > 1.2; s.p.forEach(a => { a.m.position.set(s.x + a.x * k, s.y + .3 + a.y * k, s.z + a.z * k); a.m.material.opacity = .93 * out2 * Math.min(1, k * 1.6); a.m.scale.setScalar((1.2 + 2.3 * k)); a.m.material.rotation += dt * a.r; }); if (s.t > s.life) { s.p.forEach(a => scene.remove(a.m)); FX.sm.splice(i, 1); } }
  }
  function smokeAt(x, y, z) { const p = []; for (let i = 0; i < 24; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 2.7, v = .72 + Math.random() * .16, m = new T.Sprite(new T.SpriteMaterial({ map: soft('255,255,255'), transparent: true, depthWrite: false, color: new T.Color(v, v, v * 1.02) })); m.material.rotation = Math.random() * 6; scene.add(m); p.push({ m, x: Math.cos(a) * r, z: Math.sin(a) * r, y: Math.random() * 2.3, r: rnd(-.25, .25) }); } FX.sm.push({ x, y, z, t: 0, life: 16, r: 0, on: false, p }); }
  // czy odcinek przechodzi przez chmurę dymu
  function smoked(ax, ay, az, bx2, by, bz) { for (const s of FX.sm) { if (!s.on) continue; const dx = bx2 - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1, t = clamp(((s.x - ax) * dx + (s.y + 1.2 - ay) * dy + (s.z - az) * dz) / L, 0, 1); if (hyp(ax + dx * t - s.x, (ay + dy * t - s.y - 1.2) * .9, az + dz * t - s.z) < s.r * .82) return true; } return false; }

  // ---------------- stan meczu ----------------
  // sd[druzyna] – strona, po której gra: 'atk' podkłada, 'def' broni; ph: buy – zakupy, live – runda, end – po rundzie, over – koniec meczu
  const WINS = 8, HALF = 7, T_BUY = 8, T_RND = 105, T_BOMB = 38, T_PLANT = 3.1, T_DEF = 8;
  const SN = { atk: 'Sabotażyści', def: 'Ochrona' };
  const G = { on: false, raf: 0, last: 0, t: 0, ph: 'off', pt: 0, rn: 0, sc: [0, 0], sd: ['atk', 'def'], ls: [0, 0], E: [], me: null, spec: 0, bomb: null, drops: [], nades: [], lvl: 2, run: false, fr: null, buyT: 0, fast: 1, flash: 0, tb: {} };
  const NAMES = ['Kieł', 'Lis', 'Borsuk', 'Ryś', 'Żbik', 'Kruk', 'Jastrząb', 'Wilk', 'Sokół', 'Łoś', 'Kuna', 'Puchacz'];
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
    const A = G.E.filter(e => side(e) === 'atk'), b = pick(A); b.bomb = true; G.bomb = { st: 'carry', by: b }; G.ph = 'buy'; G.pt = T_BUY; G.buyT = T_BUY + 15; G.fast = 1; G.plN = 0; tbNew(); G.E.forEach(e => { if (e.bot) { botBuy(e); botNew(e); } });
    snd('start'); if (G.me.bomb) note('Masz bombę. Podłóż ją w miejscu A albo B.'); hudAll();
  }
  function endRound(win, why) { // win – strona, która wygrała
    if (G.ph !== 'live') return; G.ph = 'end'; G.pt = 5.5; const tm = G.sd.indexOf(win); G.sc[tm]++;
    G.E.forEach(e => { if (e.tm === tm) e.money += why === 'bomba' || why === 'rozbr' ? 3500 : 3250; else { e.money += 1400 + 500 * Math.min(4, G.ls[e.tm]) + (side(e) === 'atk' && G.plN ? 800 : 0); } e.money = Math.min(16000, e.money); }); G.ls[tm] = 0; G.ls[1 - tm]++;
    const w = tm === G.me.tm; snd(w ? 'win' : 'lose'); big(SN[win] + (win === 'atk' ? ' wygrywają rundę' : ' wygrywa rundę'), { bomba: 'Bomba wybuchła', rozbr: 'Bomba rozbrojona', czas: 'Skończył się czas', kill: 'Przeciwnicy wyeliminowani' }[why], win);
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
    if (WP[it] && WP[it].sl === 4 && (e.nd.length >= 4 || e.nd.filter(n => n === it).length >= (it === 'fl' ? 2 : 1))) return false; if (e.money < p) return false; e.money -= p;
    if (it === 'vest') e.ar = 100; else if (it === 'helm') { e.ar = 100; e.hel = true; } else if (it === 'kit') e.kit = true; else if (WP[it].sl === 4) e.nd.push(it); else { const s = WP[it].sl; if (e.w[s] && (s === 1)) dropW(e, s); e.w[s] = mk(it); sel(e, s, true); } if (e.me) snd('buy'); return true;
  }
  function botBuy(e) {
    const m = () => e.money, p = !e.w[1]; if (p) { if (m() >= 5900 && Math.random() < .22) buy(e, 'grzm'); else if (m() >= (side(e) === 'atk' ? 3150 : 3750)) buy(e, 'kar'); else if (G.rn > 1 && m() >= 2150 && Math.random() < .75) buy(e, Math.random() < .7 ? 'pest' : 'locha'); else if (G.rn > 1 && m() < 3500 && Math.random() < .5) buy(e, 'ody'); }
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
    if (w.mag <= 0) { if (e.me && !e.dry) { snd('dry'); e.dry = true; } reload(e); return; } w.mag--; e.cd = W2.rate; e.shotT = G.t; if (e.rel) e.rel = 0; const ox = e.x, oy = e.y + eyeH(e), oz = e.z, S = spread(e, W2), n = W2.pel || 1; snd('s_' + w.k, e.x, e.z, e.me ? .8 : 1); hear(e, 42, 1);
    const ry = e.yaw - recX(W2, e.heat), rp = e.pitch + recY(W2, e.heat); let hitAny = 0; const mz = muzzle(e);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * S, [dx, dy, dz] = aimDir(ry + Math.cos(a) * r, clamp(rp + Math.sin(a) * r, -1.55, 1.55)), wl = ray(ox, oy, oz, dx, dy, dz, 200), wt = wl ? wl.t : 200, wn = wl && { nx: wl.nx, ny: wl.ny, nz: wl.nz }, wc = wl && wl.c; let b = null, bh = null;
      for (const o of G.E) if (o.alive && o !== e && o.tm !== e.tm) { const h = hitEnt(o, ox, oy, oz, dx, dy, dz, bh ? bh.t : wt); if (h) { b = o; bh = h; } } const t = bh ? bh.t : wt, X = ox + dx * t, Y = oy + dy * t, Z = oz + dz * t;
      if (i < 4 && (n > 1 ? i < 3 : Math.random() < .75)) tracer(mz.x, mz.y, mz.z, X, Y, Z);
      if (b) { hitAny = Math.max(hitAny, bh.part); let d = W2.dmg * Math.pow(W2.ro, t / 12.7) * [0, .75, 1, 4][bh.part]; for (let k = 0; k < 2; k++) puff(X, Y, Z, { l: .28, s: .08, gr: .5, o: .75, c: '#8d1b14', vx: dx * 1.2 + rnd(-.6, .6), vy: rnd(-.2, .8), vz: dz * 1.2 + rnd(-.6, .6), g: 4 }); hurt(b, e, d, w.k, bh.part === 3); } else if (wl) { impact(X, Y, Z, wn, wc); if (i === 0) snd('wall', X, Z, .5); }
    }
    if (e.me) { if (hitAny) { snd(hitAny === 3 ? 'head' : 'hit'); G.hm = G.t; G.hmk = hitAny === 3; } if (Math.random() < .5) snd('cas'); } e.heat += W2.pel || W2.sc ? 1 : 1; if (W2.sc) { e.zoomW = e.zoom; e.zoom = 0; } flashAt(e, mz);
  }
  function muzzle(e) { if (e === camE() && G.vm) { const m = G.vm.userData.m; const s = Math.sin(e.yaw), k = Math.cos(e.yaw), p = Math.sin(e.pitch), cp = Math.cos(e.pitch), f = .75, r = e.zoom ? 0 : .13, d = -.12; return { x: e.x - s * cp * f + k * r, y: e.y + eyeH(e) + p * f + d, z: e.z - k * cp * f - s * r }; } const [dx, dy, dz] = aimDir(e.yaw, e.pitch); return { x: e.x + dx * .85 + Math.cos(e.yaw) * .1, y: e.y + eyeH(e) - .2 + dy * .85, z: e.z + dz * .85 - Math.sin(e.yaw) * .1 }; }
  function flashAt(e, m) { if (e === camE()) G.mf = .045; else puff(m.x, m.y, m.z, { l: .06, s: .55, gr: 0, o: 1, c: '#ffd27a', add: 1 }); }
  function reload(e) { const w = cur(e); if (!w || !WP[w.k].rel || e.rel > 0 || w.mag >= WP[w.k].mag || w.res <= 0) return; e.rel = WP[w.k].rel; e.zoom = 0; snd('rel1', e.x, e.z, .7); }
  function hurt(e, by, d, k, head) {
    if (!e.alive || G.ph === 'buy') return; const W2 = WP[k]; d = Math.round(d); if (e.ar > 0 && k !== 'upadek' && k !== 'bomba' && (!head || e.hel)) { const p = W2 && W2.pen ? W2.pen : .6, t = Math.max(1, Math.round(d * p)); e.ar = Math.max(0, e.ar - Math.round((d - t) * .5)); d = t; }
    if (d <= 0) return; e.hp -= d; e.dT = G.t; if (by) e.dmgBy[by.n] = (e.dmgBy[by.n] || 0) + d; if (e.me) { snd('hurt'); if (by) { G.dmg = { t: G.t, a: Math.atan2(-(by.x - e.x), -(by.z - e.z)) }; } G.red = 1; } if (e.bot && by && by.tm !== e.tm) { e.bot.hurtBy = by; e.bot.hurtT = G.t; }
    if (e.hp <= 0) die(e, by, k, head);
  }
  function die(e, by, k, head) {
    e.hp = 0; e.alive = false; e.d++; e.zoom = 0; e.act = 0; e.fdir = by ? (-Math.sin(e.yaw) * (by.x - e.x) - Math.cos(e.yaw) * (by.z - e.z) > 0 ? 1 : -1) : 1; e.vx = e.vz = 0; if (e.ch) { e.ch.fall = 0; }
    if (e.y > 0) e.y = ground(e.x, e.z, e.y + .1); if (e.bomb) dropBomb(e); const s = e.w[1] ? 1 : e.w[2] && e.w[2].k !== 'p9' ? 2 : 0; if (s) { const w = e.w[s]; e.w[s] = null; dropM(w.k, w, e.x, e.y + .9, e.z, rnd(-1, 1), rnd(-1, 1)); }
    if (by && by !== e) { by.k += by.tm === e.tm ? -1 : 1; if (by.tm !== e.tm) by.money = Math.min(16000, by.money + ((WP[k] && WP[k].rw) || 300)); if (by.me) { ST.k++; G.killT = G.t; G.killN = e.n; } } if (e.me) { ST.d++; G.killer = by && by !== e ? by.n : ''; G.spec = 0; saveSet(); } feed(by, e, k, head);
    if (side(e) === side(G.me) && e.bot && G.ph === 'live') G.tb.lost = G.t; checkEnd();
  }

  // ---------------- granaty ----------------
  function throwN(e, k, pow = 1) {
    const i = e.nd.indexOf(k); if (i < 0) return; e.nd.splice(i, 1); const [dx, dy, dz] = aimDir(e.yaw, clamp(e.pitch + .14, -1.5, 1.5)), v = 15.5 * pow, m = gunModel(k); scene.add(m); G.nades.push({ k, by: e, x: e.x + dx * .4, y: e.y + eyeH(e) + .05, z: e.z + dz * .4, vx: dx * v + e.vx * .7, vy: dy * v + 1, vz: dz * v + e.vz * .7, t: 0, m, rs: 0 }); snd('knife', e.x, e.z, .5); e.cd = .7; e.shotT = G.t; if (!e.nd.length || e.me) sel(e, e.w[1] ? 1 : 2, true);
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
    if (u && canPlant(e)) { if (!e.act) { e.actT = T_PLANT; if (e.me) snd('plant'); } e.act += dt; if (e.act >= T_PLANT) { e.act = 0; e.bomb = false; if (e.sl === 5) sel(e, e.w[1] ? 1 : 2, true); const m = gunModel('bomba'); m.scale.setScalar(1.2); m.position.set(e.x, e.y + .07, e.z); scene.add(m); G.bomb = { st: 'plant', x: e.x, y: e.y, z: e.z, t: T_BOMB, bp: 0, on: 0, m, by: e, s: siteOf(e.x, e.z, 1) }; G.plN = 1; e.money = Math.min(16000, e.money + 300); snd('plant', e.x, e.z); big('Bomba podłożona', 'Miejsce ' + G.bomb.s + ', wybuch za ' + T_BOMB + ' s', 'atk'); G.E.forEach(o => { if (o.bot) o.bot.think = 0; }); } }
    else if (u && canDef(e)) { const n = e.kit ? T_DEF / 2 : T_DEF; if (!e.act) { e.actT = n; snd('defuse', e.x, e.z); } e.act += dt; if (e.act >= n) { e.act = 0; G.bomb.st = 'safe'; e.money = Math.min(16000, e.money + 300); snd('defuse', e.x, e.z); endRound('def', 'rozbr'); } }
    else e.act = 0;
  }

  function weaponTick(e, dt) {
    e.cd = Math.max(0, e.cd - dt); e.blind = Math.max(0, e.blind - dt); const w = cur(e), W2 = w && WP[w.k], c = e.cmd; if (!w) { sel(e, e.w[1] ? 1 : e.w[2] ? 2 : 3, true); return; } if (G.t - e.shotT > .16) e.heat = Math.max(0, e.heat - dt * (e.heat > 4 ? 17 : 11));
    if (e.rel > 0) { const b = e.rel; e.rel -= dt; if (b > .5 && e.rel <= .5) snd('rel2', e.x, e.z, .7); if (e.rel <= 0) { e.rel = 0; const n = Math.min(W2.mag - w.mag, w.res); w.mag += n; w.res -= n; } }
    if (!c.fire) { e.dry = false; if (e.pin) { const k = e.pin; e.pin = ''; if (G.ph !== 'buy') throwN(e, k); return; } e.fh = false; }
    if (G.ph === 'buy' || e.act > 0) return; if (W2.thr) { if (c.fire && !e.cd && !e.pin) { e.pin = w.k; if (e.me) snd('click'); } return; } if (w.k === 'bomba') return;
    if (c.fire && !e.cd && !(e.rel > 0 && w.mag <= 0) && (W2.au || !e.fh || w.k === 'noz')) { e.fh = true; fire(e); } if (c.rel) reload(e); if (e.zoomW && !e.cd && !e.rel) { e.zoom = e.zoomW; e.zoomW = 0; }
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
    if (b.th) { const h = b.th, d = hyp(h.x - e.x, h.z - e.z); if (G.t > h.t || t && G.t - b.t0 > .3 && !e.pin || !e.nd.includes(h.k)) { b.th = null; if (e.pin) e.pin = ''; sel(e, e.w[1] ? 1 : 2); } else { if (e.sl !== 4) { sel(e, 4); e.ni = e.nd.indexOf(h.k); } const a = turnTo(e, Math.atan2(-(h.x - e.x), -(h.z - e.z)), .5 * Math.asin(clamp(13 * d / 240, 0, .98)) - .1, dt); if (!e.cd && a < .06) c.fire = !e.pin; else c.fire = !!e.pin; return; } }
    else if (!t && b.seen && G.t - b.seen.t > .6 && G.t - b.seen.t < 3 && e.nd.length && !e.act && b.ng !== b.seen.t) { b.ng = b.seen.t; const d = hyp(b.seen.x - e.x, b.seen.z - e.z); if (d > 8 && d < 19 && Math.random() < .45) b.th = { k: e.nd[0], x: b.seen.x, z: b.seen.z, t: G.t + 2.2 }; }
    if (e.sl > 3 && !b.th) sel(e, e.w[1] ? 1 : 2); if (e.sl === 3 && (e.w[1] || e.w[2])) sel(e, e.w[1] ? 1 : 2);
    let mx = 0, mz = 0, walkIt = true;
    if (t && e.blind < .5) { // walka
      const d = hyp(t.x - e.x, t.z - e.z), ts = hyp(t.vx, t.vz); b.em += (L.mi * b.skill * (1 + ts * .13) * (W2 && W2.sc ? .5 : 1) - b.em) * Math.min(1, dt * 2.1); b.ew -= dt; if (b.ew <= 0) { b.ew = rnd(.18, .42); const a = Math.random() * 6.283, r = Math.sqrt(Math.random()); b.ex = Math.cos(a) * r; b.ey = Math.sin(a) * r * .7; }
      const h = hgt(t), ty = t.y + (b.head && d < 32 ? h - .16 : h * .66), yw = Math.atan2(-(t.x - e.x), -(t.z - e.z)) + b.ex * b.em * D2, pt = Math.atan2(ty - ey, d) + b.ey * b.em * D2 - (W2 && W2.rc ? recY(W2, e.heat) * .72 : 0), a = turnTo(e, yw, pt, dt);
      if (w && W2.mag && w.mag <= 0) { if (e.sl === 1 && e.w[2] && e.w[2].mag > 0 && d < 18) sel(e, 2); else { c.rel = true; reload(e); } }
      if (W2 && W2.sc && d > 7 && !e.zoom && !e.cd && !e.rel) e.zoom = 1; const lim = d > 28 ? 3 : d > 14 ? 6 : 16; if (e.heat > lim) b.pause = 1; if (e.heat < 1.2) b.pause = 0;
      if (a < Math.max(.035, .5 / d) + .01 && !b.pause && !(W2 && W2.sc && G.t - b.t0 < .35)) c.fire = W2.au ? true : !e.fh; if (W2 && !W2.au && !W2.sc && d > 20 && e.heat > 1.5) c.fire = false;
      b.strT -= dt; if (b.strT <= 0) { b.strT = rnd(.35, .9); b.str = d < 6 ? pick([-1, 1]) : Math.random() < .5 ? 0 : pick([-1, 1]); b.duck = d > 13 && Math.random() < .3; } c.cr = b.duck; const go = (W2 && W2.pel && d > 9) || e.sl === 3 || (w && w.k === 'pest' && d > 24); walkIt = go; if (!go && (b.pause || W2.sp > .01 || d < 9 || e.rel)) { const X = Math.cos(e.yaw) * b.str, Z = -Math.sin(e.yaw) * b.str; if (navOk[ci(Math.floor(e.x + X * .9), Math.floor(e.z + Z * .9))]) { mx = X; mz = Z; } }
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

  // ---------------- krok gry ----------------
  function tick(dt) {
    G.t += dt; if (G.ph === 'off' || G.ph === 'over') return; const B = G.bomb;
    if (G.ph === 'buy') { G.pt -= dt; if (G.pt <= 0) { G.ph = 'live'; G.pt = T_RND; snd('start'); } } else if (G.ph === 'live') { G.buyT -= dt; if (B.st !== 'plant') { G.pt -= dt; if (G.pt <= 0) { G.pt = 0; endRound('def', 'czas'); } } }
    else if (G.ph === 'end') { G.pt -= dt; if (G.pt <= 0) { if (Math.max(...G.sc) >= WINS) { G.ph = 'over'; unlock(); showEnd(); return; } newRound(); return; } }
    for (const e of G.E) { if (!e.alive) continue; if (e.bot) botTick(e, dt); else input(e); moveEnt(e, dt); if (!e.alive) continue; useTick(e, dt); if (e.alive) weaponTick(e, dt); } sepTick(); dropsTick(dt); nadesTick(dt); bombTick(dt);
  }

  // ---------------- sterowanie ----------------
  const K = {}; let mb = 0;
  function input(e) { const c = e.cmd; c.f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0); c.s = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0); c.jump = !!K.Space; c.walk = !!(K.ShiftLeft || K.ShiftRight); c.cr = !!K.KeyC; c.use = !!K.KeyE; if (!c.use) e.swp = false; c.fire = !!mb; c.rel = !!K.KeyR; if (!G.locked) { c.f = c.s = 0; c.fire = c.use = c.jump = false; } }
  const lockOk = () => document.pointerLockElement === cv;
  function lock() { acInit(); try { const p = cv.requestPointerLock(); p && p.catch && p.catch(() => {}); } catch (e) {} } function unlock() { try { document.pointerLockElement && document.exitPointerLock(); } catch (e) {} }
  function onKey(e) {
    if (!el.open || !G.on) return; if (e.target.closest && e.target.closest('input')) return; const k = e.code; if (G.locked && (k === 'Tab' || k === 'Space' || k.startsWith('Arrow') || k === 'KeyF' || k === 'Quote' || k === 'Slash' || k === 'F1')) e.preventDefault(); if (!G.locked) return; if (e.repeat) return; K[k] = true; const m = G.me;
    if (k === 'Tab') { board(true); return; } if (!m.alive) { if (k === 'Space') { G.fast = G.fast > 1 ? 1 : 4; hudAll(); } return; }
    if (k === 'KeyB') { shop(q('#bmbShop').hidden); return; }
    if (!q('#bmbShop').hidden) { const n = k.startsWith('Digit') ? k[5] : k.startsWith('Numpad') ? k[6] : k === 'KeyK' ? 'K' : '', it = SHOP.find(s => s[0] === n); if (it) { if (!buy(m, it[1])) snd('no'); shop(true); hudAll(); return; } if (k === 'Enter') { autoBuy(m); shop(false); hudAll(); return; } }
    else if (/^Digit[1-5]$/.test(k)) { sel(m, +k[5]); } if (k === 'KeyQ') sel(m, m.ls); if (k === 'KeyG') { if (m.sl === 5) dropBomb(m); else dropW(m, m.sl); }
  }
  function autoBuy(m) { if (!m.w[1]) buy(m, m.money >= (side(m) === 'atk' ? 2500 : 3100) ? 'kar' : m.money >= 2150 ? 'pest' : ''); buy(m, 'helm') || buy(m, 'vest'); if (side(m) === 'def') buy(m, 'kit'); for (const n of ['he', 'fl', 'sm']) buy(m, n); }
  function wheel(e) { if (!G.locked || !G.me.alive) return; e.preventDefault(); const L = [1, 2, 3, 4, 5].filter(s => s === 4 ? G.me.nd.length : s === 5 ? G.me.bomb : G.me.w[s]); let i = L.indexOf(G.me.sl); i = (i + (e.deltaY > 0 ? 1 : -1) + L.length) % L.length; sel(G.me, L[i]); }
  function onMouse(e) { if (!G.locked || !G.me.alive) return; const x = e.movementX, y = e.movementY; if (Math.abs(x) > 600 || Math.abs(y) > 600) return; const s = .0021 * SET.sens * (G.me.zoom ? (G.me.zoom === 2 ? .16 : .36) : 1); G.me.yaw = wrap(G.me.yaw - x * s); G.me.pitch = clamp(G.me.pitch - y * s, -1.5, 1.5); }

  // ---------------- obraz ----------------
  function initR() {
    if (R) return; vecs(); R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); R.autoClear = false; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false; G.pr = Math.min(1.25, devicePixelRatio || 1);
    cam = new T.PerspectiveCamera(72, 1.6, .06, 260); cam.rotation.order = 'YXZ'; vs = new T.Scene(); vcam = new T.PerspectiveCamera(52, 1.6, .01, 6); vs.add(new T.HemisphereLight(0xffffff, 0x8a7a66, 1.9)); const d = new T.DirectionalLight(0xffffff, 1.6); d.position.set(-1, 2, 1.4); vs.add(d); G.vg = new T.Group(); vs.add(G.vg);
    const fl = new T.Mesh(new T.PlaneGeometry(.34, .34), new T.MeshBasicMaterial({ map: soft('255,215,130'), transparent: true, blending: T.AdditiveBlending, depthWrite: false })); fl.visible = false; G.vg.add(fl); G.vf = fl; new ResizeObserver(fit).observe(q('#bmbW'));
  }
  function fit() { if (!R) return; const w = q('#bmbW').clientWidth, h = q('#bmbW').clientHeight; if (!w || !h) return; R.setPixelRatio(G.pr); R.setSize(w, h, false); cam.aspect = vcam.aspect = w / h; cam.updateProjectionMatrix(); vcam.updateProjectionMatrix(); }
  function loadMap(k) {
    if (G.mapK === k && scene) return; if (scene) scene.traverse(o => { if (o.geometry && !Object.values(GG).includes(o.geometry)) o.geometry.dispose(); }); G.mapK = k; buildGrid(k); scene = new T.Scene(); const mg = M.th === 'mag', sky = mg ? 0xaebfcd : 0x9cc4e4; scene.background = new T.Color(sky); scene.fog = new T.Fog(mg ? 0xaebfcd : 0xdcd2b8, 45, 190);
    scene.add(new T.HemisphereLight(mg ? 0xf2f6ff : 0xe6f0ff, mg ? 0x8c8a86 : 0xc9a878, mg ? 2.15 : 1.75)); const s = new T.DirectionalLight(mg ? 0xfff2dc : 0xffe9c0, mg ? 2.2 : 3.1); s.position.set(W / 2 - 34, 60, H / 2 + (mg ? 40 : 26)); s.target.position.set(W / 2, 0, H / 2); s.castShadow = true; const c = s.shadow.camera; c.left = -62; c.right = 62; c.top = 62; c.bottom = -62; c.near = 5; c.far = 170; s.shadow.mapSize.set(4096, 4096); s.shadow.bias = -.0007; s.shadow.normalBias = .04; scene.add(s, s.target);
    scene.add(buildWorld()); if (!mg) { const g = new T.Mesh(new T.PlaneGeometry(500, 500), new T.MeshLambertMaterial({ color: 0xc9a876 })); g.rotation.x = -Math.PI / 2; g.position.set(W / 2, -.05, H / 2); scene.add(g); } fxInit(); R.shadowMap.needsUpdate = true; makeSpots(); makeRadar(); G.E = [];
  }
  function camera(dt) {
    const e = camE(); if (!e) return; if (G.fr !== e) { G.fr = e; G.vr = 0; } const w = cur(e), W2 = w && WP[w.k]; G.vr = (G.vr || 0) + (e.heat - (G.vr || 0)) * Math.min(1, dt * 24); const rp = W2 && W2.rc ? recY(W2, G.vr) : 0, ry = W2 && W2.rc ? recX(W2, G.vr) : 0; G.shake = Math.max(0, (G.shake || 0) - dt * 1.4); const sh = (G.shake || 0) ** 2 * .09;
    cam.position.set(e.x, e.y + eyeH(e) - (e.sm || 0) - (e.land || 0), e.z); cam.rotation.set(clamp(e.pitch + rp + rnd(-sh, sh), -1.56, 1.56), e.yaw - ry + rnd(-sh, sh), rnd(-sh, sh)); const fv = e.zoom ? (e.zoom === 2 ? 11 : 26) : 72; if (Math.abs(cam.fov - fv) > .05) { cam.fov += (fv - cam.fov) * Math.min(1, dt * 26); cam.updateProjectionMatrix(); }
    // broń w ręku
    const g = G.vg, k = w ? w.k : ''; if (G.vk0 !== k) { if (G.vm) g.remove(G.vm); G.vm = k ? gunModel(k) : null; G.vk0 = k; if (G.vm) { g.add(G.vm); hands(G.vm, side(e)); } } if (!G.vm) return; const sl = W2.sl, sp = hyp(e.vx, e.vz), A = e.gr ? Math.min(1, sp / 5) : 0; G.bob = (G.bob || 0) + dt * sp * 1.75; const t = G.t - e.shotT, kick = W2.rc ? Math.max(0, 1 - t * (W2.sc || W2.pel ? 4 : 11)) : 0, dr = clamp(1 - (G.t - (e.drawT || 0)) / .34, 0, 1);
    let x = .165, y = -.165, z = -.47, ax = .015, ay = .05, az = 0; if (sl === 2) { x = .13; y = -.145; z = -.46; } if (sl === 3) { x = .19; y = -.16; z = -.44; ax = .5; const s = clamp(1 - t / .32, 0, 1); ay = .5 - Math.sin(s * 3.14) * 1.5; x -= Math.sin(s * 3.14) * .16; z -= Math.sin(s * 3.14) * .12; } if (sl === 4) { x = .19; y = -.16 + (e.pin ? .03 : 0); z = -.46 + (e.pin ? .06 : 0); ax = e.pin ? .5 : .1; } if (sl === 5) { x = .03; y = -.23; z = -.54; ax = .55; }
    x += Math.cos(G.bob) * .0065 * A; y += -Math.abs(Math.sin(G.bob)) * .008 * A - dr * .22 - (e.land || 0) * .3; z += kick * (W2.sc || W2.pel ? .09 : .035); ax += kick * (W2.sc || W2.pel ? .13 : .03) - dr * .8; if (e.rel > 0) { const p = 1 - e.rel / W2.rel, s = Math.sin(Math.min(1, p * 1.12) * 3.14); y -= .075 * s; ax -= .28 * s * (sl === 2 ? -1 : 1); az += .5 * s; x -= .03 * s; } if (e.act) { y -= .2; }
    G.vm.position.set(x, y, z); G.vm.rotation.set(ax, ay, az); G.vm.visible = !e.zoom; const f = G.vf; G.mf = (G.mf || 0) - dt; f.visible = G.mf > 0 && !e.zoom; if (f.visible) { const m = G.vm.userData.m; f.position.set(x + m[0] + m[2] * .035, y + m[1], z + m[2] - .03); f.rotation.z = Math.random() * 6; f.scale.setScalar(rnd(.7, 1.2)); }
  }
  function hands(g, s) { // rękawice i rękawy przy broni w ręku
    const u = g.userData, sk = GMAT(s === 'def' ? '#1c2024' : '#c99a72'), sl = GMAT(s === 'def' ? '#23364f' : '#4a3524'), arm = (p, r) => { const h = new T.Mesh(GG.hnd || (GG.hnd = new T.BoxGeometry(.052, .06, .075)), sk); h.position.set(p[0], p[1] - .008, p[2] + .012); g.add(h); for (let i = 0; i < 4; i++) { const f = new T.Mesh(GG.fng || (GG.fng = new T.BoxGeometry(.058, .013, .017)), sk); f.position.set(p[0], p[1] + .012 - i * .0145, p[2] - .03); g.add(f); } const a = new T.Mesh(GG.arm || (GG.arm = new T.CylinderGeometry(.032, .047, .36, 9)), sl), tx = r ? .12 : -.2, dv = new T.Vector3(tx, -.17, .3).normalize(); a.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), dv); a.position.set(p[0] + dv.x * .2, p[1] - .012 + dv.y * .2, p[2] + .02 + dv.z * .2); g.add(a); }; arm(u.g, 1); if (u.h) arm(u.h, 0);
  }
  function draw(dt) {
    camera(dt); const f = G.fr; for (const e of G.E) if (e.ch) { const v = !(e === f && e.alive); e.ch.g.visible = v; if (v) { const d = hyp(e.x - cam.position.x, e.z - cam.position.z); e.at = (e.at || 0) + dt; if (d < 28 || e.at > .05 || !e.alive && e.ch.fall < 1) { animChar(e, e.at); e.at = 0; } } }
    if (!G.run) dt = 0; fxTick(dt); R.clear(); R.render(scene, cam); if (f && f.alive) { R.clearDepth(); R.render(vs, vcam); }
  }
  let slow = 0;
  function frame(t) {
    G.raf = requestAnimationFrame(frame); const raw = (t - G.last) / 1000 || .016, dt = Math.min(.05, raw); G.last = t; if (!G.on || !scene) return;
    if (G.run) { const n = G.fast; for (let k = 0; k < n; k++) { const s = Math.max(1, Math.ceil(dt / .0168)); for (let i = 0; i < s; i++) tick(dt / s); } } draw(dt); hudTick(dt);
    if (raw > .026 && raw < .2) slow += raw; else slow = Math.max(0, slow - raw * .7); if (slow > 3 && G.pr > .6) { slow = 0; G.pr *= .82; fit(); } // słabszy komputer: mniejsza rozdzielczość zamiast klatkowania
  }

  // ---------------- napisy i liczniki na ekranie ----------------
  function makeRadar() { const s = 5, c = document.createElement('canvas'); c.width = W * s; c.height = H * s; const g = c.getContext('2d'); for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { const k = grid[ci(x, z)]; if (k === '#') continue; g.fillStyle = '.,da'.includes(k) ? (roofY[ci(x, z)] < 50 ? '#5c6a63' : '#77806a') : '1234'.includes(k) ? '#8a957c' : '#39433e'; g.fillRect(x * s, z * s, s, s); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 34px Arial'; for (const k of ['A', 'B']) { const r = M[k], m = mid(r); g.fillStyle = 'rgba(255,190,40,.22)'; g.fillRect(r[0] * s, r[1] * s, r[2] * s, r[3] * s); g.fillStyle = '#ffd34d'; g.fillText(k, m.x * s, m.z * s); } G.rd = c; }
  function radar() {
    const c = q('#bmbR'), g = c.getContext('2d'), n = c.width, e = G.fr, s = n / 46; if (!e) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n); g.save(); g.beginPath(); g.arc(n / 2, n / 2, n / 2 - 2, 0, 7); g.fillStyle = 'rgba(12,18,16,.72)'; g.fill(); g.clip(); g.translate(n / 2, n / 2); g.rotate(e.yaw); g.scale(s, s); g.translate(-e.x, -e.z); g.globalAlpha = .92; g.drawImage(G.rd, 0, 0, W, H); g.globalAlpha = 1;
    const dot = (x, z, col, r = .9) => { const dx = x - e.x, dz = z - e.z, d = hyp(dx, dz), k = d > 21.5 ? 21.5 / d : 1; g.fillStyle = col; g.beginPath(); g.arc(e.x + dx * k, e.z + dz * k, r, 0, 7); g.fill(); }; const b = G.bomb, at = side(G.me) === 'atk';
    for (const o of G.E) if (o.alive && o !== e) { if (o.tm === G.me.tm) { dot(o.x, o.z, o.bomb ? '#ffb02e' : '#6fd0ff'); g.strokeStyle = '#6fd0ff'; g.lineWidth = .3; g.beginPath(); g.moveTo(o.x, o.z); g.lineTo(o.x - Math.sin(o.yaw) * 2, o.z - Math.cos(o.yaw) * 2); g.stroke(); } else if (G.t - (o.spT || -9) < 1) dot(o.x, o.z, '#ff4b3e'); } if (b && b.st === 'plant') dot(b.x, b.z, G.t % .6 < .3 ? '#ff2a1a' : '#ffb02e', 1.2); else if (b && b.st === 'drop' && at) dot(b.d.x, b.d.z, '#ffb02e', 1.1);
    g.restore(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(n / 2, n / 2 - 7); g.lineTo(n / 2 + 5, n / 2 + 5); g.lineTo(n / 2 - 5, n / 2 + 5); g.fill();
  }
  const EC = s => typeof esc === 'function' ? esc(s) : String(s).replace(/[<&]/g, ''), $t = (s, v) => { const d = q(s); if (d.textContent !== String(v)) d.textContent = v; }, $h = (s, v) => { const d = q(s); if (d.hidden !== v) d.hidden = v; };
  let hT = 0, bigT = 0, noteT = 0;
  function big(a, b, s) { const d = q('#bmbB'); d.innerHTML = `<b>${EC(a)}</b><span>${EC(b || '')}</span>`; d.className = s || ''; d.hidden = false; bigT = 3.6; } function note(s) { $t('#bmbNt', s); $h('#bmbNt', false); noteT = 3.5; }
  function feed(by, e, k, hd) { const d = document.createElement('div'), c = o => side(o); d.innerHTML = (by && by !== e ? `<b class="${c(by)}">${EC(by.n)}</b>` : '') + `<i>${EC(k === 'upadek' ? 'upadek' : k === 'bomba' ? 'bomba' : WP[k] ? WP[k].n : k)}${hd ? ' · głowa' : ''}</i><b class="${c(e)}">${EC(e.n)}</b>`; if (by === G.me || e === G.me) d.className = 'm'; const f = q('#bmbF'); f.appendChild(d); while (f.children.length > 5) f.firstChild.remove(); setTimeout(() => d.remove(), 6500); }
  function hudAll() { hT = 0; }
  function hudTick(dt) {
    const m = G.me, e = G.fr || m; if (!m) return; if (bigT > 0 && (bigT -= dt) <= 0) $h('#bmbB', true); if (noteT > 0 && (noteT -= dt) <= 0) $h('#bmbNt', true); G.flash = Math.max(0, G.flash - dt * (G.flash > 1 ? .55 : .42) * (G.run ? 1 : 0)); q('#bmbFl').style.opacity = m.alive ? clamp(G.flash, 0, 1) : 0; G.red = Math.max(0, (G.red || 0) - dt * 2.2); q('#bmbRd').style.opacity = G.red * .75;
    const w = cur(e), W2 = w && WP[w.k], al = e.alive, z = al && e.zoom; $h('#bmbSc', !z); const x = q('#bmbX'); $h('#bmbX', !al || !!z || !W2 || !!W2.sc || W2.sl === 5); if (W2 && !x.hidden) { const px = Math.tan((W2.sp ? spread(e, W2) : .012)) / Math.tan(36 * D2) * q('#bmbW').clientHeight / 2 + 3; x.style.setProperty('--g', px.toFixed(1) + 'px'); }
    const hm = q('#bmbHm'), hv = G.t - (G.hm || -9) < .16; if (hm.hidden === hv) hm.hidden = !hv; if (hv) hm.className = G.hmk ? 'h' : ''; const dg = q('#bmbDg'), dv = G.dmg && G.t - G.dmg.t < 1 && m.alive; $h('#bmbDg', !dv); if (dv) dg.style.transform = `rotate(${(-wrap(G.dmg.a - m.yaw) * 180 / Math.PI).toFixed(0)}deg)`; const ac2 = al && e.act > 0; $h('#bmbU', !ac2); if (ac2) { q('#bmbU i').style.width = clamp(e.act / e.actT * 100, 0, 100) + '%'; $t('#bmbU span', side(e) === 'atk' ? 'Podkładanie bomby' : 'Rozbrajanie'); }
    radar(); hT -= dt; if (hT > 0) return; hT = .1; const B = G.bomb, a = G.sd.indexOf('atk'), d = 1 - a, liv = t => G.E.filter(o => o.tm === t).map(o => `<i class="${o.alive ? '' : 'x'}"></i>`).join('');
    $t('#bmbSa', G.sc[a]); $t('#bmbSd', G.sc[d]); const la = liv(a), ld = liv(d); if (G.la !== la) q('#bmbLa').innerHTML = G.la = la; if (G.ld !== ld) q('#bmbLd').innerHTML = G.ld = ld; const pt = B && B.st === 'plant' && G.ph === 'live', s = Math.max(0, Math.ceil(G.pt)); q('#bmbTm').className = pt ? 'b' : G.ph === 'buy' ? 'z' : s < 15 && G.ph === 'live' ? 'r' : ''; $t('#bmbTm', pt ? 'BOMBA' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')); $t('#bmbPh', G.ph === 'buy' ? 'Zakupy' : 'Runda ' + G.rn);
    $h('#bmbHp', !al); $h('#bmbAm', !al); if (al) { $t('#bmbHp b', e.hp); q('#bmbHp').classList.toggle('l', e.hp <= 25); $t('#bmbAr', e.ar + (e.hel ? ' + hełm' : '')); $t('#bmbWn', W2 ? W2.n : ''); $t('#bmbMg', W2 && W2.mag ? w.mag : ''); $t('#bmbRs', W2 && W2.mag ? '/ ' + w.res : ''); const it = e.nd.map(k => WP[k].n).concat(e.kit ? ['Saperka'] : [], e.bomb ? ['Bomba'] : []).join(' · '); $t('#bmbIt', it); }
    $t('#bmbMo', m.money + ' zł'); const can = inBuy(m); $t('#bmbBh', can ? 'B – sklep' : ''); if (!can && !q('#bmbShop').hidden) shop(false); const sv = !m.alive && G.ph !== 'over'; $h('#bmbSp', !sv); if (sv) q('#bmbSp').innerHTML = (G.killer ? `Zabił Cię: <b>${EC(G.killer)}</b><br>` : '') + (e !== m ? `Oglądasz: <b>${EC(e.n)}</b> · klik – następny · ` : '') + `spacja – ${G.fast > 1 ? 'normalne tempo' : 'przyspiesz'}`;
    let tip = ''; if (m.alive && !m.act && G.ph === 'live') { if (canPlant(m)) tip = 'Przytrzymaj E, żeby podłożyć bombę'; else if (canDef(m)) tip = 'Przytrzymaj E, żeby rozbroić'; else { const dr = G.drops.find(o => o.k !== 'bomba' && WP[o.k].sl === 1 && m.w[1] && hyp(o.x - m.x, o.z - m.z) < 1.1); if (dr) tip = 'E – zamień na: ' + WP[dr.k].n; } } $t('#bmbTp', tip);
  }
  function shop(on) {
    const m = G.me; if (on && !inBuy(m)) { note(G.ph === 'live' ? 'Kupować można tylko na starcie, na początku rundy' : 'Sklep zamknięty'); on = false; } $h('#bmbShop', !on); if (!on) return; const at = side(m) === 'atk';
    q('#bmbShop').innerHTML = `<h3>Sklep <span>${m.money} zł</span></h3>` + SHOP.map(([k, id]) => { if (id === 'kit' && at) return ''; const r = id === 'kar' ? (at ? 'kiel' : 'szab') : id, w = WP[r], n = w ? w.n : GEAR[r][0]; let p = w ? w.pr : GEAR[r][1]; if (r === 'helm' && m.ar >= 100) p = 350; const has = w ? (w.sl < 3 ? m.w[w.sl] && m.w[w.sl].k === r : m.nd.filter(x => x === r).length >= (r === 'fl' ? 2 : 1)) : r === 'vest' ? m.ar >= 100 : r === 'helm' ? m.ar >= 100 && m.hel : m.kit, d = { ody: 'mocny pistolet', pest: 'szybkostrzelna, dobra w biegu', locha: 'strzelba, z bliska', kiel: 'karabin, mocny, kopie', szab: 'karabin, celny', grzm: 'snajperka z lunetą' }[r] || ''; return `<div class="${has ? 'h' : p > m.money ? 'n' : ''}"><kbd>${k}</kbd><span>${n}<small>${d}</small></span><b>${has ? 'masz' : p + ' zł'}</b></div>`; }).join('') + '<p><kbd>Enter</kbd> kup automatycznie · <kbd>B</kbd> zamknij</p>';
  }
  function table() { const a = G.sd.indexOf('atk'); return [a, 1 - a].map(t => `<table class="${G.sd[t]}"><tr><th>${SN[G.sd[t]]} · ${G.sc[t]}</th><th>Zabici</th><th>Śmierci</th><th>Kasa</th></tr>` + G.E.filter(e => e.tm === t).sort((x, y) => y.k - x.k || x.d - y.d).map(e => `<tr class="${e.me ? 'me' : ''}${e.alive ? '' : ' x'}"><td>${EC(e.n)}</td><td>${e.k}</td><td>${e.d}</td><td>${t === G.me.tm ? e.money : ''}</td></tr>`).join('') + '</table>').join(''); }
  function board(on) { $h('#bmbBd', !on); if (on) q('#bmbBd').innerHTML = table(); }

  // ---------------- menu ----------------
  function preview(k, c) { const m = MAPS[k], g = c.getContext('2d'), s = Math.min(c.width / m.w, c.height / m.h), ox = (c.width - m.w * s) / 2, oz = (c.height - m.h * s) / 2, C = m.th === 'mag' ? ['#8b969c', '#5e666b', '#e08a2a'] : ['#a58a5e', '#d8bd87', '#8a5a2c']; g.fillStyle = m.th === 'mag' ? '#1d252b' : '#5c4424'; g.fillRect(0, 0, c.width, c.height); m.ops.forEach(([t, x, z, w, h]) => { g.fillStyle = t === '#' ? (m.th === 'mag' ? '#1d252b' : '#5c4424') : t === '.' ? C[0] : ',da1234'.includes(t) ? (t === ',' ? C[1] : C[0]) : C[2]; g.fillRect(ox + x * s, oz + z * s, w * s + .5, h * s + .5); }); g.font = '900 26px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const a of ['A', 'B']) { const r = mid(m[a]); g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(a, ox + r.x * s, oz + r.z * s); g.fillStyle = '#ffd34d'; g.fillText(a, ox + r.x * s, oz + r.z * s); } }
  const KEYS = 'W A S D – ruch · mysz – celowanie i strzał · prawy przycisk – luneta · spacja – skok · C – kucanie · Shift – cichy chód · R – przeładowanie · 1–5 lub kółko – broń · Q – poprzednia · G – wyrzuć · E – bomba, podnoszenie · B – sklep · Tab – wyniki · Esc – pauza';
  const seg = (n, v, L) => `<div class="sg" data-n="${n}">${L.map(([k, t]) => `<button type="button" data-v="${k}" aria-pressed="${String(k) === String(v)}">${t}</button>`).join('')}</div>`;
  const slid = () => `<label>Czułość myszy <b id="bmbSv">${SET.sens.toFixed(2)}</b><input type="range" id="bmbSs" min="0.2" max="4" step="0.05" value="${SET.sens}"></label><label>Głośność <b id="bmbVv">${Math.round(SET.vol * 100)}%</b><input type="range" id="bmbVs" min="0" max="1" step="0.05" value="${SET.vol}"></label>`;
  function menu() {
    G.on = false; G.run = false; G.ph = 'off'; unlock(); $h('#bmbHud', true); const o = q('#bmbO'); o.hidden = false;
    o.innerHTML = `<div class="mn"><h1>OPERACJA <em>DZIK</em></h1><p>5 na 5 z botami. Sabotażyści podkładają bombę, Ochrona im przeszkadza. Do ${WINS} wygranych rund, po ${HALF} rundach zmiana stron.</p><div class="mp">${Object.keys(MAPS).map(k => `<button type="button" data-map="${k}" aria-pressed="${k === SET.map}"><canvas width="300" height="220"></canvas><b>${MAPS[k].n}</b><small>${MAPS[k].d}</small></button>`).join('')}</div>
      <div class="rw"><div><h4>Boty</h4>${seg('lvl', SET.lvl, [[1, 'Łatwe'], [2, 'Średnie'], [3, 'Trudne']])}</div><div><h4>Zaczynasz jako</h4>${seg('side', SET.side, [['los', 'Losowo'], ['atk', 'Sabotażyści'], ['def', 'Ochrona']])}</div></div><div class="rw">${slid()}</div>
      <div class="bt"><button type="button" class="go" data-a="start">Graj</button><button type="button" data-a="hub">← Game Hub</button><button type="button" data-a="close">Zamknij</button></div><p class="ks">${KEYS}</p>${ST.g ? `<p class="ks">Mecze: ${ST.g} · wygrane: ${ST.w} · zabici: ${ST.k} · śmierci: ${ST.d}</p>` : ''}<p class="er" id="bmbEr"></p></div>`; o.querySelectorAll('[data-map]').forEach(b => preview(b.dataset.map, b.querySelector('canvas')));
  }
  function pause() { if (!G.on || G.ph === 'over') return; G.run = false; for (const k in K) K[k] = false; mb = 0; shop(false); board(false); const o = q('#bmbO'); o.hidden = false; o.innerHTML = `<div class="mn sm"><h2>Pauza</h2><div class="bt"><button type="button" class="go" data-a="resume">Wróć do gry</button><button type="button" data-a="fs">${document.fullscreenElement ? 'Zamknij pełny ekran' : 'Pełny ekran'}</button><button type="button" data-a="menu">Zakończ mecz</button></div><div class="rw">${slid()}</div><p class="ks">${KEYS}</p></div>`; }
  function showEnd() { const o = q('#bmbO'), w = G.over, a = G.me.tm; G.run = false; $h('#bmbHud', true); o.hidden = false; snd(w ? 'win' : 'lose'); o.innerHTML = `<div class="mn sm"><h1>${w ? 'Wygrana' : 'Przegrana'} <em>${G.sc[a]} : ${G.sc[1 - a]}</em></h1>${table()}<div class="bt"><button type="button" class="go" data-a="start">Jeszcze raz</button><button type="button" data-a="menu">Menu</button></div></div>`; }
  async function start() {
    if (G.busy) return; G.busy = true; acInit(); sndLoad(); const b = q('#bmbO [data-a="start"]'); if (b) { b.disabled = true; b.textContent = 'Wczytuję…'; } lock();
    try { T = T || await import(CDN + 'build/three.module.min.js'); initR(); await loadChars(); if (!el.open) return; await new Promise(r => setTimeout(r, 30)); loadMap(SET.map); G.on = true; G.vk0 = null; startMatch(); q('#bmbO').hidden = true; $h('#bmbHud', false); fit(); G.locked = lockOk(); if (G.locked) G.run = true; else pause(); }
    catch (e) { console.warn('BMB', e); menu(); $t('#bmbEr', 'Nie udało się wczytać gry. Sprawdź internet i spróbuj jeszcze raz.'); } finally { G.busy = false; }
  }
  function act(a) { if (a === 'start') start(); else if (a === 'resume') lock(); else if (a === 'menu') menu(); else if (a === 'close') el.close(); else if (a === 'hub') { el.close(); hubOpen(); } else if (a === 'fs') { document.fullscreenElement ? document.exitFullscreen() : q('#bmbW').requestFullscreen && q('#bmbW').requestFullscreen().then(pause).catch(() => {}); } }

  const CSS = `
#bmb{position:fixed;inset:0;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;transform:none;padding:0;border:0;border-radius:0;background:#0d1214;color:#eef2ee;font-family:system-ui,sans-serif;overflow:hidden}
#bmbW{position:absolute;inset:0;overflow:hidden;user-select:none;-webkit-user-select:none}#bmbC{display:block;width:100%;height:100%}
#bmb [hidden]{display:none!important}#bmbHud>*{position:absolute;pointer-events:none}
#bmbTop{top:12px;left:50%;transform:translateX(-50%);display:grid;grid-template-columns:auto 96px auto;gap:10px;align-items:center;text-align:center}
#bmbTop .s{display:flex;align-items:center;gap:9px;padding:5px 11px;border-radius:8px;background:rgba(10,14,14,.62);min-height:42px;box-sizing:border-box}#bmbTop .s b{font:800 25px/1 system-ui;font-variant-numeric:tabular-nums}
#bmbTop .a b{color:#f3a04b}#bmbTop .d b{color:#74b8f2}#bmbLa,#bmbLd{display:flex;gap:4px}#bmbTop .s i{width:9px;height:17px;border-radius:2px;background:#f3a04b}#bmbTop .d i{background:#74b8f2}#bmbTop .s i.x{opacity:.22}
#bmbTop .t{padding:5px 0;border-radius:8px;background:rgba(10,14,14,.78);min-height:42px;box-sizing:border-box}#bmbTm{font:800 22px/1 system-ui;font-variant-numeric:tabular-nums}#bmbTm.r{color:#ff6a55}#bmbTm.b{color:#ff4b35;animation:bmbbl .7s infinite alternate}#bmbTm.z{color:#8fdc8b}#bmbPh{font-size:11px;color:#aebbb4;margin-top:3px}@keyframes bmbbl{to{opacity:.45}}
#bmbR{left:14px;top:14px;width:184px;height:184px}
#bmbF{right:14px;top:14px;display:flex;flex-direction:column;align-items:flex-end;gap:4px;font-size:13px}#bmbF div{padding:4px 10px;border-radius:6px;background:rgba(10,14,14,.6)}#bmbF div.m{background:rgba(120,30,22,.78)}#bmbF i{font-style:normal;color:#c9d2cc;margin:0 8px;font-size:12px}#bmbF .atk,#bmb table.atk th:first-child{color:#f7b06a}#bmbF .def,#bmb table.def th:first-child{color:#8cc8fa}
#bmbHp{left:18px;bottom:16px;padding:8px 14px;border-radius:10px;background:rgba(10,14,14,.6);font-size:13px;color:#c3cec8}#bmbHp b{font:800 34px/1 system-ui;color:#fff;margin-right:8px;font-variant-numeric:tabular-nums}#bmbHp.l b{color:#ff5a45}
#bmbAm{right:18px;bottom:16px;padding:8px 14px;border-radius:10px;background:rgba(10,14,14,.6);text-align:right;font-size:13px;color:#c3cec8}#bmbMg{font:800 34px/1 system-ui;color:#fff;font-variant-numeric:tabular-nums}#bmbRs{font-size:17px;margin-left:5px}#bmbIt{font-size:12px;color:#ffcf6b;max-width:300px}
#bmbMn{left:18px;bottom:92px;font-size:17px;font-weight:800;color:#a6e08f;text-shadow:0 1px 3px #000}#bmbMn small{display:block;font-size:12px;color:#e4ece6;font-weight:600}
#bmbX{left:50%;top:50%;--g:6px}#bmbX i{position:absolute;background:#7dff8a;box-shadow:0 0 1px #000}#bmbX i:nth-child(1),#bmbX i:nth-child(2){width:9px;height:2px;top:-1px}#bmbX i:nth-child(3),#bmbX i:nth-child(4){width:2px;height:9px;left:-1px}#bmbX i:nth-child(1){left:var(--g)}#bmbX i:nth-child(2){right:var(--g)}#bmbX i:nth-child(3){top:var(--g)}#bmbX i:nth-child(4){bottom:var(--g)}
#bmbHm{left:50%;top:50%;width:26px;height:26px;margin:-13px;background:linear-gradient(45deg,transparent 47%,#fff 47% 53%,transparent 53%),linear-gradient(-45deg,transparent 47%,#fff 47% 53%,transparent 53%);-webkit-mask:radial-gradient(circle,transparent 5px,#000 6px);mask:radial-gradient(circle,transparent 5px,#000 6px)}#bmbHm.h{filter:drop-shadow(0 0 2px #f00) sepia(1) saturate(9) hue-rotate(-50deg)}
#bmbDg{left:50%;top:50%;width:260px;height:260px;margin:-130px}#bmbDg:before{content:"";position:absolute;left:50%;top:0;width:90px;height:16px;margin-left:-45px;border-radius:50% 50% 0 0;border-top:6px solid rgba(255,60,40,.85)}
#bmbFl,#bmbRd{inset:0;opacity:0}#bmbFl{background:#fff;z-index:4}#bmbRd{box-shadow:inset 0 0 130px rgba(210,20,10,.9)}
#bmbSc{inset:0;background:radial-gradient(circle at 50% 50%,transparent 0 41vh,rgba(0,0,0,.96) 41.6vh)}#bmbSc:before,#bmbSc:after{content:"";position:absolute;background:#000}#bmbSc:before{left:0;right:0;top:50%;height:1px}#bmbSc:after{top:0;bottom:0;left:50%;width:1px}
#bmbU{left:50%;top:62%;transform:translateX(-50%);width:270px;text-align:center;font-size:14px;font-weight:700;text-shadow:0 1px 3px #000}#bmbU div{height:9px;border-radius:5px;background:rgba(0,0,0,.6);overflow:hidden;margin-top:6px}#bmbU i{display:block;height:100%;background:#ffcf4d}
#bmbB{left:50%;top:21%;transform:translateX(-50%);padding:12px 26px;border-radius:12px;background:rgba(10,14,14,.72);text-align:center;border-bottom:3px solid #cfd8d2;white-space:nowrap}#bmbB b{display:block;font-size:25px}#bmbB span{font-size:14px;color:#c9d2cc}#bmbB.atk{border-color:#f3a04b}#bmbB.def{border-color:#74b8f2}
#bmbNt,#bmbTp,#bmbSp{left:50%;transform:translateX(-50%);text-align:center;text-shadow:0 1px 4px #000,0 0 2px #000;font-weight:700}#bmbNt{bottom:21%;font-size:16px;color:#ffdc8a}#bmbTp{top:56%;font-size:15px;white-space:nowrap}#bmbSp{bottom:7%;font-size:15px;line-height:1.7;font-weight:600;padding:6px 16px;border-radius:10px;background:rgba(10,14,14,.55);white-space:nowrap}
#bmbShop{left:18px;top:212px;width:320px;padding:12px 14px;border-radius:12px;background:rgba(10,14,14,.88);font-size:14px}#bmbShop h3{margin:0 0 8px;display:flex;justify-content:space-between;font-size:16px}#bmbShop h3 span{color:#a6e08f}#bmbShop div{display:flex;align-items:center;gap:10px;padding:4px 6px;border-radius:7px}#bmbShop div:nth-child(even){background:rgba(255,255,255,.05)}#bmbShop div span{flex:1}#bmbShop small{display:block;font-size:11px;color:#97a59d}#bmbShop div b{color:#a6e08f}#bmbShop .n{opacity:.42}#bmbShop .n b{color:#ff8a78}#bmbShop .h b{color:#97a59d}#bmbShop p{margin:9px 0 0;font-size:12px;color:#b7c2bb}
#bmb kbd{display:inline-block;min-width:20px;padding:2px 6px;border-radius:5px;background:#eef2ee;color:#151b1b;font:700 12px/1.3 system-ui;text-align:center;box-sizing:border-box}
#bmbBd{left:50%;top:50%;transform:translate(-50%,-50%);width:min(620px,92vw);padding:14px;border-radius:14px;background:rgba(10,14,14,.88)}
#bmb table{width:100%;border-collapse:collapse;font-size:14px;margin:0 0 12px;background:none}#bmb th{font-size:12px;text-align:right;color:#a9b6ae;padding:5px 8px;border-bottom:1px solid rgba(255,255,255,.15);background:none}#bmb th:first-child{text-align:left;font-size:15px}#bmb td{padding:4px 8px;text-align:right;border:0;font-variant-numeric:tabular-nums}#bmb td:first-child{text-align:left}#bmb tr.me td{background:rgba(255,255,255,.13);font-weight:700}#bmb tr.x td{opacity:.5}
#bmbO{position:absolute;inset:0;z-index:6;display:flex;overflow:auto;padding:20px;box-sizing:border-box;background:linear-gradient(160deg,rgba(18,28,27,.93),rgba(30,20,12,.93))}
#bmb .mn{margin:auto;width:min(860px,100%);display:flex;flex-direction:column;gap:14px}#bmb .mn.sm{width:min(620px,100%)}#bmb .mn h1{margin:0;font:900 clamp(30px,5vw,48px)/1 system-ui;letter-spacing:-.01em;color:#fff}#bmb .mn h1 em{font-style:normal;color:#f3a04b}#bmb .mn h2{margin:0;font-size:28px;color:#fff}#bmb .mn h4{margin:0 0 6px;font-size:13px;color:#b7c4bc;font-weight:600}#bmb .mn p{margin:0;line-height:1.5;color:#d3dcd6;max-width:70ch}#bmb .mn p.ks{font-size:12.5px;color:#a3b0a9;max-width:none}#bmb .mn p.er{color:#ff9d8c}#bmb .mn p.er:empty{display:none}
#bmb .mp{display:grid;grid-template-columns:1fr 1fr;gap:12px}#bmb .mp button{display:grid;grid-template-columns:auto 1fr;grid-template-rows:1fr 1fr;column-gap:14px;text-align:left;padding:10px;border-radius:14px;border:2px solid rgba(255,255,255,.14);background:rgba(0,0,0,.28);color:#fff;cursor:pointer;font:inherit}#bmb .mp canvas{grid-row:1/3;width:150px;height:110px;border-radius:8px}#bmb .mp b{align-self:end;font-size:18px}#bmb .mp small{color:#b7c4bc;font-size:13px}#bmb .mp button[aria-pressed=true]{border-color:#f3a04b;background:rgba(243,160,75,.14)}
#bmb .rw{display:grid;grid-template-columns:1fr 1fr;gap:12px 18px}#bmb .sg{display:flex;gap:4px;padding:4px;border-radius:10px;background:rgba(0,0,0,.34)}#bmb .sg button{flex:1;padding:9px 6px;border:0;border-radius:7px;background:transparent;color:#cdd7d1;font:600 14px system-ui;cursor:pointer}#bmb .sg button[aria-pressed=true]{background:#f3a04b;color:#22160a}
#bmb label{font-size:13px;color:#b7c4bc;display:block}#bmb label b{color:#fff;float:right}#bmb input[type=range]{width:100%;accent-color:#f3a04b;margin:6px 0 0;padding:0}
#bmb .bt{display:flex;flex-wrap:wrap;gap:10px}#bmb .bt button{padding:12px 20px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.07);color:#fff;font:700 15px system-ui;cursor:pointer}#bmb .bt .go{background:#f3a04b;border-color:#f3a04b;color:#22160a;min-width:150px}#bmb .bt button:disabled{opacity:.6}#bmb button:focus-visible{outline:3px solid #ffe0b8;outline-offset:2px}
@media(max-width:700px){#bmb .mp,#bmb .rw{grid-template-columns:1fr}}`;
  function build() {
    if (built) return; built = true; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); el = document.createElement('dialog'); el.id = 'bmb';
    el.innerHTML = `<div id="bmbW"><canvas id="bmbC" tabindex="-1"></canvas><div id="bmbHud" hidden><div id="bmbRd"></div><div id="bmbSc" hidden></div><div id="bmbX"><i></i><i></i><i></i><i></i></div><div id="bmbHm" hidden></div><div id="bmbDg" hidden></div>
      <div id="bmbTop"><div class="s a"><span id="bmbLa"></span><b id="bmbSa">0</b></div><div class="t"><div id="bmbTm"></div><div id="bmbPh"></div></div><div class="s d"><b id="bmbSd">0</b><span id="bmbLd"></span></div></div><canvas id="bmbR" width="230" height="230"></canvas><div id="bmbF"></div>
      <div id="bmbMn"><span id="bmbMo"></span><small id="bmbBh"></small></div><div id="bmbHp"><b></b>kamizelka <span id="bmbAr"></span></div><div id="bmbAm"><div id="bmbIt"></div><span id="bmbMg"></span><span id="bmbRs"></span><div id="bmbWn"></div></div>
      <div id="bmbU" hidden><span></span><div><i></i></div></div><div id="bmbTp"></div><div id="bmbNt" hidden></div><div id="bmbB" hidden></div><div id="bmbSp" hidden></div><div id="bmbShop" hidden></div><div id="bmbBd" hidden></div><div id="bmbFl"></div></div><div id="bmbO"></div></div>`; document.body.appendChild(el); cv = q('#bmbC');
    q('#bmbO').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a) return act(b.dataset.a); if (b.dataset.map) { SET.map = b.dataset.map; q('#bmbO').querySelectorAll('[data-map]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); } const s = b.closest('.sg'); if (s) { const n = s.dataset.n; SET[n] = n === 'lvl' ? +b.dataset.v : b.dataset.v; s.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); } saveSet(); });
    q('#bmbO').addEventListener('input', e => { if (e.target.id === 'bmbSs') { SET.sens = +e.target.value; $t('#bmbSv', SET.sens.toFixed(2)); } if (e.target.id === 'bmbVs') { SET.vol = +e.target.value; $t('#bmbVv', Math.round(SET.vol * 100) + '%'); if (ac) out.g.gain.value = SET.vol; } saveSet(); });
    document.addEventListener('keydown', onKey); document.addEventListener('keyup', e => { K[e.code] = false; if (e.code === 'Tab' && el.open) board(false); }); addEventListener('blur', () => { for (const k in K) K[k] = false; mb = 0; });
    cv.addEventListener('mousedown', e => { if (!G.on || !G.locked) return; e.preventDefault(); if (!G.me.alive) { if (e.button === 0) G.spec++; return; } if (e.button === 0) mb = 1; if (e.button === 2) { const m = G.me, w = cur(m); if (w && WP[w.k].sc && !m.rel) { m.zoom = (m.zoom + 1) % 3; m.zoomW = 0; snd('click'); } } }); addEventListener('mouseup', e => { if (e.button === 0) mb = 0; }); cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('wheel', wheel, { passive: false });
    document.addEventListener('mousemove', onMouse); document.addEventListener('pointerlockchange', () => { if (!built) return; const l = lockOk(); G.locked = l; if (!G.on || G.ph === 'over') return; if (l) { G.run = true; q('#bmbO').hidden = true; } else if (el.open) pause(); });
    el.addEventListener('cancel', e => { if (G.on && G.ph !== 'over') e.preventDefault(); }); el.addEventListener('close', () => { cancelAnimationFrame(G.raf); G.raf = 0; G.on = G.run = false; unlock(); if (document.fullscreenElement) document.exitFullscreen(); saveSet(); if (ac) ac.suspend(); });
  }
  function open() {
    if (!matchMedia('(any-pointer:fine)').matches) { say('Ta gra działa tylko na komputerze, z myszką i klawiaturą.'); return; }
    build(); loadSet(); el.showModal(); menu(); G.last = performance.now(); cancelAnimationFrame(G.raf); G.raf = requestAnimationFrame(frame);
  }
  return { open };
})();
