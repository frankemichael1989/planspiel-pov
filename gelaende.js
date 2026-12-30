/* Großes Gelände: baut aus orte/<id>.json eine 3D-Landschaft und legt Luftbild oder Straßenkarte als Kacheln aus.
   Maße in der Datei: Dezimeter ab der Nordwestecke. 1 dm = 1,3 Karteneinheiten (13 Einheiten = 1 m). */
const Gelaende = (T3, redraw, bereit, kern) => { // kern: gemeinsame Teile, wenn hier nur ein Feld der großen Karte entsteht (region.js)
  const U = 1.3, group = new T3.Group();
  let data = null, id = '', size = 0, mode = '3d', view3d = null, drapes = {}, names = [], anker = [], schienen = [], token = 0, treeChunks = [], building = '', haus = null, decks = new Map();
  let wege = []; // befahrbare Straßen, für das Ausrichten von Vorlagen
  const small = matchMedia('(pointer:coarse)').matches;
  const rand = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  const tex = (w, h, f, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); if (srgb) t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = T3.RepeatWrapping; return t };
  const std = o => new T3.MeshStandardMaterial({ roughness: .95, ...o });
  // Bodenflächen liegen alle auf Höhe 0 und werden der Reihe nach gemalt, darum gibt es kein Flimmern
  // Durchscheinende Böden bleiben in der ersten Zeichenrunde, sonst lägen sie über Häusern und Fahrzeugen
  const flatM = ({ mix, ...o }) => std({ depthTest: false, depthWrite: false, ...(mix ? { blending: T3.CustomBlending } : {}), ...o });
  let mat = null;
  /* Höhen: orte/<id>-h.json enthält ein Raster (10 m) aus den amtlichen Höhenlinien. Fehlt die Datei, bleibt das Gelände flach.
     Alles, was auf dem Boden liegt (Flächen, Straßen, Luftbild, Karte), steckt in der Szene boden, Plätze und Markierungen in oben.
     Beide werden senkrecht von oben in Bilder gezeichnet, die das Gelände dann als Oberfläche trägt: grob für das ganze Gebiet, scharf um die Bildmitte. */
  let hf = null, hn = 2, hd = 1, terrain = null, hoeheLaedt = '';
  const boden = new T3.Scene(), oben = new T3.Scene(), licht = new T3.AmbientLight('#fff', Math.PI); boden.add(licht);
  const gelaendeH = (x, z) => { if (kern) return kern.hoehe(x + group.position.x, z + group.position.z); if (!hf) return 0; let i = (x + size / 2) / hd, j = (z + size / 2) / hd; i = Math.min(hn - 1.0001, Math.max(0, i)); j = Math.min(hn - 1.0001, Math.max(0, j)); const a = i | 0, b = j | 0, u = i - a, v = j - b, k = b * hn + a, B = hf[k + 1], C = hf[k + hn]; return u + v < 1 ? hf[k] + u * (B - hf[k]) + v * (C - hf[k]) : hf[k + hn + 1] + (1 - u) * (C - hf[k + hn + 1]) + (1 - v) * (B - hf[k + hn + 1]) };
  const raster = () => Math.round(size / 26), zelle = (x, z) => { const G = raster(); return Math.floor((z / size + .5) * G) * G + Math.floor((x / size + .5) * G) };
  const hoehe = (x, z) => { const d = decks.size && mode === '3d' ? decks.get(zelle(x, z)) : undefined; return d === undefined ? gelaendeH(x, z) : d };
  async function hoehenLaden(my) {
    let J = null; try { const q = await fetch(`orte/${id}-h.json`); if (q.ok) J = await q.json() } catch { }
    if (my !== token) return;
    if (!J) { hn = 3; hf = new Float32Array(9) } else {
      const b = atob(J.d), n = J.n, R = new Int32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; R[k] = (k ? (i ? R[k - 1] : 0) + (j ? R[k - n] : 0) - (i && j ? R[k - n - 1] : 0) : J.a) + (b.charCodeAt(k) << 24 >> 24) }
      const f = small ? 2 : 1; hn = (n - 1) / f + 1; hf = new Float32Array(hn * hn); for (let j = 0; j < hn; j++) for (let i = 0; i < hn; i++) hf[j * hn + i] = R[j * f * n + i * f] * U
    }
    hd = size / (hn - 1); terrainBauen(); bereit()
  }

  // Bilder für den Boden
  const RT = {}, sicht = new T3.OrthographicCamera(-1, 1, 1, -1, 1, 2000); sicht.up.set(0, 0, -1);
  const uni = { uK: { value: 1 }, tF: { value: null }, tA: { value: null }, tI: { value: null }, oA: { value: null }, oI: { value: null }, wF: { value: new T3.Vector3(0, 0, 1) }, wA: { value: new T3.Vector3(0, 0, 1) }, wI: { value: new T3.Vector3(0, 0, 1) } };
  const ziel = (k, px) => RT[k] ||= (() => { const t = new T3.WebGLRenderTarget(px, px, { generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter, magFilter: T3.LinearFilter, samples: small ? 0 : 4, colorSpace: T3.SRGBColorSpace, anisotropy: small ? 2 : 8 }); return t })();
  let bodenNeu = true, obenNeu = true, fern = null; // fern: fertiges Übersichtsbild der großen Karte
  const malenIn = (ren, rt, sc, x, z, s) => { sicht.left = sicht.bottom = -s / 2; sicht.right = sicht.top = s / 2; sicht.position.set(x, 1000, z); sicht.lookAt(x, 0, z); sicht.updateProjectionMatrix(); sicht.updateMatrixWorld(); ren.setRenderTarget(rt); ren.clear(); ren.render(sc, sicht); ren.setRenderTarget(null) };
  function malen(ren, tgt, view) {
    if (!terrain) return; const px = small ? 1024 : 2048, D = view.dist, nah = view.nah, all = bodenNeu, ob = obenNeu; bodenNeu = obenNeu = false;
    if (fern) { uni.tF.value = fern; uni.wF.value.set(0, 0, size) } else if (all) { const t = ziel('F', px); malenIn(ren, t, boden, 0, 0, size); uni.tF.value = t.texture; uni.wF.value.set(0, 0, size) }
    for (const [k, f, v] of [['A', 3.6, .3], ['I', 1.2, .06]]) {
      const s = Math.min(size, nah ? k === 'A' ? 12000 : 1400 : f * D), m = Math.max(0, size / 2 - s / 2), cx = Math.min(m, Math.max(-m, tgt.x - (nah ? 0 : Math.sin(view.yaw) * D * v))), cz = Math.min(m, Math.max(-m, tgt.z - (nah ? 0 : Math.cos(view.yaw) * D * v))), w = uni['w' + k].value;
      const weg = w.z / s > 1.22 || w.z / s < .82 || Math.hypot(w.x - cx, w.y - cz) > s * (nah ? .15 : .1) || !uni['t' + k].value;
      if (weg) w.set(cx, cz, s);
      if (weg || all) { const t = ziel(k, px); malenIn(ren, t, boden, w.x, w.y, w.z); uni['t' + k].value = t.texture }
      if (weg || ob) { const t = ziel('o' + k, small ? 1024 : 2048); malenIn(ren, t, oben, w.x, w.y, w.z); uni['o' + k].value = t.texture }
    }
  }
  const terrainM = () => mats().terrain ||= (() => { const m = std({ color: '#fff', roughness: 1 }); m.onBeforeCompile = q => { T3.MeshStandardMaterial.prototype.onBeforeCompile.call(m, q); Object.assign(q.uniforms, uni);
      q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xz;');
      q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vW; uniform float uK; ${RAUSCH} uniform sampler2D tF, tA, tI, oA, oI; uniform vec3 wF, wA, wI;
vec2 ort(vec3 w) { return vec2((vW.x - w.x) / w.z + .5, (w.y - vW.y) / w.z + .5); }
float rand4(vec2 u) { vec2 d = min(u, 1. - u); return smoothstep(.0, .04, min(d.x, d.y)); }`)
        .replace('#include <map_fragment>', `vec2 uA = ort(wA), uI = ort(wI); float kA = wA.z >= wF.z ? 1. : rand4(uA), kI = wI.z >= wF.z ? 1. : rand4(uI);
vec3 bo = mix(mix(texture2D(tF, ort(wF)).rgb, texture2D(tA, uA).rgb, kA), texture2D(tI, uI).rgb, kI); { float na = 1. - smoothstep(2200., 9000., length(vViewPosition)), gr = smoothstep(-.03, .03, bo.g - max(bo.r * .94, bo.b)), g = rausch(vW * .004), f = rausch(vW * .15) * .5 + rausch(vW * .45) * .5;
bo *= mix(vec3(1.), mix(vec3(.56, .66, .44), vec3(.78, .82, .6), g) * mix(1., .76 + .48 * f, na), uK * gr); bo *= mix(1., .93 + .14 * f, uK * na * (1. - gr)); }
diffuseColor.rgb *= bo;`)
        .replace('#include <opaque_fragment>', `vec4 ob = mix(texture2D(oA, uA) * kA, texture2D(oI, uI), kI); outgoingLight = outgoingLight * (1. - ob.a) + ob.rgb;
#include <opaque_fragment>`) }; return m })();
  // Gelände in 8 x 8 Stücken und ein Streifen nach außen bis zum Horizont
  function terrainBauen() {
    terrain = new T3.Group(); const N = hn < 9 ? 1 : 8, c = (hn - 1) / N, nx = (i, j) => { const l = hf[j * hn + Math.max(0, i - 1)], q = hf[j * hn + Math.min(hn - 1, i + 1)], a = hf[Math.max(0, j - 1) * hn + i], b = hf[Math.min(hn - 1, j + 1) * hn + i], k = Math.hypot(l - q, 2 * hd, a - b); return [(l - q) / k, 2 * hd / k, (a - b) / k] };
    for (let J = 0; J < N; J++) for (let I = 0; I < N; I++) { const m = c + 1, P = new Float32Array(m * m * 3), Q = new Float32Array(m * m * 3), X = new Uint32Array(c * c * 6); let k = 0;
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const a = I * c + i, b = J * c + j, o = (j * m + i) * 3, q = nx(a, b); P[o] = a * hd - size / 2; P[o + 1] = hf[b * hn + a]; P[o + 2] = b * hd - size / 2; Q.set(q, o); if (i < c && j < c) { const v = j * m + i; X.set([v, v + m, v + 1, v + 1, v + m, v + m + 1], k); k += 6 } }
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('normal', new T3.BufferAttribute(Q, 3)); g.setAttribute('uv', new T3.BufferAttribute(new Float32Array(m * m * 2), 2)); g.setIndex(new T3.BufferAttribute(X, 1)); const o = new T3.Mesh(g, terrainM()); o.receiveShadow = true; terrain.add(o) }
    const rand = new Mesh(), F = 170000, h2 = size / 2, at = (i, j) => [i * hd - h2, hf[j * hn + i], j * hd - h2], raus = (p, x, z) => [p[0] + x * F, p[1], p[2] + z * F], quad = (a, b, c, d) => { rand.tri(a, b, c, UP); rand.tri(a, c, d, UP) };
    for (let i = 0; i + 1 < hn; i++) { let a = at(i, 0), b = at(i + 1, 0); quad(raus(a, 0, -1), a, b, raus(b, 0, -1)); a = at(i, hn - 1); b = at(i + 1, hn - 1); quad(a, raus(a, 0, 1), raus(b, 0, 1), b); a = at(0, i); b = at(0, i + 1); quad(raus(a, -1, 0), raus(b, -1, 0), b, a); a = at(hn - 1, i); b = at(hn - 1, i + 1); quad(a, b, raus(b, 1, 0), raus(a, 1, 0)) }
    for (const [i, j, x, z] of [[0, 0, -1, -1], [hn - 1, 0, 1, -1], [0, hn - 1, -1, 1], [hn - 1, hn - 1, 1, 1]]) { const p = at(i, j), a = raus(p, x, 0), b = raus(p, x, z), c = raus(p, 0, z); x * z > 0 ? quad(p, c, b, a) : quad(p, a, b, c) }
    const o = rand.make(mats().umland ||= std({ color: '#8f9a68', roughness: 1, side: T3.DoubleSide })); o.receiveShadow = false; terrain.add(o); group.add(terrain); bodenNeu = obenNeu = true
  }
  const mats = () => kern ? kern.mats() : mat ||= {
    wall: std({ vertexColors: true, roughness: .92,
      // vier mal vier Fenster je Kachel, nachts leuchten einige
      map: tex(512, 512, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); const r = rand(21); for (let i = 0; i < 2600; i++) { g.fillStyle = r() < .5 ? '#0000000b' : '#ffffff40'; g.fillRect(r() * w, r() * h, 3, 3) }
        for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 128, Y = y * 128; g.fillStyle = '#00000026'; g.fillRect(X + 34, Y + 98, 64, 7); g.fillStyle = '#cfcbc2'; g.fillRect(X + 30, Y + 93, 68, 7); g.fillStyle = '#f4f3ee'; g.fillRect(X + 34, Y + 24, 60, 70); g.fillStyle = '#00000038'; g.fillRect(X + 40, Y + 28, 48, 5);
          const q = g.createLinearGradient(0, Y + 32, 0, Y + 92); q.addColorStop(0, '#26323d'); q.addColorStop(.55, '#465a6b'); q.addColorStop(1, '#6d8496'); g.fillStyle = q; g.fillRect(X + 40, Y + 32, 48, 58); if (r() < .55) { g.fillStyle = '#e9e4d870'; g.fillRect(X + 40, Y + 32, 9, 58); g.fillRect(X + 79, Y + 32, 9, 58) } g.fillStyle = '#f4f3ee'; g.fillRect(X + 62, Y + 32, 4, 58); g.fillRect(X + 40, Y + 50, 48, 3) } }),
      roughnessMap: tex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2a2a'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) g.fillRect(x * 64 + 20, y * 64 + 16, 24, 29) }, false),
      emissive: '#ffb65a', emissiveIntensity: 0,
      emissiveMap: tex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (const i of [1, 4, 6, 11, 14]) g.fillRect(i % 4 * 64 + 20, (i >> 2) * 64 + 16, 24, 30) }) }),
    roof: veredle(T3, std({ vertexColors: true, roughness: .84, side: T3.DoubleSide }), 'dach', DACH),
    leaf: veredle(T3, std({ color: '#fff', vertexColors: true }), 'laub', LAUB),
    water: null,
    road: flatM({ color: '#5a5d61' }), edge: flatM({ color: '#a8a59c' }), way: flatM({ color: '#a39676' }), foot: flatM({ color: '#b9ad92' }),
    dash: flatM({ mix: 1, map: tex(8, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, w, 52) }) }), line: flatM({ color: '#eeeeea' }),
    rail: flatM({ map: tex(128, 128, (g, w, h) => { g.fillStyle = '#7d7265'; g.fillRect(0, 0, w, h); const r = rand(3); for (let i = 0; i < 900; i++) { g.fillStyle = r() < .5 ? '#6d6357' : '#8d8274'; g.fillRect(r() * w, r() * h, 3, 3) } g.fillStyle = '#5a5047'; for (let i = 0; i < 4; i++) g.fillRect(24, i * 32 + 8, 80, 13); g.fillStyle = '#c4c6c8'; g.fillRect(40, 0, 5, h); g.fillRect(83, 0, 5, h) }) }),
    concrete: std({ color: '#a7a59f' }), hole: new T3.MeshBasicMaterial({ color: '#060708' }), mound: std({ color: '#5d7a3b', flatShading: true })
  };
  const FARBE = { nadel: '#34492a', laub: '#48602c', misch: '#3e562b', obst: '#7f9a4b', wiese: '#86a04c', acker: '#a99c62', park: '#6d9446', garten: '#718c48', sport: '#7dab50', wohn: '#8b9a62', stadt: '#9c978c', gewerbe: '#9b9a92', platz: '#808286', bahn: '#80776a' };
  const WEICH = ['wiese', 'acker', 'wohn', 'garten', 'park', 'gewerbe'], REIHE = ['wiese', 'acker', 'wohn', 'gewerbe', 'stadt', 'park', 'garten', 'obst', 'sport', 'laub', 'misch', 'nadel', 'bahn', 'platz', 'wasser'];
  const ring = a => { const o = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; o.push([x * U - size / 2, y * U - size / 2]) } return o };
  const rgb15 = v => [(v >> 10 & 31) / 31, (v >> 5 & 31) / 31, (v & 31) / 31];
  const lin = c => { const k = new T3.Color().setRGB(c[0], c[1], c[2], T3.SRGBColorSpace); return [k.r, k.g, k.b] };
  class Mesh { // sammelt Dreiecke
    constructor() { this.p = []; this.n = []; this.u = []; this.c = [] }
    tri(a, b, c, n, col, ua = [0, 0], ub = [0, 0], uc = [0, 0]) { this.p.push(...a, ...b, ...c); if (n) this.n.push(...n, ...n, ...n); this.u.push(...ua, ...ub, ...uc); if (col) this.c.push(...col, ...col, ...col) }
    make(m, order) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(this.u, 2)); if (this.c.length) g.setAttribute('color', new T3.Float32BufferAttribute(this.c, 3)); const o = new T3.Mesh(g, m); o.receiveShadow = true; if (order) o.renderOrder = order; return o }
  }
  const UP = [0, 1, 0];
  const fill = (m, rings, y, col, uv) => { const v = rings.map(r => r.map(p => new T3.Vector2(p[0], p[1]))); let t; if (T3.ShapeUtils.area(v[0]) < 0) v[0].reverse(); for (let i = 1; i < v.length; i++) if (T3.ShapeUtils.area(v[i]) > 0) v[i].reverse(); try { t = T3.ShapeUtils.triangulateShape(v[0], v.slice(1)) } catch { return } const a = v.flat(); for (const [i, j, k] of t) { const A = a[i], B = a[j], C = a[k]; m.tri([A.x, y, A.y], [C.x, y, C.y], [B.x, y, B.y], UP, col, uv ? [A.x, A.y] : undefined, uv ? [C.x, C.y] : undefined, uv ? [B.x, B.y] : undefined) } };
  // Band entlang einer Linie; bei Knicken mit rundem Übergang
  const ribbon = (m, l, w, len, off = 0, round = true) => { let s = 0; for (let i = 0; i + 1 < l.length; i++) { const [x, y] = l[i], [X, Y] = l[i + 1], d = Math.hypot(X - x, Y - y); if (d < .01) continue; const nx = -(Y - y) / d, ny = (X - x) / d, a = off - w / 2, b = off + w / 2, v0 = len ? s / len : 0, v1 = len ? (s + d) / len : 0; const A = [x + nx * a, 0, y + ny * a], B = [x + nx * b, 0, y + ny * b], C = [X + nx * b, 0, Y + ny * b], D = [X + nx * a, 0, Y + ny * a]; m.tri(A, B, C, UP, null, [0, v0], [1, v0], [1, v1]); m.tri(A, C, D, UP, null, [0, v0], [1, v1], [0, v1]); s += d; } if (round) for (const [x, y] of l) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, b = a + Math.PI / 4, r = w / 2; m.tri([x, 0, y], [x + Math.cos(b) * r, 0, y + Math.sin(b) * r], [x + Math.cos(a) * r, 0, y + Math.sin(a) * r], UP) } };
  const inside = (rs, x, y) => { let c = false; for (const r of rs) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c };
  const area = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(a / 2) };

  /* Einzelne Häuser verschwinden lassen, wenn dort ein eingestürztes Gebäude liegt. umriss: alle Häuser in der Reihenfolge der Datei,
     v: Bereiche ihrer Punkte in den gesammelten Netzen (teile). Versteckt wird, indem alle Punkte auf einen fallen; alt merkt sich die echten. */
  let umriss = [], gewaesser = [], teile = {}, wunsch = [], fort = new Set();
  function abbauen() {
    const soll = new Set(); for (const [x, z, X, Z, n] of wunsch) { const nah = (p, a, b) => Math.abs(p[0] - a) < 2 && Math.abs(p[1] - b) < 2, i = umriss.findIndex(u => u.q.length === n && nah(u.q[0], x, z) && nah(u.q[1], X, Z)); if (i >= 0) soll.add(i) }
    let neu = false; fort = soll;
    umriss.forEach((u, i) => { const weg = soll.has(i); if (!u.v || weg === !!u.alt) return; neu = true; if (weg) u.alt = [];
      u.v.forEach(([t, a, b], j) => { const p = teile[t]?.geometry.attributes.position; if (!p || a === b) return; if (weg) { u.alt[j] = p.array.slice(a, b); for (let k = a; k < b; k++) p.array[k] = p.array[a + (k - a) % 3] } else p.array.set(u.alt[j], a); p.needsUpdate = true }); if (!weg) u.alt = null });
    if (neu) redraw()
  }

  function haeuser(root, N, busy) {
    let nr = 0; teile = {};
    const W = {}, R = {}, r = rand(77), cell = p => Math.min(N - 1, Math.max(0, Math.floor((p[0] / size + .5) * N))) + N * Math.min(N - 1, Math.max(0, Math.floor((p[1] / size + .5) * N)));
    const WAND = ['#efe8d8', '#f3f0e8', '#e4d8bf', '#e9dcc6', '#d9d6cd', '#d8c3a5', '#e8d9b8', '#cfae92', '#f0ece2'].map(c => { const k = new T3.Color(c); return [k.r, k.g, k.b] }), HALLE = ['#c9ccce', '#dcdcd8', '#b9bfc3', '#d3cfc6'].map(c => { const k = new T3.Color(c); return [k.r, k.g, k.b] });
    for (const [dm, typ, fc, rect, ...rs] of data.h) {
      const rings = rs.map(ring), k = cell(rings[0][0]), w = W[k] ||= new Mesh(), f = R[k] ||= new Mesh(), gable = !!rect, h0 = dm * U * (gable ? .82 : 1), hs = rings[0].map(p => gelaendeH(p[0], p[1])), tief = Math.min(...hs) - 26, h = h0 + hs.reduce((a, b) => a + b, 0) / hs.length;
      let c = rgb15(fc); const g = (c[0] + c[1] + c[2]) / 3, boost = Math.min(1.9, .46 / Math.max(.12, g)); c = c.map(v => Math.min(.8, (g + (v - g) * 1.5) * (boost * .75 + .25)));
      // Schatten im Luftbild färben Dächer bläulich: solche Dächer werden grau, rötliche ziegelrot
      { const l = (c[0] + c[1] + c[2]) / 3, warm = c[0] - c[2]; if (warm < .05) c = [l * .97, l * .98, l]; else { const t = Math.min(1, warm * 4), z = [.66, .36, .25]; c = c.map((v, i) => v * (1 - t * .7) + z[i] * (.75 + l * .5) * t * .7) } } const roof = lin(c), wall = (typ === 1 ? HALLE : WAND)[r() * (typ === 1 ? HALLE : WAND).length | 0], uo = (r() * 4 | 0) / 4;
      const um = umriss[nr++], w0 = w.p.length, f0 = f.p.length; for (const q of rings) busy(q); busy(rings[0], rings);
      for (let ri = 0; ri < rings.length; ri++) { const q = rings[ri]; let a2 = 0; for (let i = 0, j = q.length - 1; i < q.length; j = i++) a2 += q[j][0] * q[i][1] - q[i][0] * q[j][1]; const cw = (a2 > 0) === (ri === 0); for (let i = 0; i < q.length; i++) { let a = q[i], b = q[(i + 1) % q.length]; if (!cw) [a, b] = [b, a]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 1) continue; const n = [(b[1] - a[1]) / d, 0, -(b[0] - a[0]) / d], u = Math.max(d < 26 ? 0 : 1, Math.round(d / 42)) / 4, v = Math.max(1, Math.round(h0 / 40)) / 4, vt = u ? v * (tief - h + h0) / h0 : 0, A = [a[0], tief, a[1]], B = [b[0], tief, b[1]], C = [b[0], h, b[1]], D = [a[0], h, a[1]], u0 = u ? uo : 0; w.tri(A, C, B, n, wall, [u0, vt], [u0 + u, v], [u0 + u, vt]); w.tri(A, D, C, n, wall, [u0, vt], [u0, v], [u0 + u, v]) } }
      if (gable) { const q = [0, 2, 4, 6].map(i => [rect[i] * U - size / 2, rect[i + 1] * U - size / 2]), ax = [q[1][0] - q[0][0], q[1][1] - q[0][1]], bx = [q[2][0] - q[1][0], q[2][1] - q[1][1]], la = Math.hypot(...ax), lb = Math.hypot(...bx), rh = Math.min(lb * .44, 85), o = 5, ex = [ax[0] / la * o, ax[1] / la * o], ey = [bx[0] / lb * o, bx[1] / lb * o], dy = rh * o / (lb / 2), P = (p, sa, sb, y) => [p[0] + ex[0] * sa + ey[0] * sb, y, p[1] + ex[1] * sa + ey[1] * sb];
        const e0 = P(q[0], -1, -1, h - dy), e1 = P(q[1], 1, -1, h - dy), e2 = P(q[2], 1, 1, h - dy), e3 = P(q[3], -1, 1, h - dy), m1 = [(q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2], m0 = [(q[0][0] + q[3][0]) / 2, (q[0][1] + q[3][1]) / 2], r0 = P(m0, -1, 0, h + rh), r1 = P(m1, 1, 0, h + rh), nl = Math.hypot(rh, lb / 2), n1 = [-bx[0] / lb * rh / nl, lb / 2 / nl, -bx[1] / lb * rh / nl], n2 = [-n1[0], n1[1], -n1[2]];
        f.tri(e0, e1, r1, n1, roof); f.tri(e0, r1, r0, n1, roof); f.tri(e2, e3, r0, n2, roof); f.tri(e2, r0, r1, n2, roof);
        // Schornstein nahe am First, Lage aus der Hausecke abgeleitet
        const zu = Math.abs(Math.sin(q[0][0] * 12.9 + q[0][1] * 78.2)); if (typ !== 1 && la > 70 && lb > 70 && zu > .25) { const t = .22 + zu * .5, cx = m0[0] + (m1[0] - m0[0]) * t + bx[0] / lb * 9, cz = m0[1] + (m1[1] - m0[1]) * t + bx[1] / lb * 9, s = 6.5, y0 = h + rh - 16, y1 = h + rh + 17, ux = [ax[0] / la * s, ax[1] / la * s], uz = [bx[0] / lb * s, bx[1] / lb * s], K = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + ux[0] * a + uz[0] * b, cz + ux[1] * a + uz[1] * b]), zc = zu > .6 ? [.17, .075, .05] : [.3, .27, .24]; for (let i = 0; i < 4; i++) { const A = K[i], B = K[(i + 1) % 4], l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = [(B[1] - A[1]) / l, 0, -(B[0] - A[0]) / l]; f.tri([A[0], y0, A[1]], [B[0], y1, B[1]], [B[0], y0, B[1]], n, zc); f.tri([A[0], y0, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], n, zc) } const D = K.map(p => [p[0], y1, p[1]]); f.tri(D[0], D[2], D[1], UP, [.04, .04, .04]); f.tri(D[0], D[3], D[2], UP, [.04, .04, .04]) }
        const na = [ax[0] / la, 0, ax[1] / la], G = (p, t, m, n) => { f.tri([p[0], h - 1, p[1]], [t[0], h - 1, t[1]], [m[0], h + rh, m[1]], n, wall) }; G(q[1], q[2], m1, na); G(q[3], q[0], m0, na.map(v => -v)) }
      else { fill(f, rings, h, roof) }
      if (typ === 2 && area(rings[0]) > 12000) { // Kirchturm
        const q = rings[0], s = 38, H = h - h0 + Math.max(h0 * 1.9, 300), [x, y] = q.reduce((a, b) => b[0] < a[0] ? b : a); const cx = x + s * .7, cy = y; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, b = a + Math.PI / 2, A = [cx + Math.cos(a) * s, cy + Math.sin(a) * s], B = [cx + Math.cos(b) * s, cy + Math.sin(b) * s], n = [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)]; f.tri([A[0], tief, A[1]], [B[0], H, B[1]], [B[0], tief, B[1]], n, wall); f.tri([A[0], tief, A[1]], [A[0], H, A[1]], [B[0], H, B[1]], n, wall); f.tri([A[0], H, A[1]], [cx, H + 190, cy], [B[0], H, B[1]], [n[0] * .95, .3, n[2] * .95], [.1, .16, .15]) } }
      if (um) { um.v = [['w' + k, w0, w.p.length], ['f' + k, f0, f.p.length]]; um.wand = wall; um.dach = roof; um.alt = null }
    }
    for (const [o, m, t] of [[W, mats().wall, 'w'], [R, mats().roof, 'f']]) for (const k in o) { const q = o[k].make(m); q.castShadow = true; q.userData.teil = t + k; teile[t + k] = q; root.add(q) }
  }

  // Brücken: zusammenhängende Stücke bekommen eine gerade Fahrbahn zwischen den Widerlagern
  function bruecken(root) {
    const D = new Map(); decks.clear(); if (kern) data.r.forEach(([k, wd, l, y], i) => D.set('r' + i, { k, wd, q: ring(l), y: y.map(v => v * U + 3) })); else { const L = data.l.map((d, i) => ({ d, i })).filter(({ d }) => d[2] > 0).map(({ d, i }) => ({ i, k: d[0], w: d[1] * U, q: ring(d[4]) })), key = (o, p) => (o.k === 's' ? 's' : 'r') + Math.round(p[0] / 8) + '_' + Math.round(p[1] / 8), E = {}, da = new Set();
    for (const o of L) for (const e of [0, 1]) (E[key(o, o.q[e ? o.q.length - 1 : 0])] ||= []).push(o);
    for (const s of L) { if (da.has(s)) continue; const K = [{ o: s, r: false }]; da.add(s);
      for (const vorn of [false, true]) for (;;) { const t = vorn ? K[0] : K[K.length - 1], p = vorn !== t.r ? t.o.q[0] : t.o.q[t.o.q.length - 1], n = (E[key(t.o, p)] || []).filter(o => !da.has(o)); if (n.length !== 1 || E[key(t.o, p)].length !== 2) break; const o = n[0], k = key(o, p), vorne = key(o, o.q[0]) === k; da.add(o); vorn ? K.unshift({ o, r: vorne }) : K.push({ o, r: !vorne }) }
      let len = 0; const S = K.map(({ o, r }) => { const q = r ? [...o.q].reverse() : o.q, l = [len]; for (let i = 1; i < q.length; i++) l.push(len += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); return { o, q, l } }), a = S[0].q[0], z = S[S.length - 1].q.at(-1), ha = gelaendeH(...a), hz = gelaendeH(...z); let luft = 0;
      for (const t of S) t.q.forEach((p, i) => { const q = t.q[i + 1] || p; for (const f of [0, .5]) { const x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f, s = t.l[i] + ((t.l[i + 1] ?? t.l[i]) - t.l[i]) * f; luft = Math.max(luft, ha + (hz - ha) * s / (len || 1) - gelaendeH(x, y)) } });
      if (luft < 32 || len < 60) continue; for (const t of S) D.set(t.o.i, { k: t.o.k, wd: t.o.w / U, q: t.q, y: t.l.map(s => ha + (hz - ha) * s / len + 3) }) } }
    const deck = kern ? (x, z, h) => decks.set(kern.zelle(x + group.position.x, z + group.position.z), h) : (x, z, h) => decks.set(zelle(x, z), h);
    const top = {}, G = k => top[k] ||= new Mesh(), band = (m, q, y, w, off, dy, vl) => { let s = 0; for (let i = 0; i + 1 < q.length; i++) { const [x, z] = q[i], [X, Z] = q[i + 1], d = Math.hypot(X - x, Z - z); if (d < .01) continue; const nx = -(Z - z) / d, nz = (X - x) / d, a = off - w / 2, b = off + w / 2, A = [x + nx * a, y[i] + dy, z + nz * a], B = [x + nx * b, y[i] + dy, z + nz * b], C = [X + nx * b, y[i + 1] + dy, Z + nz * b], E = [X + nx * a, y[i + 1] + dy, Z + nz * a], v = vl ? s / vl : 0, V = vl ? (s + d) / vl : 0; m.tri(A, B, C, UP, null, [0, v], [1, v], [1, V]); m.tri(A, C, E, UP, null, [0, v], [1, V], [0, V]); s += d } };
    for (const { k, wd, q, y } of D.values()) { const w = k === 's' ? 56 : wd * U, W = w + 26, sl = G('beton');
      band(sl, q, y, W, 0, 0); band(G(k === 's' ? 'gleis' : k === 'w' || k === 'f' ? 'weg' : 'fahr'), q, y, w, 0, 1.2, k === 's' ? 31 : 0); if (k !== 's' && k !== 'w' && k !== 'f') band(G('strich'), q, y, 2, 0, 2.2, 104);
      for (let j = 0; j + 1 < q.length; j++) { const [x, z] = q[j], [X, Z] = q[j + 1], d = Math.hypot(X - x, Z - z); if (d < .01) continue; const nx = -(Z - z) / d, nz = (X - x) / d;
        for (const e of [-1, 1]) { const ox = nx * e * W / 2, oz = nz * e * W / 2, n = [nx * e, 0, nz * e], A = [x + ox, y[j] - 18, z + oz], B = [X + ox, y[j + 1] - 18, Z + oz], C = [X + ox, y[j + 1] + 13, Z + oz], F = [x + ox, y[j] + 13, z + oz]; sl.tri(A, B, C, n); sl.tri(A, C, F, n) }
        { const A = [x + nx * W / 2, y[j] - 18, z + nz * W / 2], B = [x - nx * W / 2, y[j] - 18, z - nz * W / 2], C = [X - nx * W / 2, y[j + 1] - 18, Z - nz * W / 2], F = [X + nx * W / 2, y[j + 1] - 18, Z + nz * W / 2]; sl.tri(A, B, C, [0, -1, 0]); sl.tri(A, C, F, [0, -1, 0]) }
        for (let s = 0; s <= d; s += 12) for (let o = -w / 2; o <= w / 2; o += 12) deck(x + (X - x) * s / d + nx * o, z + (Z - z) * s / d + nz * o, y[j] + (y[j + 1] - y[j]) * s / d + 1.2);
        for (let s = Math.min(d / 2, 260); s < d; s += 520) { const px = x + (X - x) * s / d, pz = z + (Z - z) * s / d, py = y[j] + (y[j + 1] - y[j]) * s / d - 18, u = gelaendeH(px, pz) - 20; if (py - u < 110) continue; const f = [(X - x) / d * 11, (Z - z) / d * 11], b = [nx * W * .3, nz * W * .3], c = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([g, h]) => [px + f[0] * g + b[0] * h, pz + f[1] * g + b[1] * h]); c.forEach((A, i) => { const B = c[(i + 1) % 4], n = [f[0], b[0], -f[0], -b[0]][i], nq = [f[1], b[1], -f[1], -b[1]][i]; const l = Math.hypot(n, nq) || 1, sg = i % 2 ? -1 : 1, no = [sg * n / l, 0, sg * nq / l]; sl.tri([A[0], u, A[1]], [B[0], u, B[1]], [B[0], py, B[1]], no); sl.tri([A[0], u, A[1]], [B[0], py, B[1]], [A[0], py, A[1]], no) }) } } }
    const zwei = { side: T3.DoubleSide }, ma = { beton: mats().dBeton ||= std({ color: '#b4b2ab', ...zwei }), fahr: mats().dFahr ||= std({ color: '#5a5d61', ...zwei }), weg: mats().dWeg ||= std({ color: '#a39676', ...zwei }), gleis: mats().dGleis ||= std({ map: mats().rail.map, ...zwei }), strich: mats().dStrich ||= std({ map: mats().dash.map, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...zwei }) };
    for (const k in top) { const o = top[k].make(ma[k]); o.castShadow = k === 'beton'; root.add(o) } return D
  }

  // Namen für 3D-Ansicht und Luftbild. Straßennamen bekommen alle 30 m einen möglichen Platz samt Richtung,
  // die Ansicht sucht daraus aus, was gerade ins Bild passt. r: Rang (0 Autobahn bis 5 Fußweg), l: Länge des Straßenzugs
  function namenSammeln(d) {
    schienen = d.l.filter(l => l[0] === 's' && l[2] >= 0).map(l => ring(l[4]));
    wege = d.l.filter(l => !['s', 'w', 'f'].includes(l[0]) && l[2] >= 0).map(l => ring(l[4]));
    if (!umriss.length) umriss = d.h.map(([dm, , , rect, r0]) => { const q = ring(r0), X = q.map(p => p[0]), Y = q.map(p => p[1]); return { q, h: dm * U * (rect ? .82 : 1), g: !!rect, b: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] } });
    // Gewässer mit Umriss und ob sie langgestreckt sind wie ein Fluss
    gewaesser = (d.b?.wasser || []).map(p => { const r = p.slice(1).map(ring), q = r[0], X = q.map(p => p[0]), Y = q.map(p => p[1]); let f = 0, u = 0; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { f += q[j][0] * q[i][1] - q[i][0] * q[j][1]; u += Math.hypot(q[i][0] - q[j][0], q[i][1] - q[j][1]) } return { r, fluss: Math.abs(f) / 2 / (u * u || 1) < .02, b: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] } });
    if (anker.length || names.length) return; const RANG = { a: 0, b: 1, l: 2, g: 3, w: 4, f: 5 };
    for (const [x, y, t, k] of d.n) names.push({ t, x: x * U - size / 2, z: y * U - size / 2, k });
    for (const [, x, y] of d.t) names.push({ t: 'Tunnelportal', x: x * U - size / 2, z: y * U - size / 2, k: 'o' });
    for (const [k, , , n, l] of d.l) { if (!n || !(k in RANG)) continue;
      const q = ring(l), S = [0]; for (let i = 1; i < q.length; i++) S.push(S[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const L = S.at(-1); if (L < 200) continue;
      const bei = s => { s = Math.min(L, Math.max(0, s)); let i = 1; while (i < S.length - 1 && S[i] < s) i++; const f = (s - S[i - 1]) / (S[i] - S[i - 1] || 1); return [q[i - 1][0] + (q[i][0] - q[i - 1][0]) * f, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * f] };
      const nr = /^\d+$/.test(n) && (k === 'a' || k === 'b'), t = nr ? k.toUpperCase() + ' ' + n : n, z = Math.max(1, Math.floor(L / 400));
      for (let i = 0; i < z; i++) { const s = (i + .5) * L / z, [x, y] = bei(s), a = bei(s - 200), b = bei(s + 200), w = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (Math.abs(x) < size / 2 && Math.abs(y) < size / 2) anker.push({ t, x, z: y, dx: (b[0] - a[0]) / w, dz: (b[1] - a[1]) / w, r: RANG[k], l: L, nr }) } }
  }

  function strassen(root, mark, D) {
    const m = {}, get = k => m[k] ||= new Mesh();
    for (const [i0, [k, wd, e, , l]] of data.l.entries()) {
      const q = ring(l), w = wd * U, br = e > 0;
      for (let i = 0; i + 1 < q.length; i++) mark(q[i], q[i + 1], w / 2 + 30);
      if (D.has(i0)) continue; // als Brücke gebaut
      if (k === 's') { ribbon(get('rail' + (br ? 1 : 0)), q, 52, 31, 0, false); continue }
      if (k === 'w' || k === 'f') { ribbon(get(k === 'w' ? 'way' : 'foot'), q, w); continue }
      if (br || k === 'g') ribbon(get(br ? 'brim' : 'edge'), q, w + (br ? 26 : 34), 0, 0, !br);
      ribbon(get(br ? 'broad' : k === 'a' ? 'auto' : k === 'g' ? 'street' : 'main'), q, w);
      const T = get(br ? 'bdash' : 'dash'), E = get(br ? 'bline' : 'line');
      if (k === 'a') { ribbon(T, q, 2, 156, w > 160 ? -w / 6 : 0, false); if (w > 160) ribbon(T, q, 2, 156, w / 6, false); for (const s of [-1, 1]) ribbon(E, q, 3, 0, s * (w / 2 - 10), false) }
      else if (k !== 'g') { ribbon(T, q, 1.8, 104, 0, false); if (wd > 65) for (const s of [-1, 1]) ribbon(E, q, 1.6, 0, s * (w / 2 - 4), false) }
    }
    const O = { foot: ['foot', -30], way: ['way', -29], edge: ['edge', -28], street: ['road', -27], main: ['road', -26], rail0: ['rail', -25], auto: ['road', -24], dash: ['dash', -23], line: ['line', -23], brim: ['concrete2', -22], rail1: ['rail', -21], broad: ['road', -21], bdash: ['dash', -20], bline: ['line', -20] };
    mats().concrete2 ||= flatM({ color: '#c2c0b8' });
    for (const k in m) if (m[k].p.length) root.add(m[k].make(mats()[O[k][0]], O[k][1]));
  }

  function baeume(root, N, used) {
    const kinds = { b: [], n: [] }, r = rand(5), G = raster(), free = (x, y) => { const i = Math.floor((x / size + .5) * G), j = Math.floor((y / size + .5) * G); return i >= 0 && j >= 0 && i < G && j < G && !used[j * G + i] };
    const wald = ['laub', 'misch', 'nadel'].flatMap(k => (data.b[k] || []).map(p => [k, p.slice(1).map(ring)])), A = wald.reduce((s, w) => s + area(w[1][0]), 0), max = (small ? 22000 : 46000) * (size / 52000) ** 2, sp = Math.max(145, Math.sqrt(A / max));
    const scatter = (k, rs, s, scale) => { const b = rs[0].reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[0]), Math.max(a[3], p[1])], [1e9, 1e9, -1e9, -1e9]); for (let y = b[1]; y < b[3]; y += s) { const X = []; const yy = y + (r() - .5) * s * .5; for (const q of rs) for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > yy !== q[j][1] > yy) X.push((q[j][0] - q[i][0]) * (yy - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]); X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) for (let x = X[i] + r() * s; x < X[i + 1]; x += s * (.7 + r() * .6)) { const z = yy + (r() - .5) * s * .4; if (free(x, z)) kinds[k === 'nadel' || k === 'misch' && r() < .5 ? 'n' : 'b'].push([x, z, scale * (.75 + r() * .5), r()]) } } };
    for (const [k, rs] of wald) scatter(k, rs, sp, sp / 145);
    const gr = { wohn: 330, park: 210, garten: 200, obst: 150, stadt: 700 }; for (const k in gr) for (const p of data.b[k] || []) scatter('laub', p.slice(1).map(ring), gr[k] * (small ? 1.4 : 1), k === 'garten' || k === 'obst' ? .5 : .72);
    for (const [x, y, h] of data.p) kinds.b.push([x * U - size / 2, y * U - size / 2, h ? .22 : .8, r()]);
    const eben = (g, v) => { g.setAttribute('color', new T3.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(v), 3)); return g };
    const crown = krone(T3, 68, small ? 0 : 1, small ? .1 : .16, 3); crown.scale(1, 1.15, 1); crown.translate(0, 118, 0); const trunk = eben(new T3.CylinderGeometry(8, 11, 70, 4, 1, true).toNonIndexed(), .75); trunk.translate(0, 34, 0);
    const c1 = kegel(T3, 58, 150, small ? 6 : 10), c2 = kegel(T3, 42, 130, small ? 6 : 10); c1.translate(0, 95, 0); c2.translate(0, 175, 0);
    const merge = l => { const g = new T3.BufferGeometry(); for (const a of ['position', 'normal', 'color']) { const arr = l.flatMap(x => [...x.attributes[a].array]); g.setAttribute(a, new T3.Float32BufferAttribute(arr, 3)) } return g };
    const geo = { b: merge([crown, trunk]), n: merge([c1, c2]) }, M4 = new T3.Matrix4(), Q = new T3.Quaternion(), C = new T3.Color();
    for (const k of ['b', 'n']) { const cells = {}; for (const t of kinds[k]) (cells[Math.min(N - 1, Math.floor((t[0] / size + .5) * N)) + N * Math.min(N - 1, Math.floor((t[1] / size + .5) * N))] ||= []).push(t);
      for (const c in cells) { const l = cells[c]; for (let i = l.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]] } const m = new T3.InstancedMesh(geo[k], mats().leaf, l.length); l.forEach((t, i) => { M4.compose(new T3.Vector3(t[0], gelaendeH(t[0], t[1]) - 4, t[1]), Q.setFromAxisAngle(new T3.Vector3(0, 1, 0), t[3] * 6), new T3.Vector3(t[2], t[2] * (.85 + t[3] * .3), t[2])); m.setMatrixAt(i, M4); k === 'n' ? C.setHSL(.33 + t[3] * .05, .4, .1 + t[3] * .05) : C.setHSL(.22 + t[3] * .06, .55, .12 + t[3] * .06); m.setColorAt(i, C) }); m.castShadow = true; m.receiveShadow = false; m.computeBoundingSphere(); m.userData = { n: l.length }; treeChunks.push(m); root.add(m) } }
  }

  function portale(root) {
    for (const [k, x, y, deg] of data.t) { const g = new T3.Group(), a = k === 's' ? 7 : 7.5, h = k === 's' ? 9 : 8, m = 13, add = (geo, ma, px, py, pz) => { const o = new T3.Mesh(geo, ma); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; g.add(o); return o };
      const sh = new T3.Shape(); sh.moveTo(-a * m * 1.5, 0); sh.lineTo(-a * m * 1.5, (h + 3) * m); sh.lineTo(a * m * 1.5, (h + 3) * m); sh.lineTo(a * m * 1.5, 0); const ho = new T3.Path(); ho.moveTo(-a * m * .8, 1); ho.lineTo(-a * m * .8, h * m * .5); ho.absarc(0, h * m * .5, a * m * .8, Math.PI, 0, true); ho.lineTo(a * m * .8, 1); sh.holes.push(ho); const e = new T3.ExtrudeGeometry(sh, { depth: 26, bevelEnabled: false, curveSegments: 10 }); e.rotateY(Math.PI / 2); add(e, mats().concrete, 0, 0, 0); const hole = new T3.PlaneGeometry(a * m * 2.6, (h + 2.4) * m); hole.rotateY(-Math.PI / 2); add(hole, mats().hole, 24, (h + 2.4) * m / 2, 0).castShadow = false;
      const mo = new T3.IcosahedronGeometry(1, 2); mo.scale(330, (h + 5) * m, 250); add(mo, mats().mound, 350, -10, 0); { const X = x * U - size / 2, Z = y * U - size / 2, w = deg * Math.PI / 180; g.position.set(X, Math.min(gelaendeH(X, Z), gelaendeH(X - Math.cos(w) * 130, Z - Math.sin(w) * 130)), Z) }; g.rotation.y = -deg * Math.PI / 180; root.add(g) }
  }

  function landschaft(water, base) {
    const root = new T3.Group(), fl = root.userData.boden = new T3.Group(), G = raster(), used = new Uint8Array(G * G), at = v => Math.floor((v / size + .5) * G);
    const block = (x0, y0, x1, y1) => { for (let j = Math.max(0, at(y0)); j <= Math.min(G - 1, at(y1)); j++) for (let i = Math.max(0, at(x0)); i <= Math.min(G - 1, at(x1)); i++) used[j * G + i] = 1 };
    if (!kern) { const ground = new T3.Mesh(new T3.PlaneGeometry(size, size), flatM({ color: base ? '#d2d2d2' : '#9aa65e', map: base || null })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.renderOrder = -60; fl.add(ground) }
    REIHE.forEach((k, i) => { if (kern && WEICH.includes(k)) return; const m = new Mesh(); for (const [, ...rs] of data.b[k] || []) fill(m, rs.map(ring), 0, null, k === 'wasser'); if (!m.p.length) return; let ma = mats()['f' + k]; if (!ma) { ma = k === 'wasser' ? water.clone() : flatM({ color: FARBE[k], mix: WEICH.includes(k), opacity: { wiese: .3, acker: .1, wohn: .6, garten: .7, park: .75, gewerbe: .75 }[k] || 1 }); if (k === 'wasser') { ma.depthTest = ma.depthWrite = false; ma.normalMap = null; ma.metalness = 0; ma.color.set('#2f6c86') } mats()['f' + k] = ma } fl.add(m.make(ma, -50 + i)) });
    const cells = kern ? 2 : 8;
    strassen(fl, (a, b, w) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 26) || 1; for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; block(x - w, y - w, x + w, y + w) } }, bruecken(root));
    haus = used; haeuser(root, cells, (q, genau) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of q) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]) } if (genau) { for (let j = Math.max(0, at(b)); j <= Math.min(G - 1, at(d)); j++) for (let i = Math.max(0, at(a)); i <= Math.min(G - 1, at(c)); i++) if (inside(genau, ((i + .5) / G - .5) * size, ((j + .5) / G - .5) * size)) used[j * G + i] = 2 } else for (let j = Math.max(0, at(b - 26)); j <= Math.min(G - 1, at(d + 26)); j++) for (let i = Math.max(0, at(a - 26)); i <= Math.min(G - 1, at(c + 26)); i++) used[j * G + i] ||= 1 });
    // Keine Bäume auf Gleisfeldern, Plätzen, Wasser und vor Tunnelportalen
    const sperr = rs => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of rs[0]) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]) } for (let j = Math.max(0, at(b)); j <= Math.min(G - 1, at(d)); j++) { const y = ((j + .5) / G - .5) * size, X = []; for (const q of rs) for (let i = 0, k = q.length - 1; i < q.length; k = i++) if (q[i][1] > y !== q[k][1] > y) X.push((q[k][0] - q[i][0]) * (y - q[i][1]) / (q[k][1] - q[i][1]) + q[i][0]); X.sort((m, n) => m - n); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.max(0, at(X[i])); x <= Math.min(G - 1, at(X[i + 1])); x++) used[j * G + x] ||= 1 } };
    for (const k of ['bahn', 'platz', 'wasser']) for (const p of data.b[k] || []) sperr(p.slice(1).map(ring));
    for (const [, x, y, deg] of data.t) { const w = deg * Math.PI / 180; for (let d = -1100; d < 700; d += 60) { const X = x * U - size / 2 + Math.cos(w) * d, Y = y * U - size / 2 + Math.sin(w) * d; block(X - 230, Y - 230, X + 230, Y + 230) } }
    baeume(root, cells, used); portale(root);
    return root
  }

  // Straßenkarte aus der Nähe: aus denselben Daten gezeichnet, damit sie beim Heranzoomen scharf bleibt (nur große Karte)
  function plan(d) {
    const g = new T3.Group(), S = { wiese: '#eef3dc', acker: '#fbf7e4', wohn: '#ece8f3', gewerbe: '#dcdae3', stadt: '#e6deeb', park: '#d3eabc', garten: '#dcedc8', obst: '#dcedc8', sport: '#cfe8c4', laub: '#c0db9a', misch: '#b9d695', nadel: '#b2d08f', bahn: '#dedce0', platz: '#f7f5f2', wasser: '#a9d3ee' };
    const leg = (m, c, o) => { if (m.p.length) g.add(m.make(mats()['p' + c] ||= flatM({ color: c }), o)) }, M = {}, G = k => M[k] ||= new Mesh();
    const grund = new Mesh(), h = size / 2; grund.tri([-h, 0, -h], [-h, 0, h], [h, 0, h], UP); grund.tri([-h, 0, -h], [h, 0, h], [h, 0, -h], UP); leg(grund, '#f4f2ea', -56);
    REIHE.forEach((k, i) => { const m = new Mesh(); for (const [, ...rs] of d.b[k] || []) fill(m, rs.map(ring), 0); leg(m, S[k], -55 + i * .1) });
    const STR = { a: ['#6f9fd8', '#3f6fae'], b: ['#f7c948', '#c79a1e'], l: ['#fbe58a', '#c9b150'], g: ['#ffffff', '#bdbac4'] };
    for (const [k, wd, , , l] of [...d.l, ...(d.r || []).map(([k, wd, l]) => [k, wd, 1, '', l])]) { const q = ring(l), w = wd * U;
      if (k === 's') { ribbon(G('schiene'), q, 16, 0, 0, false); continue } if (k === 'w' || k === 'f') { ribbon(G('weg'), q, k === 'w' ? 26 : 14); continue }
      const b = Math.max(w * 1.15, 74); ribbon(G('r' + k), q, b + 14); ribbon(G('f' + k), q, b) }
    leg(G('weg'), '#c9b89a', -53); leg(G('schiene'), '#77757c', -52.9); ['g', 'l', 'b', 'a'].forEach((k, i) => leg(G('r' + k), STR[k][1], -52.8 + i * .01)); ['g', 'l', 'b', 'a'].forEach((k, i) => leg(G('f' + k), STR[k][0], -52 + i * .1));
    const H = new Mesh(), HR = new Mesh(), HO = new Mesh(); for (const [, t, , , ...rs] of d.h) { const q = rs.map(ring); fill(t === 2 ? HO : H, q, 0); for (const r of q) ribbon(HR, [...r, r[0]], 5, 0, 0, false) } leg(HR, '#8d8a92', -50.2); leg(H, '#b9b5bd', -50.1); leg(HO, '#d79a80', -50);
    return g
  }

  // Luftbild und Straßenkarte: Übersicht sofort, scharfe Kacheln nur in der Nähe
  async function quelle(url) {
    try { const r = await fetch(url); if (r.ok) return await r.blob() } catch { }
    const i = new Image(); i.src = await LOKAL.bild(url); await i.decode(); return i // abgelegte Bilder dürfen immer als <img> geladen werden
  }
  async function bild(url, max) { const b = await createImageBitmap(await quelle(url), { imageOrientation: 'flipY', ...(max ? { resizeWidth: max, resizeHeight: max, resizeQuality: 'high' } : {}) }), t = new T3.Texture(b); t.flipY = false; t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t }
  const plane = (n, i, j, order) => { const s = size / n, o = new T3.Mesh(new T3.PlaneGeometry(s, s), flatM({ color: '#b9b9b9' })); o.rotation.x = -Math.PI / 2; o.position.set((i + .5) * s - size / 2, 0, (j + .5) * s - size / 2); o.receiveShadow = true; o.renderOrder = order; o.visible = false; return o };
  function drape(kind, n, lt) { const g = new T3.Group(), my = token, over = plane(1, 0, 0, -40), tiles = []; g.add(over); if (kind === 'k' || lt) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = plane(n, i, j, -39); o.userData = { url: lt ? '/_blob/' + lt[j * n + i] : `orte/${id}-${kind}${j * n + i}.webp`, st: 0 }; tiles.push(o); g.add(o) } bild(`orte/${id}-${kind}.webp`).then(t => { if (my !== token) return t.dispose(); over.material.map = t; over.material.needsUpdate = true; over.visible = true; bodenNeu = true; redraw() }, () => toast('Das Kartenbild konnte nicht geladen werden.'));
    boden.add(g); return { g, n, tiles, my } }
  function stream(d, x, z, dist) { const s = size / d.n, near = dist < size * .55, max = small ? 2 : 4; const l = d.tiles.map(o => ({ o, d: Math.hypot(Math.max(0, Math.abs(o.position.x - x) - s / 2), Math.max(0, Math.abs(o.position.z - z) - s / 2)) })).sort((a, b) => a.d - b.d); l.forEach(({ o, d: q }, i) => { const u = o.userData; if (near && i < max && q < dist * .8) { if (!u.st) { u.st = 1; bild(u.url, small ? 2048 : 0).then(t => { if (d.my !== token || u.st !== 1) return t.dispose(); o.material.map = t; o.material.needsUpdate = true; o.visible = true; u.st = 2; bodenNeu = true; redraw() }, () => { u.st = 3 }) } } else if (u.st === 2 && (i >= max + 1 || !near)) { o.visible = false; bodenNeu = true; o.material.map.image.close?.(); o.material.map.dispose(); o.material.map = null; o.material.needsUpdate = true; u.st = 0 } else if (u.st === 1 && i >= max + 2) u.st = 0 }) }
  const eigen = new T3.Group(); boden.add(eigen); // selbst gezeichnete Straßen, Plätze und Gewässer
  function clear() { token++; schienen = []; for (const w of [group, boden]) w.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.renderOrder <= -39 && o.renderOrder >= -40 || o.renderOrder === -60) { o.material.map?.dispose(); o.material.dispose() } if (o.isInstancedMesh) o.dispose() } }); group.clear(); boden.clear(); boden.add(licht, eigen); decks.clear(); hf = null; terrain = null; hoeheLaedt = ''; view3d = null; drapes = {}; names = []; anker = []; treeChunks = []; umriss = []; gewaesser = []; teile = {}; fort = new Set(); data = null; id = ''; building = ''; haus = null }

  return {
    group, oben, eigen, hoehe, malen, neu(nurOben) { obenNeu = true; if (!nurOben) bodenNeu = true }, get hat() { return !!terrain }, get id() { return id }, get names() { return mode === 'karte' ? [] : names }, get anker() { return mode === 'karte' ? [] : anker },
    async open(ort, m, water) {
      if (ort.id !== id) { clear(); id = ort.id; size = ort.s * 13 } const my = token; mode = m === 'luft' && !ort.luft ? '3d' : m || '3d'; bodenNeu = true;
      if (hoeheLaedt !== id) { hoeheLaedt = id; await hoehenLaden(my) } if (my !== token || !hf) return;
      if (mode === '3d' && !view3d && building !== id) { building = id; toast('Die 3D-Landschaft wird gebaut …'); try { const [d, b] = await Promise.all([fetch(`orte/${id}.json`).then(r => { if (!r.ok) throw 0; return r.json() }), ort.luft ? bild(`orte/${id}-g.webp`).catch(() => null) : null]); if (my !== token) return; data = d; namenSammeln(d); await new Promise(r => setTimeout(r, 30)); if (my !== token) return; view3d = landschaft(water, b); data = null; abbauen(); group.add(view3d); boden.add(view3d.userData.boden); toast('') } catch (e) { console.error(e); if (my === token) toast('Die 3D-Landschaft konnte nicht geladen werden. Bitte prüfe die Verbindung.') } if (my === token) building = '' }
      if (mode !== '3d' && !names.length && !anker.length) fetch(`orte/${id}.json`).then(r => r.json()).then(d => { if (my === token) { namenSammeln(d); abbauen() } }).catch(() => { });
      if (mode === 'luft' && !drapes.l) drapes.l = drape('l', 3, ort.lt); if (mode === 'karte' && !drapes.k) drapes.k = drape('k', 2);
      if (my !== token) return; if (view3d) view3d.visible = view3d.userData.boden.visible = mode === '3d'; if (drapes.l) drapes.l.g.visible = mode === 'luft'; if (drapes.k) drapes.k.g.visible = mode === 'karte'; bodenNeu = true; redraw()
    },
    clear,
    // Nächster Punkt auf einem Gleis mit Richtung
    gleis(x, z, max) { let b = null, m = max; for (const q of schienen) for (let i = 0; i + 1 < q.length; i++) { const [a, c] = q[i], [d, e] = q[i + 1], u = d - a, v = e - c, l = u * u + v * v; if (!l) continue; const t = Math.max(0, Math.min(1, ((x - a) * u + (z - c) * v) / l)), X = a + u * t, Z = c + v * t, w = Math.hypot(X - x, Z - z); if (w < m) { m = w; const n = Math.sqrt(l); b = [X, Z, u / n, v / n] } } return b },
    // Nächster Punkt auf einer Straße mit Richtung; bereit: die Gebäude sind aufgebaut
    strasse(x, z, max) { let b = null, m = max; for (const q of wege) for (let i = 0; i + 1 < q.length; i++) { const [a, c] = q[i], [d, e] = q[i + 1], u = d - a, v = e - c, l = u * u + v * v; if (!l) continue; const t = Math.max(0, Math.min(1, ((x - a) * u + (z - c) * v) / l)), X = a + u * t, Z = c + v * t, w = Math.hypot(X - x, Z - z); if (w < m) { m = w; const n = Math.sqrt(l); b = [X, Z, u / n, v / n] } } return b },
    bereit() { return !!haus },
    // Für die Ich-Perspektive: Gelände ohne Brücken, Umrisse der Häuser ringsum, nächstes Ufer, befestigter Boden
    uni, grund: gelaendeH,
    haeuserUm(x, z, r) { if (mode !== '3d') return []; const l = []; umriss.forEach((u, i) => { const b = u.b; if (!fort.has(i) && x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r) l.push(u.q) }); return l },
    wasserNah(x, z, max) { let m = max, best = null; for (const g of gewaesser) { const b = g.b; if (x < b[0] - m || x > b[2] + m || z < b[1] - m || z > b[3] + m) continue; if (inside(g.r, x, z)) return { x, z, innen: true, fluss: g.fluss, d: 0 }; for (const q of g.r) for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [a, c] = q[j], u = q[i][0] - a, v = q[i][1] - c, t = Math.max(0, Math.min(1, ((x - a) * u + (z - c) * v) / (u * u + v * v || 1))), w = Math.hypot(a + u * t - x, c + v * t - z); if (w < m) { m = w; best = { x: a + u * t, z: c + v * t, innen: false, fluss: g.fluss, d: w } } } } return best },
    fest(x, z) { if (!haus) return false; const G = raster(), i = Math.floor((x / size + .5) * G), j = Math.floor((z / size + .5) * G); return haus[j * G + i] > 0 },
    // Häuser, an deren Stelle Trümmer liegen: [x, z, x2, z2, Zahl der Ecken] der ersten beiden Ecken
    ohne(l) { wunsch = l; abbauen() },
    // Haus unter dem Sehstrahl (nur 3D), sonst Haus an dieser Stelle oder höchstens max daneben
    hausStrahl(ray) { if (mode !== '3d' || !view3d) return null; const h = new T3.Raycaster(ray.origin, ray.direction).intersectObjects(Object.values(teile), false)[0]; if (!h) return null; const o = h.faceIndex * 9; const u = umriss.find(u => u.v?.some(([t, a, b]) => t === h.object.userData.teil && o >= a && o < b)); if (u) u.weit = h.distance; return u || null },
    hausAn(x, z, max, frei) { let best = null, m = max; for (let i = 0; i < umriss.length; i++) { const u = umriss[i], b = u.b; if (x < b[0] - max || z < b[1] - max || x > b[2] + max || z > b[3] + max || frei && fort.has(i)) continue; if (inside([u.q], x, z)) return u; for (let j = 0, k = u.q.length - 1; j < u.q.length; k = j++) { const [a, c] = u.q[k], [d, e] = u.q[j], p = d - a, q = e - c, t = Math.max(0, Math.min(1, ((x - a) * p + (z - c) * q) / (p * p + q * q || 1))), w = Math.hypot(a + p * t - x, c + q * t - z); if (w < m) { m = w; best = u } } } return best },
    // Nächste Stelle neben den Häusern, damit kein Fahrzeug unter einem Dach verschwindet
    belegt(x, z) { if (!haus) return false; const G = raster(), i = Math.floor((x / size + .5) * G), j = Math.floor((z / size + .5) * G); return haus[j * G + i] === 2 },
    frei(x, z) { if (!haus || mode !== '3d') return [x, z]; const G = raster(), i = Math.floor((x / size + .5) * G), j = Math.floor((z / size + .5) * G), ok = (a, b) => { for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) if (haus[(b + q) * G + a + p] === 2) return false; return true }; if (ok(i, j)) return [x, z]; for (let r = 1; r < 60; r++) { let best = null; for (let k = 0; k < r * 8; k++) { const w = k / (r * 8) * 2 * Math.PI, a = Math.round(i + Math.cos(w) * r), b = Math.round(j + Math.sin(w) * r); if (a > 0 && b > 0 && a < G - 1 && b < G - 1 && ok(a, b)) { best = [((a + .5) / G - .5) * size, ((b + .5) / G - .5) * size]; break } } if (best) return best } return [x, z] },
    update(x, z, dist, camX, camZ) { const d = mode === 'luft' ? drapes.l : mode === 'karte' ? drapes.k : null; if (d) stream(d, x, z, dist); else for (const m of treeChunks) { const c = m.boundingSphere.center, q = Math.max(dist * .8, Math.hypot(c.x - camX, c.z - camZ) - 3000); m.count = Math.ceil(m.userData.n * Math.min(1, Math.max(small ? .2 : .3, 17000 / q))) } },
    glow(v) { mats().wall.emissiveIntensity = v }, korn(v) { uni.uK.value = v },
    // Bausteine für die große Karte (region.js)
    boden, zelle, bild, flatM, terrainM, mats, Mesh, gross(id2, s, b) { clear(); id = id2; size = s; fern = b; terrain = group; bodenNeu = obenNeu = true }, fernbild(b) { fern = b }, geleert() { fern = null },
    feld: { plan, decks, laden(d, s) { size = s; data = d; namenSammeln(d) }, bauen(water) { mode = '3d'; view3d = landschaft(water, null); data = null; abbauen(); group.add(view3d); return view3d.userData.boden }, zeigen(v, m) { mode = m; if (view3d) view3d.visible = v } }
  }
};
