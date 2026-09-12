// ============================================================
// CONNECTA — lógica de autenticación y dashboard (Supabase)
// ============================================================

const CONFIGURED =
  typeof SUPABASE_URL !== 'undefined' &&
  SUPABASE_URL &&
  SUPABASE_URL !== 'TU_PROJECT_URL_AQUI';

const supabaseClient = CONFIGURED
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

function checkConfigured() {
  if (!supabaseClient) {
    const el = document.getElementById('authError');
    const msg = 'CONNECTA aún no tiene conectada la base de datos (falta configurar js/supabase-config.js).';
    if (el) { el.textContent = msg; } else { alert(msg); }
    return false;
  }
  return true;
}

const PERSONA_LABELS = {
  empresario: 'Empresario',
  emprendedor: 'Emprendedor / Creador',
  emprender: 'Quiere emprender',
};

const PERSONA_ROUTES = {
  empresario: {
    title: 'Tu ruta: Estructura y escalabilidad',
    body: 'Empezamos por mapear qué depende de ti hoy y por qué. De ahí construimos los sistemas y procesos que te permiten delegar sin perder control, y definimos qué conviene resolver dentro de tu equipo y qué conviene conectar con un partner externo.',
  },
  emprendedor: {
    title: 'Tu ruta: Modelo, oferta y posicionamiento',
    body: 'Partimos de lo que ya sabes hacer y lo convertimos en una propuesta concreta: quién es tu cliente, qué le vendes y cómo lo comunicas. Después construimos la marca y el sistema comercial que sostienen esa oferta.',
  },
  emprender: {
    title: 'Tu ruta: Claridad, dirección y conexiones',
    body: 'Antes de construir cualquier cosa, identificamos qué capacidades tienes y qué dirección tiene sentido para ti. De ahí sale una propuesta concreta — no una lista más de ideas — y las conexiones para empezar a ejecutarla.',
  },
};

const STEPS = [
  { key: 'paso_1', label: 'Paso 1 · Ser — mapear tu punto de partida' },
  { key: 'paso_2', label: 'Paso 2 · Definir — dirección y propuesta concreta' },
  { key: 'paso_3', label: 'Paso 3 · Construir — sistemas, marca u oferta' },
  { key: 'paso_4', label: 'Paso 4 · Conectar — con el ecosistema y partners' },
];

const SESSIONS = Array.from({ length: 8 }, (_, i) => ({
  key: `sesion_${i + 1}`,
  label: `Sesión ${i + 1}`,
}));

// ---- Registro ----
async function handleSignUp(event) {
  event.preventDefault();
  if (!checkConfigured()) return;

  const form = event.target;
  const submitBtn = form.querySelector('button[type="submit"]');
  const errorEl = document.getElementById('authError');
  errorEl.textContent = '';
  errorEl.style.color = '';

  const email = form.email.value.trim();
  const password = form.password.value;
  const nombre = form.nombre.value.trim();
  const persona = form.persona.value;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Creando cuenta…';

  const { data, error } = await supabaseClient.auth.signUp({ email, password });

  if (error) {
    errorEl.textContent = error.message;
    submitBtn.disabled = false;
    submitBtn.textContent = 'Crear mi cuenta';
    return;
  }

  if (data.user) {
    await supabaseClient
      .from('profiles')
      .insert({ id: data.user.id, nombre, persona });
  }

  if (data.session) {
    window.location.href = 'dashboard.html';
    return;
  }

  errorEl.style.color = 'var(--blue)';
  errorEl.textContent = 'Cuenta creada. Revisa tu correo para confirmar tu cuenta y luego inicia sesión.';
  submitBtn.disabled = false;
  submitBtn.textContent = 'Crear mi cuenta';
}

// ---- Login ----
async function handleSignIn(event) {
  event.preventDefault();
  if (!checkConfigured()) return;

  const form = event.target;
  const submitBtn = form.querySelector('button[type="submit"]');
  const errorEl = document.getElementById('authError');
  errorEl.textContent = '';

  const email = form.email.value.trim();
  const password = form.password.value;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Entrando…';

  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });

  if (error) {
    errorEl.textContent = error.message;
    submitBtn.disabled = false;
    submitBtn.textContent = 'Iniciar sesión';
    return;
  }

  window.location.href = 'dashboard.html';
}

// ---- Logout ----
async function handleSignOut() {
  if (!supabaseClient) return;
  await supabaseClient.auth.signOut();
  window.location.href = 'login.html';
}

// ---- Dashboard ----
async function requireAuthAndLoadDashboard() {
  if (!CONFIGURED) {
    document.getElementById('dashLoading').textContent =
      'CONNECTA aún no tiene conectada la base de datos (falta configurar js/supabase-config.js).';
    return false;
  }

  const { data: { session } } = await supabaseClient.auth.getSession();
  if (!session) {
    window.location.href = 'login.html';
    return false;
  }

  const user = session.user;

  let { data: profile } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile) {
    // Cuenta creada antes de tener el perfil (o confirmada por email) — la creamos ahora.
    const { data: created } = await supabaseClient
      .from('profiles')
      .insert({ id: user.id, nombre: user.email.split('@')[0], persona: 'emprender' })
      .select()
      .single();
    profile = created;
  }

  const personaKey = profile?.persona || 'emprender';
  const nombre = profile?.nombre || user.email.split('@')[0];

  document.getElementById('dashLoading').hidden = true;
  document.getElementById('dashContent').hidden = false;
  document.getElementById('dashContentMain').hidden = false;

  document.getElementById('userNombre').textContent = nombre;
  document.getElementById('userEmail').textContent = user.email;
  document.getElementById('nombreHero').textContent = nombre ? `, ${nombre}` : '';

  const route = PERSONA_ROUTES[personaKey];
  document.getElementById('routeLabel').textContent = PERSONA_LABELS[personaKey];
  document.getElementById('routeTitle').textContent = route.title;
  document.getElementById('routeBody').textContent = route.body;

  await loadProgress(user.id);
  return true;
}

async function loadProgress(userId) {
  const { data: rows } = await supabaseClient
    .from('progreso')
    .select('*')
    .eq('user_id', userId);

  const progressMap = {};
  (rows || []).forEach((r) => { progressMap[r.clave] = r.completado; });

  renderChecklist('stepsList', STEPS, progressMap, userId);
  renderChecklist('sessionsList', SESSIONS, progressMap, userId);
  renderProgressSummary(STEPS, SESSIONS, progressMap);
}

function renderProgressSummary(steps, sessions, progressMap) {
  const total = steps.length + sessions.length;
  const done = [...steps, ...sessions].filter((i) => progressMap[i.key]).length;
  const summaryEl = document.getElementById('progressSummary');
  if (summaryEl) {
    summaryEl.textContent = `${done} de ${total} completados`;
  }
}

function renderChecklist(containerId, items, progressMap, userId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';

  items.forEach((item) => {
    const checked = !!progressMap[item.key];
    const row = document.createElement('label');
    row.className = 'progress-row';
    row.innerHTML = `
      <input type="checkbox" data-key="${item.key}" ${checked ? 'checked' : ''}>
      <span>${item.label}</span>
    `;
    row.querySelector('input').addEventListener('change', async (e) => {
      const completado = e.target.checked;
      await supabaseClient.from('progreso').upsert(
        {
          user_id: userId,
          clave: item.key,
          completado,
          actualizado_en: new Date().toISOString(),
        },
        { onConflict: 'user_id,clave' }
      );
      const { data: rows } = await supabaseClient
        .from('progreso')
        .select('*')
        .eq('user_id', userId);
      const map = {};
      (rows || []).forEach((r) => { map[r.clave] = r.completado; });
      renderProgressSummary(STEPS, SESSIONS, map);
    });
    container.appendChild(row);
  });
}
