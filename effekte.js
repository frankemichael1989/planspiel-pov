/* Kurze Effekte: Explosion (Blitz, Feuerball, Rauch, fliegende Teile) und Staubwolke beim Einsturz.
   C: Zugriff auf die Bühne aus scene.js. Maße in Karteneinheiten, 13 = 1 m. */
const Effekte = C => {
  const { T3 } = C, laufend = []; let wolke = null, kasten = null;
  // Rauchballen mit unruhigem Rand, wirkt aus der Nähe weniger wie eine runde Scheibe
  const ballen = () => wolke ||= (() => {
    const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); let s = 7; const z = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) { const a = z() * 6.283, r = Math.sqrt(z()) * n * .27, R = n * (.09 + z() * .14), x = n / 2 + Math.cos(a) * r, y = n / 2 + Math.sin(a) * r, q = g.createRadialGradient(x, y, 0, x, y, R), h = 190 + z() * 65 | 0; q.addColorStop(0, `rgba(${h},${h},${h},.34)`); q.addColorStop(1, `rgba(${h},${h},${h},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R) }
    const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; return t
  })();
  // Flammenzunge: unten breit und hell, nach oben spitz und zerrissen
  let zunge = null; const flammeT = () => zunge ||= (() => {
    const w = 96, h = 160, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); let s = 11; const z = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) { const t = Math.pow(z(), .8), b = (1 - t) * .3 * w * Math.min(1, .55 + t * 2.4), x = w / 2 + (z() - .5) * 2 * b + Math.sin(t * 7) * 6 * t, y = h * (.86 - t * .72), R = w * (.05 + .16 * (1 - t) * (.5 + z())), q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(255,255,255,${.3 * (1 - t * .55)})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.save(); g.translate(x, y); g.scale(1, 1.7); g.translate(-x, -y); g.fillRect(x - R, y - R, 2 * R, 2 * R); g.restore() }
    const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; return t
  })();
  const teil = (map, color, add) => { const s = new T3.Sprite(new T3.SpriteMaterial({ map, color, transparent: true, depthWrite: false, opacity: 0, rotation: Math.random() * 6.28, ...(add ? { blending: T3.AdditiveBlending, fog: false } : {}) })); C.scene.add(s); return s };
  const starte = (dauer, takt, teile, ende) => laufend.push({ t: 0, dauer, takt, teile, ende });
  const Z = (a, b) => a + Math.random() * (b - a);

  function explosion([x, y, z], G = 1) {
    const blitz = teil(C.schein, '#fff1cf', true), feuer = [], rauch = []; blitz.position.set(x, y + 40 * G, z);
    for (let i = 0; i < 16; i++) { const a = Z(0, 6.28), h = Z(.1, 1), s = teil(ballen(), i % 3 ? '#ff8a24' : '#ffd36a', true); feuer.push({ s, v: [Math.cos(a) * Z(20, 95) * G, h * 120 * G, Math.sin(a) * Z(20, 95) * G], g: Z(60, 120) * G }) }
    for (let i = 0; i < 24; i++) { const a = Z(0, 6.28), s = teil(ballen(), ['#1d1b1a', '#2c2927', '#3a3531'][i % 3]); rauch.push({ s, v: [Math.cos(a) * Z(10, 70) * G, Z(60, 260) * G, Math.sin(a) * Z(10, 70) * G], g: Z(80, 190) * G, k: Z(0, .3) }) }
    kasten ||= new T3.BoxGeometry(1, 1, 1); const N = 46, M = new T3.InstancedMesh(kasten, C.M('#2b2724', .95), N), F = [], o = new T3.Object3D(); M.frustumCulled = false; C.scene.add(M);
    for (let i = 0; i < N; i++) { const a = Z(0, 6.28), v = Z(60, 330) * G; F.push({ v: [Math.cos(a) * v, Z(120, 420) * Math.sqrt(G), Math.sin(a) * v], s: Z(1.5, 6), r: Z(2, 9) }) }
    const wi = C.wind();
    starte(9, t => {
      const b = Math.max(0, 1 - t / .32); blitz.material.opacity = C.still ? b * .35 : b; blitz.scale.setScalar((300 + 900 * (1 - b)) * G);
      for (const { s, v, g } of feuer) { const k = 1 - Math.exp(-t * 3.4), f = Math.max(0, 1 - t / 1.5); s.position.set(x + v[0] * k, y + 14 + v[1] * k, z + v[2] * k); s.scale.setScalar(g * (.4 + 1.2 * k)); s.material.opacity = f * f * .9 }
      for (const { s, v, g, k: ver } of rauch) { const q = Math.max(0, t - ver), k = 1 - Math.exp(-q * .9); s.position.set(x + v[0] * k + wi[0] * q * 60, y + 16 + v[1] * k + q * 9, z + v[2] * k + wi[1] * q * 60); s.scale.setScalar(g * (.5 + 1.7 * k)); s.material.opacity = Math.min(1, q * 4) * Math.max(0, 1 - q / 8.6) * .8 }
      if (t < 4) { F.forEach((f, i) => { const h = 16 + f.v[1] * t - 64 * t * t * 1.0, u = h > 1 ? t : f.t ??= t; o.position.set(x + f.v[0] * Math.min(t, u), y + Math.max(1, h), z + f.v[2] * Math.min(t, u)); const w = h > 1 ? t : u; o.rotation.set(w * f.r, w * f.r * .7, 0); o.scale.set(f.s * 1.6, f.s * .6, f.s); o.updateMatrix(); M.setMatrixAt(i, o.matrix) }); M.instanceMatrix.needsUpdate = true }
    }, [blitz, ...feuer.map(f => f.s), ...rauch.map(f => f.s)], () => { M.removeFromParent(); M.dispose() });
    C.wackeln?.(x, z, 1.5 * G)
  }
  function staub([x, y, z], L = 150, B = 120) {
    const l = [], wi = C.wind(); for (let i = 0; i < 34; i++) { const a = Z(0, 6.28), r = Math.sqrt(Math.random()), s = teil(ballen(), ['#a59a8a', '#8d8477', '#b9ae9d'][i % 3]); l.push({ s, x: Math.cos(a) * r * L * .5, z: Math.sin(a) * r * B * .5, a, v: Z(30, 150), h: Z(15, 150), g: Z(90, 200) * Math.max(.7, Math.min(2, L / 190)), k: Z(0, .5) }) }
    starte(11, t => { for (const q of l) { const u = Math.max(0, t - q.k), k = 1 - Math.exp(-u * 1.1); q.s.position.set(x + q.x + Math.cos(q.a) * q.v * k + wi[0] * u * 45, y + 20 + q.h * k + u * 3, z + q.z + Math.sin(q.a) * q.v * k + wi[1] * u * 45); q.s.scale.setScalar(q.g * (.5 + 1.5 * k)); q.s.material.opacity = Math.min(1, u * 3) * Math.max(0, 1 - u / 10.4) * .85 } }, l.map(q => q.s));
    C.wackeln?.(x, z, 1)
  }
  return {
    explosion, staub, get wolke() { return ballen() }, get zunge() { return flammeT() },
    takt(dt) { for (let i = laufend.length - 1; i >= 0; i--) { const e = laufend[i]; e.t += dt; if (e.t < e.dauer) e.takt(e.t); else { for (const s of e.teile) { s.removeFromParent(); s.material.dispose() } e.ende?.(); laufend.splice(i, 1) } } },
    leeren() { for (const e of laufend) e.t = 1e9; this.takt(0) }
  }
};
