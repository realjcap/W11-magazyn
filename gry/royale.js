// ===== DZIK ROYALE – battle royale 3D z widokiem zza pleców (etap 1: lobby + mecz z botami) =====
// Ładowany dopiero po kliknięciu kafelka. Korzysta z globalnych: $, esc, db, ROOT, user, lbMe, playRec (index.html / games.js).
// Dane gracza (monety, stroje, statystyki): baza ROOT-brl/<uid>; bez reguł bazy – zapis w tej przeglądarce.
window.BRL = (() => {
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
  let T = null, R = null, cv = null, scene = null, cam = null, clock = null, built = false;
  const G = { st: 'off', raf: 0, god: false };
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = a => a[Math.floor(Math.random() * a.length)];

  // ---------------- stroje (nazwy do podmiany – na razie numery) ----------------
  // c: [koszulka, spodnie, skóra, buty, akcent (czapka/pas)]; r: rzadkość
  const RAR = { p: ['Podstawowy', 0, '#9aa4b2'], z: ['Zwykły', 300, '#7fd17f'], r: ['Rzadki', 700, '#4ea3ff'], e: ['Epicki', 1400, '#b46cff'], l: ['Legendarny', 2500, '#ffb347'] };
  const SKINS = [
    ['s00', 'p', ['#3b6ea5', '#2b2f3a', '#e0b48f', '#1d1d1d', '#3b6ea5']],
    ['s01', 'z', ['#c0392b', '#22252e', '#e0b48f', '#111', '#e74c3c']],
    ['s02', 'z', ['#27ae60', '#3b3b3b', '#c68b63', '#222', '#2ecc71']],
    ['s03', 'z', ['#f1c40f', '#2c3e50', '#e0b48f', '#2c3e50', '#f39c12']],
    ['s04', 'z', ['#ecf0f1', '#7f8c8d', '#8d5a3b', '#ecf0f1', '#bdc3c7']],
    ['s05', 'z', ['#e67e22', '#34495e', '#e0b48f', '#111', '#d35400']],
    ['s06', 'r', ['#111418', '#111418', '#e0b48f', '#000', '#ff3b3b']],
    ['s07', 'r', ['#16a085', '#0b3d34', '#c68b63', '#0b3d34', '#1abc9c']],
    ['s08', 'r', ['#8e44ad', '#2d1b3d', '#e0b48f', '#2d1b3d', '#c39bd3']],
    ['s09', 'r', ['#ff6fa8', '#fff', '#f2c6a4', '#ff6fa8', '#fff']],
    ['s10', 'r', ['#556b2f', '#3e4a24', '#c68b63', '#2b2b1a', '#8a9a5b']],
    ['s11', 'e', ['#0a0a0a', '#c9a227', '#e0b48f', '#c9a227', '#ffd700']],
    ['s12', 'e', ['#8fd3ff', '#cfefff', '#a9d8ff', '#e8f7ff', '#5ec8ff']],
    ['s13', 'e', ['#ff2d55', '#1a1a2e', '#e0b48f', '#16213e', '#00f5d4']],
    ['s14', 'e', ['#2c2c54', '#40407a', '#706fd3', '#2c2c54', '#ff5252']],
    ['s15', 'l', ['#ffd700', '#ffd700', '#f5d37a', '#b8860b', '#fff4b0']],
    ['s16', 'l', ['#121212', '#121212', '#5ee6ff', '#121212', '#5ee6ff']],
    ['s17', 'l', ['#ff7a00', '#3a1c00', '#ffb27a', '#ff7a00', '#ffe066']],
  ].map(([id, r, c], i) => ({ id, r, c, name: 'Strój #' + String(i).padStart(2, '0'), price: RAR[r][1] }));
  const SK = id => SKINS.find(s => s.id === id) || SKINS[0];
  function shopToday() { // codziennie 4 inne stroje (to samo dla wszystkich)
    const d = new Date(), seed = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
    const pool = SKINS.filter(s => s.r !== 'p'), out = []; let x = seed;
    while (out.length < 4 && pool.length) { x = (x * 9301 + 49297) % 233280; out.push(pool.splice(x % pool.length, 1)[0]); }
    return out;
  }

  // ---------------- profil gracza ----------------
  let ME = null; const LKEY = 'w11-brl-me';
  const TEST_FREE = true; // na czas testów: wszystkie stroje odblokowane za darmo
  const uidNow = () => (typeof lbMe === 'function' && lbMe()) || 'solo';
  const ref = () => (typeof db !== 'undefined' && db && typeof ROOT !== 'undefined') ? db.ref(ROOT + '-brl/' + uidNow()) : null;
  function blank() { return { coins: 0, own: { s00: true }, eq: 's00', st: { w: 0, k: 0, d: 0, m: 0, best: 0 }, n: (typeof user !== 'undefined' && user) || 'gracz' }; }
  async function loadMe() {
    let v = null; try { const r = ref(); if (r) v = (await r.once('value')).val(); } catch (e) {}
    if (!v) try { v = JSON.parse(localStorage.getItem(LKEY) || 'null'); } catch (e) {}
    ME = Object.assign(blank(), v || {}); ME.own = Object.assign({ s00: true }, ME.own || {}); ME.st = Object.assign(blank().st, ME.st || {});
    if (TEST_FREE) SKINS.forEach(s => ME.own[s.id] = true);
    if (!ME.own[ME.eq]) ME.eq = 's00'; ME.n = (typeof user !== 'undefined' && user) || ME.n;
  }
  function saveMe() {
    if (!ME || window.DBG_CHEAT) return;
    try { localStorage.setItem(LKEY, JSON.stringify(ME)); } catch (e) {}
    try { const r = ref(); if (r) r.set(ME).catch(() => {}); } catch (e) {}
  }

  // ---------------- dźwięk (bez plików) ----------------
  let AC = null;
  function snd(kind, vol = 1, dist = 0) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const t = AC.currentTime, v = vol * Math.max(0, 1 - dist / 120) * .35; if (v < .01) return;
      const g = AC.createGain(); g.connect(AC.destination);
      if (kind === 'shot' || kind === 'boom' || kind === 'sniper' || kind === 'shotgun') {
        const len = kind === 'boom' ? 1.2 : kind === 'sniper' ? .5 : .18, b = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, kind === 'boom' ? 2 : 4);
        const s = AC.createBufferSource(), f = AC.createBiquadFilter(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = kind === 'boom' ? 500 : kind === 'shotgun' ? 1400 : 2600;
        g.gain.value = v * (kind === 'boom' ? 2 : kind === 'shotgun' ? 1.4 : 1); s.connect(f).connect(g); s.start(t);
      } else {
        const o = AC.createOscillator(); o.type = kind === 'hit' ? 'square' : 'triangle';
        o.frequency.setValueAtTime(kind === 'hit' ? 900 : kind === 'pick' ? 600 : 300, t); o.frequency.exponentialRampToValueAtTime(kind === 'pick' ? 1200 : 200, t + .12);
        g.gain.setValueAtTime(v * .6, t); g.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(g); o.start(t); o.stop(t + .16);
      }
    } catch (e) {}
  }

  // ---------------- świat: wyspa ----------------
  const ISL = 330, WSZ = 860; // promień wyspy, bok mapy
  const POI = [ // x, z, promień spłaszczenia, wysokość, nazwa
    { x: 0, z: 0, r: 58, y: 6, n: 'Magazyn W11', big: 1 },
    { x: -200, z: -80, r: 30, y: 9, n: 'Wioska' },
    { x: 165, z: -175, r: 28, y: 5, n: 'Port' },
    { x: 190, z: 150, r: 26, y: 14, n: 'Farma' },
    { x: -120, z: 200, r: 26, y: 11, n: 'Obóz' },
    { x: 80, z: 95, r: 22, y: 8, n: 'Kontenery' },
    { x: -230, z: 90, r: 24, y: 10, n: 'Tartak' },
    { x: 15, z: -235, r: 22, y: 7, n: 'Osiedle' },
  ];
  const hsh = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), w = zf * zf * (3 - 2 * zf);
    const a = hsh(xi, zi), b = hsh(xi + 1, zi), c = hsh(xi, zi + 1), d = hsh(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; }
  function hRaw(x, z) {
    const d = Math.hypot(x, z) / ISL, mask = clamp(1.15 - d * d * 1.2, -1, 1);
    const n = vnoise(x / 70, z / 70) * 18 + vnoise(x / 25, z / 25) * 5 + vnoise(x / 9, z / 9) * 1.2;
    return mask * (6 + n) - (d > 1 ? (d - 1) * 40 : 0) - 2;
  }
  function hAt(x, z) {
    let y = hRaw(x, z);
    for (const p of POI) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r * 1.6) { const k = clamp((d - p.r) / (p.r * .6), 0, 1), s = k * k * (3 - 2 * k); y = p.y * (1 - s) + y * s; } }
    return y;
  }
  // przeszkody: prostokąty {x0,x1,z0,z1,y0,y1} i koła {x,z,r}
  let BOX = [], CIR = [], LOOTPTS = [];
  const WH = { x0: -30, x1: 30, z0: -18, z1: 18, h: 9 }; // hala magazynu
  function addBox(x0, x1, z0, z1, y0, y1, mat, noVis) {
    BOX.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1 });
    if (noVis || !mat) return null;
    const m = new T.Mesh(new T.BoxGeometry(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); scene.add(m); return m;
  }
  function ctex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }

  function buildWorld() {
    scene = new T.Scene(); scene.background = new T.Color(0x9fd3ff); scene.fog = new T.Fog(0x9fd3ff, 160, 560);
    scene.add(new T.HemisphereLight(0xdff2ff, 0x5a6b3a, 1.4)); const sun = new T.DirectionalLight(0xfff2dd, 1.6); sun.position.set(120, 200, 80); scene.add(sun);
    // woda
    const water = new T.Mesh(new T.PlaneGeometry(2000, 2000), new T.MeshLambertMaterial({ color: 0x2b8fd6 })); water.rotation.x = -Math.PI / 2; water.position.y = -.4; scene.add(water);
    // teren z kolorami wierzchołków
    const SEG = 260, g = new T.PlaneGeometry(WSZ, WSZ, SEG, SEG); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new T.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), y = hAt(x, z); pos.setY(i, y);
      if (y < .8) c.set(0xe8d8a0); else if (y > 22) c.set(0x8a8f86); else c.setRGB(.33 + hsh(x, z) * .05, .55 + vnoise(x / 20, z / 20) * .12, .25);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals();
    scene.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true })));
    for (const p of POI) for (let k = 0; k < 2; k++) { const m = new T.Mesh(new T.CircleGeometry(p.r * (k ? .9 : 1), 24), new T.MeshLambertMaterial({ color: k ? 0x8a8a86 : 0x77776f })); m.rotation.x = -Math.PI / 2; m.position.set(p.x, p.y + .03 + k * .01, p.z); if (p.big) scene.add(m); }
    // ----- magazyn W11 -----
    const wallM = new T.MeshLambertMaterial({ color: 0xd8d8d2 }), roofM = new T.MeshLambertMaterial({ color: 0x5b6470, side: T.DoubleSide }), y0 = POI[0].y, H = WH.h;
    const door = (a, b, w) => [[a, (a + b) / 2 - w / 2], [(a + b) / 2 + w / 2, b]];
    for (const [a, b] of door(WH.x0, WH.x1, 7)) { addBox(a, b, WH.z0 - .4, WH.z0, y0, y0 + H, wallM); addBox(a, b, WH.z1, WH.z1 + .4, y0, y0 + H, wallM); }
    for (const [a, b] of door(WH.z0, WH.z1, 6)) { addBox(WH.x0 - .4, WH.x0, a, b, y0, y0 + H, wallM); addBox(WH.x1, WH.x1 + .4, a, b, y0, y0 + H, wallM); }
    // nadproża nad bramami (tylko wygląd)
    for (const z of [WH.z0 - .2, WH.z1 + .2]) { const m = new T.Mesh(new T.BoxGeometry(7, 3, .4), wallM); m.position.set(0, y0 + H - 1.5, z); scene.add(m); }
    for (const x of [WH.x0 - .2, WH.x1 + .2]) { const m = new T.Mesh(new T.BoxGeometry(.4, 3, 6), wallM); m.position.set(x, y0 + H - 1.5, 0); scene.add(m); }
    const roof = new T.Mesh(new T.BoxGeometry(WH.x1 - WH.x0 + 1, .3, WH.z1 - WH.z0 + 1), roofM); roof.position.set(0, y0 + H + .15, 0); scene.add(roof);
    const sign = new T.Mesh(new T.PlaneGeometry(14, 2.4), new T.MeshBasicMaterial({ map: ctex(512, 88, (x, w, h) => { x.fillStyle = '#111'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = 'bold 62px Arial'; x.textAlign = 'center'; x.fillText('DZIK / W11', w / 2, 66); }) }));
    sign.position.set(0, y0 + H + 1.6, WH.z1 + .45); scene.add(sign); const sign2 = sign.clone(); sign2.rotation.y = Math.PI; sign2.position.z = WH.z0 - .45; scene.add(sign2);
    const lampM = new T.MeshBasicMaterial({ color: 0xfff6d0 });
    for (let x = -22; x <= 22; x += 11) for (const z of [-8, 8]) { const l = new T.Mesh(new T.BoxGeometry(3, .15, .5), lampM); l.position.set(x, y0 + H - .1, z); scene.add(l); }
    const inLight = new T.PointLight(0xfff4d6, 60, 60, 1.2); inLight.position.set(0, y0 + H - 1, 0); scene.add(inLight);
    // regały z kartonami (rzędy, przejścia między nimi)
    const shelfM = new T.MeshLambertMaterial({ color: 0x2f5fa8 }), boxM = [0xc9a26b, 0xb8925c, 0xd8b37a].map(c => new T.MeshLambertMaterial({ color: c }));
    const cart = [[], [], []];
    for (let x = -24; x <= 24; x += 6) for (const [za, zb] of [[-14, -4.5], [4.5, 14]]) {
      if (Math.abs(x) < 2) continue;
      addBox(x - .7, x + .7, za, zb, y0, y0 + 4.2, shelfM);
      for (let z = za + .6; z < zb - .4; z += 1.4) for (const yy of [1.1, 2.6, 4.2]) { if (hsh(x * 3 + yy, z) < .35) continue; cart[Math.floor(hsh(x, z + yy) * 3)].push([x, y0 + yy + .4, z]); }
      for (let z = za + 1; z < zb; z += 3) { LOOTPTS.push([x + 1.6, z, 'wh']); LOOTPTS.push([x - 1.6, z, 'wh']); }
    }
    const cg = new T.BoxGeometry(1.1, .8, 1.1), cm = new T.Matrix4();
    cart.forEach((list, i) => { const im = new T.InstancedMesh(cg, boxM[i], list.length); list.forEach((p, j) => im.setMatrixAt(j, cm.makeTranslation(p[0], p[1], p[2]))); scene.add(im); });
    // palety na środku
    const palM = new T.MeshLambertMaterial({ color: 0x9b7a4a });
    for (const [x, z] of [[-6, 0], [6, 0], [16, -1], [-16, 1]]) { addBox(x - 1, x + 1, z - .7, z + .7, y0, y0 + 1.3, palM); LOOTPTS.push([x, z + 1.6, 'wh']); }
    // ----- pozostałe miejsca -----
    const houseM = [0xc96f4a, 0xd9c7a0, 0x7f9fb5, 0xa0b07a].map(c => new T.MeshLambertMaterial({ color: c })), roofH = new T.MeshLambertMaterial({ color: 0x6b3a2a });
    for (const p of POI.slice(1)) {
      const n = p.n === 'Kontenery' ? 10 : 5;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + hsh(p.x, i) * .5, d = p.r * .55, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
        if (p.n === 'Kontenery' || p.n === 'Port') {
          const cm = new T.MeshLambertMaterial({ color: pick([0xb03a2e, 0x1f618d, 0x1e8449, 0xd68910]) }), rot = hsh(i, p.z) < .5;
          addBox(x - (rot ? 3 : 1.3), x + (rot ? 3 : 1.3), z - (rot ? 1.3 : 3), z + (rot ? 1.3 : 3), p.y, p.y + 2.6, cm);
        } else {
          const w = 5 + hsh(i, p.x) * 3, m = houseM[i % 4]; addBox(x - w / 2, x + w / 2, z - w / 2, z + w / 2, p.y, p.y + 4, m);
          const r = new T.Mesh(new T.ConeGeometry(w * .78, 2.4, 4), roofH); r.position.set(x, p.y + 5.2, z); r.rotation.y = Math.PI / 4; scene.add(r);
        }
        for (let k = 0; k < 3; k++) { const aa = a + rnd(-.6, .6), dd = d + (k - 1) * 5 + (k === 1 ? 5 : 0); LOOTPTS.push([p.x + Math.cos(aa) * dd * (k === 1 ? 1.35 : .6), p.z + Math.sin(aa) * dd * (k === 1 ? 1.35 : .6), 'poi']); }
      }
      // tabliczka z nazwą
      const s = new T.Sprite(new T.SpriteMaterial({ map: ctex(256, 64, (x, w, h) => { x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = 'bold 34px Arial'; x.textAlign = 'center'; x.fillText(p.n, w / 2, 44); }), depthTest: true }));
      s.scale.set(10, 2.5, 1); s.position.set(p.x, p.y + 9, p.z); scene.add(s);
    }
    // drzewa i kamienie (instancje)
    const trunk = new T.InstancedMesh(new T.CylinderGeometry(.25, .35, 3, 6), new T.MeshLambertMaterial({ color: 0x6b4a2b }), 1300);
    const crown = new T.InstancedMesh(new T.ConeGeometry(2, 5, 7), new T.MeshLambertMaterial({ color: 0x2f6b34 }), 1300);
    const rock = new T.InstancedMesh(new T.DodecahedronGeometry(1.4, 0), new T.MeshLambertMaterial({ color: 0x8b8f8a }), 280);
    const M = new T.Matrix4(), Q = new T.Quaternion(), S3 = new T.Vector3(), P3 = new T.Vector3(); let nt = 0, nr = 0;
    for (let i = 0; i < 8000 && nt < 1300; i++) {
      const x = rnd(-ISL, ISL), z = rnd(-ISL, ISL), y = hAt(x, z); if (y < 1.5 || y > 24) continue;
      if (POI.some(p => Math.hypot(x - p.x, z - p.z) < p.r * 1.25)) continue;
      if (vnoise(x / 40 + 5, z / 40) < .45) continue;
      const s = rnd(.8, 1.4); P3.set(x, y + 1.5 * s, z); S3.set(s, s, s); M.compose(P3, Q, S3); trunk.setMatrixAt(nt, M);
      P3.set(x, y + 3 * s + 2.2 * s, z); M.compose(P3, Q, S3); crown.setMatrixAt(nt, M); CIR.push({ x, z, r: .5 * s }); nt++;
    }
    for (let i = 0; i < 4000 && nr < 280; i++) {
      const x = rnd(-ISL, ISL), z = rnd(-ISL, ISL), y = hAt(x, z); if (y < 1 || POI.some(p => Math.hypot(x - p.x, z - p.z) < p.r * 1.2)) continue;
      const s = rnd(.6, 1.6); Q.setFromEuler(new T.Euler(rnd(0, 3), rnd(0, 3), 0)); P3.set(x, y + .3, z); S3.set(s, s * .8, s); M.compose(P3, Q, S3); rock.setMatrixAt(nr++, M); CIR.push({ x, z, r: 1.2 * s });
    }
    Q.identity(); trunk.count = crown.count = nt; rock.count = nr; scene.add(trunk, crown, rock);
    // luźne punkty łupów po wyspie
    for (let i = 0; i < 800 && LOOTPTS.length < 400; i++) { const x = rnd(-ISL * .85, ISL * .85), z = rnd(-ISL * .85, ISL * .85); if (hAt(x, z) > 1.5 && !blockedAt(x, z, .6)) LOOTPTS.push([x, z, 'wild']); }
    // strefa (ściana walca)
    G.zoneM = new T.Mesh(new T.CylinderGeometry(1, 1, 300, 64, 1, true), new T.MeshBasicMaterial({ color: 0x7a3cff, transparent: true, opacity: .22, side: T.DoubleSide, depthWrite: false }));
    G.zoneM.position.y = 60; scene.add(G.zoneM);
  }
  function blockedAt(x, z, r, y = null) {
    for (const b of BOX) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && (y == null || (y + 1.7 > b.y0 && y < b.y1 - .05))) return b;
    for (const c of CIR) if ((x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + r) ** 2) return c;
    return null;
  }
  // ruch z kolizją (osobno x i z – ślizganie po ścianach)
  function moveC(e, dx, dz) {
    const r = .45;
    const deep = (x, z) => !e.air && groundAt(x, z) < -1.2; // głęboka woda – nie wchodzimy
    if (!blockedAt(e.x + dx, e.z, r, e.y) && !deep(e.x + dx, e.z)) e.x += dx;
    if (!blockedAt(e.x, e.z + dz, r, e.y) && !deep(e.x, e.z + dz)) e.z += dz;
    const lim = WSZ / 2 - 5; e.x = clamp(e.x, -lim, lim); e.z = clamp(e.z, -lim, lim);
  }
  function groundAt(x, z) { // teren albo podłoga hali
    if (x > WH.x0 && x < WH.x1 && z > WH.z0 && z < WH.z1) return POI[0].y;
    return Math.max(hAt(x, z), -.4);
  }
  // promień vs świat: zwraca odległość do pierwszej przeszkody (pudełka / teren)
  function rayWorld(o, d, max) {
    let best = max;
    for (const b of BOX) {
      let t0 = 0, t1 = best; const ax = [['x', 'x0', 'x1'], ['y', 'y0', 'y1'], ['z', 'z0', 'z1']];
      let ok = true;
      for (const [k, a, c] of ax) {
        if (Math.abs(d[k]) < 1e-9) { if (o[k] < b[a] || o[k] > b[c]) { ok = false; break; } continue; }
        let ta = (b[a] - o[k]) / d[k], tb = (b[c] - o[k]) / d[k]; if (ta > tb) [ta, tb] = [tb, ta];
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) { ok = false; break; }
      }
      if (ok && t0 < best) best = t0;
    }
    for (let t = 1; t < best; t += 1.5) { const x = o.x + d.x * t, z = o.z + d.z * t, y = o.y + d.y * t; if (y < hAt(x, z) && !(x > WH.x0 && x < WH.x1 && z > WH.z0 && z < WH.z1)) { best = t; break; } }
    return best;
  }

  // ---------------- postacie (low-poly) ----------------
  const MC = {}, MAT = (col, em) => MC[col + (em || '')] || (MC[col + (em || '')] = new T.MeshLambertMaterial({ color: col, emissive: em ? col : 0x000000, emissiveIntensity: em ? .35 : 0 }));
  const GC = {}, BG = (w, h, d) => GC[w + ',' + h + ',' + d] || (GC[w + ',' + h + ',' + d] = new T.BoxGeometry(w, h, d)), CY = (r, h, n) => GC['y' + r + ',' + h + ',' + n] || (GC['y' + r + ',' + h + ',' + n] = new T.CylinderGeometry(r, r, h, n)), CG = (r, l) => GC['c' + r + ',' + l] || (GC['c' + r + ',' + l] = new T.CapsuleGeometry(r, l, 2, 6));
  function makeChar(skin) {
    const c = SK(skin).c, M = col => MAT(col);
    const g = new T.Group(), top = M(c[0]), bot = M(c[1]), sk = M(c[2]), sh = M(c[3]), ac = M(c[4]), dark = M('#151515'), hair = M('#3a2a1e');
    const DET = [], box = (par, w, h, d, m, x, y, z) => { const p = new T.Mesh(BG(w, h, d), m); p.position.set(x, y, z); par.add(p); return p; };
    const det = (...a) => { const p = box(...a); DET.push(p); return p; };
    const cap = (par, r, len, m, x, y, z) => { const p = new T.Mesh(CG(r, len), m); p.position.set(x, y, z); par.add(p); return p; };
    // tułów: biodra, brzuch, klatka, pas, plecak
    box(g, .5, .24, .3, bot, 0, .92, 0); box(g, .54, .28, .3, top, 0, 1.12, 0); const torso = box(g, .64, .38, .36, top, 0, 1.42, 0);
    box(g, .56, .07, .32, ac, 0, 1.0, 0); det(g, .1, .07, .02, M('#c9b26b'), 0, 1.0, .165);
    det(g, .2, .42, .04, ac, 0, 1.3, .18); // pasek z przodu
    box(g, .4, .46, .18, M(c[4]), 0, 1.3, -.27); det(g, .32, .14, .06, dark, 0, 1.18, -.37);
    // szyja + głowa
    cap(g, .08, .06, sk, 0, 1.64, 0);
    const head = new T.Group(); head.position.set(0, 1.7, 0); g.add(head);
    box(head, .36, .38, .36, sk, 0, .19, 0); box(head, .38, .12, .38, hair, 0, .38, -.01); box(head, .38, .2, .06, hair, 0, .28, -.17);
    box(head, .4, .06, .4, ac, 0, .42, 0); box(head, .36, .03, .16, ac, 0, .4, .25); // czapka z daszkiem
    for (const x of [-.08, .08]) { box(head, .07, .07, .02, dark, x, .22, .185); det(head, .09, .025, .02, hair, x, .28, .185); det(head, .03, .08, .07, sk, x * 2.4, .19, 0); }
    det(head, .06, .08, .06, sk, 0, .16, .2); det(head, .1, .02, .02, M('#8a4a3a'), 0, .08, .185);
    // ręce: ramię + przedramię + dłoń (obrót w barku)
    const arm = x => { const pv = new T.Group(); pv.position.set(x, 1.55, 0); g.add(pv); cap(pv, .09, .2, top, 0, -.16, 0); cap(pv, .075, .2, sk, 0, -.44, 0); box(pv, .12, .13, .12, sk, 0, -.62, 0); return pv; };
    const lA = arm(-.41), rA = arm(.41);
    for (const A of [lA, rA]) det(A, .2, .1, .2, top, 0, -.02, 0);
    // nogi: udo + łydka + but
    const leg = x => { const pv = new T.Group(); pv.position.set(x, .86, 0); g.add(pv); cap(pv, .11, .22, bot, 0, -.2, 0); cap(pv, .095, .22, bot, 0, -.56, 0); box(pv, .22, .12, .34, sh, 0, -.8, .05); det(pv, .23, .04, .35, dark, 0, -.86, .05); return pv; };
    const lL = leg(-.14), rL = leg(.14);
    const gun = new T.Group(); rA.add(gun); gun.position.set(0, -.64, 0); gun.rotation.x = Math.PI / 2;
    // spadochron (widoczny tylko w czasie opadania)
    const chute = new T.Group(); chute.position.y = 3.7; chute.visible = false; g.add(chute);
    const dsm = col => MC['ds' + col] || (MC['ds' + col] = new T.MeshLambertMaterial({ color: col, side: T.DoubleSide })), cA = dsm(c[4]), cB = dsm('#f4f4f4');
    for (let i = 0; i < 8; i++) { const d = new T.Mesh(GC['ch' + i] || (GC['ch' + i] = new T.SphereGeometry(2.2, 4, 6, i * Math.PI / 4, Math.PI / 4, 0, Math.PI / 2.6)), i % 2 ? cA : cB); d.scale.y = .55; chute.add(d); }
    const rim = 2.2 * Math.sin(Math.PI / 2.6), ry = 2.2 * Math.cos(Math.PI / 2.6) * .55, pts = [];
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; pts.push(new T.Vector3(i < 4 ? .3 : -.3, 1.55 - 3.7, 0), new T.Vector3(Math.cos(a) * rim, ry, Math.sin(a) * rim)); }
    chute.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x333333 })));
    return { g, torso, head, lA, rA, lL, rL, gun, chute, DET, det: true };
  }
  function gunModel(k) {
    const d = WPN[k], g = new T.Group(), m = MAT(d.col), mt = MAT('#1b1b1b'), wd = MAT('#6b4426');
    const box = (w, h, l, mm, y, z) => { const p = new T.Mesh(BG(w, h, l), mm); p.position.set(0, y, z); g.add(p); return p; };
    const tube = (r, l, mm, y, z) => { const p = new T.Mesh(CY(r, l, 10), mm); p.rotation.x = Math.PI / 2; p.position.set(0, y, z); g.add(p); return p; };
    if (k === 'pistol') { box(.07, .1, .26, m, .05, .06); box(.06, .15, .07, mt, -.05, -.02); tube(.02, .06, mt, .07, .21); }
    else if (k === 'rifle') { box(.08, .12, .42, m, .04, .12); tube(.022, .34, mt, .06, .5); box(.06, .12, .22, mt, .02, -.18); box(.06, .17, .08, mt, -.1, .16); box(.06, .14, .06, mt, -.06, .02); box(.03, .05, .12, mt, .13, .1); }
    else if (k === 'shotgun') { box(.09, .1, .34, mt, .04, .08); tube(.035, .46, mt, .07, .45); tube(.03, .4, mt, .01, .42); box(.1, .08, .16, wd, .0, .34); box(.07, .13, .26, wd, -.01, -.2); box(.06, .12, .06, mt, -.07, .0); }
    else if (k === 'sniper') { box(.08, .11, .5, m, .04, .14); tube(.02, .62, mt, .06, .7); tube(.045, .3, mt, .17, .14); box(.06, .14, .26, m, .01, -.22); box(.06, .12, .06, mt, -.07, .04); box(.02, .14, .02, mt, -.08, .55); }
    else { tube(.085, .8, m, .06, .26); tube(.095, .06, MAT('#ffd54a'), .06, .66); box(.06, .15, .07, mt, -.07, .02); box(.06, .1, .06, mt, -.05, .3); box(.03, .06, .1, mt, .17, .2); }
    return g;
  }
  function setGun(ch, w) {
    while (ch.gun.children.length) ch.gun.remove(ch.gun.children[0]);
    if (w) ch.gun.add(gunModel(w.k));
  }
  function animChar(e, dt) {
    const ch = e.ch, sp = Math.hypot(e.vx || 0, e.vz || 0); e.walk = (e.walk || 0) + dt * sp * 1.6;
    const s = Math.sin(e.walk) * Math.min(1, sp / 4) * .7;
    ch.lL.rotation.x = s; ch.rL.rotation.x = -s;
    if (e.air) { ch.lL.rotation.x = .4; ch.rL.rotation.x = -.3; }
    const aim = e.w != null && e.inv[e.w];
    ch.rA.rotation.x = aim ? -Math.PI / 2 + (e.pitch || 0) * .8 : -s; ch.lA.rotation.x = aim ? -Math.PI / 2.4 + (e.pitch || 0) * .8 : s;
    ch.lA.rotation.z = aim ? -.35 : 0;
    const chute = !!(e.air && e.chute); ch.chute.visible = chute;
    if (chute) { ch.lA.rotation.x = ch.rA.rotation.x = -2.9; ch.lA.rotation.z = .15; ch.chute.rotation.z = Math.sin(G.t * 1.3 + e.x) * .06; }
    else if (e.air && e.y - groundAt(e.x, e.z) > 30) { ch.lA.rotation.x = ch.rA.rotation.x = -1.4; ch.lA.rotation.z = -.9; ch.rA.rotation.z = .9; } else ch.rA.rotation.z = 0;
    ch.g.position.set(e.x, e.y, e.z); ch.g.rotation.y = e.yaw;
    if (!e.me && me) { const d = Math.hypot(e.x - me.x, e.z - me.z); ch.g.visible = d < 260; const near = d < 40; if (ch.det !== near) { ch.det = near; ch.DET.forEach(p => p.visible = near); } }
  }

  // ---------------- bronie i łupy ----------------
  const WPN = {
    pistol: { n: 'Pistolet', dmg: 18, rate: .28, mag: 12, rel: 1.2, sp: .03, spA: .012, rng: 90, ammo: 'L', col: '#444', len: .35, pel: 1, auto: false, snd: 'shot' },
    rifle: { n: 'Karabin', dmg: 15, rate: .11, mag: 30, rel: 2, sp: .05, spA: .016, rng: 160, ammo: 'S', col: '#2e3b2e', len: .8, pel: 1, auto: true, snd: 'shot' },
    shotgun: { n: 'Shotgun', dmg: 10, rate: .95, mag: 5, rel: 2.4, sp: .11, spA: .09, rng: 35, ammo: 'C', col: '#5a3b22', len: .7, pel: 9, auto: false, snd: 'shotgun' },
    sniper: { n: 'Snajperka', dmg: 90, rate: 1.6, mag: 5, rel: 2.8, sp: .15, spA: .0015, rng: 420, ammo: 'N', col: '#1c2733', len: 1.1, pel: 1, auto: false, snd: 'sniper' },
    baton: { n: 'Wyrzutnia batonów', dmg: 75, rate: 1.5, mag: 3, rel: 3, sp: .02, spA: .01, rng: 200, ammo: 'B', col: '#7a4a1a', len: .9, pel: 1, auto: false, snd: 'shot', proj: 50, splash: 4.5 },
  };
  const AMMO = { L: ['Amunicja lekka', 36, '#d4c46a'], S: ['Amunicja średnia', 60, '#7ab0d4'], C: ['Naboje do shotguna', 12, '#d46a6a'], N: ['Amunicja snajperska', 8, '#7ad48a'], B: ['Batony', 4, '#c98a3a'] };
  const W_ODDS = [['pistol', 30], ['rifle', 26], ['shotgun', 22], ['sniper', 9], ['baton', 6]];
  const wRoll = () => { let r = Math.random() * 93; for (const [k, p] of W_ODDS) { if ((r -= p) < 0) return k; } return 'pistol'; };
  let LOOT = [], lootGeo = null;
  function lootModel(it) { // modele leżących przedmiotów
    const g = new T.Group(), box = (w, h, d, c, x, y, z, em) => { const p = new T.Mesh(BG(w, h, d), MAT(c, em)); p.position.set(x, y, z); g.add(p); return p; };
    const cyl = (r, h, c, x, y, z, seg = 12, em) => { const p = new T.Mesh(CY(r, h, seg), MAT(c, em)); p.position.set(x, y, z); g.add(p); return p; };
    let glow = '#ffffff';
    if (it.t === 'w') { const gm = gunModel(it.k); gm.scale.setScalar(1.5); gm.rotation.set(0, 0, Math.PI / 2 - .3); gm.position.y = .05; g.add(gm); glow = WPN[it.k].col === '#1c2733' ? '#5ec8ff' : it.k === 'baton' ? '#ffb347' : it.k === 'sniper' ? '#5ec8ff' : it.k === 'shotgun' ? '#b46cff' : it.k === 'rifle' ? '#4ea3ff' : '#9aa4b2'; }
    else if (it.t === 'a') { // skrzynka z nabojami
      const c = AMMO[it.k][2]; glow = c;
      box(.46, .22, .3, '#4a5a3a', 0, -.1, 0); box(.48, .05, .32, '#3a4a2c', 0, .03, 0); box(.1, .04, .04, '#c9b26b', 0, .04, .16);
      for (let i = 0; i < 4; i++) { cyl(.025, .14, c, -.12 + i * .08, .12, 0, 6, true); const tip = new T.Mesh(GC.tip || (GC.tip = new T.ConeGeometry(.025, .05, 6)), MAT('#d9a441')); tip.position.set(-.12 + i * .08, .215, 0); g.add(tip); }
    } else if (it.t === 'h') { // apteczka: biała torba z czerwonym krzyżem
      glow = '#ff4d6d'; box(.44, .3, .2, '#f2f2f2', 0, 0, 0); box(.2, .05, .04, '#888', 0, .17, 0);
      for (const z of [.101, -.101]) { box(.2, .06, .01, '#e02424', 0, 0, z, true); box(.06, .2, .01, '#e02424', 0, 0, z, true); }
    } else if (it.t === 'p') { // kamizelka
      glow = '#4dd2ff'; box(.42, .46, .14, '#2b4a6b', 0, 0, 0); box(.12, .14, .15, '#2b4a6b', -.15, .28, 0); box(.12, .14, .15, '#2b4a6b', .15, .28, 0);
      box(.12, .16, .03, '#1d3550', -.1, -.05, .08); box(.12, .16, .03, '#1d3550', .1, -.05, .08); box(.44, .04, .16, '#4dd2ff', 0, .12, 0, true);
    } else { // puszka Tropic
      glow = '#ff9f1c'; cyl(.1, .3, '#ff9f1c', 0, 0, 0, 14, true); cyl(.09, .02, '#cfcfcf', 0, .16, 0, 14); cyl(.101, .08, '#2fbf4a', 0, .02, 0, 14); box(.04, .01, .06, '#999', 0, .175, .02);
    }
    const ring = new T.Mesh(GC.ring || (GC.ring = new T.RingGeometry(.35, .5, 20)), ringMat(glow));
    ring.rotation.x = -Math.PI / 2; ring.position.y = -.42; g.add(ring); g.userData.ring = ring;
    return g;
  }
  const RM = {}, ringMat = c => RM[c] || (RM[c] = new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .55, side: T.DoubleSide, depthWrite: false }));
  function spawnLoot(it, x, z) {
    const y = groundAt(x, z), m = lootModel(it); m.position.set(x, y + .5, z); scene.add(m);
    const L = Object.assign({ x, z, y, m }, it); LOOT.push(L); return L;
  }
  function lootName(L) { return L.t === 'w' ? WPN[L.k].n : L.t === 'a' ? AMMO[L.k][0] : L.t === 'h' ? 'Apteczka' : L.t === 'p' ? 'Pancerz' : 'Puszka Tropic (granat)'; }
  function seedLoot() {
    for (const [x, z, kind] of LOOTPTS) {
      if (Math.random() < (kind === 'wh' ? .15 : kind === 'poi' ? .25 : .55)) continue;
      const r = Math.random();
      if (r < .42) { const k = wRoll(); spawnLoot({ t: 'w', k, mag: WPN[k].mag }, x, z); spawnLoot({ t: 'a', k: WPN[k].ammo, n: AMMO[WPN[k].ammo][1] }, x + .8, z + .4); }
      else if (r < .62) { const k = pick(Object.keys(AMMO)); spawnLoot({ t: 'a', k, n: AMMO[k][1] }, x, z); }
      else if (r < .76) spawnLoot({ t: 'h', n: 1 }, x, z);
      else if (r < .9) spawnLoot({ t: 'p', n: 50 }, x, z);
      else spawnLoot({ t: 'g', n: 2 }, x, z);
    }
  }
  function takeLoot(e, L) {
    if (L.t === 'w') {
      let slot = e.inv.findIndex(s => !s); if (slot < 0) { slot = e.w ?? 0; const old = e.inv[slot]; spawnLoot({ t: 'w', k: old.k, mag: old.mag }, e.x + rnd(-1, 1), e.z + rnd(-1, 1)); }
      e.inv[slot] = { k: L.k, mag: L.mag }; e.w = slot; setGun(e.ch, e.inv[slot]);
    } else if (L.t === 'a') e.ammo[L.k] = (e.ammo[L.k] || 0) + L.n;
    else if (L.t === 'h') { if (e.med >= 5) return false; e.med++; }
    else if (L.t === 'p') { if (e.ar >= 100) return false; e.ar = Math.min(100, e.ar + L.n); }
    else if (L.t === 'g') { if (e.gren >= 6) return false; e.gren = Math.min(6, e.gren + L.n); }
    scene.remove(L.m); LOOT.splice(LOOT.indexOf(L), 1); if (e.me) { snd('pick'); hud(); } return true;
  }

  // ---------------- mecz ----------------
  let ENT = [], PROJ = [], FX = [], me = null;
  const BOTN = 29;
  const ZONE = [[330, 75, 0], [215, 55, 50], [135, 45, 45], [75, 35, 40], [36, 28, 32], [12, 22, 30], [0, 999, 40]]; // [promień, czekanie, zaciskanie]
  const ZDMG = [1, 2, 3, 5, 8, 12, 20];
  function newEnt(name, skin, isMe) {
    const e = { name, skin, me: isMe, x: 0, z: 0, y: 120, vx: 0, vz: 0, vy: 0, yaw: 0, pitch: 0, hp: 100, ar: 0, inv: [null, null, null], w: null, ammo: {}, med: 0, gren: 0, kills: 0, alive: true, air: true, onBus: true, fire: 0, rel: 0, heal: 0, ch: makeChar(skin) };
    scene.add(e.ch.g); e.ch.g.visible = false; ENT.push(e); return e;
  }
  function startMatch() {
    // sprzątanie po poprzednim meczu
    for (const e of ENT) scene.remove(e.ch.g); for (const L of LOOT) scene.remove(L.m); for (const p of PROJ) scene.remove(p.m); for (const f of FX) scene.remove(f.m);
    ENT = []; LOOT = []; PROJ = []; FX = []; dnClear(); seedLoot();
    me = newEnt(ME.n, ME.eq, true);
    const all = SKINS.map(s => s.id);
    for (let i = 0; i < BOTN; i++) { const b = newEnt('Bot ' + (i + 1), pick(all), false); b.bot = { st: 'bus', jumpAt: rnd(.15, .85), tgt: null, think: 0, land: null, stuck: 0, skill: rnd(.3, .8) }; }
    // lot wózka nad wyspą
    const a = rnd(0, Math.PI * 2), off = rnd(-80, 80); G.bus = { x0: Math.cos(a) * 430 - Math.sin(a) * off, z0: Math.sin(a) * 430 + Math.cos(a) * off, dx: -Math.cos(a), dz: -Math.sin(a), t: 0, len: 860, sp: 26 };
    if (!G.busM) { G.busM = new T.Group(); const bm = new T.MeshLambertMaterial({ color: 0xf2c200 }); const b1 = new T.Mesh(new T.BoxGeometry(6, 3, 9), bm); G.busM.add(b1); const m2 = new T.Mesh(new T.BoxGeometry(.4, 5, .4), new T.MeshLambertMaterial({ color: 0x333333 })); m2.position.set(0, 2, 4.8); G.busM.add(m2); for (const s of [-1, 1]) { const f = new T.Mesh(new T.BoxGeometry(.3, .2, 3.5), new T.MeshLambertMaterial({ color: 0x777 })); f.position.set(s * 1.2, -1.2, 6); G.busM.add(f); } const bal = new T.Mesh(new T.SphereGeometry(7, 16, 10), new T.MeshLambertMaterial({ color: 0xe23b3b })); bal.position.y = 9; G.busM.add(bal); }
    scene.add(G.busM);
    G.zoneM.visible = true; G.zi = 0; G.zt = 0; G.zc = { x: 0, z: 0, r: ZONE[0][0] }; G.zn = nextZone(G.zc, ZONE[1][0]); G.zFrom = Object.assign({}, G.zc); G.zPhase = 'wait';
    G.t = 0; G.st = 'play'; G.place = 0; G.feed = []; G.dmgDealt = 0; me.yaw = Math.atan2(G.bus.dx, G.bus.dz) + Math.PI;
    hud(); msg('Wciśnij SPACJĘ, żeby wyskoczyć z wózka', 4);
    if (typeof playRec === 'function') playRec('brl');
  }
  function nextZone(c, r) { if (r <= 0) return { x: c.x, z: c.z, r: 0 }; const a = rnd(0, Math.PI * 2), d = rnd(0, Math.max(0, c.r - r) * .9); let x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; for (let i = 0; i < 10 && hAt(x, z) < 1; i++) { x = (x + c.x) / 2; z = (z + c.z) / 2; } return { x, z, r }; }
  function zoneTick(dt) {
    G.zt += dt; const ph = ZONE[G.zi], nx = ZONE[G.zi + 1]; if (!nx) return;
    if (G.zPhase === 'wait') { if (G.zt >= ph[1]) { G.zPhase = 'move'; G.zt = 0; G.zFrom = Object.assign({}, G.zc); } }
    else { const k = Math.min(1, G.zt / nx[2]); G.zc.x = G.zFrom.x + (G.zn.x - G.zFrom.x) * k; G.zc.z = G.zFrom.z + (G.zn.z - G.zFrom.z) * k; G.zc.r = G.zFrom.r + (G.zn.r - G.zFrom.r) * k;
      if (k >= 1) { G.zi++; G.zPhase = 'wait'; G.zt = 0; const n2 = ZONE[G.zi + 1]; if (n2) G.zn = nextZone(G.zc, n2[0]); } }
    G.zoneM.position.set(G.zc.x, 60, G.zc.z); G.zoneM.scale.set(Math.max(.1, G.zc.r), 1, Math.max(.1, G.zc.r));
  }
  const inZone = e => Math.hypot(e.x - G.zc.x, e.z - G.zc.z) <= G.zc.r;

  function damage(e, dmg, from, how, head) {
    if (!e.alive || (e.me && G.god)) return;
    if (from && from.me && !e.me) { G.dmgDealt += dmg; hitMark(); dmgNum(e, dmg, head, e.ar > 0); }
    let d = dmg; if (e.ar > 0 && how !== 'zone') { const a = Math.min(e.ar, d); e.ar -= a; d -= a; }
    e.hp -= d; e.heal = 0;
    if (e.me) { flashDmg(); hud(); }
    if (e.bot && from && from !== e) e.bot.threat = from;
    if (e.hp <= 0) kill(e, from, how);
  }
  function kill(e, from, how) {
    e.alive = false; e.hp = 0; e.ch.g.visible = false;
    // łupy z pokonanego
    e.inv.forEach(s => s && spawnLoot({ t: 'w', k: s.k, mag: s.mag }, e.x + rnd(-1.2, 1.2), e.z + rnd(-1.2, 1.2)));
    for (const k in e.ammo) if (e.ammo[k] > 0) spawnLoot({ t: 'a', k, n: e.ammo[k] }, e.x + rnd(-1.5, 1.5), e.z + rnd(-1.5, 1.5));
    if (e.med) spawnLoot({ t: 'h', n: 1 }, e.x + rnd(-1, 1), e.z + rnd(-1, 1));
    if (from && from !== e) from.kills++;
    const alive = ENT.filter(x => x.alive).length;
    feed(how === 'zone' ? `${e.name} nie zdążył przed strefą` : `${from ? from.name : '?'} ✕ ${e.name}`, e.me || (from && from.me));
    if (e.me) { G.place = alive + 1; endMatch(false); }
    else if (alive === 1 && me.alive) { G.place = 1; endMatch(true); }
    hud();
  }

  // strzał: hitscan z kamery (gracz) albo z oczu (bot) – trafienie w postać = walec r .45, wys. 1.9
  function rayChars(o, d, max, self) {
    let best = null, bt = max;
    for (const e of ENT) {
      if (!e.alive || e === self || e.onBus) continue;
      const ox = o.x - e.x, oz = o.z - e.z, a = d.x * d.x + d.z * d.z; if (a < 1e-9) continue;
      const b = 2 * (ox * d.x + oz * d.z), c = ox * ox + oz * oz - .2, disc = b * b - 4 * a * c; if (disc < 0) continue;
      const t = (-b - Math.sqrt(disc)) / (2 * a); if (t < 0 || t > bt) continue;
      const y = o.y + d.y * t; if (y < e.y || y > e.y + 1.95) continue; bt = t; best = e;
    }
    return best ? { e: best, t: bt } : null;
  }
  function fire(e, dir, origin) {
    const s = e.inv[e.w]; if (!s || e.fire > 0 || e.rel > 0 || e.heal > 0) return false;
    const W = WPN[s.k]; if (s.mag <= 0) { reload(e); return false; }
    s.mag--; e.fire = W.rate; snd(W.snd, 1, e.me ? 0 : Math.hypot(e.x - me.x, e.z - me.z));
    const aim = e.me ? G.aim : true, spread = (aim ? W.spA : W.sp) * (e.bot ? (1.6 - e.bot.skill) * 1.6 : 1) * (Math.hypot(e.vx, e.vz) > 3 ? 1.6 : 1);
    if (W.proj) { const v = dir.clone(); PROJ.push({ k: 'baton', x: origin.x, y: origin.y, z: origin.z, vx: v.x * W.proj, vy: v.y * W.proj, vz: v.z * W.proj, own: e, dmg: W.dmg, r: W.splash, t: 0, m: projMesh(0xc98a3a) }); return true; }
    for (let p = 0; p < W.pel; p++) {
      const d = dir.clone(); d.x += rnd(-spread, spread); d.y += rnd(-spread, spread) * .7; d.z += rnd(-spread, spread); d.normalize();
      const wt = rayWorld(origin, d, W.rng), hc = rayChars(origin, d, wt, e);
      const end = hc ? hc.t : wt; tracer(origin, d, end, e.me);
      if (hc) { const fall = W.k === 'shotgun' ? clamp(1.4 - hc.t / 25, .3, 1) : 1, head = origin.y + d.y * hc.t > hc.e.y + 1.5; damage(hc.e, W.dmg * fall * (head ? 1.6 : 1), e, s.k, head); }
    }
    if (s.mag === 0) setTimeout(() => reload(e), 250);
    return true;
  }
  function reload(e) {
    const s = e.inv[e.w]; if (!s) return; const W = WPN[s.k]; if (s.mag >= W.mag || e.rel > 0 || !(e.ammo[W.ammo] > 0)) return;
    e.rel = W.rel; e.relFor = e.w; if (e.me) hud();
  }
  function relTick(e, dt) {
    if (e.fire > 0) e.fire -= dt;
    if (e.rel > 0) { e.rel -= dt; if (e.w !== e.relFor) e.rel = 0; else if (e.rel <= 0) { const s = e.inv[e.w], W = WPN[s.k], n = Math.min(W.mag - s.mag, e.ammo[W.ammo] || 0); s.mag += n; e.ammo[W.ammo] -= n; if (e.me) hud(); } }
    if (e.heal > 0) { e.heal -= dt; if (e.heal <= 0 && e.med > 0) { e.med--; e.hp = Math.min(100, e.hp + 50); if (e.me) { snd('pick'); hud(); } } }
  }
  function throwGren(e, dir, origin) {
    if (e.gren <= 0 || e.fire > 0) return; e.gren--; e.fire = .8;
    PROJ.push({ k: 'gren', x: origin.x, y: origin.y, z: origin.z, vx: dir.x * 20, vy: dir.y * 20 + 5, vz: dir.z * 20, own: e, dmg: 85, r: 5.5, t: 0, fuse: 2.4, m: projMesh(0xff9f1c, true) });
    if (e.me) hud();
  }
  let projGeo = null, canGeo = null;
  function projMesh(col, can) { const m = new T.Mesh(can ? canGeo : projGeo, MAT(col)); scene.add(m); return m; }
  function projTick(dt) {
    for (let i = PROJ.length - 1; i >= 0; i--) {
      const p = PROJ[i]; p.t += dt;
      if (p.k === 'gren') p.vy -= 22 * dt; else p.vy -= 2 * dt;
      const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt, nz = p.z + p.vz * dt, gy = groundAt(nx, nz);
      let hit = ny <= gy + .05 || !!blockedAt(nx, nz, .1, ny - .9);
      if (p.k === 'gren' && hit) { // odbicie
        if (ny <= gy + .05) { p.vy = Math.abs(p.vy) * .35; p.vx *= .6; p.vz *= .6; p.y = gy + .06; } else { p.vx *= -.4; p.vz *= -.4; }
        hit = false;
      } else { p.x = nx; p.y = ny; p.z = nz; }
      if (p.k === 'baton' && !hit) { const d = new T.Vector3(p.vx, p.vy, p.vz).normalize(), hc = rayChars({ x: p.x, y: p.y, z: p.z }, d, .8, p.own); if (hc) hit = true; }
      p.m.position.set(p.x, p.y, p.z); p.m.rotation.x += dt * 8;
      if ((p.k === 'baton' && (hit || p.t > 6)) || (p.k === 'gren' && p.t >= p.fuse)) { explode(p); scene.remove(p.m); PROJ.splice(i, 1); }
    }
  }
  let boomGeo = null, trMat = null;
  function explode(p) {
    snd('boom', 1, Math.hypot(p.x - me.x, p.z - me.z));
    const m = new T.Mesh(boomGeo || (boomGeo = new T.SphereGeometry(1, 16, 10)), new T.MeshBasicMaterial({ color: 0xffa24a, transparent: true, opacity: .8 })); m.userData.own = 1; m.position.set(p.x, p.y, p.z); scene.add(m); FX.push({ m, t: 0, dur: .45, grow: p.r });
    for (const e of ENT) { if (!e.alive || e.onBus) continue; const d = Math.hypot(e.x - p.x, e.y + 1 - p.y, e.z - p.z); if (d < p.r) damage(e, p.dmg * (1 - d / p.r * .7), p.own, p.k); }
  }
  let trGeo = null;
  function tracer(o, d, len, mine) {
    trMat = trMat || [new T.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .8 }), new T.MeshBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: .8 })];
    const L = Math.min(len, 200), m = new T.Mesh(trGeo, trMat[mine ? 1 : 0]);
    m.scale.set(1, 1, L); m.position.set(o.x + d.x * L / 2, o.y + d.y * L / 2, o.z + d.z * L / 2); m.lookAt(o.x + d.x * L, o.y + d.y * L, o.z + d.z * L); scene.add(m); FX.push({ m, t: 0, dur: .06 });
  }
  function fxTick(dt) { for (let i = FX.length - 1; i >= 0; i--) { const f = FX[i]; f.t += dt; if (f.grow) { f.m.scale.setScalar(f.grow * Math.min(1, f.t / f.dur)); f.m.material.opacity = .8 * (1 - f.t / f.dur); } if (f.t >= f.dur) { scene.remove(f.m); if (f.m.userData.own) f.m.material.dispose(); FX.splice(i, 1); } } }

  // ---------------- fizyka postaci ----------------
  function physTick(e, dt, mx, mz, run, jump) {
    if (e.onBus) { const b = G.bus; e.x = b.x0 + b.dx * b.t; e.z = b.z0 + b.dz * b.t; e.y = 110; return; }
    const g = groundAt(e.x, e.z);
    if (e.air && e.y > g + .05) { // skok spadochronowy / spadanie
      const glide = e.y - g > 30, sp = glide ? 22 : 7;
      e.vx += (mx * sp - e.vx) * Math.min(1, dt * 2); e.vz += (mz * sp - e.vz) * Math.min(1, dt * 2);
      e.vy = glide ? -24 : Math.max(e.vy - 25 * dt, e.chute ? -7 : -40);
      if (!glide && e.y - g < 35 && !e.chute && e.vy < -8) e.chute = true;
      if (e.chute) e.vy = Math.max(e.vy, -7);
    } else {
      const sp = (run ? 7 : 4.6) * (e.heal > 0 ? .45 : 1) * (e.me && G.aim ? .6 : 1);
      e.vx += (mx * sp - e.vx) * Math.min(1, dt * 12); e.vz += (mz * sp - e.vz) * Math.min(1, dt * 12);
      if (jump && !e.air) { e.vy = 6.2; e.air = true; }
      e.vy -= 20 * dt;
    }
    const sx = e.x, sz = e.z; moveC(e, e.vx * dt, e.vz * dt);
    if (Math.abs(e.x - sx) < Math.abs(e.vx * dt) * .3 && Math.abs(e.z - sz) < Math.abs(e.vz * dt) * .3) e.blocked = (e.blocked || 0) + dt; else e.blocked = 0;
    e.y += e.vy * dt; const g2 = groundAt(e.x, e.z);
    if (e.y <= g2) { e.y = g2; e.vy = 0; if (e.air) { e.air = false; e.chute = false; } }
    else if (!e.air && e.y - g2 < .6) { e.y = g2; e.vy = 0; } // schodzenie po zboczu
    else if (!e.air) e.air = true;
  }

  // ---------------- boty ----------------
  function botTick(e, dt) {
    const B = e.bot;
    if (e.onBus) { if (G.bus.t / G.bus.len >= B.jumpAt) { e.onBus = false; e.air = true; e.ch.g.visible = true; const p = Math.random() < .55 ? pick(POI) : null; B.land = p ? { x: p.x + rnd(-p.r * .6, p.r * .6), z: p.z + rnd(-p.r * .6, p.r * .6) } : { x: rnd(-270, 270), z: rnd(-270, 270) }; } return; }
    let mx = 0, mz = 0, run = true;
    if (e.air) { const dx = B.land.x - e.x, dz = B.land.z - e.z, d = Math.hypot(dx, dz) || 1; mx = dx / d; mz = dz / d; e.yaw = Math.atan2(mx, mz); physTick(e, dt, mx, mz, false, false); return; }
    B.think -= dt;
    if (B.think <= 0) {
      B.think = rnd(.35, .6);
      // cel: najbliższy widoczny przeciwnik (zasięg wg broni)
      const s = e.inv[e.w], rng = s ? Math.min(WPN[s.k].rng, s.k === 'sniper' ? 140 : 60) : 0; B.tgt = null;
      if (s) { let bd = rng; for (const o of ENT) { if (o === e || !o.alive || o.onBus) continue; const d = Math.hypot(o.x - e.x, o.z - e.z); if (d < bd && (o === B.threat || d < rng * .8) && los(e, o)) { bd = d; B.tgt = o; } } }
      if (!B.tgt && B.threat && (!B.threat.alive || Math.hypot(B.threat.x - e.x, B.threat.z - e.z) > 90)) B.threat = null;
      // co dalej
      if (!B.tgt) {
        const inv = e.inv.filter(Boolean).length, need = !inv || (e.inv[e.w] && (e.ammo[WPN[e.inv[e.w].k].ammo] || 0) < 10) || e.ar < 50;
        let goal = null;
        if (need || Math.random() < .3) { let bd = need ? 60 : 25; for (const L of LOOT) { const d = Math.hypot(L.x - e.x, L.z - e.z); if (d < bd && Math.hypot(L.x - G.zc.x, L.z - G.zc.z) < G.zc.r) { bd = d; goal = L; } } }
        if (!goal && (!inZone(e) || Math.hypot(e.x - G.zn.x, e.z - G.zn.z) > G.zn.r * .8)) goal = { x: G.zn.x + rnd(-G.zn.r, G.zn.r) * .5, z: G.zn.z + rnd(-G.zn.r, G.zn.r) * .5 };
        if (!goal && (!B.goal || Math.hypot(B.goal.x - e.x, B.goal.z - e.z) < 3)) goal = { x: e.x + rnd(-25, 25), z: e.z + rnd(-25, 25) };
        if (goal) B.goal = goal;
        if (e.hp < 60 && e.med > 0 && !B.threat) e.heal = e.heal > 0 ? e.heal : 3;
      }
    }
    // wybór broni: najlepsza z amunicją na dystans
    if (B.tgt) {
      const o = B.tgt, dx = o.x - e.x, dz = o.z - e.z, d = Math.hypot(dx, dz) || 1;
      let best = e.w, bs = -1; e.inv.forEach((s, i) => { if (!s) return; const W = WPN[s.k], has = s.mag > 0 || (e.ammo[W.ammo] || 0) > 0; if (!has) return; const sc = s.k === 'shotgun' ? (d < 15 ? 10 : 1) : s.k === 'sniper' ? (d > 50 ? 10 : 2) : s.k === 'rifle' ? 7 : s.k === 'baton' ? (d > 10 && d < 60 ? 6 : 0) : 4; if (sc > bs) { bs = sc; best = i; } });
      if (best !== e.w && best != null) { e.w = best; setGun(e.ch, e.inv[e.w]); }
      e.yaw = Math.atan2(dx, dz); B.strafe = (B.strafe || 1) * (Math.random() < dt * .7 ? -1 : 1);
      const want = e.inv[e.w] && e.inv[e.w].k === 'shotgun' ? 6 : 22;
      const fwd = d > want ? 1 : d < want * .5 ? -.6 : 0; mx = Math.sin(e.yaw) * fwd + Math.cos(e.yaw) * B.strafe * .8; mz = Math.cos(e.yaw) * fwd - Math.sin(e.yaw) * B.strafe * .8; run = false;
      B.react = (B.react || 0) + dt;
      if (B.react > .75 - B.skill * .3) {
        const s = e.inv[e.w];
        if (s) {
          if (s.mag <= 0) reload(e);
          else { const err = (1.3 - B.skill) * .08 * Math.min(1, d / 30) + Math.hypot(o.vx, o.vz) * .006, eye = { x: e.x, y: e.y + 1.55, z: e.z }, tgt = new T.Vector3(o.x - eye.x + rnd(-err, err) * d, o.y + 1.1 - eye.y + rnd(-err, err) * d, o.z - eye.z + rnd(-err, err) * d).normalize();
            e.pitch = Math.asin(clamp(tgt.y, -1, 1)); if (WPN[s.k].auto ? Math.random() < .75 : Math.random() < .35) fire(e, tgt, eye); }
        }
        if (e.gren > 0 && d > 10 && d < 30 && Math.random() < dt * .25) { const eye = { x: e.x, y: e.y + 1.6, z: e.z }; throwGren(e, new T.Vector3(dx / d, .35, dz / d).normalize(), eye); }
      }
    } else {
      B.react = 0; e.pitch = 0;
      if (B.goal) { const dx = B.goal.x - e.x, dz = B.goal.z - e.z, d = Math.hypot(dx, dz); if (d > 1) { let a = Math.atan2(dx, dz); if (e.blocked > .25) { B.detour = (B.detour || 0) + (Math.random() < .5 ? 1 : -1); B.detT = 1.2; } if (B.detT > 0) { B.detT -= dt; a += B.detour * .9; } else B.detour = 0; mx = Math.sin(a); mz = Math.cos(a); e.yaw = a; } }
      for (const L of LOOT) if (Math.hypot(L.x - e.x, L.z - e.z) < 1.5) { takeLoot(e, L); break; }
      if (e.w == null) { const i = e.inv.findIndex(Boolean); if (i >= 0) { e.w = i; setGun(e.ch, e.inv[i]); } }
      if (e.inv[e.w] && e.inv[e.w].mag < WPN[e.inv[e.w].k].mag * .5) reload(e);
    }
    if (e.heal > 0) { mx *= .4; mz *= .4; }
    physTick(e, dt, mx, mz, run, false);
  }
  function los(a, b) { const o = { x: a.x, y: a.y + 1.55, z: a.z }, d = new T.Vector3(b.x - a.x, b.y + 1.2 - o.y, b.z - a.z), L = d.length(); d.normalize(); return rayWorld(o, d, L) >= L - .5; }

  // ---------------- gracz ----------------
  const KEY = {}; let mouseDown = false;
  function playerTick(dt) {
    if (!me.alive) return;
    const f = (KEY.w ? 1 : 0) - (KEY.s ? 1 : 0), s = (KEY.d ? 1 : 0) - (KEY.a ? 1 : 0);
    let mx = Math.sin(me.yaw) * f - Math.cos(me.yaw) * s, mz = Math.cos(me.yaw) * f + Math.sin(me.yaw) * s; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    if (me.onBus) { if (KEY[' ']) { KEY[' '] = false; me.onBus = false; me.air = true; me.ch.g.visible = true; me.vy = 0; msg('Lecisz! Spadochron otworzy się sam nad ziemią', 3); } physTick(me, dt, 0, 0); return; }
    physTick(me, dt, mx, mz, KEY.shift && f > 0 && !G.aim, KEY[' ']); KEY[' '] = false;
    relTick(me, dt);
    if (mouseDown && G.locked) { const sl = me.inv[me.w]; if (sl && (WPN[sl.k].auto || !G.shotLatch)) { const o = muzzle(); if (fire(me, aimDir(o), o)) G.shotLatch = true; } }
    // najbliższy łup
    let nl = null, nd = 2.2; for (const L of LOOT) { const d = Math.hypot(L.x - me.x, L.z - me.z); if (d < nd && Math.abs(L.y - me.y) < 2) { nd = d; nl = L; } }
    G.near = nl; $('#brlPick').textContent = nl ? 'E – podnieś: ' + lootName(nl) : ''; $('#brlPick').hidden = !nl;
    if (KEY.e && nl) { KEY.e = false; if (!takeLoot(me, nl)) msg('Masz już tego maksymalnie', 1.5); }
  }
  const muzzle = () => ({ x: me.x - Math.cos(me.yaw) * .4 + Math.sin(me.yaw) * .4, y: me.y + 1.5, z: me.z + Math.sin(me.yaw) * .4 + Math.cos(me.yaw) * .4 }); // prawa ręka, trochę przed postacią
  function aimDir(o) { // gdzie celuje kamera (środek ekranu) → kierunek z lufy
    const c = cam.position.clone(), d = new T.Vector3(); cam.getWorldDirection(d);
    const t = Math.min(rayWorld(c, d, 400), (rayChars(c, d, 400, me) || { t: 400 }).t), p = c.add(d.multiplyScalar(t));
    return new T.Vector3(p.x - o.x, p.y - o.y, p.z - o.z).normalize();
  }
  function camTick(dt) {
    if (!me) return;
    const sniper = G.aim && me.inv[me.w] && me.inv[me.w].k === 'sniper';
    const tgtFov = sniper ? 18 : G.aim ? 48 : 70; cam.fov += (tgtFov - cam.fov) * Math.min(1, dt * 12); cam.updateProjectionMatrix();
    const dist = me.onBus ? 16 : me.air && (me.chute || me.y - groundAt(me.x, me.z) > 30) ? 9 : G.aim ? 2.2 : 4.6, side = me.onBus ? 0 : .85;
    const fwd = new T.Vector3(Math.sin(me.yaw) * Math.cos(me.pitch), Math.sin(me.pitch), Math.cos(me.yaw) * Math.cos(me.pitch));
    const right = new T.Vector3(-Math.cos(me.yaw), 0, Math.sin(me.yaw));
    const head = new T.Vector3(me.x, me.y + 1.85, me.z).add(right.clone().multiplyScalar(side)); // kamera nad prawym ramieniem
    const back = fwd.clone().negate(), free = Math.min(dist, rayWorld(head, back, dist) - .3);
    const p = head.clone().add(back.multiplyScalar(Math.max(.3, free)));
    const inHall = p.x > WH.x0 && p.x < WH.x1 && p.z > WH.z0 && p.z < WH.z1; if (inHall) p.y = Math.min(p.y, POI[0].y + WH.h - .3);
    p.y = Math.max(p.y, groundAt(p.x, p.z) + .3);
    cam.position.copy(p); cam.lookAt(head.clone().add(fwd.multiplyScalar(30)));
    me.ch.g.visible = me.alive && !me.onBus && !(sniper && cam.fov < 30);
  }

  // ---------------- HUD ----------------
  let mini = null;
  function hud() {
    if (!me) return; const h = $('#brlHud'); if (!h) return;
    const s = me.inv[me.w], W = s && WPN[s.k];
    $('#brlHp').style.width = Math.max(0, me.hp) + '%'; $('#brlAr').style.width = me.ar + '%'; $('#brlHpT').textContent = Math.ceil(Math.max(0, me.hp)) + (me.ar ? ' + ' + Math.ceil(me.ar) : '');
    $('#brlSlots').innerHTML = me.inv.map((x, i) => `<div class="${i === me.w ? 'on' : ''}"><small>${i + 1}</small>${x ? esc(WPN[x.k].n) + `<b>${x.mag}<i>/${me.ammo[WPN[x.k].ammo] || 0}</i></b>` : '<span>—</span>'}</div>`).join('') + `<div class="gr"><small>G</small>🥫 ×${me.gren}</div><div class="gr"><small>H</small>➕ ×${me.med}</div>`;
    $('#brlInfo').innerHTML = `👤 <b>${ENT.filter(e => e.alive).length}</b> &nbsp; 💀 <b>${me.kills}</b>`;
    $('#brlRel').textContent = me.rel > 0 ? 'Przeładowanie…' : me.heal > 0 ? 'Leczenie…' : (W && s.mag === 0 && !(me.ammo[W.ammo] > 0) ? 'Brak amunicji' : '');
  }
  let DN = [];
  function dmgNum(e, dmg, head, armor) { // liczba obrażeń nad trafionym (śruty z jednego strzału sumują się)
    const old = DN.find(n => n.e === e && n.t < .12);
    if (old) { old.v += dmg; old.head = old.head || head; } else { const el = document.createElement('div'); el.className = 'brldn'; $('#brlHud').appendChild(el); DN.push({ e, v: dmg, head, armor, t: 0, el, ox: rnd(-.5, .5), y: e.y + 2.1, x: e.x, z: e.z }); }
    const n = old || DN[DN.length - 1]; n.el.textContent = Math.round(n.v); n.el.className = 'brldn' + (n.head ? ' hd' : n.armor ? ' ar' : '');
  }
  function dnTick(dt) {
    const w = cv.clientWidth, h = cv.clientHeight, v = new T.Vector3(); cam.updateMatrixWorld();
    for (let i = DN.length - 1; i >= 0; i--) {
      const n = DN[i]; n.t += dt; if (n.t > .9) { n.el.remove(); DN.splice(i, 1); continue; }
      v.set(n.x + n.ox, n.y + n.t * .9, n.z).project(cam);
      if (v.z > 1) { n.el.style.opacity = 0; continue; }
      n.el.style.transform = `translate(${(v.x + 1) / 2 * w}px,${(1 - v.y) / 2 * h}px) translate(-50%,-50%) scale(${n.t < .1 ? 1.5 - n.t * 5 : 1})`; n.el.style.opacity = n.t > .6 ? (.9 - n.t) / .3 : 1;
    }
  }
  function dnClear() { DN.forEach(n => n.el.remove()); DN = []; }
  function msg(t, sec = 2.5) { const m = $('#brlMsg'); m.textContent = t; m.classList.add('on'); clearTimeout(G.msgT); G.msgT = setTimeout(() => m.classList.remove('on'), sec * 1000); }
  function feed(t, mine) { G.feed.unshift({ t, mine, at: performance.now() }); G.feed = G.feed.slice(0, 5); $('#brlFeed').innerHTML = G.feed.map(f => `<div class="${f.mine ? 'm' : ''}">${esc(f.t)}</div>`).join(''); }
  function hitMark() { const c = $('#brlX'); c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); snd('hit', .5); }
  function flashDmg() { const d = $('#brlDmg'); d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); }
  function zoneText() {
    const nx = ZONE[G.zi + 1]; if (!nx) return 'Ostatnia strefa';
    const left = G.zPhase === 'wait' ? ZONE[G.zi][1] - G.zt : nx[2] - G.zt;
    return (G.zPhase === 'wait' ? 'Strefa zaciśnie się za ' : 'Strefa się zaciska: ') + Math.max(0, Math.ceil(left)) + ' s';
  }
  function miniDraw() {
    if (!mini) return; const c = mini.getContext('2d'), S = mini.width, k = S / (ISL * 2.3), X = x => S / 2 + x * k;
    c.clearRect(0, 0, S, S); c.drawImage(G.miniBg, 0, 0, S, S);
    c.lineWidth = 2; c.strokeStyle = '#fff'; c.beginPath(); c.arc(X(G.zn.x), X(G.zn.z), Math.max(1, G.zn.r * k), 0, 7); c.stroke();
    c.strokeStyle = '#b06cff'; c.lineWidth = 2.5; c.beginPath(); c.arc(X(G.zc.x), X(G.zc.z), Math.max(1, G.zc.r * k), 0, 7); c.stroke();
    if (me.onBus || G.bus.t < G.bus.len) { c.strokeStyle = 'rgba(255,220,0,.7)'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(X(G.bus.x0), X(G.bus.z0)); c.lineTo(X(G.bus.x0 + G.bus.dx * G.bus.len), X(G.bus.z0 + G.bus.dz * G.bus.len)); c.stroke(); c.setLineDash([]); }
    c.save(); c.translate(X(me.x), X(me.z)); c.rotate(-me.yaw + Math.PI); c.fillStyle = '#ffeb3b'; c.beginPath(); c.moveTo(0, -6); c.lineTo(4, 4); c.lineTo(-4, 4); c.closePath(); c.fill(); c.restore();
    $('#brlZone').textContent = zoneText();
  }
  function miniBg() { // tło minimapy: wysokości terenu
    const S = 220, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), img = x.createImageData(S, S), k = (ISL * 2.3) / S;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const wx = (i - S / 2) * k, wz = (j - S / 2) * k, y = hAt(wx, wz), o = (j * S + i) * 4; const [r, g, b] = y < -.3 ? [43, 143, 214] : y < .8 ? [232, 216, 160] : y > 22 ? [138, 143, 134] : [84, 140, 64]; img.data.set([r, g, b, 255], o); }
    x.putImageData(img, 0, 0); x.fillStyle = 'rgba(0,0,0,.6)'; x.font = 'bold 10px Arial'; x.textAlign = 'center';
    for (const p of POI) { const px = S / 2 + p.x / k, pz = S / 2 + p.z / k; if (p.big) { x.fillStyle = '#333'; x.fillRect(px - 6, pz - 4, 12, 8); x.fillStyle = 'rgba(0,0,0,.6)'; } x.fillText(p.n, px, pz - 6); }
    return c;
  }

  // ---------------- koniec meczu ----------------
  function endMatch(win) {
    if (G.st !== 'play') return; G.st = 'end'; document.exitPointerLock && document.exitPointerLock();
    const coins = me.kills * 20 + Math.max(0, (31 - G.place) * 3) + (win ? 150 : 0);
    ME.coins += coins; ME.st.m++; ME.st.k += me.kills; if (win) ME.st.w++; else ME.st.d++; if (!ME.st.best || G.place < ME.st.best) ME.st.best = G.place; saveMe();
    $('#brlEnd').innerHTML = `<div class="brlcard"><h2>${win ? '🏆 DZIK ROYALE!' : '#' + G.place + ' miejsce'}</h2><p>${win ? 'Wygrałeś mecz!' : 'Zostałeś wyeliminowany.'}</p>
      <div class="brlst"><span>Kille<b>${me.kills}</b></span><span>Obrażenia<b>${Math.round(G.dmgDealt)}</b></span><span>Monety<b>+${coins} 🪙</b></span></div>
      ${window.DBG_CHEAT ? '<p class="mu">Użyto debugu – wynik nie został zapisany.</p>' : ''}<button type="button" class="p" data-b="lobby">Wróć do lobby</button></div>`;
    $('#brlEnd').hidden = false;
  }

  // ---------------- lobby ----------------
  let LB = null;
  function lobby(tab = G.tab || 'szafa') {
    G.st = 'lobby'; G.tab = tab; $('#brlEnd').hidden = true; $('#brlHud').hidden = true; $('#brlLobby').hidden = false;
    if (me) { for (const e of ENT) scene.remove(e.ch.g); ENT = []; me = null; } dnClear();
    const own = ME.own, eqS = SK(ME.eq);
    const card = (s, act) => `<button type="button" class="brlsk ${s.id === ME.eq ? 'eq' : ''}" data-s="${s.id}" data-a="${act}" style="--rc:${RAR[s.r][2]}"><span class="sw">${s.c.slice(0, 3).map(c => `<i style="background:${c}"></i>`).join('')}</span><b>${esc(s.name)}</b><small>${RAR[s.r][0]}</small>${act === 'buy' ? `<em>${own[s.id] ? 'Masz' : s.price + ' 🪙'}</em>` : s.id === ME.eq ? '<em>Założony</em>' : '<em>Załóż</em>'}</button>`;
    let body = '';
    if (tab === 'szafa') body = `<div class="brlgrid">${SKINS.filter(s => own[s.id]).map(s => card(s, 'eq')).join('')}</div><p class="mu">Kolejne stroje kupisz w sklepie za monety zdobyte w meczach.</p>`;
    else if (tab === 'sklep') { const t = new Date(); t.setHours(24, 0, 0, 0); const h = Math.ceil((t - Date.now()) / 36e5); body = `<p class="mu">Nowe stroje za ${h} h</p><div class="brlgrid">${shopToday().map(s => card(s, 'buy')).join('')}</div>`; }
    else if (tab === 'ranking') body = `<div id="brlRank"><p class="mu">Wczytywanie…</p></div>`;
    else body = `<p class="mu">Lista osób online, zaproszenia i wspólne mecze – w następnym etapie.</p>`;
    $('#brlLobby').innerHTML = `<div class="brll"><div class="brlhead"><h2>DZIK ROYALE</h2><span class="brlc">🪙 ${ME.coins}</span></div>
      <div class="brltabs">${[['szafa', 'Szafa'], ['sklep', 'Sklep'], ['ranking', 'Ranking'], ['online', 'Online']].map(([k, n]) => `<button type="button" data-t="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="brlbody">${body}</div></div>
      <div class="brlr"><div class="brlme"><b>${esc(ME.n)}</b><small>${esc(eqS.name)} · ${RAR[eqS.r][0]}</small></div>
      <div class="brlstats"><span>Mecze<b>${ME.st.m}</b></span><span>Wygrane<b>${ME.st.w}</b></span><span>Kille<b>${ME.st.k}</b></span><span>K/D<b>${(ME.st.k / Math.max(1, ME.st.d)).toFixed(2)}</b></span></div>
      <button type="button" class="p brlplay" data-b="br">GRAJ – Battle Royale</button><button type="button" class="brlplay2" data-b="1v1" disabled title="W następnym etapie">1 vs 1 (wkrótce)</button>
      <p class="mu brlkeys">WASD – ruch · Shift – sprint · Spacja – skok · Mysz – celowanie, LPM – strzał, PPM – przybliżenie · R – przeładuj · 1–3 – broń · E – podnieś · G – Tropic · H – apteczka</p></div>`;
    lobbyChar(); if (tab === 'ranking') loadRank();
  }
  async function loadRank() {
    let rows = [];
    try { const v = (await db.ref(ROOT + '-brl').once('value')).val() || {}; rows = Object.values(v).filter(x => x && x.st); } catch (e) { rows = ME ? [ME] : []; }
    rows.sort((a, b) => (b.st.w - a.st.w) || (b.st.k - a.st.k));
    const el = $('#brlRank'); if (!el) return;
    el.innerHTML = rows.length ? `<table class="brlrk"><tr><th>#</th><th>Gracz</th><th>Wygrane</th><th>Kille</th><th>K/D</th><th>Najlepsze</th><th>Mecze</th></tr>${rows.slice(0, 30).map((r, i) => `<tr class="${r.n === ME.n ? 'me' : ''}"><td>${i + 1}</td><td>${esc(r.n || '?')}</td><td>${r.st.w}</td><td>${r.st.k}</td><td>${(r.st.k / Math.max(1, r.st.d)).toFixed(2)}</td><td>${r.st.best ? '#' + r.st.best : '–'}</td><td>${r.st.m}</td></tr>`).join('')}</table>` : '<p class="mu">Jeszcze nikt nie grał.</p>';
  }
  function lobbyChar() {
    if (LB) scene.remove(LB.g); LB = makeChar(ME.eq); LB.g.position.set(0, POI[0].y, 30); scene.add(LB.g); G.lobRot = G.lobRot || 0;
  }
  function lobbyTick(dt) {
    if (!LB) return; G.lobRot += dt * .5; LB.g.rotation.y = G.lobRot; const y = POI[0].y;
    LB.lA.rotation.x = Math.sin(G.lobRot * 3) * .1; LB.rA.rotation.x = -Math.sin(G.lobRot * 3) * .1;
    cam.fov = 38; cam.updateProjectionMatrix(); cam.position.set(-.2, y + 1.5, 36.5); cam.lookAt(-1.1, y + 1.05, 30); G.zoneM.visible = false;
  }
  function lobbyClick(e) {
    const t = e.target.closest('[data-t]'); if (t) return lobby(t.dataset.t);
    const b = e.target.closest('[data-b]');
    if (b && b.dataset.b === 'br') { if (LB) { scene.remove(LB.g); LB = null; } $('#brlLobby').hidden = true; $('#brlHud').hidden = false; startMatch(); cv.requestPointerLock && cv.requestPointerLock(); return; }
    if (b && b.dataset.b === 'lobby') return lobby();
    const s = e.target.closest('[data-s]'); if (!s) return; const sk = SK(s.dataset.s);
    if (s.dataset.a === 'eq') { ME.eq = sk.id; saveMe(); return lobby('szafa'); }
    if (ME.own[sk.id]) { ME.eq = sk.id; saveMe(); return lobby('sklep'); }
    if (ME.coins < sk.price) { msgL(`Brakuje ${sk.price - ME.coins} 🪙`); return; }
    ME.coins -= sk.price; ME.own[sk.id] = true; ME.eq = sk.id; saveMe(); snd('pick'); lobby('sklep');
  }
  function msgL(t) { const m = $('#brlMsg'); m.textContent = t; m.classList.add('on'); clearTimeout(G.msgT); G.msgT = setTimeout(() => m.classList.remove('on'), 2000); }

  // ---------------- pętla ----------------
  function loop() {
    G.raf = requestAnimationFrame(loop); if (!$('#brl').open) return;
    tick(Math.min(.05, clock.getDelta())); R.render(scene, cam);
  }
  function tick(dt) {
    if (G.st === 'lobby') lobbyTick(dt);
    else if (G.st === 'play' || G.st === 'end') {
      if (G.st === 'play') {
        G.t += dt; const b = G.bus; if (b.t < b.len) b.t += b.sp * dt;
        if (b.t >= b.len) for (const e of ENT) if (e.onBus) { e.onBus = false; e.air = true; e.ch.g.visible = true; if (e.bot) e.bot.land = { x: rnd(-60, 60), z: rnd(-60, 60) }; } // wszyscy muszą wyskoczyć
        G.busM.position.set(b.x0 + b.dx * b.t, 112, b.z0 + b.dz * b.t); G.busM.rotation.y = Math.atan2(b.dx, b.dz); G.busM.visible = b.t < b.len;
        zoneTick(dt); playerTick(dt);
        for (const e of ENT) if (e.bot && e.alive) { relTick(e, dt); botTick(e, dt); }
        G.zAcc = (G.zAcc || 0) + dt; if (G.zAcc >= 1) { G.zAcc = 0; for (const e of ENT) if (e.alive && !e.onBus && !inZone(e)) damage(e, ZDMG[G.zi] || 20, null, 'zone'); }
        projTick(dt);
        for (let i = LOOT.length - 1; i >= 0; i--) { const L = LOOT[i]; L.m.visible = Math.abs(L.x - me.x) < 70 && Math.abs(L.z - me.z) < 70; if (!L.m.visible) continue; L.m.rotation.y += dt * 1.5; const b = Math.sin(G.t * 2 + i) * .08; L.m.position.y = L.y + .45 + b; L.m.userData.ring.position.y = -.42 - b; }
        if (G.t % .25 < dt) { hud(); miniDraw(); }
      }
      for (const e of ENT) if (e.alive && !e.onBus) animChar(e, dt);
      fxTick(dt); camTick(dt); dnTick(dt);
    }
  }

  // ---------------- wejście / sterowanie ----------------
  function onKey(e, down) {
    if (!$('#brl').open || G.st !== 'play') return; const k = e.key.toLowerCase();
    if ([' ', 'w', 'a', 's', 'd', 'e', 'r', 'g', 'h', '1', '2', '3', 'shift'].includes(k)) e.preventDefault();
    KEY[k] = down; if (!down || !me || !me.alive) return;
    if (k === 'r') reload(me);
    if (['1', '2', '3'].includes(k)) { const i = +k - 1; if (me.inv[i]) { me.w = i; setGun(me.ch, me.inv[i]); hud(); } }
    if (k === 'g' && !me.onBus && !me.air) { const o = muzzle(); throwGren(me, aimDir(o), o); }
    if (k === 'h' && me.med > 0 && me.hp < 100 && !me.heal) { me.heal = 3; hud(); }
  }
  function build() {
    if (built) return; built = true;
    cv = $('#brlC'); R = new T.WebGLRenderer({ canvas: cv, antialias: true }); R.setPixelRatio(1);
    cam = new T.PerspectiveCamera(70, 16 / 9, .1, 600); clock = new T.Clock();
    lootGeo = { box: new T.BoxGeometry(.5, .35, .4), gun: new T.BoxGeometry(.18, .18, .9), can: new T.CylinderGeometry(.14, .14, .4, 10) };
    projGeo = new T.BoxGeometry(.18, .18, .5); canGeo = new T.CylinderGeometry(.12, .12, .3, 8); trGeo = new T.BoxGeometry(.03, .03, 1);
    buildWorld(); G.miniBg = miniBg(); mini = $('#brlMini');
    const fit = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    new ResizeObserver(fit).observe(cv); fit();
    addEventListener('keydown', e => onKey(e, true)); addEventListener('keyup', e => onKey(e, false));
    cv.addEventListener('mousedown', e => {
      if (G.st !== 'play') return; if (!G.locked) { cv.requestPointerLock && cv.requestPointerLock(); return; }
      if (e.button === 0) { mouseDown = true; G.shotLatch = false; } if (e.button === 2) G.aim = true;
    });
    addEventListener('mouseup', e => { if (e.button === 0) { mouseDown = false; G.shotLatch = false; } if (e.button === 2) G.aim = false; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('pointerlockchange', () => { G.locked = document.pointerLockElement === cv; $('#brlLock').hidden = G.locked || G.st !== 'play'; });
    document.addEventListener('mousemove', e => { if (!G.locked || !me) return; const s = (G.aim ? .0012 : .0024) * (cam.fov < 30 ? .35 : 1); me.yaw -= e.movementX * s; me.pitch = clamp(me.pitch - e.movementY * s, -1.2, 1.1); });
    $('#brlLobby').addEventListener('click', lobbyClick); $('#brlEnd').addEventListener('click', lobbyClick);
    $('#brlLock').addEventListener('click', () => cv.requestPointerLock && cv.requestPointerLock());
    $('#brl').addEventListener('close', () => { cancelAnimationFrame(G.raf); G.raf = 0; if (G.st === 'play' && me && me.alive) { G.st = 'off'; } document.exitPointerLock && document.exitPointerLock(); });
    $('#brlX').className = 'brlx';
  }
  async function open() {
    $('#brl').showModal(); $('#brlLobby').hidden = false; $('#brlLobby').innerHTML = '<div class="brll"><p class="mu">Ładowanie wyspy…</p></div>';
    try { T = T || await import(THREE_URL); } catch (e) { $('#brlLobby').innerHTML = '<div class="brll"><p>Nie udało się pobrać silnika 3D. Sprawdź internet.</p></div>'; return; }
    await loadMe(); build(); lobby('szafa');
    if (!G.raf) { clock.getDelta(); G.raf = requestAnimationFrame(loop); }
  }
  const dbg = { name: 'Dzik Royale', G, acts: [
    ['+1000 monet', () => { ME.coins += 1000; if (G.st === 'lobby') lobby(); }],
    ['Zabij 5 botów', () => { ENT.filter(e => e.bot && e.alive).slice(0, 5).forEach(e => kill(e, me, 'dbg')); }],
    ['Daj karabin + snajperkę', () => { if (!me) return; me.inv = [{ k: 'rifle', mag: 30 }, { k: 'sniper', mag: 5 }, { k: 'baton', mag: 3 }]; me.ammo = { S: 300, N: 50, B: 20 }; me.gren = 6; me.med = 5; me.w = 0; setGun(me.ch, me.inv[0]); hud(); }],
    ['Strefa: następna faza', () => { G.zt = 999; }],
    ['Teleport do magazynu', () => { if (me) { me.onBus = false; me.air = true; me.ch.g.visible = true; me.x = 0; me.z = 25; me.y = POI[0].y + 2; } }],
  ] };
  return { open, G, dbg, _: () => ({ ENT, LOOT, me, scene, cam, T, tick, damage, spawnLoot, setGun, R }) };
})();
