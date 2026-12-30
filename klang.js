/* Geräusche. Alles kommt aus klang/*.mp3 (Quellen: klang/QUELLEN.md) und wird im Raum verteilt: links, rechts, nah, fern.
   Der Browser erlaubt Ton erst nach dem ersten Klick oder Tastendruck. Entfernungen in Metern (Karteneinheiten / 13). */
const Klang = (() => {
  const NAMEN = ['an', 'ohne Schreie', 'aus'], puffer = new Map(), quellen = new Map(), stimmen = new Map(), gehoert = new Set(), reihe = { hart: 4, wiese: 4, schnee: 4, nass: 3 };
  let ctx = null, summe = null, wach = false, rolle = '', stufe = 2, ort = [0, 0, 0], zuletzt = 0, laeuft = false, wasser = null, reden = 0, C = null, letzter = -1; const protokoll = [];
  const wecken = () => { wach = true; if (!ctx) { try { ctx = new (window.AudioContext || webkitAudioContext)() } catch { return } const k = ctx.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 6; summe = ctx.createGain(); summe.gain.value = stufe === 2 ? 0 : 1; summe.connect(k); k.connect(ctx.destination) } if (ctx.state === 'suspended') ctx.resume().catch(() => { }) };
  for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, wecken, { capture: true, passive: true });
  const hole = n => { let p = puffer.get(n); if (!p) { p = { da: null }; puffer.set(n, p); fetch(`klang/${n}.mp3`).then(r => { if (!r.ok) throw Error(n); return r.arrayBuffer() }).then(b => ctx.decodeAudioData(b)).then(b => p.da = b).catch(e => console.warn('Geräusch fehlt', n, e)) } return p.da };
  const raum = (p, ref, ab) => { const q = ctx.createPanner(); q.panningModel = 'HRTF'; q.distanceModel = 'inverse'; q.refDistance = ref; q.rolloffFactor = ab; q.maxDistance = 20000; stelle(q, p, true); return q };
  const stelle = (q, p, sofort) => { const t = ctx.currentTime; ['positionX', 'positionY', 'positionZ'].forEach((k, i) => { if (sofort) q[k].value = p[i] / 13; else q[k].setTargetAtTime(p[i] / 13, t, .08) }) };
  const weit = p => Math.hypot(p[0] - ort[0], p[1] - ort[1], p[2] - ort[2]) / 13;
  // Einmaliges Geräusch. p: Ort oder null (überall gleich laut)
  function einmal(n, p, { laut = 1, ref = 6, ab = 1, tempo = 1, warte = 0 } = {}, versuch = 0) {
    if (!ctx || stufe === 2) return null; const b = hole(n); if (!b) { if (versuch < 25) setTimeout(() => einmal(n, p, { laut, ref, ab, tempo }, versuch + 1), 80 + warte * 1000); return null }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = tempo; g.gain.value = laut; s.connect(g); let q = null; if (p) { q = raum(p, ref, ab); g.connect(q); q.connect(summe) } else g.connect(summe);
    s.start(ctx.currentTime + warte); s.onended = () => { g.disconnect(); q?.disconnect() }; protokoll.push(n); if (protokoll.length > 60) protokoll.shift(); return { s, g, q, dauer: b.duration / tempo }
  }
  // Dauergeräusche: soll ist die Liste der gerade gewünschten, alles andere blendet aus
  function dauer(soll) {
    const t = ctx.currentTime; for (const [k, q] of quellen) if (!soll.has(k)) { q.g.gain.setTargetAtTime(0, t, .4); q.s.stop(t + 2); q.s.onended = () => { q.g.disconnect(); q.q?.disconnect() }; quellen.delete(k) }
    for (const [k, w] of soll) { let q = quellen.get(k); if (!q) { const b = hole(w.n); if (!b) continue; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = b.duration - .4; g.gain.value = 0; s.connect(g); q = { s, g, q: null }; if (w.p) { q.q = raum(w.p, w.ref || 4, w.ab || 1.2); g.connect(q.q); q.q.connect(summe) } else g.connect(summe); s.start(t, .1 + Math.random() * (b.duration - .6)); quellen.set(k, q); protokoll.push(w.n) } q.g.gain.setTargetAtTime(w.laut, t, .5); if (w.p) stelle(q.q, w.p) }
  }
  const frau = new Set([1, 2, 5, 6, 8, 9, 11]), kind = new Set([2, 8]);
  // Verletzte: SK II schreit, SK I stöhnt, SK III ruft ab und zu, SK IV stöhnt leise. Verstorbene und Unverletzte bleiben still
  function stimme(id, n, p, t) {
    const k = num(n.c.ton); let s = stimmen.get(id); if (!s || s.k !== k) stimmen.set(id, s = { k, t: t + (k === 2 ? .4 + Math.random() * 4 : 1 + Math.random() * 7) });
    if (![1, 2, 3, 4].includes(k) || t < s.t) return; const [a, b] = { 1: [5, 11], 2: [6, 15], 3: [16, 38], 4: [12, 26] }[k]; s.t = t + a + Math.random() * (b - a); if (stufe !== 0 || reden > t || weit(p) > 110) return;
    const w = frau.has(n.c.au), tief = n.c.vz ? .45 : 1, schreit = k === 2 && !n.c.vz || k === 3 && Math.random() < .35, name = schreit ? w ? 'schrei-frau' + (Math.random() * 5 | 0) : 'schrei-mann' + (Math.random() * 3 | 0) : 'stoehnen-' + (Math.random() * 5 | 0);
    const r = einmal(name, p, { laut: { 1: .8, 2: .95, 3: .5, 4: .4 }[k] * tief, ref: 5, ab: 1.15, tempo: (kind.has(n.c.au) ? 1.14 : !schreit && w ? 1.13 : 1) * (.95 + Math.random() * .1) }); reden = t + (r ? .7 : .1)
  }
  function takt(dt, B) {
    C = B; const o = B.o.ton; if (!o) { if (rolle) { rolle = ''; if (ctx) dauer(new Map()); stimmen.clear(); gehoert.clear() } return }
    if (o.rolle !== rolle) { rolle = o.rolle; stufe = clamp(num((() => { try { return localStorage.getItem('planspiel-pov-ton-' + rolle) ?? undefined } catch { } })(), rolle === 'a' ? 2 : 0) | 0, 0, 2); zeigen() }
    laeuft = !!o.laeuft?.(); if (!ctx || !wach) return; summe.gain.setTargetAtTime(stufe === 2 ? 0 : 1, ctx.currentTime, .1); if (stufe === 2) { if (quellen.size) dauer(new Map()); return }
    // Ohr: in der Ich-Perspektive der Kopf, sonst über der Bildmitte und mit dem Herauszoomen immer weiter weg
    const L = ctx.listener, v = B.view, i = B.ichAn, e = i ? B.cam.position : null; ort = i ? [e.x, e.y, e.z] : [B.tgt.x, B.tgt.y + v.dist * .4, B.tgt.z];
    const f = i ? [-Math.sin(v.yaw), 0, -Math.cos(v.yaw)] : [-Math.sin(v.yaw), -.2, -Math.cos(v.yaw)], w = [...ort.map(x => x / 13), ...f, 0, 1, 0];
    if (L.positionX) ['positionX', 'positionY', 'positionZ', 'forwardX', 'forwardY', 'forwardZ', 'upX', 'upY', 'upZ'].forEach((k, j) => L[k].value = w[j]); else { L.setPosition(...w.slice(0, 3)); L.setOrientation(...w.slice(3)) }
    const t = performance.now() / 1000; if (t - zuletzt < .2) return; zuletzt = t; const S = new Map(), fern = i ? 1 : clamp(1 - (v.dist - 1500) / 9000, 0, 1);
    const F = B.feuer().map(q => ({ ...q, d: weit(q.p) })).filter(q => q.d < 160).sort((a, b) => a.d - b.d).slice(0, 5); F.forEach(q => S.set('f' + q.id, { n: q.g >= .9 ? 'grossfeuer' : 'feuer', p: q.p, laut: q.g >= .9 ? 1 : .75, ref: q.g >= .9 ? 5 : 3, ab: 1.25 }));
    const g = B.wasserNah(ort[0], ort[2], 1100); if (g) { wasser = wasser && Math.hypot(wasser[0] - g.p[0], wasser[2] - g.p[2]) < 400 ? wasser.map((x, j) => x + (g.p[j] - x) * .25) : g.p; S.set(g.fluss ? 'fluss' : 'teich', { n: g.fluss ? 'fluss' : 'wasser', p: wasser, laut: g.fluss ? .85 : .4, ref: g.fluss ? 6 : 3, ab: 1.2 }) } else wasser = null;
    for (const b of B.brunnen()) if (weit(b.p) < 90) S.set('b' + b.id, { n: 'fluss', p: b.p, laut: .8, ref: 4, ab: 1.3 });
    const x = B.wetter; if (['regen', 'gewitter'].includes(x.art)) S.set('regen', { n: 'regen', laut: (x.art === 'regen' ? .3 : .42) * (.4 + .6 * fern) }); S.set('wind', { n: 'wind', laut: [.02, .06, .2, .42][num(x.wind)] * (.5 + .5 * fern) }); dauer(S);
    for (const id of stimmen.keys()) if (!B.cars.has(id)) stimmen.delete(id); if (laeuft) { const l = []; for (const [id, n] of B.cars) if (n.c.type === 'pat') { const p = n.g.position; l.push([id, n, [p.x, p.y + 8, p.z]]) } l.sort((a, b) => weit(a[2]) - weit(b[2])).slice(0, 14).forEach(q => stimme(q[0], q[1], q[2], t)) }
  }
  addEventListener('click', e => { if (e.target.closest?.('[data-ton]')) { e.stopPropagation(); Klang.weiter() } }, true);
  function zeigen() { document.querySelectorAll('[data-ton]').forEach(b => { const t = 'Geräusche: ' + NAMEN[stufe]; b.title = t; b.setAttribute('aria-label', t); b.setAttribute('aria-pressed', stufe < 2); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5V5.5L7.5 9.5z"/><path d="${['M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11', 'M15.5 9a4 4 0 0 1 0 6', 'M16 9.5l5 5M21 9.5l-5 5'][stufe]}"/></svg>` }) }
  return {
    takt, zeigen, einmal, get stufe() { return stufe }, get gespielt() { return [...protokoll] }, get quellen() { return [...quellen.keys()] }, get bereit() { return ctx?.state || 'aus' },
    weiter() { stufe = (stufe + 1) % 3; try { localStorage.setItem('planspiel-pov-ton-' + rolle, stufe) } catch { } wecken(); zeigen(); toast('Geräusche: ' + NAMEN[stufe]) },
    donner() { if (rolle) einmal('donner', null, { laut: .7, warte: 1 + Math.random() * 3.5, tempo: .9 + Math.random() * .2 }) },
    schritt(boden, laut = 1) { let i = Math.random() * reihe[boden] | 0; if (i === letzter) i = (i + 1) % reihe[boden]; letzter = i; einmal(`schritt-${boden}${i}`, null, { laut: { hart: .3, wiese: .32, schnee: .4, nass: .5 }[boden] * laut, tempo: .92 + Math.random() * .16 }) },
    // Neu auf der Karte erschienen. Jede Kennung nur einmal, sonst knallt es nach jedem Verschieben
    neu(c, p, frisch) { if (gehoert.has(c.id)) return false; gehoert.add(c.id); if (!frisch) return false; const m = CAR[c.type]?.m; if (!m) return false;
      if (m.f === 'krater') { einmal('explosion', p, { laut: 1.5, ref: 45, ab: .8 }); return 'explosion' } if (m.f === 'ruine' || c.type === 'ecarporte') { einmal('einsturz', p, { laut: 1.3, ref: 30, ab: .8 }); return 'einsturz' }
      if (!m.x && !m.nb && !m.fl && c.type !== 'pat' && rolle) einmal('horn', p, { laut: .55, ref: 14, ab: 1 }); return false },
    vergiss() { gehoert.clear(); stimmen.clear() }
  }
})();
