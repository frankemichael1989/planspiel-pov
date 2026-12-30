/* Bildveredelung: Umgebungsverdeckung (weiche Schatten in Ecken und unter Fahrzeugen), Leuchten von Blaulicht und Feuer, Farbabstimmung.
   Dazu gemeinsame Bausteine für schönere Oberflächen: Rauschen im Shader und unregelmäßige Baumkronen. */
const RAUSCH = `
float zuf(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 17.); }
float rausch(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(zuf(i), zuf(i + vec2(1, 0)), f.x), mix(zuf(i + vec2(0, 1)), zuf(i + vec2(1, 1)), f.x), f.y); }`;

/* Material um Weltkoordinaten (vP) und einen eigenen Farbschritt erweitern. name hält die Shader verschiedener Materialien auseinander */
const veredle = (T3, m, name, farbe) => {
  const vorher = m.onBeforeCompile;
  m.onBeforeCompile = q => {
    vorher.call(m, q);
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP, vWN;').replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 wp = vec4(transformed, 1.); vec3 wn = normal;
#ifdef USE_INSTANCING
wp = instanceMatrix * wp; wn = mat3(instanceMatrix) * wn;
#endif
vP = (modelMatrix * wp).xyz; vWN = normalize(mat3(modelMatrix) * wn); }`);
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP, vWN;' + RAUSCH).replace('#include <color_fragment>', '#include <color_fragment>\n' + farbe);
  };
  m.customProgramCacheKey = () => name;
  return m;
};

/* Baumkrone: Kugel mit Beulen, unten dunkel, oben hell. Punkte an derselben Stelle bekommen denselben Versatz, damit nichts aufreißt */
const krone = (T3, r, stufe, beule = .2, saat = 1) => {
  const g = new T3.IcosahedronGeometry(1, stufe), p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), v = new T3.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); const s = saat * 1.7, b = Math.sin(v.x * 4.1 + s) * Math.sin(v.y * 3.7 + s * 2) * Math.sin(v.z * 4.3 + s * 3), f = 1 + beule * (b * 1.6 + .3 * Math.sin(v.x * 9 + v.z * 7 + s)), h = .58 + .5 * Math.max(0, Math.min(1, v.y * .55 + .5)) + b * .16;
    n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, v.x * r * f, v.y * r * f, v.z * r * f); c.set([h * 1.02, h, h * .92], i * 3)
  }
  g.setAttribute('color', new T3.BufferAttribute(c, 3)); return g
};
/* Nadelbaum-Stufe: Kegel mit gezacktem Rand */
const kegel = (T3, r, h, seiten) => {
  const g = new T3.ConeGeometry(r, h, seiten, 1, true).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3), n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const unten = p.getY(i) < 0, w = Math.atan2(p.getZ(i), p.getX(i)), k = Math.round(w / (2 * Math.PI) * seiten); if (unten) { const f = k % 2 ? 1.08 : .86; p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); n.setXYZ(i, Math.cos(w) * .8, .6, Math.sin(w) * .8) } else n.setXYZ(i, 0, 1, 0); const t = unten ? .66 : 1.22; c.set([t, t, t], i * 3) }
  g.setAttribute('color', new T3.BufferAttribute(c, 3)); return g
};
const LAUB = `{ float na = 1. - smoothstep(2500., 9000., length(vViewPosition)); float k = rausch(vP.xz * .19 + vP.y * .13) * .6 + rausch(vP.xy * .43 + vP.z * .31) * .4; diffuseColor.rgb *= mix(1., .62 + k * .76, na); }`;

const Glanz = (T3, ren) => {
  const gl = ren.getContext(), geht = ren.capabilities.isWebGL2 && (ren.extensions.has('EXT_color_buffer_float') || ren.extensions.has('EXT_color_buffer_half_float'));
  let W = 0, H = 0, haupt = null, ao = [], bl = [], stufe = geht ? 2 : 0; // 2: alles, 1: ohne Umgebungsverdeckung, 0: aus
  const szene = new T3.Scene(), kam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1), blatt = new T3.Mesh(new T3.PlaneGeometry(2, 2)); blatt.frustumCulled = false; szene.add(blatt);
  const mat = (frag, u) => new T3.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u;\n' + frag });
  const w = v => ({ value: v });
  const tiefe = `uniform sampler2D tT; uniform mat4 inv; vec3 ort(vec2 q) { float d = texture2D(tT, q).x; vec4 p = inv * vec4(vec3(q, d) * 2. - 1., 1.); return p.xyz / p.w; }`;
  const mAO = mat(`${tiefe} uniform vec2 px; uniform float R, P, N;
    void main() { float d = texture2D(tT, u).x; if (d >= .99999) { gl_FragColor = vec4(1.); return; }
      vec3 p = ort(u), a = ort(u + vec2(px.x, 0.)) - p, b = p - ort(u - vec2(px.x, 0.)), c = ort(u + vec2(0., px.y)) - p, e = p - ort(u - vec2(0., px.y));
      vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(e.z) ? c : e));
      float r = min(.12, R * P / -p.z), w = 6.2831 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))), s = 0.;
      for (int i = 0; i < 14; i++) { float t = (float(i) + .5) / 14., g = w + float(i) * 2.4; vec2 o = vec2(cos(g) * px.x / px.y, sin(g)) * r * t; vec3 v = ort(u + o) - p; float l = dot(v, v); s += max(0., dot(v, n) - .012 * R - .0015 * -p.z) / (l / R + .06 * R) * step(l, R * R * 4.); }
      gl_FragColor = vec4(vec3(clamp(1. - s * .17 * clamp((-p.z - N * .5) / (N * .5 + .001), 0., 1.), 0., 1.)), 1.); }`, { tT: w(null), inv: w(new T3.Matrix4()), px: w(new T3.Vector2()), R: w(40), P: w(1), N: w(0) });
  const mWeich = mat(`${tiefe} uniform sampler2D tA; uniform vec2 ri; void main() { float z = ort(u).z, s = 0., g = 0.; for (int i = -3; i <= 3; i++) { vec2 q = u + ri * float(i); float k = exp(-float(i * i) * .12) * max(.001, 1. - abs(ort(q).z - z) / (.012 * -z)); s += texture2D(tA, q).x * k; g += k; } gl_FragColor = vec4(vec3(s / g), 1.); }`, { tT: w(null), tA: w(null), inv: w(new T3.Matrix4()), ri: w(new T3.Vector2()) });
  const mHell = mat(`uniform sampler2D t; uniform vec2 px; uniform float ab; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec3 q = min(texture2D(t, u + px * (vec2(i & 1, i >> 1) * 2. - 1.)).rgb, vec3(12.)); float m = max(q.r, max(q.g, q.b)); c += q * smoothstep(ab, ab * 2.2, m) * .25; } gl_FragColor = vec4(c, 1.); }`, { t: w(null), px: w(new T3.Vector2()), ab: w(1.5) });
  const mGauss = mat(`uniform sampler2D t; uniform vec2 ri; void main() { vec3 c = texture2D(t, u).rgb * .2; for (int i = 1; i <= 5; i++) { float k = exp(-float(i * i) * .11) * .2; c += (texture2D(t, u + ri * float(i)).rgb + texture2D(t, u - ri * float(i)).rgb) * k; } gl_FragColor = vec4(c * .82, 1.); }`, { t: w(null), ri: w(new T3.Vector2()) });
  const mEnde = mat(`uniform sampler2D t, tA, b1, b2; uniform float ex, kA, kB, sat, wa, vig;
    vec3 film(vec3 c) { c *= ex / .6; c = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * c; vec3 a = c * (c + .0245786) - .000090537, b = c * (.983729 * c + .432951) + .238081; return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * (a / b), 0., 1.); }
    void main() { vec3 c = texture2D(t, u).rgb; float a = mix(1., texture2D(tA, u).x, kA); c *= mix(vec3(a), vec3(1.), .12 * (1. - a) * vec3(.2, .5, 1.)); c += (texture2D(b1, u).rgb + texture2D(b2, u).rgb * .8) * kB; c = film(c);
      float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, sat); c *= mix(vec3(.95, .99, 1.07), vec3(1.05, 1.01, .94), smoothstep(.05, .6, l) * wa + .5 * (1. - wa));
      vec2 q = u - .5; c *= 1. - vig * smoothstep(.16, .62, dot(q, q) * 1.5); c = clamp(c, 0., 1.);
      c = mix(c * 12.92, 1.055 * pow(c, vec3(.41666)) - .055, step(.0031308, c)); c += (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) - .5) / 255.; gl_FragColor = vec4(c, 1.); }`,
    { t: w(null), tA: w(null), b1: w(null), b2: w(null), ex: w(1), kA: w(1), kB: w(.6), sat: w(1.1), wa: w(1), vig: w(.32) });
  const frei = () => { haupt?.depthTexture?.dispose(); for (const t of [haupt, ...ao, ...bl]) t?.dispose(); haupt = null; ao = []; bl = [] };
  function groesse() {
    const s = ren.getDrawingBufferSize(new T3.Vector2()); if (haupt && s.x === W && s.y === H) return; frei(); W = s.x; H = s.y;
    const T = new T3.DepthTexture(W, H, T3.UnsignedInt248Type); T.format = T3.DepthStencilFormat;
    haupt = new T3.WebGLRenderTarget(W, H, { type: T3.HalfFloatType, samples: W * H > 2.4e6 ? 2 : 4, stencilBuffer: true, depthTexture: T });
    const z = (k, o) => new T3.WebGLRenderTarget(Math.max(1, W / k | 0), Math.max(1, H / k | 0), { depthBuffer: false, ...o }); ao = [z(2), z(2)]; bl = [z(4, { type: T3.HalfFloatType }), z(4, { type: T3.HalfFloatType }), z(12, { type: T3.HalfFloatType }), z(12, { type: T3.HalfFloatType })]
  }
  const male = (m, ziel) => { blatt.material = m; ren.setRenderTarget(ziel); ren.render(szene, kam) };
  return {
    get stufe() { return stufe }, set stufe(v) { stufe = geht ? v : 0; if (!stufe) frei() },
    // weite: Entfernung der Kamera zur Bildmitte, stimmung: Tageszeit
    render(sc, cam, weite, stimmung) {
      if (!stufe) return ren.render(sc, cam);
      groesse(); const ac = ren.autoClear; ren.autoClear = true; ren.setRenderTarget(haupt); ren.render(sc, cam); const ex = ren.toneMappingExposure, info = { ...ren.info.render };
      if (stufe > 1) {
        for (const m of [mAO, mWeich]) { m.uniforms.tT.value = haupt.depthTexture; m.uniforms.inv.value.copy(cam.projectionMatrixInverse) }
        const px = [1 / ao[0].width, 1 / ao[0].height]; mAO.uniforms.px.value.set(...px); mAO.uniforms.R.value = weite ? Math.max(26, weite * .022) : 11; mAO.uniforms.N.value = weite ? 0 : 200; // aus der Ich-Perspektive nicht direkt vor den Füßen
        mAO.uniforms.P.value = cam.projectionMatrix.elements[5] * .5; male(mAO, ao[0]);
        mWeich.uniforms.tA.value = ao[0].texture; mWeich.uniforms.ri.value.set(px[0], 0); male(mWeich, ao[1]); mWeich.uniforms.tA.value = ao[1].texture; mWeich.uniforms.ri.value.set(0, px[1]); male(mWeich, ao[0])
      }
      mHell.uniforms.t.value = haupt.texture; mHell.uniforms.px.value.set(1 / W, 1 / H); mHell.uniforms.ab.value = stimmung === 'tag' ? 2.1 : 1.05; male(mHell, bl[0]);
      const g = (a, b, x, y) => { mGauss.uniforms.t.value = a.texture; mGauss.uniforms.ri.value.set(x, y); male(mGauss, b) };
      g(bl[0], bl[1], 1 / bl[0].width, 0); g(bl[1], bl[0], 0, 1 / bl[0].height); g(bl[0], bl[2], 1.2 / bl[2].width, 0); g(bl[2], bl[3], 0, 1.2 / bl[2].height);
      for (const [k, v] of Object.entries({ t: (haupt.texture), tA: (ao[0].texture), b1: (bl[0].texture), b2: (bl[3].texture), ex: (ex), kA: (stufe > 1 ? 1 : 0), kB: (stimmung === 'tag' ? .5 : .85), sat: (stimmung === 'nacht' ? 1.02 : 1.12), wa: (stimmung === 'nacht' ? 0 : 1) })) mEnde.uniforms[k].value = v; male(mEnde, null); ren.autoClear = ac; this.info = info
    }, frei, info: null
  }
};
/* Farbschritte für Dächer, Putz, Wiese und Asphalt. na blendet Feinheiten in der Ferne aus, damit nichts flimmert */
const NAH = (a, b) => `float na = 1. - smoothstep(${a}., ${b}., length(vViewPosition));`;
const DACH = `{ ${NAH(1500, 4600)} float ny = abs(vWN.y), si = sqrt(max(.0001, 1. - ny * ny)); float alt = rausch(vP.xz * .02 + vP.y * .03);
  if (ny > .2 && ny < .985) { vec2 d = normalize(vWN.xz); float q = vP.y / si / 5.2, l = dot(vP.xz, vec2(-d.y, d.x)) / 4.2, z = floor(q); l += mod(z, 2.) * .5; float f = fract(q), k = mix(.5, 1.1, smoothstep(.0, .28, f)) * (.86 + .14 * sin(6.2831 * l)) * (.84 + .32 * zuf(vec2(floor(l), z))); diffuseColor.rgb *= mix(1., k, na); }
  else if (ny >= .985) diffuseColor.rgb *= mix(1., .82 + .36 * zuf(floor(vP.xz * .9)), na * .6);
  if (ny > .2) diffuseColor.rgb *= ny > .985 ? .94 + .1 * alt : .84 + .3 * alt; }`;
const PUTZ = `{ ${NAH(1200, 4200)} diffuseColor.rgb *= mix(1., .9 + .14 * rausch(vec2(vP.x + vP.z, vP.y) * .06) + .06 * zuf(floor(vec2(vP.x + vP.z, vP.y) * .8)), na); }`;
const WIESE = `{ ${NAH(1800, 7000)} float g = rausch(vP.xz * .0045), h = rausch(vP.xz * .021 + 7.), f = rausch(vP.xz * .16) * .5 + rausch(vP.xz * .47) * .5; diffuseColor.rgb *= mix(vec3(.74, .8, .72), vec3(1.1, .98, .96), g * .6 + h * .4) * mix(1., .74 + .52 * f, na); }`;
const TEER = `{ ${NAH(900, 3600)} float g = rausch(vP.xz * .012), f = rausch(vP.xz * vec2(.05, .05) + 3.); diffuseColor.rgb *= .86 + .26 * g; diffuseColor.rgb *= mix(1., .9 + .2 * f + .12 * (zuf(floor(vP.xz * 1.3)) - .5), na); }`;
