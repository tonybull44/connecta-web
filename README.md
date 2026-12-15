# CONNECTA — Web

Landing page de CONNECTA: sistema de claridad y dirección para convertir conocimiento, ideas y oportunidades en un negocio, marca o sistema ejecutable.

Sitio estático (HTML + CSS + JS, sin dependencias ni paso de build) — se puede abrir directamente o servir con cualquier hosting estático (GitHub Pages, Netlify, Vercel, etc.).

## Estructura

```
index.html          # landing pública (CONNECTA: filosofía, 4 divisiones, metodología, retiros, fundador)
diagnostico.html    # diagnóstico paso a paso → lectura del negocio + ruta de 90 días
privacidad.html     # aviso de privacidad (preliminar)
login.html           # inicio de sesión
signup.html          # crear cuenta
dashboard.html       # dashboard interno (requiere login)
css/styles.css       # estilos y sistema de diseño de la landing
css/auth.css         # estilos de login/registro/dashboard
css/hero-fx.css      # preloader, drag rail y hero WebGL — solo index.html
js/main.js           # menú móvil, selector de perfil/diagnóstico, acordeón de FAQ (landing)
js/hero-helix.js     # hero: doble hélice 3D en WebGL puro (sin three.js ni CDN), shaders GLSL propios
js/hero-fx.js        # preloader animado + drag rail de navegación con física de resortes
js/auth.js           # lógica de registro, login, logout y dashboard
js/supabase-config.js # credenciales de tu proyecto de Supabase (hay que completarlas)
sql/schema.sql        # esquema de base de datos para el dashboard (correr una vez en Supabase)
assets/               # logotipo (versión blanca, negra e ícono) extraído del branding oficial
```

## Hero WebGL (index.html)

El hero de la landing usa una escena en **WebGL puro** (sin three.js ni ninguna librería externa) que dibuja una doble hélice de nodos y conexiones — una variación, en el azul de CONNECTA, del estilo visual "ink/WebGL" que se pidió replicar de una referencia externa ("Dantora"). Todo vive en `js/hero-helix.js`:

- Geometría generada a mano (dos hebras + travesaños + nodos), sin modelos externos.
- Shaders GLSL escritos a mano (vertex/fragment) para el efecto de brillo tipo "tinta".
- Parallax con el mouse suavizado con un integrador de resortes (`stiffness`/`damping`), no con librerías de animación.
- Si el navegador no soporta WebGL, cae automáticamente al SVG original (`.hero__canvas-wrap.is-fallback`).

`js/hero-fx.js` añade el preloader animado (contador + barra) y convierte la navegación en un "drag rail" (arrastrable, con un indicador que sigue el link activo con la misma física de resortes). Estos tres archivos (`hero-fx.css`, `hero-helix.js`, `hero-fx.js`) solo se cargan en `index.html` — login, signup y dashboard quedan igual que antes.

## Videos y animaciones de la landing

**Espacios de video** (se llenan desde `VIDEOS` en `js/connecta-config.js`, con un .mp4 propio o un enlace de YouTube o Vimeo; vacíos muestran el espacio reservado con su etiqueta):

| Clave | Dónde | Formato sugerido |
|---|---|---|
| `presentacion` | Debajo del hero | 16:9 · 60–90 s (se reproduce en silencio y en bucle) |
| `diagnostico` | Sección Diagnóstico | 16:9 · 1–2 min |
| `retiros` | Sección Arquitectos | 16:9 · 30–60 s |
| `fundador` | Sección Fundador | 4:5 o 9:16 |
| `testimonio1`–`testimonio4` | Carrusel "Casos y testimonios" | 9:16 · 30–60 s |

**Animaciones** (`css/landing-fx.css`, `js/landing-fx.js`, sin librerías): red de conexiones animada en el hero (canvas 2D, sigue al mouse, con etiquetas Identifica/Comunica/Multiplica/Evoluciona y el punto azul del isotipo), título que entra palabra por palabra, aparición de bloques al hacer scroll, franja azul en movimiento, embudo con barras y contadores animados, roadmap que se va marcando (Hecho / En curso / Después), carrusel de testimonios con puntos, y botón flotante "Quiero mi diagnóstico" en móvil. Todo respeta "reducir movimiento" del sistema.

## Diagnóstico (`diagnostico.html`)

Flujo de página completa, inspirado en el diagnóstico de referencia del video:

1. **Intro**: qué es y cómo funciona (3 pasos).
2. **Preguntas una por una** (hasta 17, según la etapa): etapa, qué vende, modelo, facturación, ticket, canales, forma de cierre, embudo de 30 días (agendadas, se presentaron, compraron), principal freno, activos, equipo, horas, meta a 90 días, qué probó y qué pasa si sigue igual. Barra de progreso, botón Atrás, letras del teclado para elegir y el avance se guarda en el navegador.
3. **Contacto**: correo, WhatsApp, país y consentimiento (enlaza a `privacidad.html`).
4. **"Estamos armando tu diagnóstico"**: pasos animados y el video del fundador (`VIDEO_FUNDADOR_URL`) o una cita.
5. **Resultados**: embudo leído con su tasa de asistencia y de cierre, dónde se rompe, la cuenta hacia la meta (ventas y agendas necesarias), puntaje por área, la división de CONNECTA que le corresponde y una ruta de 90 días (fase 1 visible, fases 2 y 3 se desbloquean en la sesión) + botón para agendar.

Archivos: `diagnostico.html`, `css/diagnostico.css`, `js/diagnostico.js`, `js/connecta-config.js`.

**Configurar** (`js/connecta-config.js`): `WHATSAPP_NUMERO`, `CALENDARIO_URL` y `VIDEO_FUNDADOR_URL`.

**Guardar los diagnósticos**: cuando Supabase esté configurado (pasos de abajo), cada diagnóstico se guarda en la tabla `diagnosticos` (incluida en `sql/schema.sql`). El sitio solo puede insertar, no leer; los revisas en Supabase → Table Editor.

**Pendiente de validar**: las referencias de asistencia (60 %) y cierre (20 %) están en `REF_ASISTENCIA` / `REF_CIERRE` de `js/diagnostico.js`; los puntajes son orientativos; las rutas de 90 días son propuestas de catálogo. El aviso de privacidad es una versión preliminar con datos [PENDIENTE].

## Activar el login y el dashboard (Supabase)

El dashboard usa [Supabase](https://supabase.com) (gratis) como backend de cuentas y base de datos. Pasos:

1. Crea una cuenta y un proyecto nuevo en supabase.com (tú, no un tercero — es tu cuenta).
2. En tu proyecto: **SQL Editor → New query**, pega todo el contenido de `sql/schema.sql` y dale **Run**. Esto crea las tablas `profiles` y `progreso`, con las reglas de seguridad para que cada usuario solo vea sus propios datos.
3. En **Project Settings → API**, copia el **Project URL** y la **anon public key**.
4. Ábre `js/supabase-config.js` y reemplaza `SUPABASE_URL` y `SUPABASE_ANON_KEY` con esos dos valores.
5. (Opcional para pruebas rápidas) En **Authentication → Providers → Email**, apaga "Confirm email" para no depender de revisar el correo cada vez que pruebes un registro nuevo.
6. Sube el cambio (`git add`, `git commit`, `git push`) — Vercel lo publica solo.

Con eso, "Conocer mi dashboard" en el menú lleva a `login.html`, desde ahí se puede crear cuenta (`signup.html`), y una vez dentro cada usuario ve su perfil, su ruta (según el perfil que eligió al registrarse) y puede marcar su progreso en los 4 pasos y las 8 sesiones — todo guardado por usuario en Supabase.

## Contenido y contexto

El contenido y la dirección de producto siguen el documento de contexto `CONNECTA_Instrucciones_para_Laude.pdf` y el PRD del proyecto (`prd-connecta-v1.md`, en el proyecto de Claude asociado).

## Ver el sitio localmente

No requiere instalación. Desde esta carpeta:

```bash
python3 -m http.server 8000
```

Y abrir `http://localhost:8000`.

## Pendiente

- Sección "Resultados" (`#resultados` / prueba y autoridad) tiene tarjetas placeholder — falta contenido real (casos, testimonios, cifras).
- Completar `js/connecta-config.js` (WhatsApp, calendario y video) y `js/supabase-config.js`.
- Foto del fundador y datos de contacto reales en `index.html` (marcadores entre corchetes).
- `hero-fx.css`, `hero-helix.js` y `hero-fx.js` quedaron del landing anterior y la nueva `index.html` ya no los carga.
