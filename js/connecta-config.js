// ============================================================
// CONNECTA — datos de contacto y enlaces del sitio
// Completa estos valores y haz push: Vercel publica el cambio.
// ============================================================

const CONNECTA_CONFIG = {
  // WhatsApp del equipo, solo dígitos con código de país (ej. '5215512345678').
  // Si queda vacío, el botón final del diagnóstico muestra un mensaje en lugar de abrir WhatsApp.
  WHATSAPP_NUMERO: '',

  // Enlace a tu calendario (Calendly, Cal.com, Google Calendar...).
  // Si existe, el botón "Agendar mi sesión" lo abre en lugar de WhatsApp.
  CALENDARIO_URL: '',

  // Video del fundador que se muestra mientras se arma el diagnóstico (archivo .mp4).
  // Ej. 'assets/video-antonio.mp4'. Vacío = se muestra una cita en su lugar.
  VIDEO_FUNDADOR_URL: '',

  // Videos de la landing. Pon la ruta del archivo .mp4 (ej. 'assets/videos/presentacion.mp4')
  // o un enlace de YouTube/Vimeo. Vacío = se muestra el espacio reservado con su etiqueta.
  VIDEOS: {
    presentacion: '',   // Hero · horizontal 16:9 · 60–90 s
    diagnostico: '',    // Cómo funciona el diagnóstico · 16:9 · 1–2 min
    retiros: '',        // Experiencia del retiro Arquitectos · 16:9 · 30–60 s
    fundador: '',       // Carta del fundador · vertical 4:5 o 9:16
    testimonio1: '',    // Testimonios · vertical 9:16 · 30–60 s
    testimonio2: '',
    testimonio3: '',
    testimonio4: '',
  },

  // Página de aviso de privacidad (la casilla de consentimiento enlaza aquí).
  PRIVACIDAD_URL: 'privacidad.html',
};
