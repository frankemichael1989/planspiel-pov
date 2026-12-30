/* Ich-Perspektive: der Teilnehmer läuft selbst durch das Szenario.
   Maus: umsehen, W A S D: laufen, Umschalt: rennen, C: knien, E: ansprechen, Tab: Menü, V: Karte.
   C: Zugriff auf die Bühne aus scene.js. Weltkoordinaten x (Ost), z (Süd) um die Kartenmitte, 13 Einheiten = 1 m. */
const Ich = C => {
  const { T3 } = C, FOV = 66, RAD = 6.5, tipp = matchMedia('(pointer:coarse)').matches, S = { an: false, x: 0, z: 0, y: 0, yaw: 0, pitch: 0 };
  let gebaut = true, menu = false, taste = {}, vx = 0, vz = 0, hock = false, lampe = false, auge = 22, fuss = 0, weg = 0, nass = false, belag = 'wiese', knick = 0, beben = 0, wand = [], tW = 0, tZ = 0, tN = 0, tS = 0, tG = 0, fixpunkt = null, frei = null, ziel = null, zieh = null, dreh = null, joy = [0, 0], hud = null, hilfe = 0, absicht = false, gesperrt = false, letzteDist = 0;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), weich = (dt, k) => 1 - Math.exp(-dt * k), $1 = q => document.querySelector(q);
  const tipptGerade = e => /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName) || !!document.querySelector('dialog[open]');

  /* ---------- Boden und Hindernisse ---------- */
  // Auf Brücken gilt die Fahrbahn, darunter das Gelände. y: Höhe, auf der man gerade steht
  const boden = (x, z, y = 1e9) => { const t = C.truemmer(x + W / 2, z + H / 2); if (!C.geo) return t; const g = C.land.grund(x, z), d = C.hoch(x, z); return (d > g + 8 && y < d - 30 ? g : d) + t };
  const rechteck = (x, z, a, l, b) => { const c = Math.cos(a), s = Math.sin(a); return [[l, b], [l, -b], [-l, -b], [-l, b]].map(([u, v]) => [x + c * u + s * v, z - s * u + c * v]) };
  const haeuser = (x, z, r) => [...(C.geo ? C.land.haeuserUm(x, z, r) : []), ...C.els.filter(e => e.k === 'house' && !C.kaputt(e)).map(e => { const X = e.x - W / 2, Z = e.y - H / 2; return [[X, Z], [X + e.w, Z], [X + e.w, Z + e.h], [X, Z + e.h]] }).filter(q => Math.abs(q[0][0] - x) < r + 700 && Math.abs(q[0][1] - z) < r + 700)];
  function hindernisse(x, z, r) {
    const l = haeuser(x, z, r); for (const e of C.els) if (e.k === 'crash' && Math.hypot(e.x - W / 2 - x, e.y - H / 2 - z) < r + 60) l.push(rechteck(e.x - W / 2, e.y - H / 2, -num(e.r, (num(e.x) + num(e.y)) % 70 - 20) * Math.PI / 180, 29, 12));
    for (const n of C.cars.values()) { const m = CAR[n.c.type]?.m || {}, p = n.g.position; if (Math.hypot(p.x - x, p.z - z) > r + n.u.L) continue; if (n.u.grube) { l.push(rechteck(p.x, p.z, n.g.rotation.y, n.u.grube.a * .96, n.u.grube.b * .96)); continue } if (n.c.type === 'pat' || m.g === 'mensch' || n.fo || n.rotor || n.u.h < 8 || n.c.hu || ['ruine', 'krater'].includes(m.f)) continue; const k = n.g.scale.x; l.push(rechteck(p.x, p.z, n.g.rotation.y, n.fuss[0] * k / 2 - 1, n.fuss[1] * k / 2 - 1)) }
    return l
  }
  // Kleinste Verschiebung aus einem Umriss heraus, null: kein Kontakt
  const heraus = (q, x, z, r) => { let m = 1e9, bx = 0, bz = 0, innen = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [a, b] = q[j], [c, d] = q[i], u = c - a, v = d - b, t = cl(((x - a) * u + (z - b) * v) / (u * u + v * v || 1), 0, 1), X = a + u * t, Z = b + v * t, w = Math.hypot(X - x, Z - z); if (w < m) { m = w; bx = X; bz = Z } if (b > z !== d > z && x < (a - c) * (z - d) / (b - d || 1e-9) + c) innen = !innen } if (!innen && m >= r) return null; const f = innen ? -1 : 1, n = m || 1; return [bx + (x - bx) / n * f * (r + .05), bz + (z - bz) / n * f * (r + .05)] };
  const loesen = (x, z) => { let p = [x, z]; for (let k = 0; k < 5; k++) { let an = false; for (const q of wand) { const n = heraus(q, p[0], p[1], RAD); if (n) { p = n; an = true } } if (!an) return p } return null };
  function schrittZu(nx, nz) {
    const geht = (x, z) => { const p = loesen(x, z); if (!p) return false; const d = Math.hypot(p[0] - S.x, p[1] - S.z), h = boden(p[0], p[1], fuss); if (h > fuss + Math.max(C.truemmer(p[0] + W / 2, p[1] + H / 2) ? 26 : 9, d * 1.7) || h < fuss - Math.max(42, d * 2)) return false; const rx = W / 2 - 30, rz = H / 2 - 30; S.x = cl(p[0], -rx, rx); S.z = cl(p[1], -rz, rz); fuss = h; return true };
    return geht(nx, nz) || geht(nx, S.z) || geht(S.x, nz)
  }

  /* ---------- Startplatz ---------- */
  // Mitte des Geschehens: der Punkt mit den meisten Nachbarn
  const mitte = l => { let b = null, m = -1; for (const p of l) { let n = 0; for (const q of l) n += Math.max(0, 1 - Math.hypot(p[0] - q[0], p[1] - q[1]) / 900); if (n > m) { m = n; b = p } } return b };
  const kreuzt = (a, b, q) => { for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [x, z] = q[j], [X, Z] = q[i], d = (b[0] - a[0]) * (Z - z) - (b[1] - a[1]) * (X - x); if (!d) continue; const t = ((x - a[0]) * (Z - z) - (z - a[1]) * (X - x)) / d, u = ((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / d; if (t > 0 && t < 1 && u >= 0 && u <= 1) return true } return false };
  function startplatz(l) {
    const m = mitte(l) || [0, 0], hs = hindernisse(m[0], m[1], 1100); let best = null, bp = -1e9;
    for (const r of [430, 520, 360, 640, 290, 800]) for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 16, x = m[0] + Math.sin(a) * r, z = m[1] + Math.cos(a) * r; if (Math.abs(x) > W / 2 - 60 || Math.abs(z) > H / 2 - 60 || hs.some(q => heraus(q, x, z, 22))) continue; if (C.wasserNah(x, z, 30)?.innen) continue;
      let p = -Math.abs(r - 460) / 260; if (!hs.some(q => !heraus(q, m[0], m[1], 2) && kreuzt([x, z], m, q))) p += 4; if (C.geo) { const s = C.land.strasse(x, z, 200); if (s) p += 1.6 - Math.hypot(s[0] - x, s[1] - z) / 200; p -= Math.abs(boden(x, z) - boden(...m)) / 90 } else if (C.els.some(e => e.k === 'road' && C.segD(e, x + W / 2, z + H / 2) < 60)) p += 1.6; if (p > bp) { bp = p; best = [x, z] }
    }
    best ||= [m[0], m[1] + 430]; stelle(best[0], best[1], Math.atan2(best[0] - m[0], best[1] - m[1]))
  }
  // Häuser sind fertig geladen: war der Startplatz nur geschätzt, jetzt richtig suchen
  function neuGebaut() { grasOrt = null; if (frei) startplatz(frei); else { fuss = S.y = boden(S.x, S.z) } wand = hindernisse(S.x, S.z, 160) }
  function stelle(x, z, yaw, pitch = -.04) { S.x = x; S.z = z; S.yaw = yaw; S.pitch = pitch; vx = vz = 0; fuss = S.y = boden(x, z); tW = tG = 0; grasOrt = null; folge(); C.tgt.set(x, S.y, z) }
  const folge = () => { C.view.yaw = C.goal.yaw = S.yaw; C.view.dist = 1800; C.goal.x = S.x; C.goal.z = S.z };
  const schluessel = () => 'planspiel-pov-ort-' + C.o.ich.key;
  const punkte = l => l.filter(p => p?.x != null).map(p => [num(p.x) + num(p.w) / 2 - W / 2, num(p.y) + num(p.h) / 2 - H / 2]);

  /* ---------- An und aus ---------- */
  function an(opt = {}) {
    if (!C.o.ich || S.an) return; letzteDist = C.goal.dist; let ort = null; if (!opt.hier && !opt.start) try { ort = JSON.parse(sessionStorage.getItem(schluessel())) } catch { }
    if (opt.hier) ort = { x: C.goal.x, z: C.goal.z, yaw: C.goal.yaw, pitch: -.04 }; S.an = true; gebaut = !C.geo; C.pick(null); C.umbau(true); himmelBauen(); lichter(true); frei = null;
    if (ort) stelle(ort.x, ort.z, ort.yaw, ort.pitch); else { frei = punkte(C.o.ich.orte()); startplatz(frei) }
    document.body.classList.add('ich'); hudBauen(); menuSetzen(false); hilfe = performance.now() + 14000; taste = {}; C.canvas.focus({ preventScroll: true })
  }
  function aus(still) { if (!S.an) return; if (zieh) C.o.onUp?.(null); merke(); S.an = false; zieh = dreh = ziel = null; menu = false; document.body.classList.remove('ich', 'ichmenu'); hud?.remove(); hud = null; loslassen(); lichter(false); for (const [id, n] of C.cars) if (String(id).startsWith('ich-')) n.g.visible = true; for (const m of [dom, gras, kreis]) if (m) m.visible = false; C.goal.dist = cl(letzteDist || 2600, 900, 5200); C.umbau(false); if (!still) C.canvas.focus({ preventScroll: true }) }
  const merke = () => { try { sessionStorage.setItem(schluessel(), JSON.stringify({ x: Math.round(S.x), z: Math.round(S.z), yaw: +S.yaw.toFixed(3), pitch: +S.pitch.toFixed(3) })) } catch { } };
  function hin(l, nurBlick) { const p = punkte(l); if (!p.length) return; if (nurBlick) { const m = mitte(p); S.yaw = Math.atan2(S.x - m[0], S.z - m[1]); S.pitch = -.03; folge() } else { frei = p; startplatz(p) } }

  /* ---------- Himmel, Gras, Licht ---------- */
  let dom = null, gras = null, grasOrt = null, glut = null, strahler = null, kreis = null;
  function himmelBauen() {
    if (dom) { dom.visible = true; if (gras) gras.visible = true; return }
    const m = new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false, uniforms: { ob: { value: new T3.Color() }, un: { value: new T3.Color() }, so: { value: new T3.Vector3() }, sf: { value: new T3.Color() }, w: { value: 0 }, n: { value: 0 }, off: { value: new T3.Vector2() }, hell: { value: 1 } }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 d;uniform vec3 ob,un,so,sf;uniform float w,n,hell;uniform vec2 off;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ra(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ra(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){vec3 r=normalize(d);float e=max(r.y,0.);vec3 c=mix(un,ob,pow(smoothstep(0.,.75,e),.62));float s=max(dot(r,so),0.);
c+=sf*(pow(s,n>.5?2600.:900.)*(n>.5?1.4:2.5)+pow(s,9.)*.16*(1.-n))*(1.-w);
if(n>.5){vec3 q=r*190.;vec2 g=vec2(atan(q.z,q.x)*60.,r.y*95.);float t=h(floor(g));vec2 u=fract(g)-.5;c+=step(.985,t)*smoothstep(.22,.0,length(u))*(.35+.65*h(floor(g)+3.))*(1.-w)*smoothstep(.03,.3,e);}
if(r.y>.015){vec2 p=r.xz/(r.y+.12)*1.15+off;float k=fb(p),de=smoothstep(.62-w*.42,.86-w*.3,k+fb(p*3.)*.12)*smoothstep(.015,.2,r.y);float li=clamp((k-fb(p+so.xz*.16))*2.4+.62,0.,1.);
vec3 hellW=mix(vec3(.98),un,.35)*mix(vec3(1.),sf,.25)*mix(1.,.16,n),dkl=mix(ob,un,.55)*mix(.86,.62,w);c=mix(c,mix(dkl,hellW,li*(1.-w*.55)),de*mix(.86,.72,w));}
gl_FragColor=vec4(c*hell,1.);
#include <colorspace_fragment>
}` });
    dom = new T3.Mesh(new T3.SphereGeometry(1, 48, 24), m); dom.frustumCulled = false; dom.renderOrder = -2000; dom.noShadow = true; C.scene.add(dom); kreis = new T3.Mesh(new T3.RingGeometry(9, 12, 36), new T3.MeshBasicMaterial({ color: '#ffc233', transparent: true, opacity: .9, depthTest: false, depthWrite: false, fog: false })); kreis.rotation.x = -Math.PI / 2; kreis.renderOrder = 20; kreis.visible = false; C.scene.add(kreis);
    // Grasbüschel rund um den Teilnehmer. Farbe und ob dort überhaupt Gras wächst, kommt aus dem Bild des Bodens
    const P = [], Q = [], N = tipp ? 2500 : 8100; for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3, r = 1.1 + i % 3 * .7, x = Math.cos(a * 2.3) * r, z = Math.sin(a * 2.3) * r, h = 2.6 + i % 3 * .9, b = .42, u = Math.cos(a) * b, v = Math.sin(a) * b, n = Math.cos(a * 3) * 1.1, k = Math.sin(a * 3) * 1.1; P.push(x - u, 0, z - v, x + u, 0, z + v, x + n, h, z + k) } for (let i = 0; i < P.length; i += 3) Q.push(0, 1, 0);
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(Q, 3)); const u = { tB: { value: null }, wB: { value: new T3.Vector3(0, 0, 1) }, mitB: { value: 0 }, uR: { value: 330 }, uS: { value: 0 }, uH: { value: 1 } }, gm = new T3.MeshStandardMaterial({ color: '#fff', roughness: 1, side: T3.DoubleSide });
    gm.onBeforeCompile = q => { T3.MeshStandardMaterial.prototype.onBeforeCompile.call(gm, q); Object.assign(q.uniforms, u, { uNass: { value: 0 } }); // nasse Halme würden wie Eis glänzen
      q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D tB;uniform vec3 wB;uniform float mitB,uR,uS,uH;varying vec3 vG;').replace('#include <begin_vertex>', `#include <begin_vertex>
vec3 ip=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;vec3 bo=mitB>.5?textureLod(tB,vec2((ip.x-wB.x)/wB.z+.5,(wB.y-ip.z)/wB.z+.5),1.).rgb:vec3(.16,.24,.07);float gr=smoothstep(.0,.03,bo.g-max(bo.r*.95,bo.b));
transformed*=step(.35,gr)*(1.-smoothstep(uR*.62,uR,distance(ip.xz,cameraPosition.xz)));transformed.x+=sin(uS*1.7+ip.x*.05+ip.z*.03)*position.y*.09;vG=bo*vec3(.72,.82,.56)*(1.02+position.y*.17)*uH*(.85+.3*fract(ip.x*7.3+ip.z*3.1));`);
      q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <map_fragment>', 'diffuseColor.rgb*=vG;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);') };
    gras = new T3.InstancedMesh(g, gm, N); gras.frustumCulled = false; gras.receiveShadow = true; gras.castShadow = false; gras.userData = { u, n: Math.sqrt(N) | 0 }; C.scene.add(gras)
  }
  function grasSetzen() {
    const G = gras.userData, n = G.n, c = 660 / n, u = C.uni; if (u?.tI.value && C.geo) { G.u.tB.value = u.tI.value; G.u.wB.value.copy(u.wI.value); G.u.mitB.value = 1 } else G.u.mitB.value = 0;
    gras.visible = C.wx.art !== 'schnee' && !!(C.geo ? u?.tI.value : !C.bild); if (!gras.visible) return; if (grasOrt && Math.hypot(S.x - grasOrt[0], S.z - grasOrt[1]) < 34) return; grasOrt = [S.x, S.z];
    const I = Math.round(S.x / c), J = Math.round(S.z / c), M = gras.instanceMatrix.array, feld = C.geo ? null : C.els.filter(e => ['road', 'lot', 'house', 'water'].includes(e.k)); let k = 0;
    for (let j = -n / 2 | 0; j < n / 2; j++) for (let i = -n / 2 | 0; i < n / 2; i++) { const a = I + i, b = J + j; let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); const r1 = (h & 1023) / 1023, r2 = (h >>> 10 & 1023) / 1023, r3 = (h >>> 20 & 1023) / 1023, x = (a + r1) * c, z = (b + r2) * c; if (C.geo ? C.land.fest(x, z) : feld.some(e => e.k === 'road' ? C.segD(e, x + W / 2, z + H / 2) < 50 : x + W / 2 > e.x - 6 && x + W / 2 < e.x + e.w + 6 && z + H / 2 > e.y - 6 && z + H / 2 < e.y + e.h + 6)) continue; const s = .75 + r3 * .7, w = r3 * 40, co = Math.cos(w) * s, si = Math.sin(w) * s; M.set([co, 0, -si, 0, 0, s, 0, 0, si, 0, co, 0, x, (C.geo ? C.land.grund(x, z) : 0) - .2, z, 1], k * 16); k++ }
    gras.count = k; gras.instanceMatrix.needsUpdate = true
  }
  function lichter(v) { if (v && !glut) { glut = new T3.PointLight('#ff8a3a', 0, 900, 1); strahler = new T3.SpotLight('#fff3dc', 0, 1500, .44, .55, 1); strahler.position.set(6, -5, 0); strahler.target.position.set(0, -4, -100); C.cam.add(strahler, strahler.target) } if (v) C.scene.add(C.cam, glut); else { glut?.removeFromParent(); C.cam.removeFromParent() } }
  const FERN = { klar: [7000, 62000], wolken: [6000, 52000], regen: [1300, 17000], gewitter: [1000, 13000], nebel: [80, 1100], schnee: [700, 8500] };

  /* ---------- Kamera ---------- */
  function kamera() {
    const c = C.cam, f = C.scene.fog; const fern = C.geo ? 90000 : 9000; if (c.near !== 3 || c.far !== fern) { c.near = 3; c.far = fern; c.updateProjectionMatrix() }
    if (f) { const [a, b] = FERN[C.wx.art] || FERN.klar; f.near = C.geo ? a : Math.min(a, 2600); f.far = C.geo ? b : Math.min(b, 6200) }
    const q = C.still ? 0 : beben * beben * .035, z = () => (Math.random() - .5) * q; c.position.set(S.x, S.y + auge + (C.still ? 0 : Math.abs(Math.sin(knick)) * .75 - .3), S.z); c.rotation.set(S.pitch + z(), S.yaw + z(), z(), 'YXZ'); c.updateMatrixWorld()
  }

  /* ---------- Jeder Bildschritt ---------- */
  function schritt(dt, s) {
    const jetzt = performance.now(); if (jetzt - tW > 160) { tW = jetzt; const da = !C.geo || C.land.bereit(S.x, S.z); if (da && !gebaut) neuGebaut(); gebaut = da; wand = hindernisse(S.x, S.z, 160); const w = C.wasserNah(S.x, S.z, 60); nass = !!w?.innen && fuss < (w.p[1] ?? 0) + 14; belag = nass ? 'nass' : C.wx.art === 'schnee' ? 'schnee' : hart() ? 'hart' : 'wiese'; const p = loesen(S.x, S.z); if (p) { S.x = p[0]; S.z = p[1] } else hinaus() }
    let f = joy[1], r = joy[0], t = 0; if (!menu) { f += (taste.KeyW || taste.ArrowUp ? 1 : 0) - (taste.KeyS || taste.ArrowDown ? 1 : 0); r += (taste.KeyD ? 1 : 0) - (taste.KeyA ? 1 : 0); t = (taste.ArrowLeft ? 1 : 0) - (taste.ArrowRight ? 1 : 0) } S.yaw += t * dt * 1.9;
    const l = Math.hypot(f, r), renn = !!(taste.ShiftLeft || taste.ShiftRight) || Math.hypot(...joy) > .93, v = (hock ? 19 : renn ? 86 : 40) * (nass ? .5 : 1) / Math.max(1, l), si = Math.sin(S.yaw), co = Math.cos(S.yaw), k = weich(dt, 11); vx += ((-si * f + co * r) * v - vx) * k; vz += ((-co * f - si * r) * v - vz) * k;
    const d = Math.hypot(vx, vz) * dt, x0 = S.x, z0 = S.z; if (d > .02) { frei = l ? null : frei; const n = Math.ceil(d / 3.5); for (let i = 0; i < n; i++) if (!schrittZu(S.x + vx * dt / n, S.z + vz * dt / n)) break; const g = Math.hypot(S.x - x0, S.z - z0), L = renn && !hock ? 21 : hock ? 9 : 13.5; weg += g; knick += g / L * Math.PI; if (weg > L) { weg = 0; Klang.schritt(belag, hock ? .4 : renn ? 1.3 : .85) } } else knick -= knick % Math.PI * weich(dt, 8);
    S.y += (fuss - (nass ? 7 : 0) - S.y) * weich(dt, 13); if (Math.abs(S.y - fuss) > 90) S.y = fuss; auge += ((hock ? 12 : 22) - auge) * weich(dt, 10); beben = Math.max(0, beben - dt * .75); folge(); C.tgt.set(S.x, S.y, S.z);
    kamera(); umgebung(dt, s); if (jetzt - tZ > 110) { tZ = jetzt; zielen() } if (C.o.busy?.() || zieh) zeigeKreis(); else kreis.visible = false; if (zieh?.eigen) { const p = punkt(); if (p) C.o.onDrag?.(p) } sichtbar(); if (jetzt - tN > 90) { tN = jetzt; hudZeigen() } if (jetzt - tS > 1000) { tS = jetzt; if (!frei) merke() }
  }
  // Eingeklemmt, zum Beispiel weil ein Fahrzeug hier angekommen ist: nächste freie Stelle
  function hinaus() { for (let r = 12; r < 700; r += 12) for (let i = 0; i < 16; i++) { const x = S.x + Math.sin(i * .3927) * r, z = S.z + Math.cos(i * .3927) * r; if (!hindernisse(x, z, 60).some(q => heraus(q, x, z, RAD + 1))) { S.x = x; S.z = z; fuss = boden(x, z, fuss); return } } }
  const hart = () => { const x = S.x + W / 2, y = S.z + H / 2; if (C.truemmer(x, y) > 0) return true; return C.geo ? C.land.fest(S.x, S.z) : C.els.some(e => e.k === 'road' ? C.segD(e, x, y) < 46 : e.k === 'lot' && x > e.x && x < e.x + e.w && y > e.y && y < e.y + e.h) };
  function umgebung(dt, s) {
    const u = dom.material.uniforms, h = C.himmel, w = C.WETTER[C.wx.art], L = C.LIGHT[C.mode], wi = C.wind(); u.ob.value.set(h.ob); u.un.value.set(h.un); u.so.value.set(...L.p).normalize(); u.sf.value.set(L.sun); u.w.value = C.wx.art === 'klar' ? .12 : w.w; u.n.value = C.mode === 'nacht' ? 1 : 0; if (!C.still) { u.off.value.x -= wi[0] * dt * .012 + dt * .001; u.off.value.y -= wi[1] * dt * .012 }
    gras.userData.u.uS.value = C.still ? 0 : s * (.6 + num(C.wx.wind) * .5); gras.userData.u.uH.value = { nacht: .42, abend: .8 }[C.mode] || 1; grasSetzen(); strahler.intensity = lampe ? 420 : 0; let b = null, bd = 900; for (const q of C.feuer()) { const d = Math.hypot(q.p[0] - S.x, q.p[2] - S.z); if (d < bd) { bd = d; b = q } } glut.intensity += ((b ? 190 * b.g * (C.still ? 1 : .82 + Math.sin(s * 11) * .1 + Math.sin(s * 23.7) * .08) : 0) - glut.intensity) * weich(dt, 14); if (b) glut.position.set(b.p[0], b.p[1] + 26 * b.g, b.p[2])
  }
  // Schilder nur aus der Nähe
  const sichtbar = () => { for (const [id, n] of C.cars) if (String(id).startsWith('ich-')) n.g.visible = Math.hypot(n.g.position.x - S.x, n.g.position.z - S.z) > 22; for (const [id, n] of C.cars) if (n.l) n.l.s.visible = n.g.visible && !!n.t && Math.hypot(n.g.position.x - S.x, n.g.position.z - S.z) < (n.c.type === 'pat' ? 330 : 620) || id === C.sel; for (const l of C.labels) if (['zone', 'map', 'wolke'].includes(l.own)) l.s.visible = Math.hypot(l.s.position.x - S.x, l.s.position.z - S.z) < 1700 };

  /* ---------- Zielen, ansprechen, Werkzeuge ---------- */
  const ray = new T3.Raycaster(), mausOrt = new T3.Vector2(); const richten = e => { if (e) { const b = C.canvas.getBoundingClientRect(); mausOrt.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2) } else mausOrt.set(0, 0); ray.setFromCamera(mausOrt, C.cam) };
  function punkt(e) { richten(e); C.tipp = ray.ray.clone(); const { origin: O, direction: D } = ray.ray, f = t => O.y + D.y * t - boden(O.x + D.x * t, O.z + D.z * t, fuss + 20); let a = 0; for (let t = 4; t < 2100; t += Math.max(4, Math.min(60, f(t) * .5))) { if (f(t) <= 0) { let b = t; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; f(m) > 0 ? a = m : b = m } return { x: O.x + D.x * b + W / 2, y: O.z + D.z * b + H / 2 } } a = t } return null }
  function getroffen(e) {
    richten(e); const l = [...C.cars].filter(([i, n]) => n.g.visible && !String(i).startsWith('ich-')), t = ray.intersectObjects(l.map(([, n]) => n.hit)), d = p => Math.hypot(p.x - S.x, p.z - S.z), pat = t.find(h => C.cars.get(h.object.userData.id)?.c.type === 'pat' && h.distance < 95); if (pat) return pat.object.userData.id;
    let b = null, m = 46; if (!e) for (const [i, n] of l) if (n.c.type === 'pat') { const p = n.g.position, w = d(p), c = ((S.x - p.x) * Math.sin(S.yaw) + (S.z - p.z) * Math.cos(S.yaw)) / (w || 1); if (w < m && c > .72) { m = w; b = i } } if (b) return b; const h = t.find(h => h.distance < (h.object.userData.starr ? 110 : 135)); return h?.object.userData.id || null
  }
  function zielen() { ziel = menu || C.o.busy?.() || zieh ? null : getroffen(); const n = C.cars.get(C.sel); if (n && !menu && Math.hypot(n.g.position.x - S.x, n.g.position.z - S.z) > (n.c.type === 'pat' ? 130 : 1900)) C.pick(null) }
  const ansprechen = id => { if (!id) return; C.pick(id === C.sel ? null : id) };
  const zeigeKreis = () => { const p = punkt(dreh?.e); kreis.visible = !!p && (gesperrt || !tipp); if (p) { const X = p.x - W / 2, Z = p.y - H / 2, w = Math.max(.35, Math.hypot(X - S.x, Z - S.z) / 420); kreis.position.set(X, boden(X, Z, fuss + 20) + 1.5, Z); kreis.scale.setScalar(w) } };
  function runter(e) { if (!C.o.live) return; if (C.o.busy?.()) { const p = punkt(e); if (!p) return; const a = C.o.onDown?.(p); zieh = a === 'tap' ? { tap: p } : a ? { eigen: 1 } : null } else ansprechen(getroffen(e)) }
  function hoch(e) { const z = zieh; zieh = null; if (!z) return; if (z.tap) C.o.onTap?.(z.tap); else C.o.onUp?.(punkt(e)) }
  // Gewähltes Fahrzeug oder gewählten Patienten an die anvisierte Stelle bringen
  function bringe() { const id = C.sel, n = C.cars.get(id); if (!n) return toast('Sprich zuerst mit E ein Fahrzeug oder einen Patienten an.'); if (!C.o.canMove?.(id)) return toast('Das kannst du nicht bewegen.'); const p = punkt(); if (!p) return toast('Schau auf die Stelle am Boden, an die es soll.'); let x = p.x - W / 2, z = p.y - H / 2, a = n.a; const m = CAR[n.c.type]?.m; if (n.c.type !== 'pat' && !m?.starr) { if (Math.hypot(x - n.x, z - n.z) > 34) a = Math.atan2(n.z - z, x - n.x); if (C.geo && !FLIEGT(n.c.type) && m?.f !== 'boot') [x, z] = C.land.frei(x, z) } C.o.onMove(id, Math.round(x + W / 2), Math.round(z + H / 2), ((Math.round(-a * 1800 / Math.PI) % 3600) + 3600) % 3600 / 10) }

  /* ---------- Maus, Finger, Tasten ---------- */
  const sperren = () => { if (tipp || gesperrt) return; try { const p = C.canvas.requestPointerLock?.(); p?.catch?.(() => { }) } catch { } }, loslassen = () => { if (document.pointerLockElement) { absicht = true; document.exitPointerLock() } };
  function menuSetzen(v) { menu = v; if (v && zieh) { zieh = null; C.o.onUp?.(null) } document.body.classList.toggle('ichmenu', v); taste = {}; if (v) loslassen(); else { document.activeElement?.blur?.(); C.canvas.focus({ preventScroll: true }) } if (hud) hud.querySelector('[data-i=menu]').setAttribute('aria-expanded', v) }
  document.addEventListener('pointerlockchange', () => { gesperrt = document.pointerLockElement === C.canvas; if (!gesperrt && S.an && !absicht) menuSetzen(true); absicht = false; hud?.classList.toggle('fest', gesperrt) });
  const blick = (dx, dy, k) => { S.yaw -= dx * k; S.pitch = cl(S.pitch - dy * k, -1.45, 1.4) };
  document.addEventListener('mousemove', e => { if (S.an && gesperrt && Math.abs(e.movementX) < 260 && Math.abs(e.movementY) < 260) blick(e.movementX, e.movementY, .0021) });
  function verbinden(c) {
    c.addEventListener('pointerdown', e => { if (!S.an) return; if (menu) { menuSetzen(false); if (e.pointerType === 'mouse') sperren(); return } if (gesperrt) { if (!e.button) runter(); else if (e.button === 2) C.o.abbruch?.(); return } dreh = { x: e.clientX, y: e.clientY, w: 0, i: e.pointerId, e: null }; try { c.setPointerCapture(e.pointerId) } catch { } if (e.pointerType === 'mouse' && !e.button) sperren() });
    c.addEventListener('pointermove', e => { if (!S.an || gesperrt || !dreh || dreh.i !== e.pointerId) return; const dx = e.clientX - dreh.x, dy = e.clientY - dreh.y; dreh.w += Math.hypot(dx, dy); dreh.x = e.clientX; dreh.y = e.clientY; blick(dx, dy, .0042) });
    const los = e => { if (!S.an) return; if (gesperrt) { if (!e.button) hoch(); dreh = null; return } if (dreh?.i === e.pointerId) { const d = dreh; dreh = null; if (e.type === 'pointerup' && d.w < 9 && (e.pointerType !== 'mouse' || !document.pointerLockElement)) { runter(e); hoch(e) } } }; c.addEventListener('pointerup', los); c.addEventListener('pointercancel', los)
  }
  const druecke = q => { const b = $1(q); if (!b || b.disabled || b.closest('[hidden]')) return false; b.click(); return true };
  addEventListener('keydown', e => {
    if (!C.host || !C.o.ich || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code, stop = () => { e.preventDefault(); e.stopImmediatePropagation() }; if (tipptGerade(e)) { if (S.an && k === 'Tab' && !$1('dialog[open]')) { stop(); menuSetzen(!menu) } return }
    if (k === 'KeyV' && !e.repeat) { stop(); S.an ? aus() : an(); return } if (!S.an) return; if (k === 'Tab') { stop(); return menuSetzen(!menu) } if (menu) { if (k === 'Escape' && !C.o.busy?.()) { stop(); menuSetzen(false) } return }
    if (/^(KeyW|KeyA|KeyS|KeyD|Arrow.*|Shift.*)$/.test(k)) { taste[k] = true; return stop() } if (e.repeat) return;
    if (k === 'KeyC') { hock = !hock; stop() } else if (k === 'KeyF') { lampe = !lampe; stop() } else if (k === 'KeyE') { ansprechen(ziel || C.sel); stop() } else if (k === 'KeyG') { bringe(); stop() } else if (k === 'KeyH') { hilfe = performance.now() < hilfe ? 0 : 1e12; stop() } else if (k === 'KeyM') { Klang.weiter(); stop() } else if (/^Digit[1-6]$/.test(k)) { stop(); druecke(`.pick [data-kat="${k[5]}"]`) } else if (k === 'KeyT') { stop(); if (druecke('.pick [data-a=tp]')) menuSetzen(true); else toast('Sprich zuerst mit E einen Patienten an.') } else if (k === 'Enter') { stop(); druecke('.ein [data-a=lok]') }
  }, true);
  addEventListener('keyup', e => { delete taste[e.code] }, true); addEventListener('blur', () => { taste = {}; joy = [0, 0] });
  // Werkzeug im Menü gewählt: zurück ins Bild, um es zu setzen
  addEventListener('click', e => { const b = e.target.closest?.('[data-tool],[data-ich]'); if (!b) return; if (b.dataset.ich) return an({ hier: b.dataset.ich === 'hier' }); if (S.an && menu) setTimeout(() => { if (C.o.busy?.()) { menuSetzen(false); sperren() } }, 0) });

  /* ---------- Anzeige ---------- */
  const NAMEN = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'], svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  function hudBauen() {
    hud?.remove(); hud = document.createElement('div'); hud.className = 'ich-hud' + (tipp ? ' finger' : ''); let band = ''; for (let g = -360; g < 720; g += 15) band += `<i style="left:${(g + 360) * 3}px"${g % 45 ? '' : ' class="g"'}>${g % 45 ? '' : NAMEN[((g / 45) % 8 + 8) % 8]}</i>`;
    hud.innerHTML = `<div class="ich-oben"><div class="ich-kompass" aria-hidden="true"><div>${band}</div></div><div class="ich-wo"><b class="ich-uhr"></b><span class="ich-str"></span></div></div><div class="ich-kreuz" aria-hidden="true"></div><div class="ich-ziel" role="status"></div><div class="ich-klick">Klicke ins Bild, um dich umzusehen</div>
<div class="ich-knopf"><button data-i="menu" aria-expanded="false" title="Menü (Tab)">${svg('M4 6h16M4 12h16M4 18h16')}<span>Menü</span></button><button data-i="karte" title="Karte (V)">${svg('M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14')}<span>Karte</span></button><button data-i="ort" title="Zur Einsatzstelle">${svg('M12 21s7-6.5 7-11.5a7 7 0 1 0-14 0C5 14.5 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z')}<span>Einsatzstelle</span></button><button data-ton></button></div>
<div class="ich-hilfe"><b>W A S D</b> laufen <b>Umschalt</b> rennen <b>C</b> knien <b>F</b> Lampe <b>E</b> ansprechen <b>1 bis 6</b> sichten <b>T</b> transportieren <b>G</b> hierher bringen <b>Tab</b> Menü <b>V</b> Karte <b>M</b> Ton <b>H</b> Hilfe</div>
<div class="ich-joy" aria-hidden="true"><i></i></div><div class="ich-tast"><button data-i="e">Ansprechen</button><button data-i="c">Knien</button><button data-i="f">Lampe</button></div>`;
    C.host.append(hud); Klang.zeigen(); hud.addEventListener('click', e => { const k = e.target.closest('[data-i]')?.dataset.i; if (!k) return; e.stopPropagation(); if (k === 'menu') menuSetzen(!menu); else if (k === 'karte') aus(); else if (k === 'ort') { hin(C.o.ich.orte()); menuSetzen(false) } else if (k === 'e') ansprechen(ziel || C.sel); else if (k === 'c') hock = !hock; else lampe = !lampe });
    const J = hud.querySelector('.ich-joy'), K = J.firstElementChild, zug = e => { const b = J.getBoundingClientRect(), r = b.width / 2; let x = (e.clientX - b.left - r) / r, y = (e.clientY - b.top - r) / r; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; joy = [x, -y]; K.style.transform = `translate(${x * r * .6}px,${y * r * .6}px)` }, los = () => { joy = [0, 0]; K.style.transform = '' }; J.onpointerdown = e => { e.preventDefault(); J.setPointerCapture(e.pointerId); zug(e) }; J.onpointermove = e => { if (J.hasPointerCapture(e.pointerId)) zug(e) }; J.onpointerup = J.onpointercancel = los
  }
  let strZeit = 0, strName = ''; const setze = (q, t) => { const e = hud.querySelector(q); if (e.textContent !== t) e.textContent = t };
  function hudZeigen() {
    if (!hud) return; const g = ((-S.yaw * 180 / Math.PI) % 360 + 360) % 360; hud.querySelector('.ich-kompass>div').style.transform = `translateX(${-(g + 360) * 3}px)`; const t = performance.now(); setze('.ich-uhr', $1('#ck')?.textContent || '');
    if (t > strZeit) { strZeit = t + 600; let b = '', m = 1100; if (C.geo) for (const a of C.land.anker) { const d = Math.hypot(a.x - S.x, a.z - S.z) + (a.nr ? 250 : 0); if (d < m) { m = d; b = a.t } } strName = b } setze('.ich-str', strName);
    let z = ''; const n = ziel && C.cars.get(ziel); if (C.o.busy?.()) z = gesperrt ? 'Linke Maustaste: setzen, rechte: abbrechen' : 'Tippe auf die Stelle'; else if (n && ziel !== C.sel) { const nm = n.c.type === 'pat' ? 'Patient ' + String(n.c.label || '').replace(/^P/, '') : n.c.label || CAR[n.c.type]?.n || ''; z = nm + (tipp ? '' : '  [E]') } else if (C.sel && n?.c.type === 'pat') z = tipp ? '' : 'Tasten 1 bis 6: Sichtung'; setze('.ich-ziel', z); hud.classList.toggle('zielt', !!n || !!C.o.busy?.()); hud.classList.toggle('hilf', t < hilfe && !menu); hud.classList.toggle('fest', gesperrt)
  }

  return { quelle: () => C.o.ich.orte(), get an() { return S.an }, get menu() { return menu }, start: an, aus, hin, schritt, kamera, verbinden, S, stelle(x, y, yaw) { frei = null; stelle(x - W / 2, y - H / 2, yaw) },
    // Höhen sind geladen: neu auf den Boden stellen
    bereit() { if (S.an) { tW = 0; grasOrt = null; fuss = S.y = boden(S.x, S.z) } },
    wackeln(x, z, g) { if (S.an) beben = Math.min(1.6, beben + g * cl(1 - Math.hypot(x - S.x, z - S.z) / 2600, 0, 1)) },
    get info() { return { x: S.x + W / 2, y: S.z + H / 2, h: S.y, fuss, yaw: S.yaw, pitch: S.pitch, menu, ziel, nass, belag, gesperrt, wand: wand.length, frei: !!frei, gras: gras?.count } } }
};
