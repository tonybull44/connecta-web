/* CONNECTA — comportamiento compartido de las páginas.
   Identidad de movimiento: entra rápido y frena despacio (expo.out),
   tres duraciones (0.35 s, 0.7 s, 1.2 s) y una sola forma de entrar: desde abajo con desenfoque. */
(function () {
  'use strict';
  var d = document, gsap = window.gsap, ST = window.ScrollTrigger;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var S = window.ConnectaScenes;
  if (gsap && ST) gsap.registerPlugin(ST);

  /* Navegación: se vuelve sólida al bajar; CTA de esquina aparece después del hero */
  var nav = d.querySelector('.nav'), corner = d.querySelector('.corner-cta'), cierre = d.querySelector('.fan') || d.querySelector('.final'); /* el botón flotante se esconde donde ya hay otro botón */
  function onScroll() {
    var y = window.scrollY;
    if (nav) nav.classList.toggle('is-solid', y > 24);
    if (corner) corner.classList.toggle('is-on', y > window.innerHeight * 0.9 && (window.innerHeight + y) < d.body.scrollHeight - 260 && !(cierre && cierre.getBoundingClientRect().top < window.innerHeight));
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* Logo: "connecta." fijo y el nombre de la división va cambiando.
     Con movimiento reducido el cambio es directo, sin deslizar. */
  d.querySelectorAll('.nav__div').forEach(function (box) {
    var ws = box.children, i = 0;
    if (ws.length < 2) return;
    setInterval(function () {
      if (d.hidden) return;
      var prev = ws[i];
      prev.classList.remove('is-on'); prev.classList.add('is-out');
      setTimeout(function () { prev.classList.remove('is-out'); }, 500);
      i = (i + 1) % ws.length;
      ws[i].classList.add('is-on');
    }, 2800);
  });

  /* Titulares palabra por palabra */
  function split(el) {
    if (el.dataset.split) return el.querySelectorAll('.w');
    el.dataset.split = '1';
    var walk = function (node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = d.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(d.createTextNode(part)); return; }
            var s = d.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el); el.classList.add('split');
    return el.querySelectorAll('.w');
  }
  window.ConnectaSplit = split;

  if (gsap && !reduce) {
    d.documentElement.classList.add('js');
    /* Hero: palabras con desenfoque que se aclaran */
    d.querySelectorAll('[data-hero-title]').forEach(function (h) {
      gsap.fromTo(split(h), { opacity: 0, y: 18, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.2, ease: 'expo.out', stagger: 0.06, delay: 0.35 });
    });
    gsap.fromTo('[data-hero-fade]', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12, delay: 1.0 });

    /* Revelado al hacer scroll */
    gsap.utils.toArray('.reveal').forEach(function (el) {
      gsap.to(el, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.2, ease: 'expo.out', delay: (+el.dataset.delay || 0),
        scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
    });
    gsap.utils.toArray('[data-split-scroll]').forEach(function (h) {
      gsap.fromTo(split(h), { opacity: 0.12 }, { opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: h, start: 'top 82%', end: 'top 45%', scrub: true } });
    });

    /* Método: fila horizontal fijada en escritorio */
    var track = d.querySelector('.method__track');
    if (track && window.matchMedia('(min-width: 761px)').matches) {
      var wrapEl = d.querySelector('.method');
      var dist = function () { return Math.max(0, track.scrollWidth - track.parentNode.clientWidth); };
      var tl = gsap.timeline({ scrollTrigger: { trigger: wrapEl, start: 'top top', end: function () { return '+=' + (dist() + window.innerHeight * 0.4); }, scrub: 0.6, pin: true, invalidateOnRefresh: true } });
      tl.to(track, { x: function () { return -dist(); }, ease: 'none' }, 0)
        .to('.method__progress i', { scaleX: 1, ease: 'none' }, 0);
    }

    /* Tarjetas del diagnóstico en abanico */
    var fan = d.querySelector('.fan');
    if (fan) {
      var cs = fan.querySelectorAll('.fan__card'), off = window.matchMedia('(max-width: 620px)').matches ? 118 : 210;
      gsap.set(cs, { y: 60, opacity: 0, rotate: 0, x: 0 });
      ST.create({ trigger: fan, start: 'top 80%', once: true, onEnter: function () {
        gsap.to(cs[0], { x: -off, y: 26, rotate: -12, opacity: 1, duration: 1.2, ease: 'expo.out' });
        gsap.to(cs[2], { x: off, y: 26, rotate: 12, opacity: 1, duration: 1.2, ease: 'expo.out', delay: 0.06 });
        gsap.to(cs[1], { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out', delay: 0.12 });
      } });
      if (off < 200) gsap.set(fan, { scale: 0.8 });
    }
    /* Cifras: entran una tras otra */
    gsap.utils.toArray('.stats .stat').forEach(function (s, i) {
      gsap.fromTo(s, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out', delay: i * 0.08, scrollTrigger: { trigger: s, start: 'top 90%', once: true } });
    });
  } else {
    /* Sin GSAP o con movimiento reducido: todo visible y quieto */
    if (!gsap) d.documentElement.classList.remove('js');
    d.querySelectorAll('.fan__card').forEach(function (c, i) {
      var t = ['translate(-210px,26px) rotate(-12deg)', 'none', 'translate(210px,26px) rotate(12deg)'][i];
      c.style.transform = t;
    });
  }

  /* Escenas 3D */
  if (S) {
    var heroEl = d.getElementById('heroScene');
    if (heroEl) {
      var net = S.Network(heroEl);
      if (net) {
        net.play(gsap);
        if (gsap && ST && !reduce) ST.create({ trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: function (s) { net.scroll = s.progress; } });
      }
    }
    d.querySelectorAll('[data-glass]').forEach(function (el) { S.Glass(el, el.dataset.glass); });
  }

  /* Sacudir el ratón agranda el cursor un momento */
  var hist = [], bigT;
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var now = performance.now(); hist.push([e.clientX, now]); while (hist.length && now - hist[0][1] > 380) hist.shift();
    var turns = 0;
    for (var i = 2; i < hist.length; i++) { var a = hist[i - 1][0] - hist[i - 2][0], b = hist[i][0] - hist[i - 1][0]; if (a * b < 0 && Math.abs(b) > 14) turns++; }
    if (turns >= 4) { d.body.classList.add('cursor-big'); clearTimeout(bigT); bigT = setTimeout(function () { d.body.classList.remove('cursor-big'); }, 1100); hist = []; }
  }, { passive: true });

  /* Año del pie */
  d.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
