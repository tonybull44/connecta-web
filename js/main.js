// ============================================================
// CONNECTA — interacciones del sitio
// ============================================================

document.addEventListener('DOMContentLoaded', () => {

  // ---- Menú móvil ----
  const navToggle = document.getElementById('navToggle');
  const navMobile = document.getElementById('navMobile');

  if (navToggle && navMobile) {
    navToggle.addEventListener('click', () => {
      const isOpen = navMobile.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    navMobile.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navMobile.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ---- Selector de perfil / diagnóstico ----
  const personaContent = {
    empresario: {
      title: 'Tu ruta: Estructura y escalabilidad',
      body: 'Empezamos por mapear qué depende de ti hoy y por qué. De ahí construimos los sistemas y procesos que te permiten delegar sin perder control, y definimos qué conviene resolver dentro de tu equipo y qué conviene conectar con un partner externo.'
    },
    emprendedor: {
      title: 'Tu ruta: Modelo, oferta y posicionamiento',
      body: 'Partimos de lo que ya sabes hacer y lo convertimos en una propuesta concreta: quién es tu cliente, qué le vendes y cómo lo comunicas. Después construimos la marca y el sistema comercial que sostienen esa oferta.'
    },
    emprender: {
      title: 'Tu ruta: Claridad, dirección y conexiones',
      body: 'Antes de construir cualquier cosa, identificamos qué capacidades tienes y qué dirección tiene sentido para ti. De ahí sale una propuesta concreta — no una lista más de ideas — y las conexiones para empezar a ejecutarla.'
    }
  };

  const personaCards = document.querySelectorAll('.persona-card');
  const personaResult = document.getElementById('personaResult');
  const personaResultTitle = document.getElementById('personaResultTitle');
  const personaResultBody = document.getElementById('personaResultBody');

  personaCards.forEach((card) => {
    card.addEventListener('click', () => {
      const key = card.getAttribute('data-persona');
      const data = personaContent[key];
      if (!data || !personaResult) return;

      personaCards.forEach((c) => c.classList.remove('is-active'));
      card.classList.add('is-active');

      personaResultTitle.textContent = data.title;
      personaResultBody.textContent = data.body;
      personaResult.classList.add('is-visible');

      if (window.matchMedia('(max-width: 780px)').matches) {
        personaResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  });

  // ---- Acordeón de FAQ ----
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach((item) => {
    const question = item.querySelector('.faq-item__q');
    question.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');
      faqItems.forEach((i) => i.classList.remove('is-open'));
      if (!isOpen) item.classList.add('is-open');
    });
  });

});
