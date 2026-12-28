/* CONNECTA — diagnóstico interactivo.
   Una pregunta por pantalla. Las preguntas salen del cuestionario que ya está en tu sitio actual.
   Cada respuesta enciende su área en la red 3D. Al terminar se muestra una lectura en pantalla.
   ENVÍO: mientras ENDPOINT esté vacío no se manda nada a ningún lado (vista previa).
   La lógica de puntuación y la división recomendada son PROVISIONALES: hay que revisarlas con Antonio. */
(function () {
  'use strict';
  var ENDPOINT = '';            /* por llenar: URL que recibe las respuestas (Google Sheets, CRM o Supabase) */
  var LINK_LLAMADA = '';        /* por llenar: enlace del calendario para la llamada de 20 min */
  var LINK_REPORTE = '';        /* por llenar: enlace de pago del reporte de 33 USD */

  var d = document, gsap = window.gsap, S = window.ConnectaScenes;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var AREAS = ['Oferta', 'Contenido', 'Ventas', 'Sistemas', 'Tu tiempo'];
  var fmt = new Intl.NumberFormat('es-MX');
  var VENTAS = ['Aún no vendo', 'Menos de 1,000 USD', '1,000 a 5,000 USD', '5,000 a 10,000 USD', '10,000 a 25,000 USD', 'Más de 25,000 USD'];
  var VENTAS_MID = [0, 500, 3000, 7500, 17500, 30000];

  var Q = [
    { id: 'como', area: 0, type: 'chips', q: ['¿Cómo', 'vendes hoy?'], opts: ['Con mi marca personal: mentoría, consultoría o curso', 'Servicios a otros negocios', 'Producto o tienda', 'Aún no vendo'] },
    { id: 'ventas', area: 0, type: 'chips', grid: true, q: ['¿Cuánto vendiste', 'en los últimos 30 días?'], hint: 'Solo de tu negocio propio.', opts: VENTAS },
    { id: 'precio', area: 0, type: 'dial', unit: 'USD', min: 0, max: 5000, step: 50, def: 300, q: ['¿Cuál es tu', 'precio promedio?'], hint: 'El que más te compran.',
      fb: function (v) { return v === 0 ? 'Todavía sin precio fijo.' : 'Con 10 ventas al mes serían ' + fmt.format(v * 10) + ' USD.'; } },
    { id: 'publica', area: 1, type: 'chips', q: ['¿Cuántas veces por semana', 'publicas contenido?'], opts: ['No publico', '1 a 3', '4 a 7', 'Más de 7'] },
    { id: 'origen', area: 1, type: 'multi', q: ['¿De dónde te llegan', 'los clientes?'], hint: 'Puedes marcar varias.', opts: ['Recomendaciones', 'Contenido', 'Anuncios', 'Prospección directa', 'Lanzamientos', 'Clientes anteriores', 'Otro'] },
    { id: 'conv', area: 2, type: 'dial', unit: '', min: 0, max: 100, step: 1, def: 10, q: ['¿Cuántas conversaciones de venta', 'tuviste el último mes?'], hint: 'Más o menos. Vale a ojo.',
      fb: function (v) { return v === 0 ? 'Ninguna por ahora.' : v === 1 ? 'Una conversación.' : v + ' conversaciones en un mes.'; } },
    { id: 'compran', area: 2, type: 'dial', unit: '', min: 0, max: 100, step: 1, q: ['¿Y cuántas de esas', 'terminaron en compra?'],
      setup: function (q, A) { q.max = Math.max(1, A.conv || 0); q.def = Math.round((A.conv || 0) * 0.2); },
      skipIf: function (A) { return !A.conv; },
      fb: function (v, A) { if (!A.conv) return ''; if (v > A.conv) return 'Son más que tus conversaciones.'; var r = Math.round((v / A.conv) * 10); return 'De cada 10, compran ' + r + '.'; } },
    { id: 'cierre', area: 2, type: 'chips', q: ['¿Cómo cierras', 'tus ventas?'], opts: ['Por llamada', 'Por chat', 'Las dos', 'Página con pago', 'Otro'] },
    { id: 'armado', area: 3, type: 'multi', q: ['¿Qué tienes', 'armado hoy?'], hint: 'Puedes marcar varias.', none: 'Nada todavía', opts: ['Página de venta', 'Video de venta', 'Calendario para agendar', 'Guion para chats', 'Calendario de contenido', 'CRM o seguimiento', 'Nada todavía'] },
    { id: 'contesta', area: 3, type: 'chips', q: ['¿Quién contesta', 'los mensajes de venta?'], opts: ['Yo, trabajo solo', 'Yo, aunque tengo equipo para otras cosas', 'Alguien de mi equipo', 'Nadie fijo'] },
    { id: 'horas', area: 4, type: 'dial', unit: 'h', min: 0, max: 80, step: 1, def: 30, q: ['¿Cuántas horas por semana', 'le dedicas al negocio?'],
      fb: function (v) { return v >= 50 ? 'Es más que una jornada completa.' : v >= 35 ? 'Casi una jornada completa.' : v === 0 ? 'Aún no le dedicas horas fijas.' : 'Unas ' + Math.round(v / 5) + ' horas al día entre semana.'; } },
    { id: 'freno', area: 4, type: 'chips', grid: true, q: ['¿Qué es lo que más', 'te frena hoy?'], opts: ['No tengo una oferta clara', 'No me llegan prospectos', 'Me escriben pero no compran', 'Agendan y no se presentan', 'Mi marca no comunica mi valor', 'Ya no puedo atender más', 'Hago todo yo solo', 'No sé, por eso pido el diagnóstico', 'Otra cosa'] },
    { id: 'meta', area: null, type: 'dial', unit: 'USD', min: 0, max: 100000, step: 500, q: ['¿Cuánto quieres vender al mes', 'dentro de 90 días?'],
      setup: function (q, A) { var m = VENTAS_MID[VENTAS.indexOf(A.ventas)] || 0; q.def = Math.max(1000, Math.round((m * 2) / 500) * 500); },
      fb: function (v, A) { var m = VENTAS_MID[VENTAS.indexOf(A.ventas)]; if (m == null) return ''; if (v <= m) return 'Es menos de lo que ya vendes.'; return 'Son unos ' + fmt.format(v - m) + ' USD más cada mes.'; } },
    { id: 'probado', area: null, type: 'text', long: true, optional: true, q: ['¿Qué has probado', 'que no te funcionó?'], hint: 'En pocas líneas. Es lo que más usamos para preparar tu llamada.', ph: 'Por ejemplo: anuncios sin una oferta clara…' },
    { id: 'nombre', area: null, type: 'text', q: ['Falta tu nombre', 'en el mapa.'], ph: 'Tu nombre' },
    { id: 'contacto', area: null, type: 'contact', q: ['¿A dónde te mandamos', 'tu lectura?'], hint: 'Con esto te ubicamos cuando agendes tu llamada.' }
  ];

  /* ---------- estado ---------- */
  var A = {}, i = -1, touched = {}, asked = {};
  var stage = d.getElementById('stage'), prog = d.getElementById('prog'), back = d.getElementById('back'), voiceBtn = d.getElementById('voice');
  var net = S ? S.Areas(d.getElementById('dxScene'), AREAS) : null;
  if (!net) d.getElementById('dxScene').classList.add('is-ready');

  /* etiquetas de las áreas encima de la escena */
  var labels = d.getElementById('dxLabels');
  labels.innerHTML = AREAS.map(function (n) { return '<span>' + n + '</span>'; }).join('');
  var lab = labels.children;
  function placeLabels() {
    if (!net) return;
    for (var k = 0; k < AREAS.length; k++) { var p = net.screen(k); if (p) { lab[k].style.left = (p.x * 100) + '%'; lab[k].style.top = (p.y * 100) + '%'; } }
    requestAnimationFrame(placeLabels);
  }
  requestAnimationFrame(placeLabels);

  function areaProgress() {
    AREAS.forEach(function (_, k) {
      var qs = Q.filter(function (q) { return q.area === k; });
      var done = qs.filter(function (q) { return A[q.id] != null; }).length;
      var v = qs.length ? done / qs.length : 0;
      if (net) net.light(k, v * 0.8);
      lab[k].classList.toggle('on', v > 0);
    });
  }

  /* ---------- voz opcional (voz del navegador, provisional) ---------- */
  var voiceOn = false, synth = window.speechSynthesis;
  if (!synth) voiceBtn.hidden = true;
  function say(text) {
    if (!voiceOn || !synth) return;
    try {
      synth.cancel(); var u = new SpeechSynthesisUtterance(text); u.lang = 'es-MX'; u.rate = 1.02;
      var vs = synth.getVoices().filter(function (v) { return /^es/i.test(v.lang); });
      var pick = vs.filter(function (v) { return /MX|US|419/.test(v.lang); })[0] || vs[0]; if (pick) u.voice = pick;
      synth.speak(u);
    } catch (e) { /* sin voz, sigue igual */ }
  }
  voiceBtn.addEventListener('click', function () {
    voiceOn = !voiceOn; voiceBtn.setAttribute('aria-pressed', String(voiceOn));
    if (voiceOn) { var h = stage.querySelector('h1,h2'); if (h) say(h.textContent); } else if (synth) synth.cancel();
  });

  /* ---------- utilidades ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function title(q) { return '<h2 class="two-tone"><span class="soft">' + esc(q[0]) + '</span> ' + esc(q[1]) + '</h2>'; }
  var arrow = '<svg class="ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  function visibleSteps() { return Q.filter(function (q) { return !(q.skipIf && q.skipIf(A)); }); }
  function setProgress() {
    var vs = visibleSteps(), at = i < 0 ? 0 : vs.indexOf(Q[i]) + 1;
    prog.style.transform = 'scaleX(' + (i >= Q.length ? 1 : at / (vs.length + 1)) + ')';
    back.hidden = i < 0 || i >= Q.length;
  }

  /* transición: avanzar desliza a la izquierda, volver desliza a la derecha */
  function swap(html, dir, after) {
    var old = stage.querySelector('.scr');
    var el = d.createElement('div'); el.className = 'scr'; el.innerHTML = html;
    stage.appendChild(el);
    var hd = el.querySelector('h1,h2');
    if (gsap && !reduce) {
      if (old) gsap.to(old, { x: dir * -60, opacity: 0, duration: 0.35, ease: 'power2.in', onComplete: function () { old.remove(); } });
      gsap.fromTo(el, { x: dir * 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: 'expo.out', delay: old ? 0.12 : 0 });
      if (hd && window.ConnectaSplit) gsap.fromTo(window.ConnectaSplit(hd), { opacity: 0, filter: 'blur(8px)', y: 10 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.8, ease: 'expo.out', stagger: 0.05, delay: 0.18 });
      var rest = el.querySelectorAll('.hint, .chips .chip, .dial, .field, .scr__foot, .res__rows, .res__div, .res__acts, .loading-list');
      gsap.fromTo(rest, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.035, delay: 0.35 });
    } else if (old) old.remove();
    if (hd) say(hd.textContent);
    if (after) after(el);
  }

  /* ---------- pantallas ---------- */
  function intro() {
    i = -1; setProgress();
    swap('<h1 class="two-tone" style="font-size:clamp(34px,9vw,44px)"><span class="soft">Conecta las piezas de tu negocio.</span> Mira dónde se frena.</h1>' +
      '<div class="scr__foot"><button class="btn btn--primary btn--block" id="go" type="button">Empezar ' + arrow + '</button>' +
      '<p class="scr__note">Unos 4 minutos de preguntas cortas. Al terminar ves tu lectura en pantalla.<br>Puedes activar la voz arriba a la derecha.</p></div>', 1, function (el) {
      el.querySelector('#go').addEventListener('click', function () { go(0, 1); });
    });
  }

  function go(n, dir) {
    while (n < Q.length && n >= 0 && Q[n].skipIf && Q[n].skipIf(A)) n += dir;
    if (n < 0) return intro();
    if (n >= Q.length) return finish();
    i = n; var q = Q[i]; if (q.setup) q.setup(q, A);
    setProgress(); snapshot();
    var h = title(q.q) + (q.hint ? '<p class="hint">' + esc(q.hint) + '</p>' : '');
    if (q.type === 'chips' || q.type === 'multi') chipsScreen(q, h, dir);
    else if (q.type === 'dial') dialScreen(q, h, dir);
    else if (q.type === 'text') textScreen(q, h, dir);
    else contactScreen(q, h, dir);
  }
  function next() { areaProgress(); go(i + 1, 1); }
  back.addEventListener('click', function () { go(i - 1, -1); });

  function chipsScreen(q, h, dir) {
    var multi = q.type === 'multi', cur = A[q.id];
    var sel = multi ? (cur || []) : cur;
    var html = h + '<div class="scr__foot"><div class="chips' + (q.grid ? ' chips--grid' : '') + (sel && !multi ? ' is-picked' : '') + '" role="group">' +
      q.opts.map(function (o, k) { var on = multi ? sel.indexOf(o) > -1 : sel === o; return '<button type="button" class="chip" data-k="' + k + '" aria-pressed="' + on + '">' + esc(o) + '</button>'; }).join('') + '</div>' +
      (multi ? '<button class="btn btn--primary btn--block" id="ok" type="button"' + (sel.length ? '' : ' disabled') + '>Seguir ' + arrow + '</button>' : '') + '</div>';
    swap(html, dir, function (el) {
      var box = el.querySelector('.chips'), ok = el.querySelector('#ok'), locked = false;
      box.addEventListener('click', function (e) {
        var b = e.target.closest('.chip'); if (!b || locked) return;
        var o = q.opts[+b.dataset.k];
        if (multi) {
          var arr = (A[q.id] || []).slice(), at = arr.indexOf(o);
          if (o === q.none) arr = at > -1 ? [] : [o];
          else { arr = arr.filter(function (x) { return x !== q.none; }); if (at > -1) arr.splice(at, 1); else arr.push(o); }
          A[q.id] = arr.length ? arr : null;
          [].forEach.call(box.children, function (c) { c.setAttribute('aria-pressed', String(arr.indexOf(q.opts[+c.dataset.k]) > -1)); });
          ok.disabled = !arr.length; snapshot();
        } else {
          A[q.id] = o; locked = true;
          [].forEach.call(box.children, function (c) { c.setAttribute('aria-pressed', String(c === b)); });
          box.classList.add('is-picked'); snapshot();
          setTimeout(next, reduce ? 120 : 520);
        }
      });
      if (ok) ok.addEventListener('click', function () { if (A[q.id]) next(); });
    });
  }

  function dialScreen(q, h, dir) {
    var n = Math.round((q.max - q.min) / q.step) + 1, val = A[q.id] != null ? Math.min(A[q.id], q.max) : (q.def != null ? q.def : q.min);
    var ticks = ''; for (var t = 0; t < n; t++) ticks += '<i' + (t % 10 === 0 ? ' class="mj"' : '') + '></i>';
    var unit = q.unit ? '<small>' + esc(q.unit) + '</small>' : '';
    var html = h + '<div class="scr__foot"><div class="dial" tabindex="0" role="slider" aria-label="' + esc(q.q.join(' ')) + '" aria-valuemin="' + q.min + '" aria-valuemax="' + q.max + '">' +
      '<div class="dial__val"><span id="dv"></span>' + unit + '</div><div class="dial__rail" id="rail">' + ticks + '</div><span class="dial__needle"></span>' +
      '<p class="dial__fb" id="fb"></p></div><button class="btn btn--primary btn--block" id="ok" type="button">Seguir ' + arrow + '</button></div>';
    swap(html, dir, function (el) {
      var rail = el.querySelector('#rail'), dv = el.querySelector('#dv'), fb = el.querySelector('#fb'), dial = el.querySelector('.dial'), ok = el.querySelector('#ok');
      var TW = 12, raf = 0;
      function show(v, quiet) {
        val = v; dv.textContent = fmt.format(v); dial.setAttribute('aria-valuenow', v); dial.setAttribute('aria-valuetext', fmt.format(v) + ' ' + (q.unit || ''));
        if (!quiet) { fb.classList.remove('ask'); fb.textContent = q.fb ? q.fb(v, A) : ''; }
      }
      function fromScroll() { var k = Math.round(rail.scrollLeft / TW); show(Math.min(q.max, q.min + k * q.step)); }
      function toVal(v, smooth) { rail.scrollTo({ left: ((v - q.min) / q.step) * TW, behavior: smooth && !reduce ? 'smooth' : 'auto' }); }
      requestAnimationFrame(function () { toVal(val, false); show(val, true); fb.textContent = q.fb ? q.fb(val, A) : ''; });
      rail.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { touched[q.id] = true; fromScroll(); }); }, { passive: true });
      /* arrastrar con el ratón; el snap nativo hace de imán al soltar */
      var drag = null;
      rail.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; drag = { x: e.clientX, s: rail.scrollLeft }; rail.style.scrollSnapType = 'none'; rail.setPointerCapture(e.pointerId); rail.style.cursor = 'grabbing'; });
      rail.addEventListener('pointermove', function (e) { if (drag) rail.scrollLeft = drag.s - (e.clientX - drag.x); });
      function end() { if (!drag) return; drag = null; rail.style.cursor = ''; rail.style.scrollSnapType = ''; toVal(val, true); }
      rail.addEventListener('pointerup', end); rail.addEventListener('pointercancel', end);
      rail.addEventListener('wheel', function (e) { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); rail.scrollLeft += e.deltaY; } }, { passive: false });
      dial.addEventListener('keydown', function (e) {
        var big = e.shiftKey ? 10 : 1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); touched[q.id] = true; toVal(Math.min(q.max, val + q.step * big), true); }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); touched[q.id] = true; toVal(Math.max(q.min, val - q.step * big), true); }
        if (e.key === 'Enter') ok.click();
      });
      ok.addEventListener('click', function () {
        if (q.id === 'compran' && val > (A.conv || 0)) { fb.classList.add('ask'); fb.textContent = 'Son más que tus conversaciones. Desliza para ajustarlo.'; return; }
        if (!touched[q.id] && !asked[q.id] && A[q.id] == null) { asked[q.id] = true; fb.classList.add('ask'); fb.textContent = '¿Son ' + fmt.format(val) + (q.unit ? ' ' + q.unit : '') + '? Desliza para cambiarlo.'; return; }
        A[q.id] = val; next();
      });
    });
  }

  function textScreen(q, h, dir) {
    var v = A[q.id] || '';
    var input = q.long
      ? '<div class="field"><textarea id="tx" placeholder="' + esc(q.ph) + '" maxlength="800">' + esc(v) + '</textarea></div>'
      : '<div class="field field--go"><input id="tx" type="text" autocomplete="given-name" placeholder="' + esc(q.ph) + '" value="' + esc(v) + '" maxlength="60"><button class="go" id="ok" type="button" aria-label="Seguir"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 8h10M9 4l4 4-4 4"/></svg></button><span class="err" id="er"></span></div>';
    var foot = q.long ? '<button class="btn btn--primary btn--block" id="ok" type="button">Seguir ' + arrow + '</button>' + (q.optional ? '<button class="link-btn" id="skip" type="button">Saltar esta</button>' : '') : '';
    var html = h + '<div class="stack">' + input + '</div><div class="scr__foot">' + foot + '</div>';
    swap(html, dir, function (el) {
      var tx = el.querySelector('#tx'), ok = el.querySelector('#ok'), er = el.querySelector('#er'), skip = el.querySelector('#skip');
      setTimeout(function () { try { tx.focus({ preventScroll: true }); } catch (e) {} }, 400);
      function submit() {
        var val = tx.value.trim();
        if (!val && !q.optional) { if (er) er.textContent = 'Escribe tu nombre para seguir.'; tx.parentNode.classList.add('is-err', 'shake'); setTimeout(function () { tx.parentNode.classList.remove('shake'); }, 420); return; }
        A[q.id] = val || null; next();
      }
      tx.addEventListener('input', function () { A[q.id] = tx.value; snapshot(); if (er && tx.value.trim()) { er.textContent = ''; tx.parentNode.classList.remove('is-err'); } });
      tx.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !q.long) { e.preventDefault(); submit(); } });
      ok.addEventListener('click', submit);
      if (skip) skip.addEventListener('click', function () { A[q.id] = null; next(); });
    });
  }

  /* WhatsApp: acepta cualquier formato y lo limpia; se muestra en grupos de cuatro */
  function cleanPhone(s) { var t = String(s).trim(), plus = t.charAt(0) === '+'; return (plus ? '+' : '') + t.replace(/\D/g, ''); }
  function groupPhone(s) { var plus = s.charAt(0) === '+', dg = s.replace(/\D/g, ''); return (plus ? '+' : '') + dg.replace(/(\d{4})(?=\d)/g, '$1 '); }
  function contactScreen(q, h, dir) {
    var c = A.contacto || {};
    var html = h + '<div class="stack">' +
      '<div class="field"><input id="em" type="email" inputmode="email" autocomplete="email" placeholder="Tu correo" value="' + esc(c.email || '') + '"><span class="err" id="eem"></span></div>' +
      '<div class="field"><input id="wa" type="tel" inputmode="tel" autocomplete="tel" placeholder="WhatsApp con código de país" value="' + esc(c.wa ? groupPhone(c.wa) : '') + '"><span class="err" id="ewa"></span></div>' +
      '<label class="check"><input id="ok_datos" type="checkbox"' + (c.ok ? ' checked' : '') + '><span>Acepto que CONNECTA use estos datos para preparar mi diagnóstico y contactarme sobre él.</span></label>' +
      '</div><div class="scr__foot"><button class="btn btn--primary btn--block" id="send" type="button">Ver mi lectura ' + arrow + '</button><p class="scr__note" id="enote"></p></div>';
    swap(html, dir, function (el) {
      var em = el.querySelector('#em'), wa = el.querySelector('#wa'), ck = el.querySelector('#ok_datos'), send = el.querySelector('#send'), note = el.querySelector('#enote');
      function okEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
      function okPhone(v) { return v.replace(/\D/g, '').length >= 10; }
      function save() { A.contacto = { email: em.value.trim(), wa: cleanPhone(wa.value), ok: ck.checked }; snapshot(); }
      /* errores solo al salir del campo */
      em.addEventListener('blur', function () { var bad = em.value.trim() && !okEmail(em.value.trim()); em.parentNode.classList.toggle('is-err', !!bad); el.querySelector('#eem').textContent = bad ? 'Revisa tu correo, parece incompleto.' : ''; });
      wa.addEventListener('blur', function () { var v = cleanPhone(wa.value); if (v.replace(/\D/g, '')) wa.value = groupPhone(v); var bad = wa.value.trim() && !okPhone(v); wa.parentNode.classList.toggle('is-err', !!bad); el.querySelector('#ewa').textContent = bad ? 'Incluye el código de país, por ejemplo +52.' : ''; });
      [em, wa, ck].forEach(function (x) { x.addEventListener('input', function () { save(); if (x !== ck) { x.parentNode.classList.remove('is-err'); } }); x.addEventListener('change', save); });
      send.addEventListener('click', function () {
        save(); var c2 = A.contacto;
        if (!okEmail(c2.email) || !okPhone(c2.wa)) { em.dispatchEvent(new Event('blur')); wa.dispatchEvent(new Event('blur')); if (!c2.email) { el.querySelector('#eem').textContent = 'Falta tu correo.'; em.parentNode.classList.add('is-err'); } if (!c2.wa) { el.querySelector('#ewa').textContent = 'Falta tu WhatsApp.'; wa.parentNode.classList.add('is-err'); } send.classList.add('shake'); setTimeout(function () { send.classList.remove('shake'); }, 420); return; }
        if (!c2.ok) { note.textContent = 'Marca la casilla para que podamos preparar tu diagnóstico.'; note.style.color = 'var(--warn)'; return; }
        /* el estado de envío vive dentro del botón */
        send.disabled = true; send.innerHTML = '<span class="spin" aria-hidden="true"></span> Preparando tu lectura';
        var done = function () { i = Q.length; finish(); };
        if (!ENDPOINT) { setTimeout(done, 700); return; }
        var body = new URLSearchParams(); Object.keys(A).forEach(function (k) { var v = A[k]; if (v == null) return; body.append(k, typeof v === 'object' ? (Array.isArray(v) ? v.join(', ') : JSON.stringify(v)) : v); });
        fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', body: body }).then(done, function () { send.disabled = false; send.innerHTML = 'Ver mi lectura ' + arrow; note.textContent = 'No pudimos enviar tus respuestas. Revisa tu conexión e inténtalo de nuevo.'; note.style.color = 'var(--warn)'; });
      });
    });
  }

  /* ---------- lectura (lógica provisional) ---------- */
  function clamp(x) { return Math.max(0, Math.min(1, x)); }
  function scores() {
    var vi = Math.max(0, VENTAS.indexOf(A.ventas));
    var pub = ['No publico', '1 a 3', '4 a 7', 'Más de 7'].indexOf(A.publica);
    var orig = (A.origen || []).filter(function (o) { return o !== 'Recomendaciones' && o !== 'Otro'; }).length;
    var rate = A.conv ? (A.compran || 0) / A.conv : 0;
    var arm = (A.armado || []).filter(function (o) { return o !== 'Nada todavía'; }).length;
    var solo = A.contesta === 'Yo, trabajo solo' || A.contesta === 'Nadie fijo';
    var cansado = A.freno === 'Hago todo yo solo' || A.freno === 'Ya no puedo atender más';
    return [
      clamp((vi / 5) * 0.6 + (A.precio > 0 ? 0.2 : 0) + (A.como && A.como !== 'Aún no vendo' ? 0.2 : 0) - (A.freno === 'No tengo una oferta clara' ? 0.25 : 0)),
      clamp((Math.max(0, pub) / 3) * 0.6 + Math.min(orig, 3) / 3 * 0.4 - (A.freno === 'Mi marca no comunica mi valor' || A.freno === 'No me llegan prospectos' ? 0.2 : 0)),
      clamp(Math.min(A.conv || 0, 30) / 30 * 0.4 + clamp(rate / 0.3) * 0.6 - (A.freno === 'Me escriben pero no compran' || A.freno === 'Agendan y no se presentan' ? 0.2 : 0)),
      clamp(arm / 6 * 0.7 + (solo ? 0.05 : 0.3)),
      clamp(1 - Math.max(0, ((A.horas || 0) - 40) / 40) - (cansado ? 0.45 : 0) - (solo ? 0.1 : 0))
    ];
  }
  function division(sc, weak) {
    var vi = Math.max(0, VENTAS.indexOf(A.ventas));
    if (vi <= 1) return { n: 'Creadores', why: 'Primero hay que convertir lo que sabes en una oferta clara y en tus primeras ventas constantes.' };
    if (vi >= 4 && weak.indexOf(4) > -1) return { n: 'Arquitectos', why: 'El negocio ya vende. El siguiente freno es cuánto depende todo de ti como fundador.' };
    if (weak.indexOf(3) > -1 || weak.indexOf(4) > -1) return { n: 'Agentes', why: 'Ya vendes, pero el negocio depende de tus horas. Toca ordenar procesos y automatizar.' };
    return { n: 'Comunicación', why: 'Ya vendes. Lo que más mueve tus números ahora es tu mensaje y cuántos prospectos te llegan.' };
  }
  function word(v) { return v >= 0.66 ? 'Fuerte' : v >= 0.4 ? 'A medias' : 'Frena'; }

  function finish() {
    i = Q.length; setProgress(); snapshot();
    var steps = ['Leyendo tus números', 'Ubicando dónde se frena tu negocio', 'Eligiendo tu división dentro de CONNECTA', 'Preparando tu lectura'];
    swap('<h2 class="two-tone"><span class="soft">Un momento,</span> ' + esc(A.nombre || '') + '.</h2><ul class="loading-list">' + steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>', 1, function (el) {
      var li = el.querySelectorAll('li');
      [].forEach.call(li, function (x, k) { setTimeout(function () { x.classList.add('ok'); }, (reduce ? 120 : 650) * (k + 1)); });
      setTimeout(result, (reduce ? 120 : 650) * (li.length + 1));
    });
  }
  function result() {
    var sc = scores(), order = sc.map(function (v, k) { return [v, k]; }).sort(function (a, b) { return a[0] - b[0]; });
    var weak = [order[0][1], order[1][1]], dv = division(sc, weak);
    if (net) AREAS.forEach(function (_, k) { net.light(k, 0.35 + sc[k] * 0.65); net.mark(k, weak.indexOf(k) > -1); });
    [].forEach.call(lab, function (l, k) { l.classList.add('on'); l.classList.toggle('weak', weak.indexOf(k) > -1); });
    var rows = AREAS.map(function (n, k) { var w = weak.indexOf(k) > -1; return '<div class="res__row' + (w ? ' weak' : '') + '"><span>' + n + '</span><span class="res__bar"><i data-v="' + sc[k].toFixed(2) + '"></i></span><b>' + word(sc[k]) + '</b></div>'; }).join('');
    var llamada = LINK_LLAMADA ? '<a class="btn btn--primary btn--block" href="' + esc(LINK_LLAMADA) + '">Agendar mi llamada de 20 min ' + arrow + '</a>' : '<button class="btn btn--primary btn--block" type="button" id="callTodo">Agendar mi llamada de 20 min ' + arrow + '</button>';
    var reporte = LINK_REPORTE ? '<a class="btn btn--ghost btn--block" href="' + esc(LINK_REPORTE) + '">Pedir mi reporte de áreas a mejorar, 33 USD</a>' : '<button class="btn btn--ghost btn--block" type="button" id="repTodo">Pedir mi reporte de áreas a mejorar, 33 USD</button>';
    swap('<div class="res" style="flex:1"><h2 class="two-tone"><span class="soft">' + esc(A.nombre || 'Listo') + ',</span> esta es tu lectura.</h2>' +
      '<p class="lead2">Lo que más te frena hoy está en <b>' + AREAS[weak[0]].toLowerCase() + '</b> y en <b>' + AREAS[weak[1]].toLowerCase() + '</b>.</p>' +
      '<div class="res__rows">' + rows + '</div>' +
      '<div class="res__div"><span>Te conviene empezar por</span><h3>CONNECTA ' + dv.n + '</h3><p>' + esc(dv.why) + '</p></div>' +
      '<div class="res__acts">' + llamada + reporte + '<p class="res__todo" id="todoNote">Estamos activando el envío de tus respuestas.</p>' +
      '<button class="link-btn" id="again" type="button">Volver a empezar</button></div></div>', 1, function (el) {
      setTimeout(function () { [].forEach.call(el.querySelectorAll('.res__bar i'), function (b) { b.style.transform = 'scaleX(' + Math.max(0.06, +b.dataset.v) + ')'; }); }, 300);
      var nt = el.querySelector('#todoNote');
      [['#callTodo', 'Falta el enlace del calendario para la llamada.'], ['#repTodo', 'Falta el enlace de pago del reporte.']].forEach(function (p) { var b = el.querySelector(p[0]); if (b) b.addEventListener('click', function () { nt.textContent = p[1]; nt.style.color = 'var(--blue-glow)'; }); });
      el.querySelector('#again').addEventListener('click', function () { A = {}; touched = {}; asked = {}; if (net) net.reset(); [].forEach.call(lab, function (l) { l.className = ''; }); intro(); });
    });
  }

  /* atajos de teclado: números eligen opción */
  d.addEventListener('keydown', function (e) {
    if (e.target.matches('input, textarea')) return;
    var n = parseInt(e.key, 10); if (!n) return;
    var c = stage.querySelectorAll('.scr:last-child .chip')[n - 1]; if (c) c.click();
  });

  /* conservar respuestas si la página se recarga con una versión nueva */
  var hot = window.claude && window.claude.hot;
  function snapshot() { if (hot && hot.snapshot) try { hot.snapshot(function () { return { A: A, i: i }; }); } catch (e) {} }
  function boot(data) {
    if (data && data.A) { A = data.A; areaProgress(); if (data.i >= Q.length) return finish(); if (data.i >= 0) return go(data.i, 1); }
    intro();
  }
  if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
})();
