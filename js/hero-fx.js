// ============================================================
// CONNECTA — preloader animado + drag rail de navegación
// (sin dependencias externas)
// ============================================================

document.addEventListener('DOMContentLoaded', () => {

  // ==========================================================
  // Preloader
  // ==========================================================
  const preloader = document.getElementById('preloader');
  const preloaderPct = document.getElementById('preloaderPct');
  const preloaderBar = document.getElementById('preloaderBarFill');

  if (preloader && preloaderPct && preloaderBar) {
    let shown = 0; // porcentaje mostrado
    let pageLoaded = false;
    let finished = false;

    window.addEventListener('load', () => { pageLoaded = true; });
    // Por si 'load' ya disparó antes de registrar el listener.
    if (document.readyState === 'complete') pageLoaded = true;

    function tick() {
      if (finished) return;

      const cap = pageLoaded ? 100 : 88; // no pasa de 88% hasta que la página cargó
      const remaining = cap - shown;
      shown += remaining * 0.09 + (pageLoaded ? 1.4 : 0.15);
      if (shown > cap) shown = cap;

      preloaderPct.textContent = Math.round(shown);
      preloaderBar.style.transform = `scaleX(${shown / 100})`;

      if (shown >= 99.4 && pageLoaded) {
        finished = true;
        preloaderPct.textContent = '100';
        preloaderBar.style.transform = 'scaleX(1)';
        preloader.classList.add('is-done');
        window.setTimeout(() => {
          preloader.setAttribute('hidden', '');
        }, 700);
        return;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    // Salvaguarda: nunca deja al usuario atrapado en el preloader.
    window.setTimeout(() => {
      if (!finished) {
        finished = true;
        preloader.classList.add('is-done');
        preloader.setAttribute('hidden', '');
      }
    }, 4500);
  }

  // ==========================================================
  // Drag rail — nav arrastrable con física de resortes
  // ==========================================================
  const rail = document.getElementById('navRail');
  const indicator = document.getElementById('navRailIndicator');

  if (rail) {
    let isDown = false;
    let startX = 0;
    let scrollStart = 0;
    let moved = false;

    rail.addEventListener('pointerdown', (e) => {
      isDown = true;
      moved = false;
      startX = e.clientX;
      scrollStart = rail.scrollLeft;
      rail.classList.add('is-dragging');
    });

    window.addEventListener('pointermove', (e) => {
      if (!isDown) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      rail.scrollLeft = scrollStart - dx;
    }, { passive: true });

    function endDrag() {
      if (!isDown) return;
      isDown = false;
      rail.classList.remove('is-dragging');
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    // Evita que un drag se interprete como click en el enlace.
    rail.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', (e) => {
        if (moved) e.preventDefault();
      });
    });
  }

  // ---- Indicador de riel con física de resortes ----
  if (rail && indicator) {
    const links = Array.from(rail.querySelectorAll('a'));
    const spring = {
      x: { value: 0, vel: 0 },
      w: { value: 0, vel: 0 },
      stiffness: 0.18,
      damping: 0.72,
    };
    let target = null;
    let active = false;

    function stepSpring(axis, targetValue) {
      const force = (targetValue - axis.value) * spring.stiffness;
      axis.vel = (axis.vel + force) * spring.damping;
      axis.value += axis.vel;
      return axis.value;
    }

    function setTargetFromEl(el) {
      if (!el) { active = false; return; }
      const railRect = rail.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      target = {
        x: elRect.left - railRect.left + rail.scrollLeft,
        w: elRect.width,
      };
      active = true;
    }

    links.forEach((link) => {
      link.addEventListener('mouseenter', () => setTargetFromEl(link));
    });
    rail.addEventListener('mouseleave', () => { active = false; });

    function loop() {
      if (active && target) {
        indicator.style.opacity = '1';
        const x = stepSpring(spring.x, target.x);
        const w = stepSpring(spring.w, target.w);
        indicator.style.transform = `translateX(${x}px)`;
        indicator.style.width = `${w}px`;
      } else {
        indicator.style.opacity = '0';
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

});
