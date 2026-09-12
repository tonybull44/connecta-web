// ============================================================
// CONNECTA — hero WebGL: doble hélice de nodos y conexiones
// WebGL puro (sin librerías externas), shaders GLSL escritos a mano.
// Paleta: azul CONNECTA (var(--blue) / var(--blue-light) del CSS).
// ============================================================

(function () {
  'use strict';

  const canvas = document.getElementById('heroCanvas');
  const wrap = document.getElementById('heroCanvasWrap');
  if (!canvas || !wrap) return;

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // alpha:false — el canvas pinta su propio fondo oscuro opaco (evita
  // inconsistencias de compositing alfa entre navegadores en el glow aditivo).
  const gl =
    canvas.getContext('webgl', { alpha: false, antialias: true, depth: false }) ||
    canvas.getContext('experimental-webgl', { alpha: false, antialias: true, depth: false });

  if (!gl) {
    wrap.classList.add('is-fallback');
    return;
  }

  // ---------------------------------------------------------
  // Utilidades de matrices 4x4 (sin dependencias)
  // ---------------------------------------------------------
  function mat4Identity() {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }

  function mat4Multiply(a, b) {
    const out = new Float32Array(16);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function mat4Perspective(fovy, aspect, near, far) {
    const f = 1.0 / Math.tan(fovy / 2);
    const out = mat4Identity();
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) / (near - far);
    out[11] = -1;
    out[14] = (2 * far * near) / (near - far);
    out[15] = 0;
    return out;
  }

  function mat4Translate(x, y, z) {
    const out = mat4Identity();
    out[12] = x;
    out[13] = y;
    out[14] = z;
    return out;
  }

  function mat4RotateX(rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    const out = mat4Identity();
    out[5] = c; out[6] = s; out[9] = -s; out[10] = c;
    return out;
  }

  function mat4RotateY(rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    const out = mat4Identity();
    out[0] = c; out[2] = -s; out[8] = s; out[10] = c;
    return out;
  }

  // ---------------------------------------------------------
  // Física de resortes (para el parallax con el mouse)
  // ---------------------------------------------------------
  function createSpring(stiffness, damping) {
    return {
      value: 0,
      vel: 0,
      stiffness,
      damping,
      update(target) {
        const force = (target - this.value) * this.stiffness;
        this.vel = (this.vel + force) * this.damping;
        this.value += this.vel;
        return this.value;
      },
    };
  }

  const springRotY = createSpring(0.045, 0.86);
  const springRotX = createSpring(0.045, 0.86);

  // ---------------------------------------------------------
  // Shaders
  // ---------------------------------------------------------
  const LINE_VERT = `
    attribute vec3 aPosition;
    attribute float aPhase;
    uniform mat4 uModel;
    uniform mat4 uView;
    uniform mat4 uProj;
    uniform float uTime;
    varying float vGlow;
    varying float vDepth;
    void main() {
      vec4 world = uModel * vec4(aPosition, 1.0);
      vec4 viewPos = uView * world;
      gl_Position = uProj * viewPos;
      vDepth = -viewPos.z;
      vGlow = 0.55 + 0.45 * sin(uTime * 1.4 + aPhase * 6.2831853);
    }
  `;

  const LINE_FRAG = `
    precision mediump float;
    uniform vec3 uColor;
    varying float vGlow;
    varying float vDepth;
    void main() {
      float fog = clamp(1.0 - (vDepth - 4.5) / 8.5, 0.3, 1.0);
      float alpha = (0.55 + 0.35 * vGlow) * fog;
      gl_FragColor = vec4(uColor * (0.85 + 0.5 * vGlow), alpha);
    }
  `;

  const POINT_VERT = `
    attribute vec3 aPosition;
    attribute float aPhase;
    uniform mat4 uModel;
    uniform mat4 uView;
    uniform mat4 uProj;
    uniform float uTime;
    uniform float uBaseSize;
    varying float vGlow;
    void main() {
      vec4 world = uModel * vec4(aPosition, 1.0);
      vec4 viewPos = uView * world;
      gl_Position = uProj * viewPos;
      float glow = 0.55 + 0.45 * sin(uTime * 2.1 + aPhase * 6.2831853);
      vGlow = glow;
      float dist = max(-viewPos.z, 0.001);
      gl_PointSize = uBaseSize * (11.0 / dist) * (0.75 + 0.5 * glow);
    }
  `;

  const POINT_FRAG = `
    precision mediump float;
    uniform vec3 uColor;
    varying float vGlow;
    void main() {
      vec2 c = gl_PointCoord - vec2(0.5);
      float d = length(c);
      float alpha = smoothstep(0.5, 0.0, d);
      gl_FragColor = vec4(uColor * (0.85 + 0.5 * vGlow), alpha * (0.8 + 0.2 * vGlow));
    }
  `;

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createProgram(vertSrc, fragSrc) {
    const vert = compileShader(gl.VERTEX_SHADER, vertSrc);
    const frag = compileShader(gl.FRAGMENT_SHADER, fragSrc);
    if (!vert || !frag) return null;
    const program = gl.createProgram();
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    return program;
  }

  const lineProgram = createProgram(LINE_VERT, LINE_FRAG);
  const pointProgram = createProgram(POINT_VERT, POINT_FRAG);

  if (!lineProgram || !pointProgram) {
    wrap.classList.add('is-fallback');
    return;
  }

  // ---------------------------------------------------------
  // Geometría: doble hélice + travesaños ("base pairs") + nodos
  // ---------------------------------------------------------
  const SEGMENTS = 220;
  const TURNS = 3.2;
  const RADIUS = 1.55;
  const HEIGHT = 6.4;
  const RUNG_EVERY = 7;
  const NODE_EVERY = 14;

  const strandA = [];
  const strandB = [];
  const phaseA = [];
  const phaseB = [];
  const rungs = [];
  const rungPhase = [];
  const nodesA = [];
  const nodesAPhase = [];
  const nodesB = [];
  const nodesBPhase = [];

  for (let i = 0; i <= SEGMENTS; i++) {
    const t = i / SEGMENTS;
    const angle = t * TURNS * Math.PI * 2;
    const y = t * HEIGHT - HEIGHT / 2;

    const ax = RADIUS * Math.cos(angle);
    const az = RADIUS * Math.sin(angle);
    const bx = RADIUS * Math.cos(angle + Math.PI);
    const bz = RADIUS * Math.sin(angle + Math.PI);

    strandA.push(ax, y, az);
    strandB.push(bx, y, bz);
    phaseA.push(t * 3.0);
    phaseB.push(t * 3.0 + 0.5);

    if (i % RUNG_EVERY === 0) {
      rungs.push(ax, y, az, bx, y, bz);
      rungPhase.push(t * 3.0, t * 3.0);
    }
    if (i % NODE_EVERY === 0) {
      nodesA.push(ax, y, az);
      nodesAPhase.push(t * 3.0);
      nodesB.push(bx, y, bz);
      nodesBPhase.push(t * 3.0 + 0.5);
    }
  }

  function makeBuffer(data) {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return buf;
  }

  const buffers = {
    strandA: { pos: makeBuffer(strandA), phase: makeBuffer(phaseA), count: strandA.length / 3 },
    strandB: { pos: makeBuffer(strandB), phase: makeBuffer(phaseB), count: strandB.length / 3 },
    rungs: { pos: makeBuffer(rungs), phase: makeBuffer(rungPhase), count: rungs.length / 3 },
    nodesA: { pos: makeBuffer(nodesA), phase: makeBuffer(nodesAPhase), count: nodesA.length / 3 },
    nodesB: { pos: makeBuffer(nodesB), phase: makeBuffer(nodesBPhase), count: nodesB.length / 3 },
  };

  // ---------------------------------------------------------
  // Setup GL
  // ---------------------------------------------------------
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  gl.disable(gl.DEPTH_TEST);
  // #111111 (var(--black)) — mismo fondo que el resto del hero.
  gl.clearColor(0.0667, 0.0667, 0.0667, 1.0);

  const lineLoc = {
    aPosition: gl.getAttribLocation(lineProgram, 'aPosition'),
    aPhase: gl.getAttribLocation(lineProgram, 'aPhase'),
    uModel: gl.getUniformLocation(lineProgram, 'uModel'),
    uView: gl.getUniformLocation(lineProgram, 'uView'),
    uProj: gl.getUniformLocation(lineProgram, 'uProj'),
    uTime: gl.getUniformLocation(lineProgram, 'uTime'),
    uColor: gl.getUniformLocation(lineProgram, 'uColor'),
  };

  const pointLoc = {
    aPosition: gl.getAttribLocation(pointProgram, 'aPosition'),
    aPhase: gl.getAttribLocation(pointProgram, 'aPhase'),
    uModel: gl.getUniformLocation(pointProgram, 'uModel'),
    uView: gl.getUniformLocation(pointProgram, 'uView'),
    uProj: gl.getUniformLocation(pointProgram, 'uProj'),
    uTime: gl.getUniformLocation(pointProgram, 'uTime'),
    uColor: gl.getUniformLocation(pointProgram, 'uColor'),
    uBaseSize: gl.getUniformLocation(pointProgram, 'uBaseSize'),
  };

  const COLOR_PRIMARY = [0.169, 0.267, 0.827]; // #2B44D3
  const COLOR_ACCENT = [0.486, 0.561, 1.0]; // #7C8FFF

  function drawArray(program, loc, buf, mode, color, baseSize) {
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, buf.pos);
    gl.enableVertexAttribArray(loc.aPosition);
    gl.vertexAttribPointer(loc.aPosition, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, buf.phase);
    gl.enableVertexAttribArray(loc.aPhase);
    gl.vertexAttribPointer(loc.aPhase, 1, gl.FLOAT, false, 0, 0);

    gl.uniformMatrix4fv(loc.uModel, false, state.model);
    gl.uniformMatrix4fv(loc.uView, false, state.view);
    gl.uniformMatrix4fv(loc.uProj, false, state.proj);
    gl.uniform1f(loc.uTime, state.time);
    gl.uniform3fv(loc.uColor, color);
    if (baseSize !== undefined) gl.uniform1f(loc.uBaseSize, baseSize);

    gl.drawArrays(mode, 0, buf.count);
  }

  // ---------------------------------------------------------
  // Estado / interacción
  // ---------------------------------------------------------
  const state = {
    time: 0,
    model: mat4Identity(),
    view: mat4Translate(0, 0, -7.2),
    proj: mat4Perspective((42 * Math.PI) / 180, 1, 0.1, 30),
  };

  const mouse = { x: 0, y: 0 };
  const autoRotSpeed = prefersReducedMotion ? 0.03 : 0.16;

  function onPointerMove(clientX, clientY) {
    const rect = wrap.getBoundingClientRect();
    mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = ((clientY - rect.top) / rect.height) * 2 - 1;
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      onPointerMove(e.clientX, e.clientY);
    },
    { passive: true }
  );

  function resize() {
    const rect = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    state.proj = mat4Perspective((42 * Math.PI) / 180, w / h, 0.1, 30);
  }

  window.addEventListener('resize', resize, { passive: true });
  resize();

  let lastFrame = performance.now();

  function frame(now) {
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    state.time += dt;

    const targetRotY = state.time * autoRotSpeed + mouse.x * 0.35;
    const targetRotX = -0.18 + mouse.y * -0.22;
    const rotY = springRotY.update(targetRotY);
    const rotX = springRotX.update(targetRotX);

    state.model = mat4Multiply(mat4RotateY(rotY), mat4RotateX(rotX));

    gl.clear(gl.COLOR_BUFFER_BIT);

    // Travesaños ("base pairs") como hilos finos de conexión.
    drawArray(lineProgram, lineLoc, buffers.rungs, gl.LINES, COLOR_PRIMARY);

    // Cada hebra como un rastro denso de puntos luminosos ("tinta") —
    // más fiable entre navegadores que gl.LINE_STRIP (el grosor de línea
    // en WebGL no es consistente) y coherente con los nodos de la marca.
    drawArray(pointProgram, pointLoc, buffers.strandA, gl.POINTS, COLOR_ACCENT, 3.6);
    drawArray(pointProgram, pointLoc, buffers.strandB, gl.POINTS, COLOR_PRIMARY, 3.6);

    // Nodos — puntos más grandes en los cruces, como en el resto del sitio.
    drawArray(pointProgram, pointLoc, buffers.nodesA, gl.POINTS, COLOR_ACCENT, 10.0);
    drawArray(pointProgram, pointLoc, buffers.nodesB, gl.POINTS, COLOR_PRIMARY, 8.0);

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
