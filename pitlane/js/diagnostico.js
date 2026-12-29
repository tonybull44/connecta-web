/* CONNECTA — preguntas, puntuación, recomendación y película. El mundo está en sede.js; el informe, en plan.js. */
(function () {
  'use strict';
  /* ============ LO QUE SE EDITA ============ */
  var CFG = {
    ENDPOINT: '',       /* URL que recibe los registros. Vacío = no se envía nada */
    LINK_LLAMADA: 'https://calendly.com/tfxbull22/30min',   /* calendario para la llamada de 30 minutos */
    LINK_PRIVACIDAD: '' /* aviso de privacidad */
  };
  var PIEZAS = ['Dirección', 'Finanzas', 'Equipo', 'Sistemas', 'Ventas', 'Oferta', 'Comunicación', 'Operación'], CLAVE = ['direccion', 'finanzas', 'equipo', 'sistemas', 'ventas', 'oferta', 'comunicacion', 'operacion'], TODAS = [0, 1, 2, 3, 4, 5, 6, 7];
  /* las cuatro divisiones, con el alcance publicado en el sitio */
  var RUTAS = {
    creadores: ['CONNECTA Creadores', 'Convertir lo que sabes en una oferta clara y en ventas, con clases, acompañamiento por WhatsApp y sesiones en vivo.'],
    comunicacion: ['CONNECTA Comunicación', 'Posicionamiento, mensaje y generación de demanda en tres semanas, con medición cada semana.'],
    agentes: ['CONNECTA Agentes', 'Reestructurar la marca, ordenar los procesos e implementar agentes con IA, con gestión y mantenimiento cada mes.'],
    arquitectos: ['CONNECTA Arquitectos', 'Acompañamiento al fundador: liderazgo, decisiones y foco para sostener lo que estás construyendo.']
  };

  var pasos = function () { var o = [], a = arguments; for (var i = 0; i < a.length; i += 3) for (var v = a[i]; v < a[i + 1]; v += a[i + 2]) o.push(v); return o; };
  var DINERO = pasos(0, 2000, 100, 2000, 10000, 500, 10000, 50000, 2500, 50000, 100001, 10000), PRECIO = pasos(10, 100, 10, 100, 500, 25, 500, 3000, 100, 3000, 10001, 500);
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); }, usd = function (n) { return fmt(n) + ' USD'; };
  var noVende = function () { return A.como === 3; };

  /* pieza = departamento que mide. Las opciones con pieza van de peor a mejor y valen 0, 33, 67 y 100.
     nose = ofrece "No lo sé": el dato queda pendiente, nunca cuenta como malo. sala = a dónde va la cámara */
  /* sin ENDPOINT no se piden datos de contacto: no llegarían a nadie. Al conectarlo, estas preguntas vuelven solas */
  function sinEnvio() { return !CFG.ENDPOINT; }
  var Q = [
    { id: 'como', q: ['¿Cómo', 'vendes hoy?'], op: ['Con mi marca personal', 'Servicios a otros negocios', 'Producto o tienda', 'Aún no vendo'], toma: 'menu' },
    { id: 'ingreso', q: ['¿Cuánto entra', 'al mes?'], val: DINERO, def: 1000, u: 'USD', salta: noVende, eco: function () { return 'Antes de gastos e impuestos.'; }, toma: 1, vivo: function (v) { W.medidor(v, 0); } },
    { id: 'queda', pieza: 1, salta: noVende, q: ['Ya pagado todo,', '¿cuánto te queda?'], op: function () { var b = A.ingreso || 100, a = usd(redondo(b * .2)), c = usd(redondo(b * .4)); return ['Casi nada', 'Menos de ' + a, 'Entre ' + a.replace(' USD', '') + ' y ' + c, 'Más de ' + c]; }, nota: function () { return A.ingreso ? 'De los ' + usd(A.ingreso) + ' que entran al mes.' : 'De cada 100 USD que entran.'; }, nose: true },
    { id: 'meta', q: ['¿Y a cuánto', 'quieres llegar?'], val: DINERO, u: 'USD', def: function () { return Math.max(1000, (A.ingreso || 0) * 3); }, eco: function (v) { var d = v - (A.ingreso || 0); return d > 0 ? 'Son ' + usd(d) + ' más cada mes.' : 'Es lo que ya entra hoy.'; }, toma: 1, vivo: function (v) { W.medidor(A.ingreso || 0, v); } },
    { id: 'origen', pieza: 6, q: ['¿De dónde llegan', 'tus clientes?'], op: ['Casi no llegan', 'Recomendación', 'Recomendación y algo de redes', 'Los busco con un sistema'] },
    { id: 'publica', pieza: 6, q: ['¿Cada cuánto', 'publicas?'], op: ['Casi nunca', 'Cuando puedo', 'Cada semana', 'Varias veces por semana'] },
    { id: 'piden', q: ['¿Cuántos te piden', 'precio al mes?'], val: pasos(0, 101, 1), def: 12, eco: function (v) { return v ? 'Más o menos. Vale a ojo.' : 'Nadie, por ahora.'; }, toma: 'fichas', vivo: function (v) { W.precio(''); W.fichas(v, 0); } },
    { id: 'si', q: ['¿Y cuántos', 'te dicen que sí?'], val: function () { return pasos(0, A.piden + 1, 1); }, def: function () { return Math.round(A.piden * .3); }, salta: function () { return !A.piden; }, eco: function (v) { return A.piden < 10 ? v + ' de ' + A.piden + ' te compran.' : Math.round(v / A.piden * 10) + ' de cada 10 te compran.'; }, toma: 'fichas', vivo: function (v) { W.precio(''); W.fichas(A.piden, v); } },
    { id: 'pago', q: ['¿Cuánto te paga', 'cada uno?'], val: PRECIO, def: 200, u: 'USD', salta: noVende, eco: function (v) { return A.si ? 'Con ' + A.si + (A.si === 1 ? ' cliente, son ' : ' clientes, son ') + usd(v * A.si) + ' al mes.' : 'De media, más o menos.'; }, toma: 'fichas', vivo: function (v) { W.precio('$' + fmt(v)); W.fichas(A.piden || 1, A.piden ? A.si || 0 : 1); } },
    { id: 'seguimiento', pieza: 4, salta: function () { return A.piden === 0; }, q: ['Piden precio y se callan.', '¿Qué haces?'], op: ['Nada, se pierden', 'Les escribo si me acuerdo', 'Les escribo una vez', 'Les doy seguimiento'], toma: 'fichas', entra: function () { W.precio(''); W.fichas(A.piden || 12, A.si || 0); } },
    { id: 'explica', pieza: 5, q: ['Te preguntan qué vendes.', '¿Lo explicas fácil?'], op: ['Me cuesta', 'Depende del día', 'Casi siempre', 'En una frase'] },
    { id: 'vuelven', pieza: 7, salta: noVende, q: ['¿Vuelven', 'a comprarte?'], op: ['Casi nadie', 'Algunos', 'La mitad', 'Casi todos'] },
    { id: 'capacidad', pieza: 7, salta: noVende, q: ['Mañana entran 10 clientes.', '¿Puedes atenderlos?'], op: ['No, ya voy al límite', 'Sí, pero con desorden', 'A casi todos', 'Sí, sin problema'], entra: function () { W.cola(10); } },
    { id: 'equipo', pieza: 2, salta: noVende, q: ['¿Quién hace', 'el trabajo contigo?'], op: ['Nadie, yo solo', 'Alguien, a ratos', 'Un equipo que me pregunta todo', 'Un equipo que decide solo'] },
    { id: 'guarda', pieza: 3, salta: noVende, q: ['¿Dónde guardas', 'a tus clientes?'], op: ['En la cabeza', 'En WhatsApp', 'En hojas de cálculo', 'En un sistema'] },
    { id: 'celular', pieza: 0, salta: noVende, q: ['Una semana sin ti.', '¿Qué pasa?'], op: ['Se para todo', 'Se para casi todo', 'Sigue, pero con retraso', 'Funciona igual'] },
    { id: 'urgencias', pieza: 0, q: ['¿Cuánto de tu semana', 'se va en urgencias?'], op: ['Toda', 'Casi toda', 'La mitad', 'Casi nada'] },
    { id: 'invertir', q: ['Si el plan te convence,', '¿invertirías en esto?'], op: ['Hoy no puedo', 'Lo decido con alguien más', 'Sí, si tiene sentido', 'Sí, es mi prioridad'], toma: 'menu' },
    { id: 'nombre', q: ['¿Cómo te llamas tú', 'o tu negocio?'], campo: { ph: 'Tu nombre o tu marca', ac: 'given-name', max: 34, para: 'Aparece en el letrero de tu escudería.' }, toma: 'campo', err: 'Escribe un nombre para el letrero.' },
    { id: 'vende', q: ['En una frase,', '¿qué vendes?'], campo: { ph: 'Por ejemplo: asesoría para clínicas', max: 90, para: 'Con esto, tu plan habla de lo tuyo.' }, toma: 'campo', err: 'Escríbelo como se lo dirías a un amigo.' },
    { id: 'web', salta: sinEnvio, q: ['¿Tienes web', 'o Instagram?'], campo: { ph: '@tunegocio', max: 120, para: 'Lo revisamos antes de tu llamada.', nada: 'No tengo' }, toma: 'campo', err: 'Escribe tu web o tu usuario.' },
    { id: 'correo', salta: sinEnvio, q: ['¿A qué correo', 'te escribimos?'], campo: { ph: 'tu@correo.com', ty: 'email', ac: 'email', max: 120, para: 'Para darle seguimiento a tu plan.' }, toma: 'campo', err: 'Revisa el correo: falta algo.', ok: function (v) { v = v.replace(/\s/g, '').toLowerCase(); return /^[^@]+@[^@]+\.[^@.]{2,}$/.test(v) && v; } },
    { id: 'whats', salta: sinEnvio, q: ['¿Y tu', 'WhatsApp?'], campo: { ph: '+52 55 1234 5678', ty: 'tel', ac: 'tel', max: 30, para: 'Al continuar aceptas que CONNECTA te contacte por WhatsApp o correo sobre tu diagnóstico.' }, toma: 'campo', err: 'Escribe tu número con lada, 10 dígitos o más.', ok: function (v) { var n = v.replace(/\D/g, ''); return n.length >= 10 && n.length <= 15 && (/^\s*\+/.test(v) ? '+' : '') + n; } }
  ];

  /* ============ ESTADO ============ */
  var A = {}, en = -1, $ = function (i) { return document.getElementById(i); }, esc = $('escena'), barra = $('barra'), volver = $('volver'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = null; try { W = window.Mundo($('mundo')); } catch (e) { console.warn(e); }
  if (!W) { $('mundo').className = 'sin-3d'; W = { E: {}, sin: true }; ['ir', 'nombre', 'precio', 'fichas', 'luz', 'conectar', 'freno', 'equipo', 'cola', 'medidor', 'alCuadro', 'sale', 'pista', 'precarga'].forEach(function (k) { W[k] = function () {}; }); W.pantalla = function (i) { var w = Math.min(innerWidth, 480), x0 = (innerWidth - w) / 2; var c = [[0, 0], [2, 2], [0, 2], [1, 0], [0, 1], [1, 1], [2, 1], [1, 2]][i]; return { x: x0 + w * (.06 + c[0] * .3), y: innerHeight * (.34 + c[1] * .115), an: w * .28, al: innerHeight * .1 }; }; }
  function guardar() { try { localStorage.setItem('connecta-sede', JSON.stringify({ A: A, en: en })); } catch (e) {} }
  function leer() { try { return JSON.parse(localStorage.getItem('connecta-sede')) || {}; } catch (e) { return {}; } }

  /* ============ PUNTUACIÓN: reglas fijas, sin IA ============
     Cada departamento es el promedio de lo que lo mide. null = falta el dato: se muestra "por validar" y no baja la nota.
       Dirección: celular, urgencias · Finanzas: queda · Equipo: equipo · Sistemas: guarda · Oferta: explica (y 0 si aún no vende)
       Ventas: seguimiento y cierre (si/piden; 50% o más = 100) · Operación: vuelven, capacidad
       Comunicación: origen, publica y cuántos piden precio (0 = 0, menos de 8 = 33, menos de 20 = 67, 20 o más = 100) */
  function notas() {
    var o = [[], [], [], [], [], [], [], []];
    Q.forEach(function (q) { if (q.pieza != null && A[q.id] != null && !(q.salta && q.salta())) o[q.pieza].push([0, 33, 67, 100][A[q.id]]); });
    if (A.piden && A.si != null) o[4].push(Math.min(100, A.si / A.piden * 200)); if (A.piden === 0) o[4] = [];
    if (A.piden != null && (o[6].length || A.piden === 0)) o[6].push(A.piden === 0 ? 0 : A.piden < 8 ? 33 : A.piden < 20 ? 67 : 100); if (noVende() && o[5].length) o[5].push(0); if (noVende()) o[2] = [];
    return o.map(function (x) { return x.length ? Math.round(x.reduce(function (a, b) { return a + b; }) / x.length) : null; });
  }
  /* prioridad cuando hay empate: primero lo que sostiene a lo demás */
  var RANGO = [3, 5, 6, 2, 1, 0, 7, 4];
  function lectura() {
    var s = notas(), sab = TODAS.filter(function (k) { return s[k] != null; }), ord = sab.slice().sort(function (a, b) { return s[a] - s[b] || RANGO[a] - RANGO[b]; }), pend = TODAS.filter(function (k) { return s[k] == null; });
    var mal = function (k) { return s[k] != null && s[k] < 50; }, antes = function (k, j) { var a = ord.indexOf(k), b = ord.indexOf(j); if (mal(k) && mal(j) && a > b) { ord.splice(a, 1); ord.splice(b, 0, k); } };
    antes(7, 6); antes(4, 6); antes(5, 4); antes(5, 6); antes(5, 3); /* nada de atraer gente sin oferta clara, cierre ni capacidad */
    var bajas = sab.filter(mal).length, fuera = (A.piden || 0) - (A.si || 0); if (A.si == null) fuera = 0; var mas = fuera ? Math.max(1, Math.round(fuera * .2)) : 0;
    if (!bajas) ord.sort(function (a, b) { return [0, 3, 1, 2, 4, 7, 6, 5].indexOf(a) - [0, 3, 1, 2, 4, 7, 6, 5].indexOf(b); });
    var tot = sab.length ? Math.round(sab.reduce(function (a, k) { return a + s[k]; }, 0) / sab.length) : 0, r = { s: s, ord: ord, pend: pend, bajas: bajas, fuera: fuera, mas: mas, dinero: noVende() || !A.pago ? 0 : mas * A.pago, total: tot };
    r.madurez = noVende() ? 'Idea por validar' : A.ingreso != null && A.ingreso < 1000 ? 'Arranque' : tot < 50 ? 'En operación, con frenos' : bajas ? 'En crecimiento' : 'Listo para escalar'; var d = divisiones(s, bajas, ord[0]); r.ruta = d[0]; r.porque = d[1]; r.luego = d[2]; r.aun = d[3]; return r;
  }
  /* ============ DIVISIÓN: mira patrones, no una sola respuesta. Devuelve [primera, por qué, después, todavía no] ============ */
  function divisiones(s, bajas, peor) {
    var v = function (k) { return s[k] == null ? 50 : s[k]; }, malo = function (k) { return s[k] != null && s[k] < 50; }, media = function () { var a = [].slice.call(arguments).filter(function (k) { return s[k] != null; }); return a.length ? a.reduce(function (x, k) { return x + s[k]; }, 0) / a.length : 50; };
    var poco = A.ingreso != null && A.ingreso < 1000, N = { creadores: malo(5) ? 100 - v(5) + (poco ? 20 : 0) : 0, comunicacion: malo(6) ? 100 - v(6) : 0, agentes: Math.max(malo(3) && malo(4) ? 100 - media(3, 4) + 12 : 0, malo(4) ? 100 - v(4) : 0, malo(3) ? 92 - v(3) : 0, malo(7) ? 96 - v(7) : 0), arquitectos: Math.max(malo(0) && malo(2) ? 100 - media(0, 2) + 14 : 0, malo(0) ? 94 - v(0) : 0, malo(2) ? 70 - v(2) : 0, malo(1) ? 78 - v(1) : 0) };
    var frenaCom = malo(5) ? 'tu oferta todavía no se entiende sola' : A.capacidad === 0 ? 'ya vas al límite de lo que puedes entregar' : malo(4) ? 'hoy se te van muchos de los que ya preguntan' : '', aun = null;
    /* la división que atiende el freno principal pesa más: así informe y película cuentan lo mismo */
    N[['arquitectos', 'arquitectos', 'arquitectos', 'agentes', 'agentes', 'creadores', 'comunicacion', 'agentes'][peor]] += 18;
    if (N.comunicacion && frenaCom) { aun = ['comunicacion', 'Todavía no conviene atraer más gente: ' + frenaCom + '.']; N.comunicacion *= .3; }
    if (noVende()) return ['creadores', 'Aún no vendes. Lo primero es convertir lo que sabes en una oferta que alguien quiera pagar.', 'comunicacion', ['agentes', 'Automatizar viene después: primero tiene que existir una venta que se repita.']];
    if (!bajas) return ['agentes', 'Tus áreas ya funcionan. El siguiente paso es que crezcan con sistemas y no con más horas tuyas.', 'comunicacion', null];
    var L = Object.keys(N).sort(function (a, b) { return N[b] - N[a]; }), g = L[0], dos = N[L[1]] > 40 ? L[1] : aun ? 'comunicacion' : null;
    var P = { creadores: function () { return poco ? 'Tienes algo que ofrecer, pero la oferta no está definida y los ingresos todavía no son constantes.' : 'Ya vendes, pero cuesta entender qué ofreces. Eso frena las ventas, la publicidad y todo lo que venga después.'; }, comunicacion: function () { return 'Tu oferta se entiende y puedes atender a más gente. Lo que falta es que te encuentren.'; },
      agentes: function () { return malo(4) && malo(3) ? 'Ya te preguntan, pero sin seguimiento ni un lugar donde ver a cada cliente, las ventas se pierden.' : malo(4) ? 'Ya te preguntan. Lo que falta es un proceso de ventas que no dependa de tu memoria.' : malo(7) ? 'Hay demanda, pero la entrega se atora. Primero se ordena el proceso y después se automatiza.' : 'La información vive en lugares que solo tú revisas. Primero se ordena y después se automatiza.'; },
      arquitectos: function () { return malo(0) ? 'Casi todo pasa por ti. Antes de sumar herramientas hacen falta dirección, funciones claras y decisiones que otros puedan tomar.' : malo(2) ? 'El trabajo depende de muy pocas manos. Hace falta definir funciones antes de sumar gente.' : 'El negocio se mueve, pero deja poco. Hay que decidir qué se vende, a cuánto y qué se deja de hacer.'; } };
    return [g, P[g](), dos === g ? null : dos, aun && aun[0] !== g ? aun : null];
  }
  /* ficha para quien toma la llamada: distingue lo que la persona dijo de lo que calculamos */
  function perfil(r) {
    var L = function (id) { var q = Q.filter(function (x) { return x.id === id; })[0]; return A[id] == null || A[id] === '' ? 'Por validar' : q.op ? ops(q)[A[id]] : A[id]; }, dicho = {}; Q.forEach(function (q) { if (!(q.salta && q.salta())) dicho[q.id] = L(q.id); }); var cap = r.fuera;
    return { fecha: new Date().toISOString(), contacto: { nombre: A.nombre || '', correo: A.correo || '', whatsapp: A.whats || '', web: A.web || '' }, vende: A.vende || '', declarado: dicho, calculado: { puntuacion: r.total, areas: PIEZAS.reduce(function (o, n, k) { o[n] = r.s[k]; return o; }, {}), cierre: A.piden && A.si != null ? Math.round(A.si / A.piden * 100) + '%' : null, no_compraron: cap, brecha_mensual_usd: A.meta != null && A.ingreso != null ? Math.max(0, A.meta - A.ingreso) : null }, hipotesis: { madurez: r.madurez, problema_principal: r.bajas ? PIEZAS[r.ord[0]] : null, problemas_secundarios: r.ord.slice(1, 3).filter(function (k) { return r.s[k] < 50; }).map(function (k) { return PIEZAS[k]; }) }, por_validar: r.pend.map(function (k) { return PIEZAS[k]; }), division: RUTAS[r.ruta][0], justificacion: r.porque, despues: r.luego ? RUTAS[r.luego][0] : null, todavia_no: r.aun ? RUTAS[r.aun[0]][0] + ': ' + r.aun[1] : null, intencion: L('invertir'), prioridad: A.invertir === 3 ? 'Alta' : A.invertir === 2 ? 'Media' : 'Baja', urgencia: r.bajas >= 5 ? 'Alta' : r.bajas >= 2 ? 'Media' : 'Baja', siguiente_paso: 'Llamada de diagnóstico, 20 minutos' };
  }

  /* ============ MUNDO ============ */
  var nivelDe = function (v) { return v == null ? .16 : v < 50 ? .03 + v / 100 * .5 : .52 + v / 210; };
  function luces(f, con, eq) { TODAS.forEach(function (k) { W.luz(k, f(k)); W.conectar(k, con ? con(k) : false); W.freno(k, false); W.equipo(k, eq ? eq(k) : false); }); }
  function promesa() { luces(function () { return 1; }, function () { return true; }, function () { return true; }); }
  function limpiaSala() { W.cola(0); W.medidor(null); }
  function avance(foco) { var s = notas(); luces(function (k) { return k === foco ? Math.max(.8, nivelDe(s[k])) : s[k] == null ? .03 : nivelDe(s[k]); }, function (k) { return s[k] >= 50; }, function (k) { return s[k] >= 67; }); }

  /* ============ SONIDO ============ */
  var son = true, listo = false, au = new Audio(), cx = null; au.preload = 'auto';
  var ICO = ['<path d="M4 8h3l4-3v10l-4-3H4z"/><path d="M14 8l4 4M18 8l-4 4"/>', '<path d="M4 8h3l4-3v10l-4-3H4z"/><path d="M14 7.5a3.5 3.5 0 010 5M16 5.5a6.5 6.5 0 010 9"/>'];
  function pintaSon() { [].forEach.call(document.querySelectorAll('.bocina'), function (b) { b.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6">' + ICO[+son] + '</svg>'; b.setAttribute('aria-pressed', son); }); au.muted = !son; if (typeof amb !== 'undefined' && amb) amb.muted = !son; if (typeof nivelMus === 'function' && musG) nivelMus(); }
  function bocina() { son = !son; pintaSon(); } $('sonido').classList.add('bocina'); $('sonido').onclick = bocina; pintaSon();
  var RIT = 1.08; try { au.preservesPitch = au.webkitPreservesPitch = true; } catch (e) {}
  function voz(id, desde) { if (!listo || !id) { au.pause(); return; } au.src = 'audio/' + id + '.mp3'; au.defaultPlaybackRate = au.playbackRate = RIT; if (desde) au.currentTime = desde; var p = au.play(); if (p) p.catch(function () {}); }
  /* efectos: un archivo por movimiento, en /son */
  var SON = ['musica', 'viaje', 'viaje2', 'viaje_largo', 'toque', 'tic', 'error', 'luz', 'apaga', 'conecta', 'papeles', 'caen', 'datos', 'servidor', 'pistola', 'camara', 'lapiz', 'pasos', 'reloj', 'cuenta', 'impacto', 'aviso', 'graba', 'hoja', 'texto', 'arranque', 'amanecer', 'sube', 'paso1', 'paso2', 'paso3', 'motor', 'pista'], buf = {}, antesS = {}, mudo = 0, amb = new Audio(), gen = null, mus = null, musG = null, usados = []; amb.loop = true; amb.preload = 'auto';
  function cargaSon() { SON.forEach(function (n) { fetch('son/' + n + '.mp3').then(function (x) { if (!x.ok) throw 0; return x.arrayBuffer(); }).then(function (b) { return new Promise(function (si, no) { cx.decodeAudioData(b, si, no); }); }).then(function (b) { buf[n] = b; if (n === 'musica') musica(); }).catch(function () {}); }); }
  function suena(n, pieza, vol) {
    if (mudo || !son || !cx || document.hidden) return; var t = performance.now(); if (t - (antesS[n] || 0) < (n === 'tic' ? 28 : 110)) return; antesS[n] = t; usados.push(n); if (!buf[n]) return;
    try { if (cx.state !== 'running') cx.resume(); var f = cx.createBufferSource(), g = cx.createGain(); f.buffer = buf[n]; if (n === 'luz' || n === 'toque' || n === 'conecta' || n === 'tic') f.playbackRate.value = .94 + Math.random() * .12; g.gain.value = vol || 1; f.connect(g); var x = pieza == null ? 0 : [-.4, .4, -.4, 0, -.4, 0, .4, 0][pieza]; if (x && cx.createStereoPanner) { var q = cx.createStereoPanner(); q.pan.value = x; g.connect(q); q.connect(gen); } else g.connect(gen); f.start(); } catch (e) {}
  }
  /* música: continua entre escenas; baja sola cuando habla la voz */
  function musica() { if (mus || !cx || !buf.musica) return; mus = cx.createBufferSource(); mus.buffer = buf.musica; mus.loop = true; mus.loopStart = 1; mus.loopEnd = 49; musG = cx.createGain(); musG.gain.value = .0001; mus.connect(musG); musG.connect(gen); mus.start(); nivelMus(); }
  function nivelMus() { if (!musG) return; var on = son && !document.hidden, habla = !au.paused && !au.ended && au.src && au.src.indexOf('nada') < 0; musG.gain.cancelScheduledValues(cx.currentTime); musG.gain.setTargetAtTime(!on ? .0001 : habla ? .3 : .72, cx.currentTime, habla ? .18 : .7); }
  ['play', 'playing', 'pause', 'ended'].forEach(function (e) { au.addEventListener(e, nivelMus); }); document.addEventListener('visibilitychange', nivelMus);
  function calla(f) { mudo++; try { f(); } finally { mudo--; } }
  /* cada movimiento del mundo suena: se envuelven las órdenes que ya existen */
  (function () {
    var lu = [0, 0, 0, 0, 0, 0, 0, 0], cn = lu.slice(), eq = lu.slice(), dc = 0, ult = null, vv = 0, o = { ir: W.ir, luz: W.luz, conectar: W.conectar, fichas: W.fichas, equipo: W.equipo, cola: W.cola, medidor: W.medidor }, fn = 0, fc = false;
    W.ir = function (n, d, e) { if (n !== ult) { suena((d || 1.15) > 2.2 ? 'viaje_largo' : vv++ % 2 ? 'viaje2' : 'viaje'); ult = n; } o.ir(n, d, e); };
    W.luz = function (k, v) { if (v > lu[k] + .2) suena('luz', k, .55 + v * .45); else if (v < lu[k] - .3) suena('apaga', k); lu[k] = v; o.luz(k, v); };
    W.conectar = function (k, s) { s = s ? 1 : 0; if (s > cn[k] && !mudo) setTimeout(function () { suena('conecta', k); }, 620); cn[k] = s; o.conectar(k, s); };
    W.fichas = function (n, si, cae, vu, hu) { if (cae && !fc) { if (!mudo) setTimeout(function () { suena('caen', 4); }, 520); } else if (n > fn + 2 || fc && !cae && n) suena('papeles', 4); else if (n !== fn && n) suena('lapiz', 4, .5); fn = n; fc = !!cae; o.fichas(n, si, cae, vu, hu); };
    W.equipo = function (k, s) { s = s ? 1 : 0; if (s > eq[k]) suena('pasos', k, .7); eq[k] = s; o.equipo(k, s); };
    W.cola = function (n) { if (n > 0) suena('papeles', 7, .7); o.cola(n); }; W.medidor = function (a, b) { if (a != null && !dc) suena('datos', 1, .8); dc = a != null; o.medidor(a, b); };
  })();
  var tic = function () { suena('tic'); }, prende = function () { suena('toque'); };

  /* ============ PANTALLAS ============ */
  function el(tag, cl, tx) { var e = document.createElement(tag); if (cl) e.className = cl; if (tx != null) e.textContent = tx; return e; }
  function boton(cl, tx, f) { var b = el('button', cl, tx); b.type = 'button'; b.onclick = f; return b; }
  function corto(n) { var p = (n || '').trim().split(/\s+/), t = p.join(' '); return t.length <= 16 ? t : p.slice(0, 2).join(' ').length <= 16 ? p.slice(0, 2).join(' ') : p[0].slice(0, 18); }
  function ops(q) { return typeof q.op === 'function' ? q.op() : q.op; }
  function redondo(v) { var p = v < 100 ? 5 : v < 1000 ? 10 : v < 10000 ? 50 : 100; return Math.max(5, Math.round(v / p) * p); }
  function titulo(q, tag) { var h = el(tag || 'h2', 't'); q.forEach(function (l, i) { var s = el('span'); l.split(' ').forEach(function (w, k) { s.appendChild(document.createTextNode(k ? ' ' : '')); s.appendChild(el('i', '', w)); }); h.appendChild(s); if (!i) h.appendChild(document.createTextNode(' ')); }); return h; }
  function ajusta(h) { var m = innerHeight <= 700 ? 30 : 36, W0 = h.clientWidth, s = m; [].forEach.call(h.querySelectorAll('span'), function (x) { x.style.whiteSpace = 'nowrap'; x.style.width = 'max-content'; h.style.fontSize = m + 'px'; s = Math.min(s, m * W0 / x.offsetWidth * .99); x.style.width = ''; }); if (s < 23) { s = 27; [].forEach.call(h.querySelectorAll('span'), function (x) { x.style.whiteSpace = ''; }); } h.style.fontSize = s + 'px'; }
  var turno = 0;
  function pantalla(arma, o) {
    o = o || {}; var mio = ++turno, vieja = [].slice.call(esc.children), sale = vieja.length && !o.ya ? .28 : 0;
    gsap.to(vieja, { opacity: 0, y: -8, duration: sale, ease: 'power2.in', overwrite: true, onComplete: function () { vieja.forEach(function (x) { x.remove(); }); } });
    vieja.forEach(function (x) { x.style.pointerEvents = 'none'; x.inert = true; });
    gsap.delayedCall(sale + (quieto ? 0 : o.viaje || 0), function () {
      if (mio !== turno) return; esc.textContent = ''; var p = el('div', 'p'); esc.appendChild(p); arma(p); var h = p.querySelector('.t'); if (h) { ajusta(h); suena('texto');
        if (!quieto) gsap.from(h.querySelectorAll('i'), { opacity: 0, filter: 'blur(12px)', y: 5, duration: .6, stagger: .06, ease: 'power2.out', clearProps: 'all' }); }
      if (!quieto) gsap.from(p.querySelectorAll('.entra'), { opacity: 0, y: 12, duration: .5, stagger: .06, delay: .4, ease: 'expo.out', clearProps: 'transform,opacity' });
      var ip = p.querySelector('input'); if (ip) setTimeout(function () { ip.focus({ preventScroll: true }); }, 60);
    });
  }
  function progreso(p) { barra.innerHTML = '<i></i>'; barra.firstChild.style.setProperty('--p', p); }

  function portada() {
    en = -1; volver.hidden = true; progreso(0); W.ir('lejos', 1.4); limpiaSala(); luces(function (k) { return k === 0 ? .9 : k === 7 ? .5 : .05; }); W.E.placa = 0; W.fichas(0, 0); W.E.alba = 0; W.sale(0); W.pista(false);
    var g = leer(), sigue = g.A && g.en > 0 && g.en <= Q.length;
    pantalla(function (p) {
      p.appendChild(titulo(['Tu negocio', 'es una escudería.'], 'h1')); p.appendChild(el('p', 'sub entra', 'El talento te pone en marcha. El equipo y los sistemas te llevan más lejos. Descubre qué departamento te está frenando.'));
      var f = el('div', 'pie'); p.appendChild(f);
      f.appendChild(boton('btn entra', 'Empezar', function () { arranca(); A = {}; ir(0, 1); }));
      if (sigue) f.appendChild(boton('liga entra', g.en === Q.length ? 'Ver mi plan otra vez' : 'Seguir donde me quedé', function () { arranca(); A = g.A; if (A.nombre) W.nombre(A.nombre); if (g.en === Q.length) puerta(lectura()); else ir(g.en, 1); }));
      f.appendChild(el('p', 'nota entra', 'Unos 4 minutos, con sonido. Puedes silenciarlo arriba.'));
    }, { ya: true });
  }
  function arranca() {
    listo = true; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    try { if (!cx) { cx = new (window.AudioContext || window.webkitAudioContext)(); gen = cx.createDynamicsCompressor(); gen.threshold.value = -10; gen.ratio.value = 4; gen.connect(cx.destination); cargaSon(); } cx.resume(); } catch (e) {}
    /* en iPhone cada audio se desbloquea dentro del toque */
    if (!amb.src) { amb.src = 'son/ambiente.mp3'; var a = amb.play(); if (a) a.catch(function () {}); au.src = 'son/nada.mp3'; var b = au.play(); if (b) b.catch(function () {}); } else if (son) { var c = amb.play(); if (c) c.catch(function () {}); }
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { amb.pause(); } else if (listo && son) { var a = amb.play(); if (a) a.catch(function () {}); } });

  function ir(n, d) {
    while (Q[n] && Q[n].salta && Q[n].salta()) n += d;
    if (n < 0) return portada(); if (n >= Q.length) return carga();
    var q = Q[n], antes = Q[en]; en = n; guardar(); volver.hidden = false; progreso((n + 1) / (Q.length + 1));
    var toma = q.toma != null ? q.toma : q.pieza, mueve = !antes || (antes.toma != null ? antes.toma : antes.pieza) !== toma;
    au.pause(); setTimeout(function () { if (Q[en] !== q) return; W.ir(toma, mueve ? .95 : .5); if (toma !== 'fichas') W.fichas(0, 0); if (q.id !== 'capacidad') W.cola(0); if (toma !== 1 || q.op) W.medidor(null); avance(typeof toma === 'number' ? toma : toma === 'fichas' ? 4 : null); if (q.entra) q.entra(); }, quieto ? 0 : 90);
    pantalla(function (p) { p.appendChild(titulo(q.q)); (q.op ? opciones : q.val ? cantidad : texto)(p, q); voz('q_' + q.id); }, { viaje: mueve ? .5 : .06 });
  }
  volver.onclick = function () { if (peli) return; suena('toque'); ir(en - 1, -1); };

  function opciones(p, q) {
    var f = el('div', 'pie'); f.setAttribute('role', 'group'); p.appendChild(f);
    if (q.nota) p.insertBefore(el('p', 'sub entra', q.nota()), f);
    ops(q).forEach(function (t, k) {
      var b = boton('op entra' + (A[q.id] === k ? ' antes' : ''), t, function () {
        if (f.classList.contains('ya')) return; f.classList.add('ya'); b.classList.add('si'); prende(); A[q.id] = k; var s = notas(), G = ['reloj', 'datos', 'pasos', 'servidor', 'papeles', 'lapiz', 'camara', 'pistola'][q.pieza]; if (G) setTimeout(function () { suena(G, q.pieza, .8); }, 160);
        if (q.pieza != null) { W.luz(q.pieza, nivelDe(s[q.pieza])); W.conectar(q.pieza, s[q.pieza] >= 50); W.equipo(q.pieza, k >= 2); if (q.id === 'celular' && k < 2) TODAS.forEach(function (z, i) { setTimeout(function () { W.luz(z, .02); W.conectar(z, false); }, i * 60); }); if (q.id === 'capacidad') W.cola([10, 6, 3, 0][k]); }
        setTimeout(function () { ir(en + 1, 1); }, q.pieza != null && !quieto ? (q.id === 'celular' && k < 2 ? 950 : 460) : 170);
      }); f.appendChild(b);
    });
    if (q.nose) f.appendChild(boton('liga entra', 'No lo sé', function () { A[q.id] = null; ir(en + 1, 1); }));
  }
  function cantidad(p, q) {
    var L = typeof q.val === 'function' ? q.val() : q.val, ini = A[q.id] != null ? A[q.id] : typeof q.def === 'function' ? q.def() : q.def, k = 0; L.forEach(function (v, i) { if (Math.abs(v - ini) < Math.abs(L[k] - ini)) k = i; });
    var f = el('div', 'pie'), v = el('div', 'val entra'), num = el('span'), r = el('div', 'regla entra'), ri = el('div', 'riel'), eco = el('p', 'eco entra');
    v.appendChild(num); if (q.u) v.appendChild(el('small', '', q.u)); ri.innerHTML = L.map(function () { return '<i></i>'; }).join(''); ri.tabIndex = 0; ri.setAttribute('role', 'slider'); ri.setAttribute('aria-label', q.q.join(' ')); ri.setAttribute('aria-valuemin', L[0]); ri.setAttribute('aria-valuemax', L[L.length - 1]);
    r.appendChild(ri); [v, r, eco].forEach(function (x) { f.appendChild(x); });
    f.appendChild(boton('btn entra', 'Seguir', function () { A[q.id] = L[k]; if (q.id === 'piden' && A.si > A.piden) A.si = A.piden; prende(); ir(en + 1, 1); }));
    f.appendChild(boton('liga entra', 'No lo sé', function () { A[q.id] = null; if (q.id === 'piden') A.si = null; ir(en + 1, 1); })); p.appendChild(f);
    function pinta() { num.textContent = fmt(L[k]); eco.textContent = q.eco ? q.eco(L[k]) : ''; ri.setAttribute('aria-valuenow', L[k]); ri.setAttribute('aria-valuetext', fmt(L[k]) + (q.u ? ' ' + q.u : '')); if (q.vivo) q.vivo(L[k]); }
    pinta(); ri.scrollLeft = k * 12;
    ri.addEventListener('scroll', function () { var n = Math.max(0, Math.min(L.length - 1, Math.round(ri.scrollLeft / 12))); if (n !== k) { k = n; tic(); pinta(); } }, { passive: true });
    ri.addEventListener('keydown', function (e) { var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key]; if (d) { e.preventDefault(); ri.scrollLeft = Math.max(0, Math.min(L.length - 1, k + d)) * 12; } });
    var x0 = null, s0; ri.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') { x0 = e.clientX; s0 = ri.scrollLeft; ri.style.scrollSnapType = 'none'; ri.setPointerCapture(e.pointerId); } }); ri.addEventListener('pointermove', function (e) { if (x0 != null) ri.scrollLeft = s0 - (e.clientX - x0); }); ['pointerup', 'pointercancel'].forEach(function (t) { ri.addEventListener(t, function () { if (x0 != null) { x0 = null; ri.style.scrollSnapType = ''; ri.scrollLeft = k * 12; } }); });
  }
  function texto(p, q) {
    var c = q.campo, f = el('form', 'campo entra'), i = el('input'), er = el('p', 'err'); f.noValidate = true; i.id = 'dx-' + q.id; i.type = c.ty || 'text'; i.placeholder = c.ph; i.maxLength = c.max; if (c.ac) i.autocomplete = c.ac; i.setAttribute('aria-label', q.q.join(' ')); i.value = A[q.id] || ''; er.setAttribute('role', 'alert');
    var b = el('button'); b.type = 'submit'; b.setAttribute('aria-label', 'Seguir'); b.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M2.5 8h11M9 3.5L13.5 8 9 12.5"/></svg>'; f.appendChild(i); f.appendChild(b); p.appendChild(f); p.appendChild(er);
    var pa = el('p', 'para entra', c.para); if (q.id === 'whats' && CFG.LINK_PRIVACIDAD) { var a = el('a', '', ' Aviso de privacidad'); a.href = CFG.LINK_PRIVACIDAD; pa.appendChild(a); } p.appendChild(pa);
    if (!CFG.ENDPOINT && (q.id === 'correo' || q.id === 'whats')) p.appendChild(el('p', 'para entra', 'Por ahora tus datos se quedan en este dispositivo y no se envían.'));
    if (c.nada) p.appendChild(boton('liga entra', c.nada, function () { A[q.id] = ''; ir(en + 1, 1); }));
    var vale = function () { var t = i.value.trim(); return q.ok ? q.ok(t) : t; }, mal = function (m) { f.classList.toggle('mal', m); er.textContent = m ? q.err : ''; };
    i.oninput = function () { if (f.classList.contains('mal') && vale()) mal(false); if (q.id === 'nombre') W.nombre(i.value); }; i.onblur = function () { if (i.value.trim() && !vale()) mal(true); };
    f.onsubmit = function (e) { e.preventDefault(); var t = vale(); if (!t) { mal(true); suena('error'); if (!quieto) gsap.fromTo(f, { x: -6 }, { x: 0, duration: .4, ease: 'elastic.out(1,.3)' }); return; } A[q.id] = t; if (q.id === 'nombre') { W.nombre(t); suena('graba'); } prende(); i.blur(); ir(en + 1, 1); };
  }

  function carga() {
    en = Q.length; volver.hidden = true; progreso(1); W.ir('menu', 1.6); W.fichas(0, 0); limpiaSala(); calla(function () { avance(null); }); voz('carga');
    var r = lectura(), n = Q.filter(function (q) { return !(q.salta && q.salta()); }).length;
    var L = ['Repaso tus ' + n + ' respuestas', A.piden && A.si != null ? 'Hago cuentas: de ' + A.piden + ', dicen que sí ' + A.si : 'Reviso tus ocho departamentos', 'Escribo tus próximas 4 semanas'];
    if (CFG.ENDPOINT) fetch(CFG.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(perfil(r)) }).catch(function () {});
    guardar(); pantalla(function (p) { p.appendChild(titulo(['Lo tengo todo.', 'Escribo tu plan.'])); var u = el('ul', 'pasos'); L.forEach(function (t, i) { var l = el('li', 'entra', t); u.appendChild(l); setTimeout(function () { l.classList.add('ok'); suena('paso' + (i + 1)); }, 900 + i * 900); }); p.appendChild(u); setTimeout(function () { puerta(r); }, 4000); }, { viaje: .4 });
  }
  /* la entrega: la persona decide cuándo ver su plan. El toque también asegura el sonido en el celular */
  function puerta(r) {
    en = Q.length; volver.hidden = true; progreso(1); W.ir('menu', 1.6); calla(function () { avance(null); }); voz('listo'); suena('aviso'); var n = corto(A.nombre);
    pantalla(function (p) { p.appendChild(titulo([n ? n + ',' : 'Listo:', 'tu plan está listo.'])); var f = el('div', 'pie'); f.appendChild(boton('btn late entra', 'Verlo', function () { arranca(); suena('sube'); turno++; pelicula(r); })); f.appendChild(boton('liga entra', 'Leer el plan completo', function () { arranca(); abrir(r); })); f.appendChild(el('p', 'nota entra', 'Unos 2 minutos, con sonido.')); p.appendChild(f); });
  }

  /* ============ PELÍCULA: capítulos (c) con varios momentos cada uno ============ */
  var peli = null, marcas = $('marcas'), mk = [], teclas, acaba, otra, congela = false, pausaPeli = function () {};
  PIEZAS.forEach(function () { var m = el('div', 'marca'); m.appendChild(el('div')); marcas.appendChild(m); mk.push(m); });
  W.alCuadro(ubica); if (W.sin) setInterval(ubica, 500);
  function ubica() { for (var k = 0; k < 8; k++) if (mk[k].classList.contains('on')) { var s = W.pantalla(k); mk[k].style.transform = 'translate(' + (s.x + s.an * .07) + 'px,' + (s.y + s.al * .1) + 'px)'; } }
  function marca(k, arr, num, mal) { var d = mk[k].firstChild; d.textContent = arr; var b = el('b', '', num); d.appendChild(b); mk[k].classList.toggle('mal', !!mal); mk[k].classList.add('on'); return b; }
  function limpia() { mk.forEach(function (m) { m.classList.remove('on'); }); }
  function dura(v) { return v && window.VOZ[v] ? window.VOZ[v].length / 10 / RIT : 0; }

  /* lo que la persona contestó, dicho de vuelta: solo respuestas 0 y 1, las que frenan */
  var DICHO = {
    explica: [['Te preguntan qué vendes.', 'Y te cuesta decirlo.'], ['Unos días se entiende.', 'Otros días, no.']],
    vuelven: [['Casi nadie vuelve.', 'Cada mes, desde cero.'], ['Algunos vuelven.', 'Al resto, nadie lo invita.']],
    capacidad: [['Si entran 10 clientes,', 'no hay quién los atienda.'], ['Si entran 10 clientes,', 'entra el desorden.']],
    origen: [['Casi no te llegan clientes.', 'Todavía no te ven.'], ['Llegan por recomendación.', 'Y eso no lo controlas tú.']],
    publica: [['Casi nunca publicas.', 'Para ellos, no existes.'], ['Publicas cuando puedes.', 'Y te olvidan.']],
    guarda: [['Todo está en tu cabeza.', 'Si se te olvida, no pasa.'], ['Todo está en WhatsApp.', 'Y ahí se pierde.']],
    celular: [['El día que no estás,', 'se para todo.'], ['El día que no estás,', 'se para casi todo.']],
    urgencias: [['Toda tu semana', 'se va en urgencias.'], ['Casi toda tu semana', 'se va en urgencias.']],
    equipo: [['Todo lo haces tú.', 'Todo depende de ti.'], ['Alguien ayuda, a ratos.', 'El resto, tú.']],
    queda: [['Entra dinero,', 'pero casi no te queda.'], ['Entra dinero,', 'pero queda muy poco.']]
  };
  var SEG = ['nadie les escribe.', 'les escribes si te acuerdas.', 'les escribes una sola vez.', 'se van a pesar de insistir.'];
  /* cada arreglo: tres momentos y una demostración distinta. El orden es el de los departamentos */
  var ARREGLO = [
    { t: [['No te faltan horas.', 'Te sobran decisiones.'], ['Cada decisión,', 'con un responsable.'], ['Tú diriges.', 'El negocio avanza.']], tipo: 'relevo', d: function () { return [['Cuadrar la agenda', 'Tú', 'Otra persona'], ['Contestar lo de siempre', 'Tú', 'Un proceso'], ['Aprobar cada detalle', 'Tú', 'Una regla'], ['Decidir el rumbo', 'Nadie', 'Tú']]; } },
    { t: [['Vender más', 'no siempre deja más.'], ['Tres números,', 'cada mes.'], ['Decides con datos.', 'No con el saldo.']], tipo: 'tarjetas', d: function () { return [['Entra', A.ingreso ? usd(A.ingreso) : 'Lo que cobras'], ['Sale', 'Lo que cuesta'], ['Te queda', 'Lo que importa']]; } },
    { t: [['Antes de sumar gente,', 'define funciones.'], ['Quién hace qué,', 'por escrito.'], ['El trabajo avanza', 'sin preguntarte todo.']], tipo: 'relevo', d: function () { return [['Contestar mensajes', 'Tú', 'Atención'], ['Preparar entregas', 'Tú', 'Operación'], ['Revisar la calidad', 'Tú', 'Una lista'], ['Enseñar cómo se hace', 'Nadie', 'Tú, una vez']]; } },
    { t: [['Si solo tú lo sabes,', 'todavía no es un sistema.'], ['Primero, ordenado.', 'Después, automático.'], ['La información', 'deja de perderse.']], tipo: 'relevo', d: function () { return [['Datos de clientes', 'Tú', 'Una lista'], ['Contestar lo mismo', 'Tú', 'Mensaje listo'], ['Acordarte de llamar', 'Tú', 'Recordatorio'], ['Seguir cada caso', 'Tú', 'La lista']]; } },
    { t: [['El silencio no es un no.', 'Es una duda.'], ['Tres mensajes,', 'una sola pregunta.'], ['Quien pregunta,', 'recibe respuesta.']], tipo: 'chat', d: function () { return [['Al día siguiente', '¿Qué te faltó para decidirte?'], ['A la semana', '¿Te resuelvo alguna duda por aquí?'], ['Al mes', '¿Sigue siendo importante para ti?']]; } },
    { t: [['Si hay que explicarlo,', 'todavía no se vende.'], ['Tres líneas,', 'en vez de un discurso.'], ['Se entiende rápido.', 'Se compra más fácil.']], tipo: 'tarjetas', d: function () { return [['Cómo llega', 'Su problema de hoy'], ['Cómo se va', 'Algo que se pueda ver'], ['Primer paso', A.pago && !noVende() ? usd(A.pago) : 'Con precio']]; } },
    { t: [['No publiques más.', 'Repite mejor.'], ['El mismo día,', 'cada semana.'], ['Te encuentran', 'sin perseguirlos.']], tipo: 'calendario', d: function () { return ['Semana 1', 'Semana 2', 'Semana 3', 'Semana 4']; } },
    { t: [['No es falta de ganas.', 'Es falta de pasos.'], ['Cada entrega,', 'por los mismos pasos.'], ['Cabe más,', 'en las mismas horas.']], tipo: 'ruta4', d: function () { return ['Recibir', 'Preparar', 'Entregar', 'Pedir que vuelva']; } }
  ];

  function pelicula(r) {
    W.precarga(); var s = r.s, o = r.ord, fx = [], E = [], cap = -1;
    var tras = function (t, f) { fx.push(gsap.delayedCall(t, f)); };
    var cuenta = function (f, v, t) { var c = { v: 0 }; f(quieto ? v : 0); if (!quieto) fx.push(gsap.to(c, { v: v, duration: t, ease: 'power2.out', onUpdate: function () { f(Math.round(c.v)); }, onComplete: function () { f(v); } })); };
    var entra = function (x, d, m) { fx.push(gsap.fromTo(x, { opacity: 0, y: 16, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: .55, delay: d, ease: 'expo.out', onStart: m ? function () { suena(m); } : null })); };
    var base = function (hechas) { calla(function () { luces(function (k) { return hechas && hechas.indexOf(k) >= 0 ? 1 : nivelDe(s[k]); }, function (k) { return s[k] >= 50 || !!hechas && hechas.indexOf(k) >= 0; }, function (k) { return s[k] >= 67 || !!hechas && hechas.indexOf(k) >= 0; }); W.E.alba = 0; W.sale(0); W.pista(false); W.fichas(0, 0); limpiaSala(); }); };
    var capi = function () { cap++; }, m = function (v, t, toma, f, x) { E.push(Object.assign({ v: v, t: t, toma: toma, f: f, c: cap }, x || {})); };
    var lit = TODAS.filter(function (k) { return s[k] != null && s[k] >= 50; }), osc = o.filter(function (k) { return s[k] < 50; }), graves = osc.slice(0, 2), nu = function (n) { return n === 1 ? 'uno' : n; };
    var notasDe = function (L, mal, d0) { L.forEach(function (k, i) { tras(d0 + i * .3, function () { var b = marca(k, PIEZAS[k], '0', mal); cuenta(function (v) { b.textContent = v; }, s[k], .7); if (mal) W.freno(k, true); suena(mal ? 'tic' : 'luz', k); if (mal) suena('cuenta', k); }); }); }, fijas = function (L) { L.forEach(function (k) { marca(k, PIEZAS[k], s[k], s[k] < 50); }); }, faltan = function () { r.pend.forEach(function (k) { marca(k, PIEZAS[k], 'Por validar').className = 'pend'; }); };

    /* 1. la sede: primero lo que funciona, después lo que frena */
    capi(); m('b1', ['Esta es tu escudería,', 'por dentro.'], 'todo', function () { base(); }, { lento: 2.6, min: 5 });
    if (lit.length) m('b2', ['Los que tienen luz,', 'funcionan.'], 'todo', function () { base(); notasDe(lit, false, .4); }, { min: 3 + lit.length * .3 }); else m('b2x', ['Hoy, ninguno', 'tiene toda su luz.'], 'todo', function () { base(); });
    if (osc.length) {
      m('b3', ['Pero ' + nu(osc.length) + (osc.length === 1 ? ' está' : ' están'), 'a oscuras.'], 'todo', function () { base(); fijas(lit); faltan(); notasDe(TODAS.filter(function (k) { return osc.indexOf(k) >= 0; }), true, .5); }, { min: 5.4 });
      /* 2. el cuello de botella, con sus propias respuestas */
      capi(); m('p_' + o[0], ['Lo que más te frena:', PIEZAS[o[0]].toLowerCase() + '.'], o[0], function (p) { base(); W.freno(o[0], true); var g = el('div', 'grande mal', '0'); g.appendChild(el('small', '', 'de 100')); p.appendChild(g); fx.push(gsap.fromTo(g, { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .6, delay: 1.1, ease: 'expo.out' })); tras(1.15, function () { suena('cuenta'); cuenta(function (v) { g.firstChild.nodeValue = v; }, s[o[0]], .9); }); tras(2.05, function () { suena('impacto'); }); }, { min: 4.8 });
      var dichas = [], por = [['celular', 'urgencias'], ['queda'], ['equipo'], ['guarda'], [], ['explica'], ['origen', 'publica'], ['capacidad', 'vuelven']];
      osc.forEach(function (k, n) { por[k].filter(function (q) { return A[q] === 0 || A[q] === 1; }).slice(0, n ? 1 : 2).forEach(function (q) { dichas.push([q, k]); }); });
      dichas.slice(0, 3).forEach(function (d) { var q = d[0], k = d[1]; m('a_' + q + '_' + A[q], DICHO[q][A[q]], k, function () { base(); W.luz(k, .55); W.freno(k, true); if (q === 'capacidad') W.cola(10); if (q === 'queda') W.medidor((A.ingreso || 1000) * (A.queda ? .2 : .06), A.ingreso || 1000); if (q === 'urgencias') tras(.9, function () { suena('reloj', k); });
        tras(dura('a_' + q + '_' + A[q]) * .55, function () { W.luz(k, .1); if (q === 'celular') { W.ir('todo', 1.8); TODAS.forEach(function (z, i) { tras(.25 + i * .09, function () { W.luz(z, .02); W.conectar(z, false); W.equipo(z, false); }); }); } }); }, { min: q === 'celular' ? 4.6 : 3.6 }); });
      m('cambia', ['Eso es lo que cambia', 'este plan.'], 'todo', function () { base(); suena('sube'); osc.forEach(function (k, i) { tras(.5 + i * .13, function () { W.luz(k, .75); }); }); tras(2.2, function () { calla(function () { base(); }); }); }, { min: 3.4 });
    }
    /* 3. las personas que preguntan */
    if (A.piden === 0) { capi(); m('v_cero', ['Todavía nadie', 'te pide precio.'], 'fichas', function () { base(); W.luz(4, .7); }, { min: 4 }); }
    if (A.piden > 0) {
      capi(); var pr = function () { W.precio(A.pago && !noVende() ? '$' + fmt(A.pago) : ''); };
      m(A.piden === 1 ? '' : 'v_piden', A.piden === 1 ? ['Cada mes, 1 persona', 'te pide precio.'] : ['Cada mes, ' + A.piden + ' personas', 'te piden precio.'], 'fichas', function () { base(); W.luz(4, .85); pr(); tras(.7, function () { W.fichas(A.piden, 0); }); }, { min: 4.4 });
      if (A.si != null) {
        if (A.si > 0) m('v_si', [A.si + (A.si === 1 ? ' te dice' : ' te dicen'), 'que sí.'], 'fichas', function () { calla(function () { base(); W.luz(4, .85); pr(); W.fichas(A.piden, 0); }); tras(.5, function () { W.fichas(A.piden, A.si); suena('luz', 4); }); }, { min: 3.2 });
        if (r.fuera > 0) { var sg = A.seguimiento == null ? 0 : A.seguimiento; m('seg_' + sg, [r.fuera === 1 ? '1 persona' : 'A los otros ' + r.fuera + ',', r.fuera === 1 ? 'se fue sin comprar.' : SEG[sg]], 'caen', function () { calla(function () { base(); W.luz(4, .85); pr(); W.fichas(A.piden, A.si); }); tras(1.1, function () { W.fichas(A.piden, A.si, true); }); }, { min: 5.4 }); }
      }
    }
    /* 4. la meta */
    var falta = !noVende() && A.pago && A.ingreso != null && A.meta > A.ingreso ? Math.ceil((A.meta - A.ingreso) / A.pago) : 0, hay = A.si || 0;
    if (falta) {
      capi(); m('v_meta', ['Quieres llegar a', usd(A.meta) + ' al mes.'], 'fichas', function (p) { calla(function () { base(); W.luz(4, .85); pr(); W.fichas(Math.min(100, hay), hay); }); tras(1.5, function () { W.fichas(Math.min(100, hay + falta), hay, false, 0, true); }); }, { t2: [falta === 1 ? 'Te falta' : 'Te faltan', fmt(falta) + (falta === 1 ? ' cliente.' : ' clientes.')], min: 6.4 });
      if (r.fuera > 0) m('v_cuenta', [r.mas === 1 ? 'Si 1 dijera que sí:' : 'Si ' + r.mas + ' dijeran que sí:', usd(r.dinero) + ' más.'], 'fichas', function (p, h) { calla(function () { base(); W.luz(4, .85); pr(); W.fichas(Math.min(100, hay + falta), hay, false, 0, true); }); p.appendChild(el('p', 'legal', 'Cálculo hecho con tus respuestas: 1 de cada 5 de quienes se fueron. Preguntar no es comprar: no es una promesa de resultados.')); tras(1.7, function () { W.fichas(Math.min(100, hay + falta), hay + Math.min(r.mas, falta), false, 0, true); suena('sube'); }); }, { min: 6.6 });
    }
    /* 5. el orden */
    if (graves.length > 1) { capi(); m('orden', ['El orden', 'importa.'], 'todo', function () { base(); graves.forEach(function (k, i) { tras(.8 + i * 1.3, function () { marca(k, PIEZAS[k], i + 1); W.luz(k, .9); W.conectar(k, true); }); }); }, { t2: ['Cada arreglo', 'abre el siguiente.'], min: 5.2 }); }
    /* 6. los arreglos, uno por capítulo */
    var hechas = [];
    graves.forEach(function (k, n) {
      var a = ARREGLO[k], antes = hechas.slice(), tag = (graves.length > 1 ? 'Arreglo ' + (n + 1) : 'Tu arreglo') + ': ' + PIEZAS[k].toLowerCase(), L; capi(); hechas.push(k);
      m('x' + k + '_1', a.t[0], k, function () { base(antes); W.luz(k, .5); W.freno(k, true); }, { tag: tag, min: 3.8 });
      m('x' + k + '_2', a.t[1], k, function (p) { calla(function () { base(antes); }); W.luz(k, .7); demo(p, a, false); }, { tag: tag, min: a.tipo === 'relevo' ? 6.6 : a.tipo === 'ruta4' ? 6 : 5.8 });
      m('x' + k + '_3', a.t[2], k, function (p) { calla(function () { base(antes); W.luz(k, .7); }); demo(p, a, true); tras(.7, function () { W.freno(k, false); W.luz(k, 1); W.equipo(k, true); W.conectar(k, true); suena(['graba', 'datos', 'pasos', 'servidor', 'papeles', 'lapiz', 'camara', 'pistola'][k], k); }); }, { tag: tag, min: 3.8 });
    });
    function demo(p, a, ya) {
      var c = el('div', 'demo ' + a.tipo); a.d().forEach(function (d, i) {
        var x = el('div'), t0 = ya ? 0 : .55 + i * .5;
        if (a.tipo === 'tarjetas') { x.appendChild(el('b', '', d[0])); x.appendChild(el('span', '', d[1])); }
        if (a.tipo === 'calendario') { x.appendChild(el('span', '', d)); var g = el('div', 'dias'); for (var q = 0; q < 7; q++) { var z = el('i', q === 2 && ya ? 'on' : ''); g.appendChild(z); if (q === 2 && !ya) (function (z) { tras(t0 + .7 + i * .25, function () { z.className = 'on'; suena('paso' + Math.min(3, i + 1)); }); })(z); } x.appendChild(g); }
        if (a.tipo === 'ruta4') { x.appendChild(el('i', ya ? 'on' : '')); x.appendChild(el('span', '', d)); if (!ya) tras(2.9 + i * .45, function () { x.firstChild.className = 'on'; suena('paso' + Math.min(3, i + 1)); }); }
        if (a.tipo === 'chat') { x.appendChild(el('small', '', d[0])); x.appendChild(el('span', '', d[1])); }
        if (a.tipo === 'relevo') { x.appendChild(el('span', '', d[0])); var b = el('b', ya ? 'on' : '', ya ? d[2] : d[1]); x.appendChild(b); if (!ya) tras(3.1 + i * .5, function () { b.textContent = d[2]; b.className = 'on'; suena('conecta'); }); }
        c.appendChild(x); if (!ya) entra(x, t0, a.tipo === 'chat' ? 'aviso' : 'toque');
      }); p.appendChild(c);
    }
    /* 7. crecer, conectado y entrega */
    if (graves.length) { capi(); m('crecer', ['Con eso, aguanta.', 'Ahora, a crecer.'], 'todo', function () { base(hechas); }, { t2: ['Primero, quien ya preguntó.', 'Después, gente nueva.'], min: 6.5 });
      m('s9', ['Cada semana,', 'una conexión.'], 'todo', function () { base(); osc.forEach(function (k, i) { tras(.4 + i * .62, function () { if (i < 4) marca(k, 'Semana', i + 1); W.luz(k, 1); W.equipo(k, true); W.conectar(k, true); }); }); }, { min: 2 + osc.length * .64 }); }
    capi(); m('s10', ['Una escudería completa,', 'conectada.'], 'alba', function () { base(TODAS); suena('amanecer'); fx.push(gsap.to(W.E, { alba: 1, duration: 4.4, ease: 'power1.inOut' })); var q = dura('s10'); tras(q - 2.3, function () { suena('motor'); W.E.vida = 1; W.ir('auto', 2.2); }); tras(q - .1, function () { W.sale(2); }); }, { min: dura('s10') + 1.9, lento: 4 });
    /* el auto entra a la pista: es la meta del plan, no un resultado ya logrado */
    m('s10b', ['Un buen piloto', 'no gana solo.'], 'alba', function (p) { calla(function () { base(TODAS); }); W.E.alba = 1; W.E.vida = 0; W.sale(3); W.pista(true); suena('pista'); p.appendChild(el('p', 'legal', 'Es la meta del plan, no un resultado ya logrado.')); }, { t2: ['Antes de acelerar,', 'conecta.'], min: 8.7 });
    /* la división que va primero, con su razón */
    m('r_' + r.ruta, ['Por dónde empezar:', RUTAS[r.ruta][0].replace('CONNECTA ', '') + '.'], 'cierre', function (p) { calla(function () { base(TODAS); }); W.E.alba = .85; W.sale(3); var c = el('div', 'ruta'); c.style.margin = 'auto 0 72px'; c.appendChild(el('b', '', RUTAS[r.ruta][0])); c.appendChild(el('p', '', r.porque)); if (r.luego) c.appendChild(el('p', '', 'Después: ' + RUTAS[r.luego][0].replace('CONNECTA ', '') + '.')); p.appendChild(c); entra(c, .9, 'conecta'); }, { min: 7.5 });
    capi(); m('s11', ['Tu plan completo', 'está aquí.'], 'cierre', function (p) { calla(function () { base(TODAS); }); W.E.alba = .85; W.sale(3); var a = aviso(p, r); fx.push(gsap.fromTo(a, { opacity: 0, y: -46, scale: .94 }, { opacity: 1, y: 0, scale: 1, duration: .7, delay: .8, ease: 'expo.out', onStart: function () { suena('aviso'); } })); }, { min: 6 });
    m('s12', ['Le faltan', '3 huecos.'], 'cierre', function (p) { calla(function () { base(TODAS); }); W.E.alba = .85; W.sale(3); aviso(p, r); cierre(p, r); }, { fin: true });

    var i = -1, t = 0, D = 0, pausa = false, t2 = null, h1, ctl = null, ond = [];
    E.forEach(function (e) { e.D = Math.max((e.min || 0) * (/^s10/.test(e.v) ? 1 : .84), dura(e.v) + .32); }); var CD = []; E.forEach(function (e) { e.antes = CD[e.c] || 0; CD[e.c] = e.antes + e.D; });
    barra.innerHTML = CD.map(function () { return '<i style="--dur:0s"></i>'; }).join('');
    function escena(n) {
      n = Math.max(0, Math.min(E.length - 1, n)); i = n; var e = E[n]; fx.forEach(function (x) { x.kill(); }); fx = []; limpia(); t = 0; D = e.D; t2 = e.t2 ? D * (e.v === 's10b' ? .74 : .48) : null; if (pausa) alterna();
      [].forEach.call(barra.children, function (b, k) { b.style.setProperty('--p', k < e.c ? 1 : k > e.c ? 0 : e.antes / CD[k]); });
      turno++; gsap.killTweensOf(esc.children); esc.textContent = ''; var p = el('div', 'p'); esc.appendChild(p); W.ir(e.toma, e.lento ? e.lento * .8 : 1.1); h1 = titulo(e.t); p.appendChild(h1); pone(h1); $('capitulo').textContent = e.tag || '';
      if (!e.fin) { [['a', 'Escena anterior', -1], ['b', 'Escena siguiente', 1]].forEach(function (z) { var b = boton('toca ' + z[0], '', function () { suena('toque'); escena(i + z[2]); }); b.setAttribute('aria-label', z[1]); p.appendChild(b); }); }
      e.f(p); if (!e.fin) p.appendChild(ctl); voz(e.v);
    }
    function pone(h) { ajusta(h); suena('texto'); if (!quieto) fx.push(gsap.from(h.querySelectorAll('i'), { opacity: 0, filter: 'blur(12px)', y: 5, duration: .6, stagger: .08, delay: .2, ease: 'power2.out' })); }
    function alterna() { pausa = !pausa; fx.forEach(function (x) { x.paused(pausa); }); if (pausa) au.pause(); else if (E[i].v && !au.ended && au.src) { var p = au.play(); if (p) p.catch(function () {}); } pp.innerHTML = PP[+pausa]; pp.setAttribute('aria-label', pausa ? 'Reproducir' : 'Pausar'); }
    var PP = ['<svg viewBox="0 0 20 20" fill="currentColor"><path d="M6 4h2.6v12H6zM11.4 4H14v12h-2.6z"/></svg>', '<svg viewBox="0 0 20 20" fill="currentColor"><path d="M6.5 4l9 6-9 6z"/></svg>'], pp = boton('ico', '', function () { alterna(); }); pp.innerHTML = PP[0]; pp.setAttribute('aria-label', 'Pausar');
    ctl = el('div', 'control'); var on = el('div', 'onda'); for (var k = 0; k < 41; k++) { var b = el('i'); on.appendChild(b); ond.push(b); } var bo = boton('ico bocina', '', bocina); bo.setAttribute('aria-label', 'Sonido'); ctl.appendChild(pp); ctl.appendChild(on); ctl.appendChild(bo); ctl.querySelector('.bocina').innerHTML = $('sonido').innerHTML; $('sonido').hidden = true;
    var ult = performance.now();
    peli = function () {
      var a = performance.now(), dt = Math.min(.1, (a - ult) / 1000); ult = a; if (i < 0 || pausa || congela || document.hidden) return; t += dt; var e = E[i], v = window.VOZ[e.v] || '';
      barra.children[e.c].style.setProperty('--p', Math.min(1, (e.antes + Math.min(t, D)) / CD[e.c])); var n = +v[Math.floor(t * 10)] || 0;
      ond.forEach(function (b, k) { var c = 1 - Math.abs(k - 20) / 21; b.style.transform = 'scaleY(' + Math.max(.07, n / 9 * c * (.45 + .55 * Math.abs(Math.sin(k * 1.7 + t * 9)))) + ')'; });
      if (t2 && t > t2) { t2 = null; var h = titulo(e.t2); h1.replaceWith(h); h1 = h; pone(h); }
      if (t >= D && !e.fin) escena(i + 1);
    };
    gsap.ticker.add(peli); teclas = function (e) { if ($('plan')) return; if (e.key === 'ArrowRight') escena(i + 1); if (e.key === 'ArrowLeft') escena(i - 1); if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); alterna(); } }; addEventListener('keydown', teclas);
    acaba = function () { gsap.ticker.remove(peli); peli = null; removeEventListener('keydown', teclas); fx.forEach(function (x) { x.kill(); }); limpia(); au.pause(); $('sonido').hidden = false; $('capitulo').textContent = ''; };
    otra = function () { escena(0); }; pausaPeli = function (v) { congela = v; if (v) au.pause(); }; escena(0);
    return E;
  }
  function aviso(p, r) {
    var a = boton('aviso', '', function () { abrir(r); }), i = el('img'), d = el('span'), n = corto(A.nombre), k = PIEZAS[r.ord[0]].toLowerCase(); i.src = 'assets/icono.png'; i.alt = '';
    d.appendChild(el('small', '', 'CONNECTA')); d.appendChild(el('b', '', (n ? n + ', tu' : 'Tu') + ' plan está listo')); d.appendChild(el('span', '', r.fuera > 0 ? (r.fuera === 1 ? '1 persona te pide precio y se va. ' : r.fuera + ' personas te piden precio y se van. ') + 'Empieza por ' + k + '.' : 'Empieza por ' + k + '.')); a.appendChild(i); a.appendChild(d); a.appendChild(el('small', '', 'ahora')); p.appendChild(a); return a;
  }
  function enlace(cl, tx, url, falta) { if (url) { var a = el('a', cl, tx); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; } var b = boton(cl, tx, function () { b.textContent = falta; setTimeout(function () { b.textContent = tx; }, 2200); }); return b; }
  function abrir(r) {
    if ($('plan')) return; au.pause(); pausaPeli(true); suena('hoja'); var s = r.s.map(nivelDe), F = {};
    var o = el('div'); o.id = 'plan'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Tu plan'); var b = el('header'); b.appendChild(el('span', '', 'Tu plan')); b.appendChild(boton('', 'Cerrar', cerrar)); o.appendChild(b); var c = el('div', 'hoja'); o.appendChild(c); document.body.appendChild(o);
    if (!quieto) gsap.from(o, { yPercent: 100, duration: .6, ease: 'expo.out', clearProps: 'transform' });
    setTimeout(function () {
      if (W.foto) try { F.todo = W.foto('todo', s, 0, -1, 640, 820); [r.ord[0], r.ord[1]].forEach(function (k) { if (k == null) return; var x = s.slice(), y = []; x[k] = 1; y[k] = 1; F[k] = W.foto(k, x, 0, -1, 720, 500, y); }); F.alba = W.foto('alba', TODAS.map(function () { return 1; }), 1, -1, 720, 860, TODAS.map(function () { return 1; })); } catch (e) { console.warn(e); }
      c.innerHTML = Plan.html({ A: A, r: r, corto: corto, fotos: F, ruta: RUTAS[r.ruta], RUTAS: RUTAS }); W.pausa && W.pausa(true);
      var z = c.querySelector('.acc'); z.appendChild(enlace('btn', 'Agendar mi llamada, 30 min gratis', CFG.LINK_LLAMADA, 'Falta conectar el calendario'));
      [].forEach.call(c.querySelectorAll('.copia'), function (x) { x.onclick = function () { var t = x.previousElementSibling.textContent, ok = function (m) { x.textContent = m; setTimeout(function () { x.textContent = 'Copiar'; }, 1800); }; try { navigator.clipboard.writeText(t).then(function () { ok('Copiado'); }, function () { ok('Mantén presionado el texto'); }); } catch (e) { ok('Mantén presionado el texto'); } }; });
      if (!quieto) gsap.from(c.children, { opacity: 0, duration: .5 });
    }, quieto ? 0 : 650);
    b.querySelector('button').focus({ preventScroll: true });
  }
  function cerrar() { var o = $('plan'); if (!o) return; suena('hoja'); W.pausa && W.pausa(false); pausaPeli(false); if (quieto) o.remove(); else gsap.to(o, { yPercent: 100, duration: .4, ease: 'power2.in', onComplete: function () { o.remove(); } }); }
  addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(); });
  function cierre(p, r) {
    var L = Plan.huecos({ A: A, r: r }), h = el('ul', 'huecos'), fi = el('div', 'fin'); L.forEach(function (x) { h.appendChild(el('li', '', x[0])); }); if (!quieto) L.forEach(function (x, i) { setTimeout(function () { if (h.isConnected) suena('paso' + (i + 1)); }, 850 + i * 550); }); h.appendChild(el('li', 'ult', 'Los cerramos juntos en tu llamada.')); p.appendChild(h);
    fi.appendChild(boton('btn late', 'Abrir mi plan', function () { abrir(r); })); var gg = el('div'); gg.style.cssText = 'display:flex;justify-content:center'; gg.appendChild(boton('liga', 'Ver otra vez', function () { otra(); })); gg.appendChild(boton('liga', 'Empezar de cero', function () { acaba(); A = {}; W.nombre(''); portada(); })); fi.appendChild(gg); p.appendChild(fi);
    if (!quieto) { gsap.from(h.children, { opacity: 0, x: 10, duration: .5, stagger: .55, delay: .8, ease: 'expo.out' }); gsap.from(fi, { opacity: 0, y: 16, duration: .6, delay: 2.4, ease: 'expo.out', clearProps: 'transform,opacity' }); }
  }
  addEventListener('resize', function () { [].forEach.call(esc.querySelectorAll('.t'), ajusta); });

  /* si la página se actualiza, conserva las respuestas */
  var hot = window.claude && window.claude.hot; if (hot && hot.snapshot) try { hot.snapshot(function () { return { A: A, en: en }; }); } catch (e) {}
  function inicio(d) { if (d && d.A && d.en >= 0 && d.en < Q.length) { A = d.A; if (A.nombre) W.nombre(A.nombre); ir(d.en, 1); } else if (d && d.A && d.en === Q.length) { A = d.A; W.nombre(A.nombre || ''); puerta(lectura()); } else portada(); }
  if (hot && hot.ready) hot.ready(inicio); else inicio((hot && hot.data) || null);
  window.DX = { ficha: function (a) { A = a; return perfil(lectura()); }, lectura: function (a) { A = a; return lectura(); }, usados: usados, puerta: function (a) { A = a; if (a.nombre) W.nombre(a.nombre); puerta(lectura()); }, escenas: function (a) { A = a; listo = true; return pelicula(lectura()).map(function (e) { return [e.c, e.v, e.t.join(' '), +e.D.toFixed(1)]; }); }, pelicula: function (a) { A = a; listo = true; if (a.nombre) W.nombre(a.nombre); pelicula(lectura()); }, W: W, abrir: function (a) { if (a) A = a; abrir(lectura()); } };
})();
