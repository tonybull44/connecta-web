/* CONNECTA — escenas 3D propias (Three.js r128, sin modelos externos).
   Tres escenas:
   - Network: el hero. Puntos sueltos que se ordenan en una red conectada.
   - Glass: objetos de vidrio azul para cada división (brillo de borde con shader).
   - Areas: la red de 5 áreas del diagnóstico, que se enciende con cada respuesta.
   Todas pausan fuera de pantalla, respetan prefers-reduced-motion y, sin WebGL,
   dejan el póster borroso de CSS. */
(function () {
  'use strict';
  var THREE = window.THREE;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 760px)').matches;

  function hasGL() {
    try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); }
    catch (e) { return false; }
  }

  /* Base común: renderizador, cámara, tamaño del contenedor, pausa fuera de pantalla */
  function Stage(el, fov) {
    var r = new THREE.WebGLRenderer({ antialias: !small, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
    r.setClearColor(0x000000, 0);
    el.appendChild(r.domElement);
    var scene = new THREE.Scene();
    var cam = new THREE.PerspectiveCamera(fov || 40, 1, 0.1, 100);
    var st = { r: r, scene: scene, cam: cam, el: el, visible: true, tick: null, clock: new THREE.Clock() };
    function size() {
      var w = el.clientWidth || 1, h = el.clientHeight || 1;
      r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    }
    var ro = new ResizeObserver(size); ro.observe(el); size();
    var io = new IntersectionObserver(function (ents) { st.visible = ents[0].isIntersecting; }, { rootMargin: '120px' });
    io.observe(el);
    document.addEventListener('visibilitychange', function () { if (document.hidden) st.visible = false; });
    r.domElement.addEventListener('webglcontextlost', function (e) { e.preventDefault(); r.setAnimationLoop(null); el.classList.remove('is-ready'); });
    st.start = function () {
      var last = 0;
      r.setAnimationLoop(function () {
        if (!st.visible) return;
        var t = st.clock.getElapsedTime(); var dt = Math.min(t - last, 0.05); last = t;
        if (st.tick) st.tick(t, dt);
        r.render(scene, cam);
        if (reduce) r.setAnimationLoop(null); /* con movimiento reducido: un cuadro quieto */
      });
      requestAnimationFrame(function () { el.classList.add('is-ready'); });
    };
    return st;
  }

  function dotTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(.25, 'rgba(200,210,255,.85)');
    grd.addColorStop(.6, 'rgba(91,115,255,.25)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    var t = new THREE.CanvasTexture(c); return t;
  }

  var pointer = { x: 0, y: 0 };
  window.addEventListener('pointermove', function (e) {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  /* ---------------- Hero: la red que se conecta ---------------- */
  function Network(el) {
    if (!THREE || !hasGL()) return null;
    var st = Stage(el, 38);
    st.cam.position.set(0, 0, 9);
    var N = small ? 360 : 760;
    var start = new Float32Array(N * 3), goal = new Float32Array(N * 3), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), delay = new Float32Array(N);
    var golden = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < N; i++) {
      /* destino: esfera de Fibonacci con relieve suave → una red ordenada */
      var y = 1 - (i / (N - 1)) * 2, rad = Math.sqrt(1 - y * y), th = golden * i;
      var R = 2.6 + 0.25 * Math.sin(th * 3.0 + y * 4.0);
      goal[i * 3] = Math.cos(th) * rad * R; goal[i * 3 + 1] = y * R * .92; goal[i * 3 + 2] = Math.sin(th) * rad * R;
      /* inicio: puntos sueltos por todo el cuadro */
      start[i * 3] = (Math.random() - .5) * 22; start[i * 3 + 1] = (Math.random() - .5) * 12; start[i * 3 + 2] = (Math.random() - .5) * 10 - 2;
      var b = 0.45 + Math.random() * 0.55, hub = Math.random() < 0.06;
      col[i * 3] = hub ? 1 : 0.42 * b; col[i * 3 + 1] = hub ? 1 : 0.5 * b; col[i * 3 + 2] = hub ? 1 : 1 * b;
      delay[i] = Math.random() * 0.45;
    }
    pos.set(start);
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var pts = new THREE.Points(g, new THREE.PointsMaterial({ size: small ? 0.11 : 0.09, map: dotTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));

    /* conexiones: cada punto con sus 2 vecinos más cercanos en la forma final */
    var pairs = [];
    for (var a = 0; a < N; a++) {
      var best = [-1, -1], bd = [1e9, 1e9];
      for (var c = 0; c < N; c++) {
        if (c === a) continue;
        var dx = goal[a * 3] - goal[c * 3], dy = goal[a * 3 + 1] - goal[c * 3 + 1], dz = goal[a * 3 + 2] - goal[c * 3 + 2];
        var d = dx * dx + dy * dy + dz * dz;
        if (d < bd[0]) { bd[1] = bd[0]; best[1] = best[0]; bd[0] = d; best[0] = c; }
        else if (d < bd[1]) { bd[1] = d; best[1] = c; }
      }
      for (var k = 0; k < 2; k++) if (best[k] > a) pairs.push(a, best[k]);
    }
    var lpos = new Float32Array(pairs.length * 3);
    var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lpos, 3));
    var lmat = new THREE.LineBasicMaterial({ color: 0x5b73ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    var lines = new THREE.LineSegments(lg, lmat);

    var group = new THREE.Group(); group.add(pts); group.add(lines);
    group.position.x = small ? 0 : 2.2;
    st.scene.add(group);

    var api = { progress: reduce ? 1 : 0, scroll: 0 };
    function ease(x) { return 1 - Math.pow(1 - x, 3); }
    function place() {
      for (var i = 0; i < N; i++) {
        var p = ease(Math.min(1, Math.max(0, (api.progress - delay[i]) / (1 - 0.45))));
        for (var j = 0; j < 3; j++) pos[i * 3 + j] = start[i * 3 + j] + (goal[i * 3 + j] - start[i * 3 + j]) * p;
      }
      g.attributes.position.needsUpdate = true;
      for (var q = 0; q < pairs.length; q++) { var s = pairs[q] * 3; lpos[q * 3] = pos[s]; lpos[q * 3 + 1] = pos[s + 1]; lpos[q * 3 + 2] = pos[s + 2]; }
      lg.attributes.position.needsUpdate = true;
      lmat.opacity = Math.max(0, (api.progress - 0.55) / 0.45) * 0.32;
    }
    var rx = 0, ry = 0, settled = false;
    st.tick = function (t) {
      if (!settled) { place(); if (api.progress >= 1) settled = true; }
      rx += ((pointer.y * 0.18) - rx) * 0.04; ry += ((pointer.x * 0.3) - ry) * 0.04;
      group.rotation.y = t * 0.06 + ry + api.scroll * 1.4;
      group.rotation.x = 0.15 + rx;
      st.cam.position.z = 9 - api.scroll * 2.5;
      pts.material.opacity = 1 - api.scroll * 0.6;
    };
    place();
    st.start();
    api.play = function (gsap) {
      if (reduce || !gsap) { api.progress = 1; return; }
      gsap.to(api, { progress: 1, duration: 3.2, ease: 'power2.inOut', delay: 0.2, onUpdate: function () { settled = false; } });
    };
    return api;
  }

  /* ---------------- Vidrio azul con brillo de borde ---------------- */
  var glassVS = 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
  var glassFS = 'uniform vec3 uDeep; uniform vec3 uRim; uniform float uPow; uniform float uGain; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPow); vec3 c = mix(uDeep, uRim, f); gl_FragColor = vec4(c, clamp(f * uGain + 0.05, 0.0, 1.0)); }';
  function glassMat(gain) {
    return new THREE.ShaderMaterial({
      vertexShader: glassVS, fragmentShader: glassFS, transparent: true, depthWrite: false,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uDeep: { value: new THREE.Color(0x0b1240) }, uRim: { value: new THREE.Color(0xb8c4ff) }, uPow: { value: 2.2 }, uGain: { value: gain || 1.1 } }
    });
  }
  function withEdges(geo, op) {
    var grp = new THREE.Group();
    grp.add(new THREE.Mesh(geo, glassMat()));
    var e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 22), new THREE.LineBasicMaterial({ color: 0x8fa0ff, transparent: true, opacity: op == null ? 0.35 : op, depthWrite: false, blending: THREE.AdditiveBlending }));
    grp.add(e); return grp;
  }
  function floorGlow() {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d'), grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(91,115,255,.55)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    var m = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.x = -Math.PI / 2; m.position.y = -1.55; return m;
  }

  var builders = {
    /* Creadores: un cristal que descompone la luz → una idea que se vuelve oportunidad */
    creadores: function (root) {
      var g = new THREE.OctahedronGeometry(1.05, 0); g.scale(1, 1.45, 1);
      var crystal = withEdges(g, 0.55); root.add(crystal);
      var sparks = new THREE.Group();
      for (var i = 0; i < 26; i++) {
        var s = new THREE.Mesh(new THREE.SphereGeometry(0.018 + Math.random() * 0.02, 8, 8), new THREE.MeshBasicMaterial({ color: i % 5 ? 0x8fa0ff : 0xffffff, transparent: true, opacity: .9, blending: THREE.AdditiveBlending }));
        var a = Math.random() * Math.PI * 2, r = 1.5 + Math.random() * 0.9;
        s.userData = { a: a, r: r, y: (Math.random() - .5) * 2.4, sp: 0.15 + Math.random() * 0.35 };
        sparks.add(s);
      }
      root.add(sparks);
      return function (t) {
        crystal.rotation.y = t * 0.35; crystal.position.y = Math.sin(t * 0.9) * 0.08;
        sparks.children.forEach(function (s) { var u = s.userData, a = u.a + t * u.sp; s.position.set(Math.cos(a) * u.r, u.y + Math.sin(t + u.a) * 0.15, Math.sin(a) * u.r); });
      };
    },
    /* Comunicación: una señal que se expande en anillos → posicionamiento y demanda */
    comunicacion: function (root) {
      var core = withEdges(new THREE.SphereGeometry(0.42, 32, 20), 0.12); root.add(core);
      var rings = [];
      for (var i = 0; i < 4; i++) {
        var ring = withEdges(new THREE.TorusGeometry(0.8, 0.035, 12, 120), 0.0);
        ring.rotation.x = Math.PI / 2.3; root.add(ring); rings.push(ring);
      }
      return function (t) {
        core.rotation.y = t * 0.4;
        rings.forEach(function (ring, i) {
          var k = ((t * 0.28) + i / rings.length) % 1;
          var s = 0.7 + k * 1.9; ring.scale.set(s, s, s);
          ring.children[0].material.uniforms.uGain.value = 1.4 * (1 - k);
          ring.rotation.z = t * 0.1 + i;
        });
      };
    },
    /* Agentes: un nudo que corre sin parar → sistemas y automatización */
    agentes: function (root) {
      var knot = withEdges(new THREE.TorusKnotGeometry(0.85, 0.24, small ? 120 : 200, 22, 2, 3), 0.08); root.add(knot);
      var tracer = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      var curve = new THREE.TorusKnotGeometry(0.85, 0.0001, 400, 3, 2, 3).attributes.position;
      root.add(tracer);
      return function (t) {
        knot.rotation.y = t * 0.25; knot.rotation.x = Math.sin(t * 0.3) * 0.25;
        var idx = Math.floor((t * 60) % (curve.count / 4)) * 4;
        var v = new THREE.Vector3(curve.getX(idx), curve.getY(idx), curve.getZ(idx)).applyEuler(knot.rotation);
        tracer.position.copy(v);
      };
    },
    /* Arquitectos: losas que se apilan con orden → la estructura del fundador */
    arquitectos: function (root) {
      var slabs = [];
      for (var i = 0; i < 4; i++) {
        var s = withEdges(new THREE.BoxGeometry(1.7 - i * 0.22, 0.16, 1.7 - i * 0.22), 0.5);
        root.add(s); slabs.push(s);
      }
      var pillar = withEdges(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 16), 0.2); root.add(pillar);
      return function (t) {
        root.rotation.y = t * 0.22;
        slabs.forEach(function (s, i) { s.position.y = -0.9 + i * 0.6 + Math.sin(t * 0.8 + i * 0.7) * 0.05; s.rotation.y = Math.sin(t * 0.3 + i) * 0.15; });
      };
    }
  };

  function Glass(el, kind) {
    if (!THREE || !hasGL() || !builders[kind]) return null;
    var st = Stage(el, 35);
    st.cam.position.set(0, 0.45, 6.2); st.cam.lookAt(0, 0, 0);
    var root = new THREE.Group(); st.scene.add(root); st.scene.add(floorGlow());
    var step = builders[kind](root);
    var tx = 0, ty = 0;
    st.tick = function (t) {
      tx += (pointer.x * 0.25 - tx) * 0.05; ty += (pointer.y * 0.15 - ty) * 0.05;
      root.parent.rotation.x = ty; root.parent.rotation.y = tx;
      step(t);
    };
    st.start();
    return st;
  }

  /* ---------------- Red de 5 áreas del diagnóstico ---------------- */
  function Areas(el, names) {
    if (!THREE || !hasGL()) return null;
    var st = Stage(el, 40);
    st.cam.position.set(0, 0, 8.4);
    var root = new THREE.Group(); st.scene.add(root);
    var tex = dotTexture();
    var nodes = [], R = small ? 2.1 : 2.3;
    var center = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false }));
    center.scale.set(0.9, 0.9, 1); root.add(center);
    for (var i = 0; i < names.length; i++) {
      var a = -Math.PI / 2 + i * (Math.PI * 2 / names.length);
      var spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0x3a4a9a, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
      spr.position.set(Math.cos(a) * R, -Math.sin(a) * R * 0.9 + 0.4, 0);
      spr.scale.set(0.7, 0.7, 1);
      spr.userData = { lit: 0, target: 0, weak: false, pulse: 0 };
      root.add(spr); nodes.push(spr);
    }
    /* líneas: cada área con el centro y con sus dos vecinas */
    var segs = [];
    nodes.forEach(function (n, i) { segs.push([n, center]); segs.push([n, nodes[(i + 1) % nodes.length]]); });
    var lp = new Float32Array(segs.length * 6), lc = new Float32Array(segs.length * 6);
    var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
    root.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    /* polvo de fondo */
    var M = small ? 160 : 320, dp = new Float32Array(M * 3);
    for (var d = 0; d < M; d++) { dp[d * 3] = (Math.random() - .5) * 16; dp[d * 3 + 1] = (Math.random() - .5) * 12; dp[d * 3 + 2] = -Math.random() * 6; }
    var dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    var dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.05, map: tex, color: 0x5b73ff, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending }));
    st.scene.add(dust);

    var dim = new THREE.Color(0x2a3470), lit = new THREE.Color(0x9fb0ff), white = new THREE.Color(0xffffff), weak = new THREE.Color(0xff8a7a), tmp = new THREE.Color();
    function frame() {
      /* en escritorio el panel va a la derecha: la red se centra en el espacio libre de la izquierda */
      var W = el.clientWidth, half = Math.tan(THREE.MathUtils.degToRad(st.cam.fov / 2)) * st.cam.position.z;
      if (W >= 900) { var f = 1 - (460 + Math.max(0.05 * W, 32) + 24) / W; root.position.set((f - 1) * half * st.cam.aspect, 0, 0); }
      else root.position.set(0, small ? 0.55 : 0.3, 0);
    }
    new ResizeObserver(frame).observe(el); frame();
    st.tick = function (t, dt) {
      root.rotation.y = Math.sin(t * 0.2) * 0.25 + pointer.x * 0.12;
      root.rotation.x = pointer.y * 0.08;
      dust.rotation.y = t * 0.01;
      nodes.forEach(function (n) {
        var u = n.userData; u.lit += (u.target - u.lit) * Math.min(1, dt * 4);
        u.pulse = Math.max(0, u.pulse - dt * 1.4);
        tmp.copy(dim).lerp(u.weak ? weak : lit, u.lit).lerp(white, u.pulse * 0.6);
        n.material.color.copy(tmp); n.material.opacity = 0.45 + u.lit * 0.5;
        var s = 0.7 + u.lit * 0.45 + u.pulse * 0.6 + Math.sin(t * 2 + n.position.x) * 0.03; n.scale.set(s, s, 1);
      });
      var total = 0; nodes.forEach(function (n) { total += n.userData.lit; });
      center.material.opacity = 0.35 + (total / nodes.length) * 0.6;
      segs.forEach(function (sg, k) {
        var A = sg[0].position, B = sg[1].position;
        lp.set([A.x, A.y, A.z, B.x, B.y, B.z], k * 6);
        var la = sg[0].userData.lit || 0, lb = sg[1] === center ? 1 : (sg[1].userData.lit || 0), v = Math.min(la, lb);
        var wk = sg[0].userData.weak || (sg[1].userData && sg[1].userData.weak);
        var c = wk && v > .5 ? [0.45, 0.2, 0.18] : [0.08 + v * 0.3, 0.1 + v * 0.36, 0.25 + v * 0.75];
        lc.set(c.concat(c), k * 6);
      });
      lg.attributes.position.needsUpdate = true; lg.attributes.color.needsUpdate = true;
    };
    st.start();
    return {
      light: function (i, v) { if (nodes[i]) { nodes[i].userData.target = v; nodes[i].userData.pulse = 1; } },
      mark: function (i, isWeak) { if (nodes[i]) nodes[i].userData.weak = !!isWeak; },
      reset: function () { nodes.forEach(function (n) { n.userData.target = 0; n.userData.weak = false; }); },
      screen: function (i) {
        if (!nodes[i]) return null;
        var v = nodes[i].position.clone().applyMatrix4(root.matrixWorld).project(st.cam);
        return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 };
      }
    };
  }

  window.ConnectaScenes = { Network: Network, Glass: Glass, Areas: Areas, reduce: reduce };
})();
