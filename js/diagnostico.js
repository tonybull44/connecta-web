// ============================================================
// CONNECTA — Diagnóstico
// Flujo: intro → preguntas (una por pantalla) → contacto →
// "estamos armando tu diagnóstico" → lectura del negocio + ruta de 90 días.
// Sin dependencias. Guarda el avance en localStorage y, si Supabase
// está configurado, envía el diagnóstico a la tabla public.diagnosticos.
// ============================================================
(function () {
  'use strict';

  const app = document.getElementById('app');
  const STORE = 'connecta_diagnostico_v1';
  const CFG = (typeof CONNECTA_CONFIG !== 'undefined') ? CONNECTA_CONFIG : {};

  // Referencias de trabajo para leer el embudo (ajustables).
  const REF_ASISTENCIA = 0.6; // % de agendados que se presentan
  const REF_CIERRE = 0.2;     // % de presentados que compran

  // ---------- utilidades ----------
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => 'US$' + Math.round(n).toLocaleString('es-MX');
  const pct = (x) => Math.round(x * 100) + '%';
  const clamp = (n) => Math.max(5, Math.min(100, Math.round(n)));
  const first = (s) => String(s || '').trim().split(/\s+/)[0] || '';
  const ARROW = '<span class="d-btn__arrow" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';

  let state = load() || { step: -1, a: {}, done: false };
  function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {} }
  function load() { try { return JSON.parse(localStorage.getItem(STORE)); } catch (e) { return null; } }

  const vende = (a) => a.facturacion && a.facturacion !== 'cero';
  const esEmprender = (a) => a.etapa === 'emprender';

  // ---------- preguntas ----------
  const BLOQUES = ['Tu negocio', 'Tus números', 'Tu siguiente paso'];
  const FACT = [
    ['cero', 'Aún no vendo', 0], ['m1', 'Menos de US$1,000', 500], ['1a5', 'Entre US$1,000 y US$5,000', 3000],
    ['5a10', 'Entre US$5,000 y US$10,000', 7500], ['10a25', 'Entre US$10,000 y US$25,000', 17500],
    ['25a50', 'Entre US$25,000 y US$50,000', 37500], ['50a100', 'Entre US$50,000 y US$100,000', 75000], ['100', 'Más de US$100,000', 150000],
  ];
  const FRENOS = [
    ['claridad', 'No tengo claro qué vender ni a quién'], ['oferta', 'La oferta o el precio no están bien definidos'],
    ['prospectos', 'No me llegan suficientes prospectos'], ['no_compran', 'Me escriben, pero no compran'],
    ['no_show', 'Agendan y no se presentan'], ['no_cierro', 'Me presento, pero no cierro lo suficiente'],
    ['marca', 'Mi marca no comunica lo que valgo'], ['manual', 'Todo es manual y desordenado'],
    ['solo', 'Hago todo yo solo'], ['nose', 'No lo sé, por eso hago el diagnóstico'],
  ];

  const Q = [
    { id: 'nombre', b: 0, type: 'text', title: () => '¿Cómo te llamas?', help: 'Así sabremos cómo dirigirnos a ti.', ph: 'Tu nombre', auto: 'given-name' },
    { id: 'etapa', b: 0, type: 'single', title: (a) => `${first(a.nombre)}, ¿en qué etapa estás hoy?`, options: [
      ['emprender', 'Quiero emprender y aún no tengo un negocio'], ['oferta', 'Ya tengo una oferta, proyecto o negocio pequeño'], ['empresa', 'Dirijo una empresa en operación'] ] },
    { id: 'queVendes', b: 0, type: 'textarea', title: (a) => esEmprender(a) ? '¿Qué sabes hacer o qué idea quieres convertir en negocio?' : 'Cuéntanos en una línea qué vendes, a quién y cómo lo entregas.',
      help: (a) => esEmprender(a) ? 'Tus habilidades, experiencia o la idea que tienes en mente.' : 'Ej. "Mentoría de finanzas para dueños de restaurantes, en sesiones 1 a 1 online".', ph: 'Escribe aquí…' },
    { id: 'modelo', b: 0, type: 'single', skip: esEmprender, title: () => '¿Cómo es tu modelo principal?', options: [
      ['servicios', 'Servicios, consultoría o mentoría'], ['educacion', 'Cursos, programas o formación'], ['producto', 'Producto físico o tienda'],
      ['software', 'Software o producto digital'], ['marca_personal', 'Marca personal o contenido'], ['otro', 'Otro'] ] },
    { id: 'facturacion', b: 1, type: 'single', skip: esEmprender, title: () => '¿Cuánto facturaste en los últimos 30 días?', help: 'Responde sobre tu negocio, no sobre un cliente.', options: FACT.map((f) => [f[0], f[1]]) },
    { id: 'ticket', b: 1, type: 'number', prefix: 'US$', skip: (a) => esEmprender(a) || a.facturacion === 'cero', title: () => '¿Cuál es tu ticket promedio?', help: 'Lo que en promedio te paga un cliente por compra. Si tienes varios precios, pon el que más vendes.' },
    { id: 'canales', b: 1, type: 'multi', skip: esEmprender, title: () => '¿De dónde te llegan los clientes?', help: 'Puedes marcar varias.', options: [
      ['referidos', 'Me recomiendan'], ['contenido', 'Publico contenido'], ['anuncios', 'Pago anuncios'], ['prospeccion', 'Le escribo a gente que no me conoce'],
      ['alianzas', 'Alianzas o socios'], ['eventos', 'Eventos'], ['recurrentes', 'Clientes anteriores'], ['ninguno', 'Aún no tengo un canal claro'] ] },
    { id: 'cierre', b: 1, type: 'single', skip: esEmprender, title: () => '¿Cómo cierras tus ventas?', options: [
      ['llamada', 'Por llamada o videollamada'], ['chat', 'Por chat (WhatsApp o mensajes)'], ['presencial', 'En reunión presencial'], ['checkout', 'Con una página y checkout'], ['mixto', 'Una combinación'] ] },
    { id: 'embudo', b: 1, type: 'funnel', skip: (a) => esEmprender(a) || a.facturacion === 'cero', title: () => 'En los últimos 30 días…', help: 'Llamadas, reuniones o conversaciones de venta. Si no sabes el número exacto, pon el más cercano. Puede ser 0.', fields: [
      ['agendadas', '¿Cuántas oportunidades de venta tuviste agendadas?'], ['presentaron', '¿Cuántas se presentaron?'], ['compraron', '¿Cuántas compraron?'] ] },
    { id: 'freno', b: 1, type: 'single', title: () => '¿Qué es lo que más te frena hoy?', help: 'Elige una.', options: FRENOS },
    { id: 'activos', b: 2, type: 'multi', title: () => '¿Qué tienes armado hoy?', help: 'Puedes marcar varias.', options: [
      ['marca', 'Marca e identidad visual'], ['web', 'Página web o landing'], ['contenido', 'Contenido constante'], ['guion', 'Guion de ventas'],
      ['agenda', 'Calendario para que te agenden'], ['crm', 'CRM o registro de clientes'], ['automatizaciones', 'Automatizaciones'],
      ['procesos', 'Procesos documentados'], ['equipo', 'Un equipo que ejecuta'], ['nada', 'Nada todavía'] ] },
    { id: 'equipo', b: 2, type: 'single', skip: esEmprender, title: () => '¿Cuántas personas trabajan contigo?', options: [
      ['solo', 'Solo yo'], ['1a3', 'De 1 a 3'], ['4a10', 'De 4 a 10'], ['11a50', 'De 11 a 50'], ['50', 'Más de 50'] ] },
    { id: 'horas', b: 2, type: 'number', suffix: 'horas', title: () => '¿Cuántas horas a la semana le dedicas?', help: 'A tu negocio o proyecto.' },
    { id: 'meta', b: 2, type: 'number', prefix: 'US$', title: (a) => `${first(a.nombre)}, ¿cuánto quieres facturar al mes dentro de 90 días?`, help: 'En dólares. Una meta concreta nos permite hacer la cuenta contigo.' },
    { id: 'probaste', b: 2, type: 'textarea', title: () => '¿Qué probaste que no funcionó y por qué crees que no funcionó?', help: 'Cuéntanos en 4 líneas o más. Es lo que más usamos para armar tu ruta.', ph: 'Ej. Hice anuncios dos meses, llegaron mensajes pero nadie compraba…', min: 20 },
    { id: 'siSigue', b: 2, type: 'textarea', title: () => '¿Qué pasa si en 90 días sigues igual?', ph: 'Sé honesto contigo.', min: 5 },
    { id: 'contacto', b: 2, type: 'contact', title: () => 'Déjanos tus datos para enviarte tu diagnóstico y tu ruta', help: 'Con esto el equipo te ubica cuando le escribas por WhatsApp.' },
  ];

  const visibles = () => Q.filter((q) => !(q.skip && q.skip(state.a)));
  const val = (q) => state.a[q.id];

  function valido(q) {
    const v = val(q);
    switch (q.type) {
      case 'text': return !!(v && v.trim().length >= 2);
      case 'textarea': return !!(v && v.trim().length >= (q.min || 3));
      case 'single': return !!v;
      case 'multi': return Array.isArray(v) && v.length > 0;
      case 'number': return v !== undefined && v !== '' && Number(v) >= 0;
      case 'funnel': {
        if (!v) return false;
        const ok = q.fields.every((f) => v[f[0]] !== undefined && v[f[0]] !== '' && Number(v[f[0]]) >= 0);
        return ok && Number(v.presentaron) <= Number(v.agendadas) && Number(v.compraron) <= Number(v.presentaron);
      }
      case 'contact': return !!(v && /\S+@\S+\.\S+/.test(v.email || '') && (v.whatsapp || '').replace(/\D/g, '').length >= 8 && v.pais && v.acepto);
    }
    return false;
  }

  // ---------- render ----------
  function render() {
    app._keys = null;
    save();
    if (state.done) return renderResultados();
    if (state.step < 0) return renderIntro();
    const vis = visibles();
    if (state.step >= vis.length) state.step = vis.length - 1;
    renderPregunta(vis[state.step], state.step, vis.length);
  }

  function renderIntro() {
    const retomar = Object.keys(state.a).length > 0;
    app.innerHTML = `
      <section class="d-wrap d-intro d-q">
        <p class="d-eyebrow">Diagnóstico CONNECTA</p>
        <h1 class="h d-hero-title">Descubre qué está frenando <span class="ed" style="color:var(--blue-text)">tu negocio.</span></h1>
        <p class="d-lead">Leemos tus números, ubicamos dónde se rompe tu crecimiento y te damos una ruta de 90 días con entregables concretos.</p>
        <ol class="d-steps">
          <li><b>01</b><div><strong>Responde unas preguntas</strong><p>Toma unos 5 minutos. Una pregunta a la vez.</p></div></li>
          <li><b>02</b><div><strong>Recibe la lectura de tu negocio</strong><p>Tu embudo, tu principal cuello de botella y la división de CONNECTA que te corresponde.</p></div></li>
          <li><b>03</b><div><strong>Desbloquea tu ruta completa</strong><p>En una sesión con el equipo revisamos tu ruta de 90 días y los entregables.</p></div></li>
        </ol>
        <button class="d-btn" id="start">${retomar ? 'Continuar mi diagnóstico' : 'Empezar mi diagnóstico'} ${ARROW}</button>
        ${retomar ? '<p class="d-hint"><button class="d-back" id="reset">Empezar de cero</button></p>' : ''}
      </section>`;
    document.getElementById('start').onclick = () => { state.step = Math.max(0, retomar ? state.step : 0); render(); };
    const r = document.getElementById('reset');
    if (r) r.onclick = () => { state = { step: 0, a: {}, done: false }; render(); };
  }

  function renderPregunta(q, i, total) {
    const a = state.a;
    const t = q.title(a);
    const help = typeof q.help === 'function' ? q.help(a) : q.help;
    const v = val(q);
    let body = '';
    if (q.type === 'text') body = `<label class="sr" for="f">${esc(t)}</label><input class="d-field" id="f" type="text" autocomplete="${q.auto || 'off'}" placeholder="${esc(q.ph || '')}" value="${esc(v || '')}">`;
    if (q.type === 'textarea') body = `<label class="sr" for="f">${esc(t)}</label><textarea class="d-field" id="f" placeholder="${esc(q.ph || '')}">${esc(v || '')}</textarea>`;
    if (q.type === 'number') body = `<div class="d-prefix">${q.prefix ? `<span>${q.prefix}</span>` : ''}<label class="sr" for="f">${esc(t)}</label><input class="d-field d-field--num" id="f" type="number" inputmode="numeric" min="0" step="1" value="${esc(v ?? '')}" placeholder="0">${q.suffix ? `<span>${q.suffix}</span>` : ''}</div>`;
    if (q.type === 'single') body = `<div class="d-opts" role="group" aria-label="${esc(t)}">${q.options.map((o, k) => `<button type="button" class="d-opt" data-v="${o[0]}" aria-pressed="${v === o[0]}"><span class="d-key">${String.fromCharCode(65 + k)}</span>${esc(o[1])}</button>`).join('')}</div>`;
    if (q.type === 'multi') body = `<div class="d-chips" role="group" aria-label="${esc(t)}">${q.options.map((o) => `<button type="button" class="d-opt" data-v="${o[0]}" aria-pressed="${Array.isArray(v) && v.includes(o[0])}">${esc(o[1])}</button>`).join('')}</div>`;
    if (q.type === 'funnel') body = `<div class="d-funnel-in">${q.fields.map((f) => `<label>${esc(f[1])}<input class="d-field" type="number" inputmode="numeric" min="0" data-k="${f[0]}" value="${esc(v && v[f[0]] !== undefined ? v[f[0]] : '')}" placeholder="0"></label>`).join('')}</div><p class="d-error" id="err"></p>`;
    if (q.type === 'contact') {
      const c = v || {};
      body = `<div class="d-stack">
        <div><label class="d-label" for="c-email">Correo</label><input class="d-field" id="c-email" type="email" autocomplete="email" value="${esc(c.email || '')}" placeholder="tu@correo.com"></div>
        <div><label class="d-label" for="c-wa">WhatsApp con código de país</label><input class="d-field" id="c-wa" type="tel" autocomplete="tel" value="${esc(c.whatsapp || '')}" placeholder="+52 55 1234 5678"></div>
        <div><label class="d-label" for="c-pais">País</label><select class="d-field" id="c-pais">${['', 'México', 'Colombia', 'Ecuador', 'Otro'].map((p) => `<option value="${p}" ${c.pais === p ? 'selected' : ''}>${p || 'Elige tu país'}</option>`).join('')}</select></div>
        <label class="d-check"><input type="checkbox" id="c-ok" ${c.acepto ? 'checked' : ''}><span>Acepto que CONNECTA use estos datos para preparar mi diagnóstico y contactarme sobre él. <a href="${esc(CFG.PRIVACIDAD_URL || 'privacidad.html')}" target="_blank" rel="noopener">Aviso de privacidad</a></span></label>
      </div>`;
    }

    const pctDone = Math.round((i / total) * 100);
    const last = q.type === 'contact';
    app.innerHTML = `
      <section class="d-wrap">
        <div class="d-progress">
          <div class="d-progress__row"><span>${BLOQUES[q.b]} · ${i + 1} de ${total}</span><strong>${pctDone}%</strong></div>
          <div class="d-progress__bar"><div class="d-progress__fill" style="width:${pctDone}%"></div></div>
        </div>
        <form class="d-q" id="qf" novalidate>
          <h1 class="h d-title"><span class="d-num">${i + 1} →</span>${esc(t)}</h1>
          ${help ? `<p class="d-help">${esc(help)}</p>` : '<div style="height:16px"></div>'}
          ${body}
          <div class="d-nav">
            <button type="button" class="d-back" id="back">← Atrás</button>
            <button type="submit" class="d-btn" id="next">${last ? 'Ver mi diagnóstico' : 'Siguiente'} ${ARROW}</button>
          </div>
          ${q.type === 'single' ? '<p class="d-hint">Tip: puedes usar las letras del teclado.</p>' : ''}
        </form>
      </section>`;

    const next = document.getElementById('next');
    const sync = () => { next.disabled = !valido(q); };

    if (q.type === 'text' || q.type === 'textarea' || q.type === 'number') {
      const f = document.getElementById('f');
      f.addEventListener('input', () => { a[q.id] = f.value; sync(); save(); });
      if (q.type === 'textarea') f.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); next.click(); } });
      setTimeout(() => f.focus({ preventScroll: true }), 60);
    }
    if (q.type === 'single') {
      const btns = app.querySelectorAll('.d-opt');
      const pick = (b) => {
        a[q.id] = b.dataset.v;
        btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        sync(); save();
        setTimeout(() => avanzar(q), 220);
      };
      btns.forEach((b) => b.addEventListener('click', () => pick(b)));
      app._keys = (e) => {
        if (e.target.matches('input,textarea,select')) return;
        const k = e.key.toUpperCase().charCodeAt(0) - 65;
        if (e.key.length === 1 && btns[k]) pick(btns[k]);
      };
    }
    if (q.type === 'multi') {
      const btns = app.querySelectorAll('.d-opt');
      btns.forEach((b) => b.addEventListener('click', () => {
        let arr = Array.isArray(a[q.id]) ? a[q.id].slice() : [];
        const exclusivo = ['ninguno', 'nada'];
        if (arr.includes(b.dataset.v)) arr = arr.filter((x) => x !== b.dataset.v);
        else arr = exclusivo.includes(b.dataset.v) ? [b.dataset.v] : arr.filter((x) => !exclusivo.includes(x)).concat(b.dataset.v);
        a[q.id] = arr;
        btns.forEach((x) => x.setAttribute('aria-pressed', String(arr.includes(x.dataset.v))));
        sync(); save();
      }));
    }
    if (q.type === 'funnel') {
      const err = document.getElementById('err');
      app.querySelectorAll('input[data-k]').forEach((inp, k) => {
        if (k === 0) setTimeout(() => inp.focus({ preventScroll: true }), 60);
        inp.addEventListener('input', () => {
          a.embudo = Object.assign({}, a.embudo, { [inp.dataset.k]: inp.value });
          const e = a.embudo;
          err.textContent = (Number(e.presentaron) > Number(e.agendadas)) ? 'Los que se presentaron no pueden ser más que los agendados.'
            : (Number(e.compraron) > Number(e.presentaron)) ? 'Los que compraron no pueden ser más que los que se presentaron.' : '';
          sync(); save();
        });
      });
    }
    if (q.type === 'contact') {
      const upd = () => {
        a.contacto = { email: document.getElementById('c-email').value.trim(), whatsapp: document.getElementById('c-wa').value.trim(), pais: document.getElementById('c-pais').value, acepto: document.getElementById('c-ok').checked };
        sync(); save();
      };
      ['c-email', 'c-wa', 'c-pais', 'c-ok'].forEach((id) => { const el = document.getElementById(id); el.addEventListener('input', upd); el.addEventListener('change', upd); });
    }

    document.getElementById('back').onclick = () => { state.step -= 1; render(); window.scrollTo(0, 0); };
    document.getElementById('qf').addEventListener('submit', (e) => { e.preventDefault(); if (valido(q)) avanzar(q); });
    sync();
  }

  function avanzar(q) {
    if (!valido(q)) return;
    if (q.type === 'contact') return finalizar();
    state.step += 1; render(); window.scrollTo(0, 0);
  }

  document.addEventListener('keydown', (e) => { if (app._keys) app._keys(e); });

  // ---------- análisis ----------
  function analizar(a) {
    const fact = (FACT.find((f) => f[0] === a.facturacion) || FACT[0])[2];
    const act = a.activos || [];
    const has = (x) => act.includes(x);
    const can = a.canales || [];
    const e = a.embudo || {};
    const ag = Number(e.agendadas) || 0, pr = Number(e.presentaron) || 0, co = Number(e.compraron) || 0;
    const asistencia = ag > 0 ? pr / ag : null;
    const cierre = pr > 0 ? co / pr : null;
    const ticket = Number(a.ticket) || 0;
    const meta = Number(a.meta) || 0;
    const fr = a.freno;

    const s = {};
    s.claridad = 40 + (a.modelo && a.modelo !== 'otro' ? 10 : 0) + (ticket > 0 ? 15 : 0) + (fact > 0 ? 15 : 0) + ((a.queVendes || '').length > 50 ? 10 : 0)
      - (fr === 'claridad' ? 30 : 0) - (fr === 'oferta' ? 20 : 0) - (esEmprender(a) ? 25 : 0);
    s.comunicacion = 15 + (has('marca') ? 20 : 0) + (has('web') ? 15 : 0) + (has('contenido') ? 20 : 0) + (can.includes('contenido') ? 10 : 0) + (can.includes('anuncios') ? 10 : 0)
      - (fr === 'marca' ? 25 : 0) - (fr === 'prospectos' ? 10 : 0);
    if (asistencia !== null) {
      s.comercial = 15 + Math.min(asistencia / 0.8, 1) * 35 + (cierre !== null ? Math.min(cierre / 0.3, 1) * 35 : 0) + (has('guion') ? 8 : 0) + (has('agenda') ? 7 : 0);
    } else {
      s.comercial = 25 + (has('guion') ? 15 : 0) + (has('agenda') ? 10 : 0) + (fact > 0 ? 10 : 0);
    }
    s.comercial -= ['prospectos', 'no_compran', 'no_show', 'no_cierro'].includes(fr) ? 12 : 0;
    s.sistemas = 15 + (has('crm') ? 25 : 0) + (has('automatizaciones') ? 25 : 0) + (has('procesos') ? 20 : 0) - (fr === 'manual' ? 20 : 0);
    const eq = { solo: 0, '1a3': 15, '4a10': 28, '11a50': 38, '50': 45 }[a.equipo] || 0;
    s.liderazgo = 30 + eq + (has('equipo') ? 10 : 0) + (has('procesos') ? 10 : 0) - (fr === 'solo' ? 25 : 0) - (Number(a.horas) > 55 ? 10 : 0);
    Object.keys(s).forEach((k) => { s[k] = clamp(s[k]); });

    // Área a trabajar primero
    let area;
    const porFreno = { claridad: 'claridad', oferta: 'claridad', marca: 'comunicacion', prospectos: 'comercial', no_compran: 'comercial', no_show: 'comercial', no_cierro: 'comercial', manual: 'sistemas', solo: 'liderazgo' };
    if (esEmprender(a)) area = 'claridad';
    else {
      // Lo que la persona dice que la frena manda, salvo que esa área ya esté sólida.
      const orden = Object.keys(s).sort((x, y) => s[x] - s[y]);
      area = (porFreno[fr] && s[porFreno[fr]] < 70) ? porFreno[fr] : orden[0];
      // Si el embudo muestra una ruptura clara, el sistema comercial va primero.
      if (!porFreno[fr] && asistencia !== null && (asistencia < REF_ASISTENCIA || (cierre !== null && cierre < REF_CIERRE))) area = 'comercial';
    }
    let division = { claridad: 'creadores', comunicacion: 'comunicacion', comercial: 'solutions', sistemas: 'systems', liderazgo: 'arquitectos' }[area];
    if (division === 'arquitectos' && !(a.etapa === 'empresa' && fact >= 25000)) division = 'solutions';

    // Dónde se rompe el embudo
    let rompe = null;
    if (asistencia !== null) {
      if (asistencia < REF_ASISTENCIA) rompe = { etapa: 'asistencia', txt: `Se rompe en la asistencia: se presenta el ${pct(asistencia)} de lo que agendas. Nuestra referencia de trabajo es al menos ${pct(REF_ASISTENCIA)}.` };
      else if (cierre !== null && cierre < REF_CIERRE) rompe = { etapa: 'cierre', txt: `Se rompe en el cierre: compra el ${pct(cierre)} de quienes se presentan. Nuestra referencia de trabajo es al menos ${pct(REF_CIERRE)}.` };
      else if (ag < 8) rompe = { etapa: 'volumen', txt: `Tus tasas son sanas, pero el volumen es bajo: ${ag} oportunidades en 30 días. El reto está en generar más.` };
    }

    // La cuenta hacia la meta
    let cuenta = null;
    if (meta > 0 && ticket > 0) {
      const ventas = Math.ceil(meta / ticket);
      const conv = (asistencia && cierre) ? asistencia * cierre : null;
      cuenta = { ventas, agendas: conv ? Math.ceil(ventas / conv) : null, actual: co, brecha: Math.max(0, meta - fact) };
    }
    return { s, area, division, asistencia, cierre, ag, pr, co, rompe, cuenta, fact, ticket, meta };
  }

  const AREAS = {
    claridad: 'Claridad y oferta', comunicacion: 'Marca y comunicación', comercial: 'Sistema comercial', sistemas: 'Procesos y tecnología', liderazgo: 'Liderazgo y escala',
  };
  const TITULARES = {
    claridad: ['Tu valor existe.', 'Falta convertirlo en una oferta clara.'],
    comunicacion: ['Tu negocio vale más', 'de lo que hoy comunica.'],
    comercial: ['El problema no es tu producto.', 'Es tu sistema comercial.'],
    sistemas: ['Tu negocio depende de tareas manuales.', 'Es momento de sistematizar.'],
    liderazgo: ['Tu negocio depende de ti.', 'Para escalar, necesita estructura.'],
  };
  const DIVISIONES = {
    creadores: { nombre: 'CONNECTA Creadores', concepto: 'Conecta con tu valor', txt: 'Identificamos tus capacidades y oportunidades para transformarlas en una oferta clara, validada y con un modelo de negocio.' },
    comunicacion: { nombre: 'CONNECTA Comunicación', concepto: 'Comunica tu valor', txt: 'Convertimos tu valor en una marca, un mensaje y activos que conectan con tu mercado y apoyan tus ventas.' },
    solutions: { nombre: 'CONNECTA Business · Solutions', concepto: 'Multiplica tu valor', txt: 'Ejecutamos contigo la estrategia comercial: embudo, guion, seguimiento e indicadores, hasta que el sistema funcione.' },
    systems: { nombre: 'CONNECTA Business · Systems', concepto: 'Multiplica tu valor', txt: 'Convertimos tus procesos en sistemas: CRM, automatizaciones, IA y dashboards para operar y escalar sin depender de tareas manuales.' },
    arquitectos: { nombre: 'CONNECTA Arquitectos', concepto: 'Evoluciona tu valor', txt: 'Retiros y acompañamiento para founders: visión, liderazgo, decisiones y un plan de ejecución a 90 o 180 días. Hoy en lista de espera.' },
  };
  const RUTAS = {
    creadores: [['Claridad de valor', 'Días 1–30', ['Mapa de habilidades monetizables', 'Nicho y cliente ideal', 'Hipótesis de oferta']], ['Oferta validada', 'Días 31–60', ['Validación con clientes reales', 'Estrategia de precio', 'Oferta estructurada']], ['Ruta comercial', 'Días 61–90', ['Modelo de monetización', 'Primer canal de venta', 'Plan de ejecución']]],
    comunicacion: [['Mensaje y posicionamiento', 'Días 1–30', ['Propuesta de valor', 'Posicionamiento frente a tu competencia', 'Storytelling base']], ['Identidad y activos', 'Días 31–60', ['Identidad visual', 'Landing page', 'Guiones de contenido']], ['Sistema de contenido', 'Días 61–90', ['Calendario editorial', 'Producción', 'Métricas de contenido']]],
    solutions: [['Lectura del embudo', 'Días 1–30', ['Mapa del embudo actual', 'Guion de ventas', 'Filtro de agenda y confirmaciones']], ['Ejecución comercial', 'Días 31–60', ['Seguimiento a quienes no se presentan', 'Recuperación de prospectos que no compraron', 'Capacitación del equipo comercial']], ['Indicadores', 'Días 61–90', ['Tablero comercial', 'Rutina semanal de revisión', 'Optimización continua']]],
    systems: [['Mapa de procesos', 'Días 1–30', ['Procesos actuales documentados', 'Prioridades de automatización', 'Arquitectura de herramientas']], ['Implementación', 'Días 31–60', ['CRM configurado', 'Automatizaciones clave', 'Agente de IA para atención']], ['Transferencia', 'Días 61–90', ['Dashboards', 'Capacitación de tu equipo', 'Soporte y mantenimiento']]],
    arquitectos: [['Visión y decisiones', 'Días 1–30', ['Claridad de dirección', 'Decisiones críticas', 'Prioridades del trimestre']], ['Estructura', 'Días 31–60', ['Delegación y roles', 'Procesos clave', 'Indicadores de dirección']], ['Expansión', 'Días 61–90', ['Partnerships', 'Nuevos mercados', 'Plan de 180 días']]],
  };

  // ---------- envío ----------
  async function enviar(a, r) {
    const fila = {
      nombre: a.nombre, email: a.contacto.email, whatsapp: a.contacto.whatsapp, pais: a.contacto.pais, etapa: a.etapa,
      consentimiento: !!a.contacto.acepto, respuestas: a,
      resultado: { area: r.area, division: r.division, puntajes: r.s, rompe: r.rompe && r.rompe.etapa, asistencia: r.asistencia, cierre: r.cierre },
    };
    try {
      if (typeof SUPABASE_URL !== 'undefined' && SUPABASE_URL && SUPABASE_URL !== 'TU_PROJECT_URL_AQUI' && window.supabase) {
        const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        const { error } = await client.from('diagnosticos').insert(fila);
        if (error) throw error;
        state.enviado = true;
      }
    } catch (err) { state.enviado = false; console.warn('No se pudo guardar el diagnóstico:', err); }
    save();
  }

  function finalizar() {
    const a = state.a;
    const r = analizar(a);
    enviar(a, r);
    const pasos = ['Leyendo tus números', 'Buscando dónde se rompe tu crecimiento', 'Calculando la distancia a tu meta', 'Eligiendo la división que te corresponde', 'Armando tu ruta de 90 días'];
    const media = CFG.VIDEO_FUNDADOR_URL
      ? `<video class="d-video" src="${esc(CFG.VIDEO_FUNDADOR_URL)}" autoplay muted playsinline controls></video><p class="d-hint">Antonio Durán · Fundador de CONNECTA</p>`
      : `<blockquote class="d-quote ed">“La tecnología no sustituye el valor humano: lo potencia.”<cite>Antonio Durán · Fundador de CONNECTA</cite></blockquote>`;
    app.innerHTML = `
      <section class="d-wrap d-loading d-q">
        <p class="d-eyebrow">${esc(first(a.nombre))}, no salgas de la página</p>
        <h1 class="h d-title">Estamos armando tu diagnóstico.</h1>
        <div class="d-load-card">
          <div class="d-load-head"><strong><span class="d-spinner" aria-hidden="true"></span>Analizando tu negocio</strong><span id="lp">0%</span></div>
          <div class="d-progress__bar" style="margin-top:14px"><div class="d-progress__fill" id="lb" style="width:0%"></div></div>
          <ul class="d-load-list" id="ll">${pasos.map((p) => `<li>${p}</li>`).join('')}</ul>
          ${media}
        </div>
      </section>`;
    const items = app.querySelectorAll('#ll li');
    let k = 0;
    const tick = setInterval(() => {
      if (k < items.length) items[k].classList.add('is-done');
      k++;
      const p = Math.min(100, Math.round((k / items.length) * 100));
      document.getElementById('lp').textContent = p + '%';
      document.getElementById('lb').style.width = p + '%';
      if (k >= items.length) { clearInterval(tick); setTimeout(() => { state.done = true; render(); window.scrollTo(0, 0); }, 700); }
    }, 1100);
  }

  // ---------- resultados ----------
  function renderResultados() {
    const a = state.a;
    const r = analizar(a);
    const nombre = first(a.nombre);
    const tit = TITULARES[r.area];
    const div = DIVISIONES[r.division];
    const ruta = RUTAS[r.division];
    const frenoTxt = (FRENOS.find((f) => f[0] === a.freno) || [, ''])[1];

    let embudo = '';
    if (r.asistencia !== null) {
      const w = (n) => Math.max(52, Math.round((n / Math.max(r.ag, 1)) * 100));
      embudo = `
        <article class="r-card">
          <p class="r-kicker">Tu embudo · últimos 30 días</p>
          <h3 class="h">Tu negocio, leído.</h3>
          <div class="r-funnel">
            <div class="r-funnel__row"><div class="r-bar" style="width:100%;background:#1A1F3A">Agendadas<b>${r.ag}</b></div><span></span></div>
            <div class="r-funnel__row"><div class="r-bar" style="width:${w(r.pr)}%;background:${r.rompe && r.rompe.etapa === 'asistencia' ? '#003FFD' : '#22284A'}">Se presentaron<b>${r.pr}</b></div><span class="r-rate ${r.asistencia < REF_ASISTENCIA ? 'is-bad' : ''}">Asistencia<b>${pct(r.asistencia)}</b></span></div>
            <div class="r-funnel__row"><div class="r-bar" style="width:${w(r.co)}%;background:${r.rompe && r.rompe.etapa === 'cierre' ? '#003FFD' : '#2A3160'}">Compraron<b>${r.co}</b></div><span class="r-rate ${r.cierre !== null && r.cierre < REF_CIERRE ? 'is-bad' : ''}">Cierre<b>${r.cierre !== null ? pct(r.cierre) : '—'}</b></span></div>
          </div>
          ${r.rompe ? `<p class="r-alert">${esc(r.rompe.txt)}</p>` : '<p class="r-ok">Tus tasas de asistencia y cierre están dentro de nuestra referencia de trabajo.</p>'}
          ${r.cuenta ? `<div class="r-math">
              <div><small>Meta mensual</small><b>${money(r.meta)}</b></div>
              <div><small>Ventas al mes que necesitas</small><b>${r.cuenta.ventas}</b></div>
              <div><small>${r.cuenta.agendas ? 'Agendas al mes con tus tasas' : 'Ventas el último mes'}</small><b>${r.cuenta.agendas ? r.cuenta.agendas : r.co}</b></div>
            </div>` : ''}
        </article>`;
    } else if (r.cuenta) {
      embudo = `<article class="r-card"><p class="r-kicker">La cuenta hacia tu meta</p><h3 class="h">Tu negocio, leído.</h3>
        <div class="r-math"><div><small>Meta mensual</small><b>${money(r.meta)}</b></div><div><small>Ticket promedio</small><b>${money(r.ticket)}</b></div><div><small>Ventas al mes</small><b>${r.cuenta.ventas}</b></div></div>
        <p class="r-note">Aún no registras oportunidades de venta agendadas. El primer paso es construir el sistema que las genere.</p></article>`;
    }

    const scores = Object.keys(AREAS).map((k) => `
      <div class="r-score ${k === r.area ? 'is-low' : ''}">
        <div class="r-score__top"><span>${AREAS[k]}${k === r.area ? ' · trabajar primero' : ''}</span><span>${r.s[k]}/100</span></div>
        <div class="r-score__bar"><div class="r-score__fill" style="width:${r.s[k]}%"></div></div>
      </div>`).join('');

    const fases = ruta.map((f, i) => `
      <li class="r-phase ${i > 0 ? 'is-locked' : ''}">
        <div class="r-phase__body">
          <div class="r-phase__head"><span class="r-phase__n">${i + 1}</span><div><strong>${f[0]}</strong><small>${f[1]}</small></div></div>
          <ul>${f[2].map((x) => `<li>${x}</li>`).join('')}</ul>
        </div>
        ${i > 0 ? `<div class="r-lock"><div><b>🔒 Se desbloquea en tu sesión</b><span>La revisamos contigo y la ajustamos a tu caso.</span></div></div>` : ''}
      </li>`).join('');

    const resumen = [
      ['Lo que vendes', a.queVendes], ['Lo que más te frena', frenoTxt],
      a.facturacion ? ['Facturación últimos 30 días', (FACT.find((f) => f[0] === a.facturacion) || [])[1]] : null,
      a.meta ? ['Meta a 90 días', money(Number(a.meta)) + ' al mes'] : null,
      ['Lo que probaste', a.probaste], ['Si en 90 días sigues igual', a.siSigue],
    ].filter(Boolean);

    const msg = `Hola, soy ${a.nombre}. Acabo de hacer el diagnóstico de CONNECTA. Mi área a trabajar primero: ${AREAS[r.area]}. División sugerida: ${div.nombre}. Lo que más me frena: ${frenoTxt}. Quiero agendar mi sesión.`;
    const ctaHref = CFG.CALENDARIO_URL ? CFG.CALENDARIO_URL : (CFG.WHATSAPP_NUMERO ? `https://wa.me/${String(CFG.WHATSAPP_NUMERO).replace(/\D/g, '')}?text=${encodeURIComponent(msg)}` : '');

    app.innerHTML = `
      <section class="d-wrap d-wide d-q">
        <p class="d-eyebrow">Tu diagnóstico · ${esc(nombre)}</p>
        <h1 class="h r-hero">${tit[0]} <span class="ed">${tit[1]}</span></h1>
        <p class="r-sub">Esto es lo que vemos en tus respuestas, dónde conviene empezar y cómo se vería tu ruta de 90 días.</p>
        <div class="r-grid">
          ${embudo}
          <article class="r-card"><p class="r-kicker">Lectura por área</p><h3 class="h">Dónde está tu negocio hoy</h3><div class="r-scores">${scores}</div>
            <p class="r-note">Puntaje orientativo calculado con tus respuestas. En la sesión lo validamos con tus datos reales.</p></article>
          <article class="r-card r-card--light r-division"><p class="r-kicker" style="color:#55555C">Tu punto de entrada</p><p class="r-concept">${div.concepto}</p><h3 class="h">${div.nombre}</h3><p>${div.txt}</p></article>
          <article class="r-card"><p class="r-kicker">Tu ruta de 90 días</p><h3 class="h">Entregables para ejecutar</h3><ol class="r-roadmap">${fases}</ol></article>
          <article class="r-card"><p class="r-kicker">Lo que nos contaste</p><ul class="r-told">${resumen.map((x) => `<li><small>${esc(x[0])}</small>${esc(x[1])}</li>`).join('')}</ul></article>
        </div>
        <div class="r-cta">
          <h2 class="h">Desbloquea tu ruta completa.</h2>
          <p>Agenda una sesión con el equipo de CONNECTA. Revisamos tu diagnóstico, validamos tus números y definimos contigo los entregables de los próximos 90 días.</p>
          <div>${ctaHref ? `<a class="d-btn d-btn--light" href="${esc(ctaHref)}" target="_blank" rel="noopener">Agendar mi sesión ${ARROW}</a>` : `<p style="margin:0;font-weight:600">Recibimos tu diagnóstico. El equipo te escribirá por WhatsApp al ${esc(a.contacto.whatsapp)}.</p>`}</div>
        </div>
        <button class="r-restart" id="restart">Hacer el diagnóstico de nuevo</button>
      </section>`;
    document.getElementById('restart').onclick = () => { state = { step: 0, a: {}, done: false }; render(); window.scrollTo(0, 0); };
  }

  render();
})();
