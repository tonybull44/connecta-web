// ============================================================
// CONNECTA — animaciones de la landing (sin dependencias)
// - Hero: red de conexiones alrededor del isotipo (canvas 2D)
// - Título palabra por palabra, aparición al hacer scroll
// - Embudo y contadores, roadmap que se va marcando
// - Carrusel de testimonios, CTA flotante en móvil
// - Espacios de video que se llenan desde CONNECTA_CONFIG.VIDEOS
// ============================================================
(function () {
  'use strict';
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CFG = (typeof CONNECTA_CONFIG !== 'undefined') ? CONNECTA_CONFIG : {};

  // ---------- Videos ----------
  function embedUrl(url) {
    const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
    if (yt) return 'https://www.youtube-nocookie.com/embed/' + yt[1] + '?autoplay=1&rel=0';
    const vm = url.match(/vimeo\.com\/(\d+)/);
    if (vm) return 'https://player.vimeo.com/video/' + vm[1] + '?autoplay=1';
    return null;
  }
  document.querySelectorAll('.vslot[data-video]').forEach((slot) => {
    const url = (CFG.VIDEOS || {})[slot.dataset.video];
    if (!url) return;
    const label = slot.querySelector('b') ? slot.querySelector('b').textContent : 'Video';
    const emb = embedUrl(url);
    if (emb) {
      // YouTube/Vimeo: se carga solo al hacer clic (más rápido y sin cookies antes).
      const btn = document.createElement('button');
      btn.className = 'vslot__btn';
      btn.setAttribute('aria-label', 'Reproducir: ' + label);
      btn.onclick = () => {
        slot.innerHTML = '';
        const f = document.createElement('iframe');
        f.src = emb; f.title = label; f.allow = 'autoplay; fullscreen; picture-in-picture'; f.allowFullscreen = true;
        slot.appendChild(f); slot.classList.add('has-video');
      };
      slot.appendChild(btn);
      return;
    }
    const v = document.createElement('video');
    v.src = url; v.playsInline = true; v.preload = 'metadata'; v.setAttribute('aria-label', label);
    if (slot.dataset.video === 'presentacion') { v.muted = true; v.loop = true; v.autoplay = !reduce; v.controls = true; }
    else { v.controls = true; }
    slot.querySelector('.vslot__ph').remove();
    slot.appendChild(v); slot.classList.add('has-video');
  });

  // ---------- Título palabra por palabra ----------
  document.querySelectorAll('.split').forEach((el) => {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
            const w = document.createElement('span'); w.className = 'w';
            const i = document.createElement('span'); i.textContent = t; w.appendChild(i); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
    el.querySelectorAll('.w > span').forEach((s, k) => { s.style.transitionDelay = (0.08 * k + 0.1) + 's'; });
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in')));
  });

  // ---------- Aparición al hacer scroll ----------
  const targets = [];
  document.querySelectorAll('section:not(.hero) .wrap > *, section:not(.hero) .cols > *, section:not(.hero) .cols2 > *, .carousel__item, .roadmap, .fx-funnel').forEach((el) => {
    if (el.closest('.rv') || el.classList.contains('cols') || el.classList.contains('cols2')) return;
    el.classList.add('rv'); targets.push(el);
  });
  // Escalonar hermanos
  document.querySelectorAll('.cols, .cols2, .carousel__track').forEach((p) => {
    [...p.children].forEach((c, k) => c.style.setProperty('--d', Math.min(k * 0.08, 0.4) + 's'));
  });
  const io = ('IntersectionObserver' in window) ? new IntersectionObserver((ents) => {
    ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); onIn(e.target); io.unobserve(e.target); } });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }) : null;
  targets.forEach((t) => io ? io.observe(t) : (t.classList.add('is-in'), onIn(t)));
  // El embudo y el roadmap pueden estar dentro de otro bloque animado: se observan aparte.
  document.querySelectorAll('.fx-funnel, .roadmap').forEach((el) => {
    if (targets.includes(el)) return;
    const o = ('IntersectionObserver' in window) ? new IntersectionObserver((e) => {
      if (e[0].isIntersecting) { el.classList.add('is-in'); onIn(el); o.disconnect(); }
    }, { threshold: 0.3 }) : null;
    o ? o.observe(el) : (el.classList.add('is-in'), onIn(el));
  });
  if (reduce) targets.forEach((t) => t.classList.add('is-in'));

  function onIn(el) {
    if (el.classList.contains('fx-funnel')) countUp(el);
    if (el.classList.contains('roadmap')) runRoadmap(el);
  }

  // ---------- Contadores ----------
  function countUp(root) {
    root.querySelectorAll('[data-count]').forEach((n) => {
      const end = Number(n.dataset.count); const t0 = performance.now(); const dur = reduce ? 0 : 1200;
      const step = (t) => { const p = dur ? Math.min(1, (t - t0) / dur) : 1; n.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }

  // ---------- Roadmap ----------
  function runRoadmap(root) {
    const items = [...root.querySelectorAll('li')];
    const steps = items.filter((li) => !li.classList.contains('is-goal'));
    let cur = 0;
    const paint = () => {
      steps.forEach((li, k) => {
        li.classList.toggle('is-done', k < cur);
        li.classList.toggle('is-now', k === cur);
        const dot = li.querySelector('.roadmap__dot');
        dot.textContent = (k < cur) ? '' : (k === cur ? String(k + 1) : String(k + 1));
        li.querySelector('small').textContent = k < cur ? 'Hecho' : k === cur ? 'En curso' : 'Después';
      });
    };
    paint();
    if (reduce) return;
    setInterval(() => { cur = (cur + 1) % (steps.length + 1); paint(); }, 1600);
  }

  // ---------- Carrusel ----------
  document.querySelectorAll('[data-carousel]').forEach((c) => {
    const track = c.querySelector('.carousel__track');
    const items = [...track.children];
    const dots = c.querySelector('.carousel__dots');
    items.forEach((_, k) => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Ir al testimonio ' + (k + 1));
      b.onclick = () => track.scrollTo({ left: items[k].offsetLeft - track.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
      dots.appendChild(b);
    });
    const sync = () => {
      const x = track.scrollLeft; let best = 0;
      items.forEach((it, k) => { if (Math.abs(it.offsetLeft - track.offsetLeft - x) < Math.abs(items[best].offsetLeft - track.offsetLeft - x)) best = k; });
      [...dots.children].forEach((d, k) => d.setAttribute('aria-current', String(k === best)));
    };
    track.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
    c.querySelectorAll('.carousel__btn').forEach((b) => b.onclick = () => track.scrollBy({ left: Number(b.dataset.dir) * (items[0].offsetWidth + 18), behavior: reduce ? 'auto' : 'smooth' }));
    sync();
  });

  // ---------- CTA flotante ----------
  const fc = document.querySelector('.float-cta');
  const hero = document.getElementById('inicio');
  const contacto = document.getElementById('contacto');
  if (fc && hero) {
    const upd = () => {
      const past = window.scrollY > hero.offsetHeight * 0.7;
      const nearEnd = contacto && contacto.getBoundingClientRect().top < window.innerHeight;
      fc.classList.toggle('is-on', past && !nearEnd);
    };
    window.addEventListener('scroll', upd, { passive: true }); upd();
  }

  // ---------- Hero: red de conexiones ----------
  const cv = document.getElementById('heroFx');
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  const BLUE = [0, 63, 253];
  const N = 70;
  const nodes = [];
  // Nodos distribuidos sobre una esfera, más densos en el anillo del isotipo (círculo abierto).
  for (let i = 0; i < N; i++) {
    const ring = i < 44;
    let th, ph, rad;
    if (ring) { // anillo abierto: de 45° a 330°
      th = (45 + (i / 44) * 285) * Math.PI / 180; ph = (Math.random() - 0.5) * 0.5; rad = 1 + (Math.random() - 0.5) * 0.08;
    } else {
      th = Math.random() * Math.PI * 2; ph = (Math.random() - 0.5) * 1.6; rad = 0.45 + Math.random() * 0.75;
    }
    nodes.push({ x: Math.cos(th) * Math.cos(ph) * rad, y: Math.sin(th) * Math.cos(ph) * rad, z: Math.sin(ph) * rad, r: ring ? 1.6 : 1.1, ring });
  }
  const LABELS = [[8, 'Identifica'], [20, 'Comunica'], [32, 'Multiplica'], [43, 'Evoluciona']];
  let mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener('pointermove', (e) => { tx = (e.clientX / window.innerWidth - 0.5); ty = (e.clientY / window.innerHeight - 0.5); }, { passive: true });

  function resize() {
    const r = cv.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize(); window.addEventListener('resize', resize);

  let visible = true;
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, {}).observe(cv);

  const t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000;
    if (visible) draw(reduce ? 0 : t);
    if (!reduce) requestAnimationFrame(frame);
  }
  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
    const cx = W * 0.52, cy = H * 0.46, S = Math.min(W, H) * 0.36;
    const ay = t * 0.18 + mx * 0.6, ax = 0.35 + my * 0.4;
    const ca = Math.cos(ay), sa = Math.sin(ay), cb = Math.cos(ax), sb = Math.sin(ax);
    const P = nodes.map((n) => {
      // giro alrededor del eje vertical + inclinación
      let x = n.x * ca - n.z * sa, z = n.x * sa + n.z * ca, y = n.y;
      const y2 = y * cb - z * sb, z2 = y * sb + z * cb;
      const k = 2.6 / (2.6 + z2);
      return { x: cx + x * S * k, y: cy + y2 * S * k, z: z2, k, n };
    });
    // conexiones
    for (let i = 0; i < P.length; i++) {
      for (let j = i + 1; j < P.length; j++) {
        const dx = P[i].x - P[j].x, dy = P[i].y - P[j].y; const d = Math.sqrt(dx * dx + dy * dy);
        const lim = S * 0.36;
        if (d < lim) {
          const a = (1 - d / lim) * 0.55 * ((P[i].k + P[j].k) / 2 - 0.55);
          if (a <= 0.02) continue;
          ctx.strokeStyle = `rgba(${BLUE},${a.toFixed(3)})`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(P[i].x, P[i].y); ctx.lineTo(P[j].x, P[j].y); ctx.stroke();
        }
      }
    }
    // nodos
    P.sort((a, b) => b.z - a.z).forEach((p) => {
      const a = Math.max(0.15, Math.min(1, (p.k - 0.55) * 1.6));
      ctx.fillStyle = p.n.ring ? `rgba(10,10,11,${a})` : `rgba(${BLUE},${a * 0.9})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.n.r * p.k * 1.6, 0, Math.PI * 2); ctx.fill();
    });
    // punto azul del isotipo (cuadrante inferior derecho), con pulso
    const pulse = (Math.sin(t * 2.2) + 1) / 2;
    const bx = cx + S * 0.78, by = cy + S * 0.78;
    ctx.fillStyle = `rgba(${BLUE},${0.12 + pulse * 0.12})`; ctx.beginPath(); ctx.arc(bx, by, S * (0.16 + pulse * 0.05), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgb(${BLUE})`; ctx.beginPath(); ctx.arc(bx, by, S * 0.1, 0, Math.PI * 2); ctx.fill();
    // etiquetas con línea guía (como los puntos de la referencia)
    if (W > 520) {
      ctx.font = '600 12px Manrope, system-ui, sans-serif';
      LABELS.forEach(([idx, txt], k) => {
        const p = P.find((q) => q.n === nodes[idx]); if (!p || p.z > 0.25) return;
        const a = Math.max(0, Math.min(1, (0.25 - p.z) * 2));
        const side = p.x > cx ? 1 : -1; const lx = p.x + side * 46, ly = p.y - 22;
        ctx.strokeStyle = `rgba(10,10,11,${0.35 * a})`; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(lx, ly); ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${0.92 * a})`; ctx.strokeStyle = `rgba(0,63,253,${0.9 * a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = `rgba(10,10,11,${0.85 * a})`; ctx.textAlign = side > 0 ? 'left' : 'right';
        ctx.fillText(txt.toUpperCase(), lx + side * 6, ly + 4);
      });
    }
  }
  cv.classList.add('is-on');
  requestAnimationFrame(frame);
})();
