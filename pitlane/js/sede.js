/* CONNECTA — el mundo: los boxes de una escudería. El auto es el negocio de quien responde; las ocho áreas lo preparan.
   Un solo escenario persistente. Tres renders con la misma cámara (apagada, encendida y con el equipo) se mezclan
   por departamento en un shader; un lienzo encima dibuja lo que depende de los datos: letrero, propuestas y conexiones.
   Departamentos: 0 Dirección, 1 Finanzas, 2 Equipo, 3 Sistemas, 4 Ventas, 5 Oferta, 6 Comunicación, 7 Operación. */
window.Mundo = function (host) {
  'use strict';
  var T = window.THREE; if (!T) return null;
  var R; try { R = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch (e) { return null; }
  var movil = Math.min(innerWidth, innerHeight) < 620, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, dpr0 = Math.min(devicePixelRatio || 1, 2);
  R.setPixelRatio(dpr0); host.appendChild(R.domElement);
  var cv = document.createElement('canvas'), g = cv.getContext('2d'); host.appendChild(cv);

  /* medidas del modelo, en metros; u,v van de 0 a 1 dentro del render (alto = 1.6 x ancho) */
  var AN = 18, AL = 28.8, PR = 1.6, ZM = 5.4, ZC = 5.2, DI = 30, w = 4.35, h = 3.4, lo = .3, mu = .26, z0 = .16;
  /* [columna, nivel] de cada departamento: arriba Dirección y Sistemas; en medio Ventas, Oferta y Comunicación; abajo Equipo, Operación y Finanzas */
  var CASA = [[0, 2], [2, 0], [0, 0], [1, 2], [0, 1], [1, 1], [2, 1], [1, 0]], i, cu = CASA.map(function (c) { return { x: (c[0] - 1) * (w + mu), y: c[1] ? 0 : -1.4, z: z0 + c[1] * (h + lo), c: c[0], f: c[1] }; });
  function uv(x, y, z) { var k = DI / (DI + y); return [.5 + x * k / AN, .5 - ((ZC + (z - ZC) * k) - ZM) / AL]; }
  var rect = cu.map(function (c) { var a = uv(c.x - w / 2, c.y - .1, c.z + h), b = uv(c.x + w / 2, c.y - .1, c.z); return new T.Vector4(a[0], a[1], b[0], b[1]); });

  var cargadas = 0, total = 8, avisa = null, tl = new T.TextureLoader();
  function tex(n, lin) { var t = tl.load('assets/' + n, function () { cargadas++; if (avisa) avisa(cargadas / total); }); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); if (lin) { t.minFilter = T.LinearFilter; t.generateMipmaps = false; } return t; }
  var suf = R.capabilities.maxTextureSize < 4096 || (navigator.deviceMemory && navigator.deviceMemory < 3) ? '-m' : '';
  var U = { a: { value: tex('sede-off' + suf + '.webp') }, b: { value: tex('sede-on' + suf + '.webp') }, c: { value: tex('sede-equipo' + suf + '.webp') }, d: { value: tex('sede-prof.png', true) }, r: { value: rect }, L: { value: [0, 0, 0, 0, 0, 0, 0, 0] }, P: { value: [0, 0, 0, 0, 0, 0, 0, 0] }, M: { value: [0, 0, 0, 0, 0, 0, 0, 0] }, alba: { value: 0 }, cam: { value: new T.Vector4(.5, .5, 1, 1) }, par: { value: new T.Vector2() }, t: { value: 0 }, foco: { value: 0 }, fr: { value: new T.Vector4(0, 0, 1, 1) } };
  var mt = new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 q;void main(){q=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: [
    'precision highp float;varying vec2 q;uniform sampler2D a,b,c,d;uniform vec4 r[8];uniform float L[8],P[8],M[8];uniform float alba,t,foco;uniform vec4 cam,fr;uniform vec2 par;',
    'float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}',
    'vec4 tx(sampler2D s,vec2 u){return texture2D(s,vec2(u.x,1.-u.y));}',
    'vec3 tb(sampler2D s,vec2 u,float k){return texture2D(s,vec2(u.x,1.-u.y),k).rgb;}',
    'void main(){vec2 u=cam.xy+(q-vec2(.5,cam.w))*vec2(cam.z,cam.z*fr.x);vec2 u0=u;float fu=max(.03-u.x,u.x-.97);float bl=0.,sa=0.;float ub=0.;if(fu>0.){sa=smoothstep(0.,.03,fu);ub=.034-.02*(1.-exp(-fu*3.));if(u0.x>.5)ub=1.-ub;bl=4.2;u.x=clamp(u.x,.0,1.);}u.y=clamp(u.y,.002,.998);',
    /* profundidad: dos pasos bastan para el desplazamiento corto que usamos */
    'float z=tx(d,u).r;vec2 v=u+par*z;z=tx(d,v).r;v=u+par*z;v.y=clamp(v.y,.002,.998);',
    'float lz=0.,pz=0.,mz=0.,de=0.,sm=1e-4,sl=0.,sp=0.;for(int i=0;i<8;i++){vec4 k=r[i];vec2 o=max(k.xy-u,u-k.zw);o.y*=1.6;bool ab=i==1||i==2||i==7;float e=max(o.x,o.y);float f=1.-smoothstep(-.0012,.0012,e);de=max(de,f);lz+=f*L[i];pz+=f*P[i];mz+=f*M[i];vec2 m=(k.xy+k.zw)*.5-u;m.y*=u.y>.695?.0:1.6;if(u.y<.695||ab){float w=exp(-dot(m,m)*(u.y>.695?60.:46.));sm+=w;sl+=w*L[i];sp+=w*P[i];}}',
    'float li=mix(sl/sm,lz,de),pe=mix(alba,max(pz,alba*lz),de);vec3 A=tb(a,v,0.),B=tb(b,v,0.),C=tb(c,v,0.);if(sa>0.){vec2 e=vec2(ub,v.y);A=mix(A,tb(a,e,bl),sa);B=mix(B,tb(b,e,bl),sa);C=mix(C,tb(c,e,bl),sa);}',
    'vec3 col=mix(A,mix(B,C,de*pz),li);vec3 dia=C;col=mix(col,mix(col,dia,de>.5?li:1.),alba);',
    'float lu=dot(col,vec3(.3,.55,.15));col=mix(col,vec3(1.,.40,.32)*(lu*1.15+.035),mz*.42*de);',
    /* foco: al acercarse a un departamento, el resto baja */
    'col*=1.-foco*.62*(1.-smoothstep(0.,.9,lz*0.+de*step(.001,lz+pz+mz+.001)*1.)*0.)*step(.5,1.-de)*.7;',
    'float n=ns(u*vec2(5.,16.)+vec2(t*.05,t*.012))*ns(u*vec2(11.,26.)-vec2(t*.04,0.));float ba=smoothstep(.66,.74,u.y)*(1.-smoothstep(.74,.9,u.y));col+=mix(vec3(.10,.15,.34),vec3(.55,.40,.36),alba)*n*ba*.32*(1.-de*.85);',
    'float bo=smoothstep(1.05,2.3,abs(u0.x-.5)*2.);col*=1.-bo*.8;col*=1.-.9*smoothstep(1.,1.12,u0.y);col+= (h1(q*vec2(913.,517.)+t)-.5)*.012;gl_FragColor=vec4(col,1.);}'
  ].join('\n') });
  var S = new T.Scene(), C = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), malla = new T.Mesh(new T.PlaneBufferGeometry(2, 2), mt); malla.frustumCulled = false; S.add(malla);

  /* ---- estado ---- */
  var E = { placa: 0, alba: 0, vida: 0, prisa: 0 }, cam = { x: .5, y: .52, w: 1.1, sy: .5 }, W = 1, H = 1, rat = { x: 0, y: 0, mx: 0, my: 0 }, nom = '', pls = 0;
  var mods = []; for (i = 0; i < 8; i++) mods.push({ v: 0, meta: 0, eq: 0, eqM: 0, mal: 0, malM: 0, con: 0, conM: 0, chispa: 0 });
  var cen = rect.map(function (k) { return [(k.x + k.z) / 2, (k.y + k.w) / 2]; });
  var tomas = { fichas: { x: cen[4][0], y: cen[4][1], w: .31, sy: .42 }, caen: { x: cen[4][0], y: cen[4][1], w: .335, sy: .43 } };
  for (i = 0; i < 8; i++) tomas[i] = { x: cen[i][0], y: cen[i][1], w: .31, sy: .42 };
  /* franja libre de cada pantalla, en pixeles: [arriba, abajo]. x1,x2,v1,v2: orilla del conjunto con el auto al frente */
  var FRANJA = { todo: [170, 100], menu: [170, 250], lejos: [226, 132], cierre: [170, 178], alba: [170, 100], campo: [344, 24], auto: [190, 130] }, G0 = { x1: .082, x2: .918, v1: .243, v2: .762 };
  function encuadre(n) {
    var fr = H / W / PR, t, as = W / H;
    if (FRANJA[n]) { var f = FRANJA[n], ar = Math.min(f[0], H * .5), ab = Math.min(f[1], H * .4), q = n === 'auto' ? { x1: .2, x2: .8, v1: .6, v2: .775 } : G0, tr = n === 'todo' || n === 'alba' ? 0 : 0;
      t = { x: .5, w: Math.max((q.x2 - q.x1) * (n === 'lejos' ? 1.1 : 1.03), (q.v2 - q.v1) * H / (fr * Math.max(150, H - ar - ab))) }; t.y = (q.v1 + q.v2) / 2; t.sy = (ar + (H - ar - ab) * (n === 'campo' ? .5 : .5)) / H; return t; }
    t = tomas[n]; if (!t) return null; t = Object.assign({}, t); if (as > .62) t.w *= as / .62 * .9; return t; }
  var ultima = 'lejos';
  function ir(n, dur, ease) { var t = encuadre(n); if (!t) return; ultima = n; gsap.killTweensOf(cam); if (quieto || dur === 0) return void Object.assign(cam, t); /* se aleja un poco en viajes largos, como una grúa */
    var d = Math.hypot(t.x - cam.x, (t.y - cam.y) * PR), z = Math.min(cam.w, t.w), alza = d > .2 && z < .7 ? Math.min(.36, d * .55) : 0; dur = dur || 1.15; gsap.to(cam, { x: t.x, y: t.y, sy: t.sy, duration: dur, ease: ease || 'power2.inOut' });
    if (alza) { var w1 = Math.max(cam.w, t.w) + alza; gsap.to(cam, { w: w1, duration: dur * .46, ease: 'sine.inOut' }); gsap.to(cam, { w: t.w, duration: dur * .6, delay: dur * .46, ease: 'power2.inOut', overwrite: false }); } else gsap.to(cam, { w: t.w, duration: dur, ease: ease || 'power2.inOut' }); }
  function medir() { W = host.clientWidth || 1; H = host.clientHeight || 1; R.setSize(W, H, false); var p = R.getPixelRatio(); cv.width = W * p; cv.height = H * p; var t = encuadre(ultima); if (t && !gsap.isTweening(cam)) Object.assign(cam, t); }
  addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { rat.mx = e.clientX / innerWidth - .5; rat.my = e.clientY / innerHeight - .5; } });

  /* de metros a pixeles de pantalla, con el mismo desplazamiento de profundidad que el shader */
  function pp(x, y, z) { var a = uv(x, y, z), k = Math.max(0, Math.min(1, y / 4.3)); return pu(a[0] - U.par.value.x * k, a[1] - U.par.value.y * k); }
  function pu(u, v) { return [((u - cam.x) / cam.w + .5) * W, ((v - cam.y) / (cam.w * U.fr.value.x) + cam.sy) * H]; }
  function esc(y) { return W / (cam.w * AN) * DI / (DI + y); }

  /* ---- propuestas en Ventas: una hoja por persona que pide precio ---- */
  var N = 100, F = [], txt = '', PX = cu[4].x, PZ = cu[4].z + 1.93, PY = 4.18; for (i = 0; i < N; i++) F.push({ x: PX, y: PY, z: PZ, tx: 0, tz: 0, vx: 0, vy: 0, vz: 0, a: 0, am: 0, s: 0, sm: 0, l: 0, lm: 0, cae: false, d: 0, hu: 0, sem: (i * 37 % 17) / 17 - .5, gi: 0 });
  function precio(t) { txt = t; }
  function fichas(n, si, caidas, vuelven, huecos) {
    n = Math.min(N, n | 0); si = Math.min(n, si | 0); var A = 3.55, B = 1.72, col = 1, mej = 0; for (var c = 1; c <= 16; c++) { var fi = Math.ceil(n / c), k = Math.min(A / c / .78, B / Math.max(1, fi)); if (k > mej) { mej = k; col = c; } } var al = Math.min(.62, mej), an = al * .78, fil = Math.ceil(n / col);
    F.forEach(function (f, i) {
      var pren = i < si + (vuelven | 0); f.tx = PX + (i % col - (Math.min(col, n) - 1) / 2) * an; f.tz = PZ + ((fil - 1) / 2 - (i / col | 0)) * al; var nace = !f.sm && i < n; if (nace) { f.x = f.tx; f.y = PY - 1.2; f.z = f.tz + .5; f.s = 0; f.a = f.sem * 1.4; f.d = Math.min(.9, i * .016); }
      f.sm = i < n ? al : 0; f.lm = pren ? 1 : 0; f.hu = huecos && !pren ? 1 : 0; var cae = !!caidas && !pren && i < n; if (cae && !f.cae) { f.vx = f.sem * 2.4; f.vy = -.8 - Math.abs(f.sem) * 3.4; f.vz = .5 + Math.random() * .7; f.d = Math.random() * .8; f.gi = f.sem * 7; } if (!cae && f.cae) f.d = i * .05 % .6; f.cae = cae; if (!cae) f.am = f.sem * .07;
    });
  }
  function hoja(f, t) {
    var fl = f.cae && f.z <= cu[4].z + .06, p = pp(f.x, f.y, f.z), k = esc(f.y), s = k * f.s * .86, an = s * .72; if (s < 1.5) return; g.save(); g.translate(p[0], p[1]);
    if (fl) { g.transform(1, 0, .0, .2, 0, 0); g.rotate(f.a); } else { g.rotate(f.a); if (f.cae) g.scale(1, .35 + .65 * Math.abs(Math.cos(t * 4 + f.sem * 9))); }
    var x = -an / 2, y = -s / 2; if (f.hu) { g.globalAlpha = .75; g.strokeStyle = '#8fa0ff'; g.lineWidth = Math.max(1, s * .02); g.setLineDash([s * .1, s * .07]); g.strokeRect(x + 1, y + 1, an - 2, s - 2); g.restore(); return; }
    var l = f.l, cR = Math.round(52 + l * 203), cG = Math.round(64 + l * 180), cB = Math.round(108 + l * 112); if (l > .3) { g.shadowColor = 'rgba(255,214,160,' + .75 * l + ')'; g.shadowBlur = s * .4; } else { g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = s * .1; g.shadowOffsetY = s * .04; }
    g.fillStyle = 'rgb(' + cR + ',' + cG + ',' + cB + ')'; g.fillRect(x, y, an, s); g.shadowBlur = 0; g.shadowOffsetY = 0; g.fillStyle = l > .5 ? 'rgba(20,26,60,.8)' : 'rgba(10,14,32,.7)';
    if (s > 16) { g.fillRect(x + an * .14, y + s * .13, an * .4, s * .06); g.globalAlpha = .5; for (var i = 0; i < 4; i++) g.fillRect(x + an * .14, y + s * (.3 + i * .09), an * (i === 3 ? .42 : .7), Math.max(1, s * .025)); g.globalAlpha = 1; if (txt && s > 26) { g.font = '600 ' + Math.min(s * .2, an / txt.length * 1.45) + 'px Sora,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, s * .3); } } g.restore();
  }

  /* ---- fila de pedidos en el garaje e indicador en Finanzas ---- */
  var cola = { n: 0, v: 0 }, med = { a: 0, b: 0, va: 0, vb: 0, on: 0, von: 0 };
  function dibCola(t) { if (cola.v < .02) return; var c = cu[7], k = esc(c.y + .3); for (var i = 0; i < Math.ceil(cola.v); i++) { var al = Math.min(1, cola.v - i), s = k * .34, p = pp(c.x - w / 2 + .3 + i * .41, c.y + .1, c.z + .62 + .035 * Math.sin(t * 2 + i)); g.globalAlpha = al; g.fillStyle = i < 3 ? '#e6eaff' : '#ff8a7a'; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 6; g.beginPath(); rr(p[0] - s / 2, p[1] - s * .62, s, s * 1.24, s * .12); g.fill(); g.shadowBlur = 0; g.fillStyle = 'rgba(16,20,44,.75)'; g.fillRect(p[0] - s * .3, p[1] - s * .36, s * .6, s * .1); g.fillRect(p[0] - s * .3, p[1] - s * .1, s * .42, s * .08); } g.globalAlpha = 1; }
  function dibMed() { if (med.von < .02) return; var c = cu[1], a = pp(c.x - 1.85, 4.1 + c.y, c.z + 2.9), b = pp(c.x + 1.85, 4.1 + c.y, c.z + 1.05), x = a[0], y = a[1], an = b[0] - a[0], al = b[1] - a[1], mx = Math.max(med.va, med.vb, 1); g.globalAlpha = med.von; g.fillStyle = 'rgba(7,10,26,.93)'; rr2(x, y, an, al, an * .02); g.fill();
    var B = [[med.va, '#5b73ff', 'Hoy']]; if (med.b) B.push([med.vb, '#ffe2b8', 'Meta']); B.forEach(function (q, i) { var bw = an * .24, bx = x + an * (B.length > 1 ? .2 + i * .36 : .38), bh = al * .62 * Math.sqrt(q[0] / mx); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(bx, y + al * .14, bw, al * .66); g.fillStyle = q[1]; g.shadowColor = q[1]; g.shadowBlur = an * .03; g.fillRect(bx, y + al * .8 - bh, bw, bh); g.shadowBlur = 0; g.fillStyle = '#b9bfd3'; g.font = '500 ' + al * .1 + 'px Manrope,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(q[2], bx + bw / 2, y + al * .94); }); g.globalAlpha = 1; }
  function rr(x, y, a, b, r) { g.moveTo(x + r, y); g.arcTo(x + a, y, x + a, y + b, r); g.arcTo(x + a, y + b, x, y + b, r); g.arcTo(x, y + b, x, y, r); g.arcTo(x, y, x + a, y, r); g.closePath(); } function rr2(x, y, a, b, r) { g.beginPath(); rr(x, y, a, b, r); }

  /* ---- letrero ---- */
  function nombre(t) { nom = (t || '').trim().toUpperCase().slice(0, 34); E.placa = nom ? 1 : 0; }
  function letrero() { if (pls < .01 || !nom) return; var p = pp(-(w + mu) / 2, -.1, z0 + 3 * (h + lo) + .67), k = esc(-.1), s = k * .74, sp = nom.length < 14 ? .22 : .1; var vis = Math.max(ultima === 'auto' ? 0 : 1 - cerca, Math.min(1, Math.max(0, (p[1] - 168) / 24))); if (vis < .02) return; g.save(); g.globalAlpha = pls * vis; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 ' + s + 'px Sora,sans-serif'; try { g.letterSpacing = s * sp + 'px'; } catch (e) {} var a = g.measureText(nom).width, mx = k * 8.3; if (a > mx) { s *= mx / a; g.font = '600 ' + s + 'px Sora,sans-serif'; try { g.letterSpacing = s * sp + 'px'; } catch (e) {} } g.fillStyle = '#ffffff'; g.shadowColor = '#5b7bff'; g.shadowBlur = s * .9; g.fillText(nom, p[0] + s * sp / 2, p[1] + s * .04); g.shadowBlur = s * .3; g.fillText(nom, p[0] + s * sp / 2, p[1] + s * .04); try { g.letterSpacing = '0px'; } catch (e) {} g.restore(); }

  /* al acercarse a Dirección o Sistemas, el letrero queda detrás del título: se oscurece */
  var cerca = 0, tapa = 0;
  function velo() { var a = tapa; if (a < .02) return; var q = g.createLinearGradient(0, 0, 0, 214); q.addColorStop(0, 'rgba(5,6,10,' + .94 * a + ')'); q.addColorStop(.74, 'rgba(5,6,10,' + .9 * a + ')'); q.addColorStop(1, 'rgba(5,6,10,0)'); g.fillStyle = q; g.fillRect(0, 0, W, 214); }

  /* ---- conexiones: cada departamento baja por la estructura y termina en el auto ---- */
  function camino(i) { var c = cu[i], zb = c.z - lo / 2, lado = c.c === 0 ? -1 : c.c === 2 ? 1 : (i === 7 ? 0 : i === 3 ? 1 : -1), xm = lado * (w + mu) / 2 + (i % 4 - 1.5) * .05, P = [[c.x, c.y - .12, zb]]; if (lado) P.push([xm, c.y - .12, zb]); var x2 = xm * (DI - 1.55) / (DI - .12); if (c.f && lado) P.push([x2, -1.55, z0 + h - .12]); P.push([lado ? (c.f ? x2 : xm) : c.x, -1.55, .1]); P.push([lado * 1.9, YA + 1.0, .0]); return P; }
  function conexiones(t) {
    var vis = false; mods.forEach(function (o, i) { if (o.con < .01) return; vis = true; var P = camino(i), lar = [], tot = 0; for (var q = 1; q < P.length; q++) { var d = Math.hypot(P[q][0] - P[q - 1][0], P[q][1] - P[q - 1][1], P[q][2] - P[q - 1][2]); lar.push(d); tot += d; }
      var en = function (a) { a *= tot; for (var q = 0; q < lar.length; q++) { if (a <= lar[q] || q === lar.length - 1) { var u = lar[q] ? Math.min(1, a / lar[q]) : 0; var A = P[q], B = P[q + 1] || A; return pp(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u); } a -= lar[q]; } };
      var k = esc(0), lw = Math.max(1.4, k * .035); g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (q = 0; q <= 48; q++) { var p = en(q / 48 * o.con); q ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.strokeStyle = 'rgba(143,160,255,.9)'; g.shadowColor = '#5b73ff'; g.shadowBlur = k * .3; g.lineWidth = lw * .8; g.stroke(); g.shadowBlur = 0;
      if (o.con > .98 && !quieto) { p = en((t * .26 + i * .13) % 1); var rd = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], k * .2); rd.addColorStop(0, 'rgba(255,255,255,1)'); rd.addColorStop(.3, 'rgba(190,203,255,.7)'); rd.addColorStop(1, 'rgba(143,160,255,0)'); g.fillStyle = rd; g.beginPath(); g.arc(p[0], p[1], k * .2, 0, 7); g.fill(); } });
  }

  /* ---- el auto: el negocio. Su preparación depende de cuántas áreas funcionan ---- */
  var YA = -6.4, CAPA = { x: .125, y: .645, w: .75, h: .18 }, IM = {}, auto = { p: 0, a: [1, 0, 0], d: 0, v: 0, va: 0, vuelta: 0, on: 0 };
  ['prep', 'medio', 'on', 'alba'].forEach(function (n) { var m = new Image(); m.onload = m.onerror = function () { cargadas++; if (avisa) avisa(cargadas / total); }; m.src = 'assets/auto-' + n + '.webp'; IM[n] = m; });
  function pinta(m, al, dx, est) { al *= 1 - cerca; if (al < .01 || !m.naturalWidth) return; var a = pu(CAPA.x, CAPA.y), b = pu(CAPA.x + CAPA.w, CAPA.y + CAPA.h); g.globalAlpha = al; g.drawImage(m, a[0] + dx - (est || 0), a[1], b[0] - a[0] + (est || 0), b[1] - a[1]); }
  function dibAuto(t, dt) {
    var n = 0; mods.forEach(function (o) { n += o.meta >= .5 ? 1 : 0; }); auto.p = n / 8; var et = auto.on === 2 || n === 8 ? 2 : n >= 4 ? 1 : 0;
    for (var i = 0; i < 3; i++) auto.a[i] = dt ? sv(auto.a[i], i === et ? 1 : 0, dt, i === et ? 3.2 : 2.2) : i === et ? 1 : 0;
    var ap = E.alba, an = pu(1, 0)[0] - pu(0, 0)[0], dx = 0, est = 0;
    if (auto.on !== 3) auto.vuelta = 0; if (auto.on === 2) { auto.va += dt * (auto.va < .06 ? .09 : 1.15); auto.d += auto.va * dt; dx = auto.d * an; est = auto.va * an * .07; if (auto.d > 1.7) return; }
    else if (auto.on === 3) { auto.vuelta += dt; var q = auto.vuelta % 9 - 2.4; if (quieto || q < 0 || q > 1) return; dx = (-1.5 + 3 * q) * an; est = an * .16; auto.a[2] = 1; auto.a[0] = auto.a[1] = 0; ap = 1; }
    var liso = est > 3 ? 4 : 1, listo = auto.a[2];
    if (auto.a[0] > .01) { pinta(IM.prep, auto.a[0] * (listo > .5 ? 1 - listo : 1), 0); } if (auto.a[1] > .01) pinta(IM.medio, auto.a[1] * (listo > .5 ? 1 - listo : 1), 0);
    if (listo > .01) for (i = liso - 1; i >= 0; i--) { var f = liso > 1 ? (i ? .22 : .9) : 1, x = dx - i * est * .4; if (!quieto && auto.on !== 2 && listo > .9) x += Math.sin(t * 38) * .12 * E.vida; pinta(IM.on, listo * (1 - ap * .999) * f, x, est); pinta(IM.alba, listo * ap * f, x, est); }
    g.globalAlpha = 1;
  }

  /* ---- cuadro a cuadro ---- */
  var sv = function (a, b, dt, v) { return a + (b - a) * (1 - Math.exp(-dt * v)); };
  /* ---- la pista: 24 cuadros en bucle, con cámara que vibra ---- */
  var pc = document.createElement('canvas'), pg = pc.getContext('2d'), PF = [], pOn = false, pT = 0; pc.className = 'pista'; host.appendChild(pc);
  function precarga() { if (PF.length) return; for (var i = 0; i < 24; i++) { var m = new Image(); m.decoding = 'async'; m.src = 'assets/pista-' + (i < 10 ? '0' : '') + i + '.webp'; PF.push(m); } }
  function dibPista(t, dt) {
    if (!pOn) return; pT += dt; var m = PF[quieto ? 5 : Math.floor(pT * 24) % 24]; if (!m || !m.naturalWidth) return; var p = Math.min(2, R.getPixelRatio()), w0 = Math.round(W * p), h0 = Math.round(H * p); if (pc.width !== w0 || pc.height !== h0) { pc.width = w0; pc.height = h0; }
    var ver = w0 / h0 < .7, z = Math.max(w0 / m.naturalWidth, h0 * (ver ? .85 : 1) / m.naturalHeight) * (1.02 + Math.min(.05, pT * .005)), a = m.naturalWidth * z, b = m.naturalHeight * z, v = quieto ? 0 : h0 * .0015, X = Math.max(w0 - a, Math.min(0, w0 / 2 - a * .487)) + Math.sin(t * 47) * v, Y = ver ? -v * 3 : (h0 - b) * .5; Y += (Math.sin(t * 61) + Math.sin(t * 29)) * v;
    pg.drawImage(m, X, Y, a, b); if (ver) { var gr = pg.createLinearGradient(0, h0 * .66, 0, h0 * .84); gr.addColorStop(0, 'rgba(14,15,28,0)'); gr.addColorStop(1, 'rgb(14,15,28)'); pg.fillStyle = gr; pg.fillRect(0, h0 * .66, w0, h0 * .34); }
    /* estelas sobre el asfalto */
    if (!quieto) for (var i = 0; i < 16; i++) { var f = (i * .618) % 1, vel = 1.6 + f * 1.5, x = 1.3 - (pT * vel + i * .37) % 1.7, y0 = (ver ? .6 : .67) + Math.pow((i * .381) % 1, 1.5) * .33, lg = (.12 + f * .2) * w0 * 1.3; pg.globalAlpha = .05 + .09 * f; pg.strokeStyle = i % 3 ? '#c9d3ff' : '#ffd9b0'; pg.lineWidth = h0 * (.0008 + (y0 - .64) * .006); pg.beginPath(); pg.moveTo(x * w0, y0 * h0); pg.lineTo(x * w0 + lg, y0 * h0 + lg * .07); pg.stroke(); } pg.globalAlpha = 1;
  }
  var ant = 0, suma = 0, cuadros = 0, nivel = 0, visible = true, alCuadro = null;
  function dibujar(t, dt) {
    rat.x = sv(rat.x, rat.mx, dt, 3); rat.y = sv(rat.y, rat.my, dt, 3); var mv = quieto ? 0 : 1;
    mods.forEach(function (o, i) {
      o.v = sv(o.v, o.meta, dt, o.meta > o.v ? 3.6 : 3); o.mal = sv(o.mal, o.malM, dt, 3); o.eq = sv(o.eq, o.eqM, dt, 2.2); o.con = quieto ? o.conM : o.con + Math.max(-dt * 1.6, Math.min(dt * 1.1, o.conM - o.con)); var p = 1;
      if (o.chispa > 0) { o.chispa -= dt; p = quieto ? 1 : Math.sin(o.chispa * 71) + Math.sin(o.chispa * 113) > -.3 ? 1 : .3; } else if (o.v > .04 && o.v < .36 && !quieto) p = Math.sin(t * 9 + i * 4) + Math.sin(t * 23 + i) > 1.6 ? .55 : 1;
      U.L.value[i] = o.v * p; U.P.value[i] = o.eq; U.M.value[i] = o.mal;
    });
    U.alba.value = E.alba; U.t.value = t % 1000; U.fr.value.x = H / W / PR; U.cam.value.set(cam.x, cam.y, cam.w, cam.sy);
    /* el interior se desplaza con la cámara: da la perspectiva al acercarse */
    U.par.value.set((cam.x - .5) * .012 * Math.min(1, 1.2 - cam.w * .6) + (Math.sin(t * .23) * .0014 + rat.x * .004) * mv, ((cam.y - .52) * .008 * Math.min(1, 1.2 - cam.w * .6) + (Math.sin(t * .31) * .0008 + rat.y * .003) * mv));
    pls = sv(pls, E.placa, dt, 2.2); cola.v = sv(cola.v, cola.n, dt, 4); med.va = sv(med.va, med.a, dt, 7); med.vb = sv(med.vb, med.b, dt, 7); med.von = sv(med.von, med.on, dt, 5);
    R.render(S, C); var p = cv.width / W; g.setTransform(p, 0, 0, p, 0, 0); g.clearRect(0, 0, W, H);
    dibMed(); F.forEach(function (f) { if (f.d > 0) { f.d -= dt; } else { f.s = sv(f.s, f.sm, dt, 8); f.l = sv(f.l, f.lm, dt, 5); if (f.cae) { var pi = cu[4].z + .04; if (f.z > pi) { f.vz -= 3.2 * dt; f.vz *= 1 - dt * .9; f.vx *= 1 - dt * .6; f.x = Math.max(PX - 2, Math.min(PX + 2, f.x + (f.vx + Math.sin(t * 3 + f.sem * 9) * .5) * dt)); f.y = Math.max(.15, f.y + f.vy * dt); f.z += f.vz * dt; f.a += f.gi * dt * .5; if (f.z <= pi) { f.z = pi; f.vx = f.vy = 0; } } } else { f.x = sv(f.x, f.tx, dt, 5); f.y = sv(f.y, PY, dt, 5); f.z = sv(f.z, f.tz, dt, 5); f.a = sv(f.a, f.am, dt, 6); } } if (f.s > .01) hoja(f, t); });
    conexiones(t); dibCola(t); cerca = sv(cerca, FRANJA[ultima] ? 0 : 1, dt, 6); tapa = sv(tapa, ultima === 0 || ultima === 3 ? 1 : 0, dt, 4); dibAuto(t, dt); letrero(); velo();
  }
  function paso(ms) {
    var t = ms / 1000, dt = Math.min(.05, t - ant); if (ant && visible) { suma += t - ant; if (++cuadros === 50) { if (suma / 50 > .027 && nivel < 3) { nivel++; R.setPixelRatio(Math.min(dpr0, [2, 1.5, 1.2, 1][nivel])); medir(); } suma = cuadros = 0; } }
    ant = t; if (!visible) return; dibujar(t, dt); dibPista(t, dt); if (alCuadro) alCuadro();
  }
  new ResizeObserver(medir).observe(host); medir(); Object.assign(cam, encuadre('lejos')); R.setAnimationLoop(paso);
  document.addEventListener('visibilitychange', function () { visible = !document.hidden; ant = 0; });
  R.domElement.addEventListener('webglcontextlost', function (e) { e.preventDefault(); host.classList.add('sin-3d'); }); R.domElement.addEventListener('webglcontextrestored', function () { host.classList.remove('sin-3d'); });

  return {
    E: E, ir: ir, nombre: nombre, precio: precio, fichas: fichas,
    carga: function (f) { avisa = f; f(cargadas / total); },
    luz: function (i, v) { var o = mods[i]; if (v > o.meta + .2) o.chispa = .5; o.meta = v; },
    equipo: function (i, si) { mods[i].eqM = si ? 1 : 0; },
    conectar: function (i, si) { mods[i].conM = si ? 1 : 0; },
    freno: function (i, si) { mods[i].malM = si ? 1 : 0; },
    cola: function (n) { cola.n = n; },
    medidor: function (a, b) { med.on = a == null ? 0 : 1; if (a != null) { med.a = a; med.b = b || 0; } },
    pantalla: function (i) { var k = rect[i], a = pu(k.x, k.y), b = pu(k.z, k.w); return { x: a[0], y: a[1], an: b[0] - a[0], al: b[1] - a[1] }; },
    foto: function (toma, notas, alba, malo, an, al, equipo) {
      var G = { m: mods.map(function (o) { return Object.assign({}, o); }), c: Object.assign({}, cam), a: E.alba, p: pls, W: W, H: H, pr: R.getPixelRatio(), f: F.map(function (f) { return f.s; }), co: cola.v, md: med.von }, r = 1.5;
      mods.forEach(function (o, i) { o.v = o.meta = notas[i]; o.eq = o.eqM = equipo && equipo[i] ? 1 : 0; o.mal = o.malM = i === malo ? 1 : 0; o.con = o.conM = 0; o.chispa = 0; if (o.v < .36 && o.v > .04) o.v = o.meta = .37; }); F.forEach(function (f) { f.s = 0; }); E.alba = alba; pls = E.placa; cola.v = 0; med.von = 0; var u = '';
      R.setPixelRatio(r); W = an; H = al; R.setSize(an, al, false); cv.width = an * r; cv.height = al * r; var k = rect[toma]; Object.assign(cam, k ? { x: cen[toma][0], y: cen[toma][1], w: Math.min((k.z - k.x) * 1.02, (k.w - k.y) * PR * an / al * 1.0), sy: .5 } : { x: .5, y: .505, w: Math.max(.86, .56 * PR * an / al), sy: .5 }); var ao = auto.on, aa = auto.a.slice(), ce = cerca, ta = tapa, ul = ultima; auto.on = 0; cerca = tapa = 0; ultima = 'todo'; var dv = cola.n, dm = med.on, sm = F.map(function (f) { return f.sm; }); cola.n = 0; med.on = 0; F.forEach(function (f) { f.sm = 0; });
      dibujar(ant || 1, 0); auto.on = ao; auto.a = aa; cerca = ce; tapa = ta; ultima = ul; try { var o = document.createElement('canvas'); o.width = an * r; o.height = al * r; var x = o.getContext('2d'); x.drawImage(R.domElement, 0, 0); x.drawImage(cv, 0, 0); u = o.toDataURL('image/jpeg', .84); } catch (e) {}
      F.forEach(function (f, i) { f.s = G.f[i]; f.sm = sm[i]; }); cola.n = dv; cola.v = G.co; med.on = dm; med.von = G.md; mods.forEach(function (o, i) { Object.assign(o, G.m[i]); }); E.alba = G.a; pls = G.p; W = G.W; H = G.H; R.setPixelRatio(G.pr); medir(); Object.assign(cam, G.c); return u;
    },
    /* 0 en el box, 2 arranca y sale a la pista, 3 ya está compitiendo */
    sale: function (k) { if (k === 2) { if (auto.on !== 2) { auto.d = 0; auto.va = 0; } } auto.on = k; },
    precarga: precarga, pista: function (si) { si = !!si && PF.length && PF.every(function (m) { return m.complete && m.naturalWidth; }); if (si && !pOn) pT = 0; pOn = !!si; pc.classList.toggle('on', pOn); },
    pausa: function (p) { visible = !p; ant = 0; }, alCuadro: function (f) { alCuadro = f; }
  };
};
