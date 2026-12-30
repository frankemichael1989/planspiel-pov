/* Große zusammenhängende Karte (gross/info.js). Nichts davon passt auf einmal in den Speicher, deshalb:
   - Gelände: grobes Netz je 8-km-Block, dazu feine 2-km-Felder mit Häusern, Straßen und Bäumen rund um die Bildmitte
   - Bodenbilder in drei Stufen: Übersicht, mittlere und scharfe Kacheln; 3d = gemalter Boden, luft = Luftbild, karte = Straßenkarte
   Land() verhält sich nach außen wie Gelaende() und reicht die 4-km-Gebiete unverändert dorthin durch. */
const Land = (T3, redraw, bereit) => {
  const kern = Gelaende(T3, redraw, bereit), U = 1.3, F = 26000, B = 4 * F, small = matchMedia('(pointer:coarse)').matches;
  let G = null, size = 0, mode = '3d', token = 0, water = null, wunsch = [], decks = new Map(), felder = new Map(), bloecke = new Map(), netz = new Map(), grob = null, bilder = null, platte = null, baut = false, weitN = [], rang = 0, nah = false, namen = null, fernN = null, anker = null;
  const FERN = 120000; // ab dieser Entfernung nur noch das grobe Netz
  const auf = async b64 => { const b = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() };
  const json = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return r.json() };
  // Höhen kommen als Reste zur Vorhersage links + oben - linksoben, in dm
  const raster = async (h) => { const d = new Int16Array(await auf(h.d)), n = h.n, m = h.m || n, R = new Float32Array(n * m), I = new Int32Array(n * m); for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < n; i++, k++) { I[k] = d[k] + (i ? I[k - 1] : 0) + (j ? I[k - n] : 0) - (i && j ? I[k - n - 1] : 0); R[k] = I[k] * U } return R };
  const ecke = (k, s) => { const [i, j] = k.split('_').map(Number); return [i * s - size / 2, j * s - size / 2] };
  const drei = (R, n, m, x, z) => { x = Math.min(n - 1.0001, Math.max(0, x)); z = Math.min(m - 1.0001, Math.max(0, z)); const i = x | 0, j = z | 0, u = x - i, v = z - j, k = j * n + i, b = R[k + 1], c = R[k + n]; return u + v < 1 ? R[k] + u * (b - R[k]) + v * (c - R[k]) : R[k + n + 1] + (1 - u) * (c - R[k + n + 1]) + (1 - v) * (b - R[k + n + 1]) };
  const bk = (x, z) => Math.floor((x + size / 2) / B) + '_' + Math.floor((z + size / 2) / B);
  function grund(x, z) { const b = bloecke.get(bk(x, z)); if (b?.H) { const h = B / 400; return drei(b.H, 401, 401, ((x + size / 2) % B) / h, ((z + size / 2) % B) / h) } return grob ? drei(grob.R, grob.n, grob.n, (x + size / 2) / grob.w, (z + size / 2) / grob.w) : 0 }
  const zelle = (x, z) => Math.floor((z + size / 2) / 26) * 100000 + Math.floor((x + size / 2) / 26);
  const hoehe = (x, z) => { const d = decks.size && mode === '3d' ? decks.get(zelle(x, z)) : undefined; return d === undefined ? grund(x, z) : d };
  const teile = { hoehe: grund, zelle, mats: () => kern.mats() };

  // Grobes Netz: ein Stück je Block; unter fertigen Feldern bleibt es offen
  function netzBauen() {
    const n = grob.n, q = Math.round(B / grob.w), R = grob.R, w = grob.w;
    for (let J = 0; J * q < n - 1; J++) for (let I = 0; I * q < n - 1; I++) {
      const m = q + 1, P = new Float32Array(m * m * 3), Q = new Float32Array(m * m * 3), ox = I * B - size / 2, oz = J * B - size / 2; let k = 0;
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++, k += 3) { const a = I * q + i, b = J * q + j, h = (x, y) => R[Math.min(n - 1, Math.max(0, y)) * n + Math.min(n - 1, Math.max(0, x))], dx = h(a - 1, b) - h(a + 1, b), dz = h(a, b - 1) - h(a, b + 1), l = Math.hypot(dx, 2 * w, dz); P[k] = i * w; P[k + 1] = h(a, b); P[k + 2] = j * w; Q[k] = dx / l; Q[k + 1] = 2 * w / l; Q[k + 2] = dz / l }
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('normal', new T3.BufferAttribute(Q, 3)); g.setAttribute('uv', new T3.BufferAttribute(new Float32Array(m * m * 2), 2)); const o = new T3.Mesh(g, kern.terrainM()); o.position.set(ox, 0, oz); o.receiveShadow = true; netz.set(I + '_' + J, o); loch(I + '_' + J); kern.group.add(o) }
    // Streifen bis zum Horizont
    const r = new kern.Mesh(), h2 = size / 2, W = 900000, y = 0, UP = [0, 1, 0], quad = (a, b, c, d) => { r.tri(a, b, c, UP); r.tri(a, c, d, UP) }, p = (x, z) => [x, y, z];
    quad(p(-h2 - W, -h2 - W), p(-h2 - W, -h2), p(h2 + W, -h2), p(h2 + W, -h2 - W)); quad(p(-h2 - W, h2), p(-h2 - W, h2 + W), p(h2 + W, h2 + W), p(h2 + W, h2)); quad(p(-h2 - W, -h2), p(-h2 - W, h2), p(-h2, h2), p(-h2, -h2)); quad(p(h2, -h2), p(h2, h2), p(h2 + W, h2), p(h2 + W, -h2));
    const u = r.make(kern.mats().umland ||= new T3.MeshStandardMaterial({ color: '#8f9a68', roughness: 1, side: T3.DoubleSide })); u.receiveShadow = false; kern.group.add(u)
  }
  function loch(key) { const o = netz.get(key); if (!o) return; const [I, J] = key.split('_').map(Number), q = Math.round(B / grob.w), f = q / 4, m = q + 1, X = []; for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) { if (felder.get((I * 4 + (i / f | 0)) + '_' + (J * 4 + (j / f | 0)))?.da) continue; const v = j * m + i; X.push(v, v + m, v + 1, v + 1, v + m, v + m + 1) } o.geometry.setIndex(X); o.visible = X.length > 0 }

  // Feines Gelände eines Felds mit Schürze gegen Spalten zum groben Netz
  function boden(ox, oz) {
    const n = small ? 51 : 101, w = F / (n - 1), m = n + 2, P = [], Q = [], X = [];
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) { const a = Math.min(n - 1, Math.max(0, i)), b = Math.min(n - 1, Math.max(0, j)), rand = a !== i || b !== j, x = ox + a * w, z = oz + b * w, dx = grund(x - w, z) - grund(x + w, z), dz = grund(x, z - w) - grund(x, z + w), l = Math.hypot(dx, 2 * w, dz); P.push(a * w, grund(x, z) - (rand ? 420 : 0), b * w); Q.push(dx / l, 2 * w / l, dz / l) }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const v = j * m + i; X.push(v, v + m, v + 1, v + 1, v + m, v + m + 1) }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(X);
    const o = new T3.Mesh(g, kern.terrainM()); o.position.set(ox, 0, oz); o.receiveShadow = true; return o
  }

  const block = k => { let b = bloecke.get(k); if (!b) { b = { t: 0 }; b.p = json(`gross/d/${k}.json`).then(async d => { b.d = d; b.H = await raster(d.h) }).catch(() => { b.fehler = performance.now() }); bloecke.set(k, b) } return b };
  const warte = () => new Promise(r => setTimeout(r, 12));
  async function feldBauen(k) {
    const my = token, [i, j] = k.split('_').map(Number), kb = (i >> 2) + '_' + (j >> 2), b = block(kb); await b.p; if (my !== token) return; if (!b.H) { felder.set(k, { leer: true, t: performance.now() }); return }
    const f = { ox: i * F - size / 2, oz: j * F - size / 2, da: true }, cx = f.ox + F / 2, cz = f.oz + F / 2;
    if (b.d.z[k]) { const d = JSON.parse(new TextDecoder().decode(await auf(b.d.z[k]))); await warte(); if (my !== token) return; const g = f.g = Gelaende(T3, redraw, () => { }, teile); g.group.position.set(cx, 0, cz); g.feld.laden(d, F); f.namen = g.names.map(n => ({ ...n, x: n.x + cx, z: n.z + cz })); f.anker = g.anker.map(n => ({ ...n, x: n.x + cx, z: n.z + cz })); if (mode === '3d') { hausbau(f); await warte(); if (my !== token) return } else f.d = d; f.roh = b.d.z[k]; if (mode === 'karte') planBauen(f, d) }
    f.m = boden(f.ox, f.oz); felder.set(k, f); kern.group.add(f.m); if (f.g) kern.group.add(f.g.group); loch(kb); namen = anker = null; bereitFeld(f); kern.neu(); redraw()
  }
  function hausbau(f) { const g = f.g; g.ohne(teilWunsch(f)); f.b = g.feld.bauen(water); f.b.position.copy(g.group.position); kern.boden.add(f.b); for (const [z, h] of g.feld.decks) decks.set(z, h); f.d = null; g.group.updateMatrixWorld(true) }
  const PLAN = 24000; // so nah wird die Straßenkarte gezeichnet statt als Bild gezeigt
  function planBauen(f, d) { f.k = f.g.feld.plan(d); f.k.position.copy(f.g.group.position); f.k.visible = nah; kern.boden.add(f.k) }
  const teilWunsch = f => { const x = f.ox + F / 2, z = f.oz + F / 2; return wunsch.filter(w => Math.abs(w[0] - x) < F && Math.abs(w[1] - z) < F).map(w => [w[0] - x, w[1] - z, w[2] - x, w[3] - z, w[4]]) };
  let meldeT = 0; const bereitFeld = () => { clearTimeout(meldeT); meldeT = setTimeout(() => { if (G) bereit(true) }, 250) };
  const weg = o => o.traverse(q => { if (q.isMesh) q.geometry.dispose(); if (q.isInstancedMesh) q.dispose() });
  function feldWeg(k) { const f = felder.get(k); felder.delete(k); if (!f?.da) return; const [i, j] = k.split('_').map(Number); if (f.g) { for (const z of f.g.feld.decks.keys()) decks.delete(z); weg(f.g.group); f.g.group.removeFromParent() } for (const q of [f.b, f.k]) if (q) { weg(q); q.removeFromParent() } weg(f.m); f.m.removeFromParent(); loch((i >> 2) + '_' + (j >> 2)); namen = anker = null }

  // Bodenbilder: Kacheln einer Stufe, geladen nach Entfernung zur Bildmitte
  const STUFE = { // s: Kante, von/bis: Entfernungen der Kamera, r: Umkreis im Verhältnis dazu, max: Zahl der Kacheln
    m: { s: 2 * B, bis: 1e9, r: 1.5, max: small ? 3 : 6, o: -65, px: small ? 1024 : 0 }, l: { s: B, bis: 60000, r: .9, max: small ? 2 : 5, o: -62, px: small ? 1024 : 0, art: '3d' }, x: { s: B / 2, bis: 45000, r: .8, max: small ? 3 : 7, o: -61, px: small ? 1024 : 0 } };
  const url = u => /^[0-9a-f]{32}$/.test(u) ? '/_blob/' + u : 'gross/' + u;
  let gross = new Map(); // zuletzt gelesene 8-km-Bilder, aus denen Viertel geschnitten werden
  const viertel = async (u, i, j, px) => { let q = gross.get(u); if (!q) { gross.set(u, q = (async () => { const im = new Image(); im.src = await LOKAL.bild(url(u)); await im.decode(); return im })()); q.catch(() => gross.delete(u)); if (gross.size > 3) gross.delete(gross.keys().next().value) } const im = await q, h = im.naturalWidth / 2, b = await createImageBitmap(im, i * h, j * h, h, h, { imageOrientation: 'flipY', ...(px ? { resizeWidth: px, resizeHeight: px, resizeQuality: 'high' } : {}) }), t = new T3.Texture(b); t.flipY = false; t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t };
  const quelle = (st, i, j) => { const K = G.bild[mode]; if (st === 'm') return K.m?.[i + '_' + j] && [K.m[i + '_' + j]]; if (st === 'l' && !G.block.has(i + '_' + j)) return; const u = K[st]?.[(i >> 1) + '_' + (j >> 1)]; return u && [u, i & 1, j & 1] };
  function kacheln(x, z, dist) {
    for (const st in STUFE) { const S = STUFE[st], M = bilder[st], an = dist < S.bis && G.bild[mode][st], n = Math.round(size / S.s), L = [], rad = dist * S.r;
      if (an) { const c = v => Math.floor((v + size / 2) / S.s); for (let j = Math.max(0, c(z - rad)); j <= Math.min(n - 1, c(z + rad)); j++) for (let i = Math.max(0, c(x - rad)); i <= Math.min(n - 1, c(x + rad)); i++) if (quelle(st, i, j)) { const a = i * S.s - size / 2, b = j * S.s - size / 2, d = Math.hypot(Math.max(0, a - x, x - a - S.s), Math.max(0, b - z, z - b - S.s)); if (d < rad) L.push([d, i, j]) } }
      L.sort((a, b) => a[0] - b[0]); const soll = new Set(L.slice(0, S.max).map(q => mode + q[1] + '_' + q[2])), halten = new Set(L.slice(0, S.max + 2).map(q => mode + q[1] + '_' + q[2]));
      for (const [k, o] of M) if (!halten.has(k)) { M.delete(k); o.weg = true; if (o.m) { o.m.removeFromParent(); o.m.geometry.dispose(); o.m.material.map.image.close?.(); o.m.material.map.dispose(); o.m.material.dispose(); kern.neu() } }
      for (const [, i, j] of L.slice(0, S.max)) { const k = mode + i + '_' + j; if (M.has(k) || !soll.has(k)) continue; const o = {}, q = quelle(st, i, j); M.set(k, o);
        (q.length > 1 ? viertel(q[0], q[1], q[2], S.px) : kern.bild(url(q[0]), S.px)).then(t => { if (o.weg) return t.dispose(); const p = o.m = new T3.Mesh(new T3.PlaneGeometry(S.s, S.s), kern.flatM({ map: t })); p.rotation.x = -Math.PI / 2; p.position.set((i + .5) * S.s - size / 2, 0, (j + .5) * S.s - size / 2); p.renderOrder = S.o; kern.boden.add(p); kern.neu(); redraw() }, () => { o.fehler = 1 }) } }
  }
  // Scharfe Luftbilder der einzelnen Gebiete liegen, wo es sie gibt, noch darüber
  function scharf(x, z, dist) {
    const L = []; if (mode === 'luft' && dist < 26000) for (const q of G.scharf) { const s = q.s * 13 / 3; for (let n = 0; n < 9; n++) { const a = q.x * 13 - size / 2 + (n % 3) * s, b = q.y * 13 - size / 2 + (n / 3 | 0) * s, d = Math.hypot(Math.max(0, a - x, x - a - s), Math.max(0, b - z, z - b - s)); if (d < dist * .7) L.push([d, q.id + n, q.u[n], a, b, s]) } }
    L.sort((a, b) => a[0] - b[0]); const max = small ? 2 : 4, M = bilder.s, halten = new Set(L.slice(0, max + 1).map(q => q[1])); for (const [k, o] of M) if (!halten.has(k)) { M.delete(k); o.weg = true; if (o.m) { o.m.removeFromParent(); o.m.geometry.dispose(); o.m.material.map.image.close?.(); o.m.material.map.dispose(); o.m.material.dispose(); kern.neu() } }
    for (const [, k, u, a, b, s] of L.slice(0, max)) { if (M.has(k)) continue; const o = {}; M.set(k, o); kern.bild(u, small ? 2048 : 0).then(t => { if (o.weg) return t.dispose(); const p = o.m = new T3.Mesh(new T3.PlaneGeometry(s, s), kern.flatM({ map: t })); p.rotation.x = -Math.PI / 2; p.position.set(a + s / 2, 0, b + s / 2); p.renderOrder = -60.5; kern.boden.add(p); kern.neu(); redraw() }, () => { o.fehler = 1 }) }
  }

  const abstand = (k, x, z) => { const [a, b] = ecke(k, F); return Math.hypot(Math.max(0, a - x, x - a - F), Math.max(0, b - z, z - b - F)) };
  async function nachladen(x, z, dist) {
    const rad = dist > FERN ? -1 : Math.min(small ? 24000 : 40000, Math.max(16000, dist * .6)), max = small ? 7 : 16, L = [];
    for (const k of [...felder.keys()]) if (dist > FERN * 1.3 || abstand(k, x, z) > Math.max(rad, 16000) + 20000 || felder.get(k).leer && performance.now() - felder.get(k).t > 15000) feldWeg(k);
    for (const [k, b] of bloecke) { if (b.fehler && performance.now() - b.fehler > 15000) bloecke.delete(k); else if (b.H && bloecke.size > 9) { const [a, c] = ecke(k, B); if (Math.hypot(Math.max(0, a - x, x - a - B), Math.max(0, c - z, z - c - B)) > 90000 && ![...felder.keys()].some(f => { const [i, j] = f.split('_'); return (i >> 2) + '_' + (j >> 2) === k })) bloecke.delete(k) } }
    if (baut || rad < 0) return;
    const c = v => Math.floor((v + size / 2) / F); for (let j = c(z - rad); j <= c(z + rad); j++) for (let i = c(x - rad); i <= c(x + rad); i++) { const k = i + '_' + j; if (!G.block.has((i >> 2) + '_' + (j >> 2)) || felder.has(k)) continue; const d = abstand(k, x, z); if (d <= rad) L.push([d, k]) }
    if (!L.length) return; const da = [...felder].filter(([, f]) => f.da); L.sort((a, b) => a[0] - b[0]);
    if (da.length >= max) { const w = da.map(([k]) => [abstand(k, x, z), k]).sort((a, b) => b[0] - a[0])[0]; if (w[0] <= L[0][0] + 4000) return; feldWeg(w[1]) }
    baut = true; try { await feldBauen(L[0][1]) } catch (e) { console.error(e); felder.set(L[0][1], { leer: true, t: performance.now() }) } finally { baut = false }
  }

  function leeren() { token++; for (const k of [...felder.keys()]) feldWeg(k); for (const st in bilder || {}) for (const o of bilder[st].values()) { o.weg = true; o.m?.material.map.dispose() } for (const o of netz.values()) o.geometry.dispose(); netz.clear(); bloecke.clear(); decks.clear(); gross.clear(); G = grob = bilder = platte = null; baut = false; namen = anker = null; kern.geleert() }
  const fernbild = {};
  async function ansicht(m) {
    const my = token; mode = m; const t = await (fernbild[m] ||= kern.bild('gross/' + G.bild[m].f)); if (my !== token || mode !== m) return; kern.fernbild(t);
    if (!platte) { platte = new T3.Mesh(new T3.PlaneGeometry(size, size), kern.flatM({ map: t })); platte.rotation.x = -Math.PI / 2; platte.renderOrder = -70; kern.boden.add(platte) } platte.material.map = t;
    for (const f of felder.values()) if (f.g) { f.g.feld.zeigen(m === '3d', m); if (f.b) f.b.visible = m === '3d'; if (f.k) f.k.visible = m === 'karte' && nah }
    kern.neu(); redraw(); bereitFeld();
    if (m === '3d') for (const f of [...felder.values()]) if (f.d) { await warte(); if (my !== token || mode !== m) return; if (f.d && f.g.group.parent) { hausbau(f); kern.neu(); redraw(); bereitFeld() } }
    if (m === 'karte') for (const f of [...felder.values()]) if (f.roh && !f.k) { const d = f.d || JSON.parse(new TextDecoder().decode(await auf(f.roh))); await warte(); if (my !== token || mode !== m) return; if (!f.k && f.g.group.parent) { planBauen(f, d); kern.neu(); redraw() } }
  }
  async function open(ort, m, w) {
    water = w; m = m || '3d'; if (!ort.gross) { if (G) { leeren(); kern.clear() } return kern.open(ort, m, w) }
    if (G?.id === ort.id) { if (m !== mode) { mode = m; await ansicht(m) } return }
    if (G) leeren(); kern.clear(); const my = ++token; G = { ...GROSS, id: ort.id, block: new Set(GROSS.block) }; size = ort.s * 13; bilder = { m: new Map(), l: new Map(), x: new Map(), s: new Map() }; mode = m;
    try { const h = await json('gross/hoehen.json'), R = await raster(h); if (my !== token) return; grob = { R, n: h.n, w: size / (h.n - 1) }; weitN = GROSS_ORTE.map(([t, x, y, r]) => ({ t, x: x * 13 - size / 2, z: y * 13 - size / 2, k: 'o', r })) } catch (e) { console.error(e); G = null; return toast('Die große Karte konnte nicht geladen werden. Bitte prüfe die Verbindung.') }
    kern.gross(ort.id, size, null); netzBauen(); await ansicht(m); if (my === token) bereit()
  }
  const inFeld = (x, z) => { const f = felder.get(Math.floor((x + size / 2) / F) + '_' + Math.floor((z + size / 2) / F)); return f?.g ? f : null };
  const heraus = (u, f) => { if (!u) return null; const x = f.ox + F / 2, z = f.oz + F / 2; return { ...u, q: u.q.map(p => [p[0] + x, p[1] + z]), b: [u.b[0] + x, u.b[1] + z, u.b[2] + x, u.b[3] + z] } };
  const rundum = (x, z, r) => [...new Set([[0, 0], [-r, -r], [r, -r], [-r, r], [r, r]].map(([a, b]) => inFeld(x + a, z + b)).filter(Boolean))];

  return {
    group: kern.group, oben: kern.oben, eigen: kern.eigen, malen: kern.malen, neu: kern.neu, glow: kern.glow, korn: kern.korn, open,
    hoehe: (x, z) => G ? hoehe(x, z) : kern.hoehe(x, z), get hat() { return kern.hat }, get id() { return G?.id || kern.id }, get mats() { return kern.hat ? kern.mats() : null },
    get gross() { return !!G }, get baut() { return baut },
    get names() { if (!G) return kern.names; if (mode === 'karte' && !nah) return rang < 1500 ? [] : fernN?.rang === rang ? fernN.l : (fernN = { rang, l: weitN.filter(n => n.r >= rang) }).l; return namen ||= [...weitN.filter(n => n.r >= rang && !felder.get(Math.floor((n.x + size / 2) / F) + '_' + Math.floor((n.z + size / 2) / F))?.namen), ...[...felder.values()].flatMap(f => f.namen || [])] },
    get anker() { if (!G) return kern.anker; if (mode === 'karte' && !nah) return []; return anker ||= [...felder.values()].flatMap(f => f.anker || []) },
    clear() { if (G) leeren(); kern.clear() },
    gleis(x, z, max) { if (!G) return kern.gleis(x, z, max); let b = null, m = 1e9; for (const f of rundum(x, z, max)) { const cx = f.ox + F / 2, cz = f.oz + F / 2, p = f.g.gleis(x - cx, z - cz, max); if (p) { const d = Math.hypot(p[0] + cx - x, p[1] + cz - z); if (d < m) { m = d; b = [p[0] + cx, p[1] + cz, p[2], p[3]] } } } return b },
    strasse(x, z, max) { if (!G) return kern.strasse(x, z, max); let b = null, m = max; for (const f of rundum(x, z, max)) { const cx = f.ox + F / 2, cz = f.oz + F / 2, p = f.g.strasse(x - cx, z - cz, max); if (p) { const d = Math.hypot(p[0] + cx - x, p[1] + cz - z); if (d < m) { m = d; b = [p[0] + cx, p[1] + cz, p[2], p[3]] } } } return b },
    bereit(x, z) { return G ? !!inFeld(x, z)?.g.bereit() : kern.bereit() },
    uni: kern.uni, grund: (x, z) => G ? grund(x, z) : kern.grund(x, z),
    haeuserUm(x, z, r) { if (!G) return kern.haeuserUm(x, z, r); return rundum(x, z, Math.max(r, 400)).flatMap(f => { const a = f.ox + F / 2, b = f.oz + F / 2; return f.g.haeuserUm(x - a, z - b, r).map(q => q.map(p => [p[0] + a, p[1] + b])) }) },
    wasserNah(x, z, max) { if (!G) return kern.wasserNah(x, z, max); let b = null; for (const f of rundum(x, z, max)) { const a = f.ox + F / 2, c = f.oz + F / 2, w = f.g.wasserNah(x - a, z - c, b ? b.d : max); if (w) { b = { ...w, x: w.x + a, z: w.z + c }; if (w.innen) break } } return b },
    fest(x, z) { if (!G) return kern.fest(x, z); const f = inFeld(x, z); return !!f && f.g.fest(x - f.ox - F / 2, z - f.oz - F / 2) },
    ohne(l) { if (!G) { wunsch = []; return kern.ohne(l) } wunsch = l; for (const f of felder.values()) if (f.g) f.g.ohne(teilWunsch(f)) },
    hausStrahl(r) { if (!G) return kern.hausStrahl(r); let b = null; for (const f of felder.values()) { const u = f.b && f.g.hausStrahl(r); if (u && (!b || u.weit < b.weit)) b = heraus(u, f) } return b },
    hausAn(x, z, max, frei) { if (!G) return kern.hausAn(x, z, max, frei); for (const f of rundum(x, z, Math.max(400, max))) { const u = f.g.hausAn(x - f.ox - F / 2, z - f.oz - F / 2, max, frei); if (u) return heraus(u, f) } return null },
    belegt(x, z) { if (!G) return kern.belegt(x, z); const f = inFeld(x, z); return !!f && f.g.belegt(x - f.ox - F / 2, z - f.oz - F / 2) },
    frei(x, z) { if (!G) return kern.frei(x, z); const f = inFeld(x, z); if (!f) return [x, z]; const p = f.g.frei(x - f.ox - F / 2, z - f.oz - F / 2); return [p[0] + f.ox + F / 2, p[1] + f.oz + F / 2] },
    update(x, z, dist, cx, cz) { if (!G) return kern.update(x, z, dist, cx, cz); if (!grob) return; const r = dist > 4e5 ? 20000 : dist > 2e5 ? 5000 : dist > 9e4 ? 1500 : dist > 45000 ? 200 : 0; const n = mode === 'karte' && dist < PLAN; if (n !== nah) { nah = n; for (const f of felder.values()) if (f.k) f.k.visible = n; kern.neu(); redraw() } if (r !== rang) { rang = r; namen = null } nachladen(x, z, dist); kacheln(x, z, dist); scharf(x, z, dist); for (const f of felder.values()) if (f.g) f.g.update(x - f.ox - F / 2, z - f.oz - F / 2, dist, cx - f.ox - F / 2, cz - f.oz - F / 2) }
  }
};
