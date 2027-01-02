# CONNECTA — Web

Landing page de CONNECTA: sistema de claridad y dirección para convertir conocimiento, ideas y oportunidades en un negocio, marca o sistema ejecutable.

Sitio estático (HTML + CSS + JS, sin dependencias ni paso de build) — se puede abrir directamente o servir con cualquier hosting estático (GitHub Pages, Netlify, Vercel, etc.).

## Sitio nuevo (dic 2026)

Páginas públicas: `index.html` (portada), `diagnostico.html` (diagnóstico interactivo), `divisiones.html` y `antonio.html`.
Estilos en `css/site.css`; escenas 3D en `js/scenes.js` (Three.js r128 desde cdnjs), animaciones en `js/site.js` (GSAP 3.12.5) y el diagnóstico en `js/diagnostico.js`.
En `js/diagnostico.js`: `LINK_LLAMADA` (Calendly) ya está conectado; falta `ENDPOINT` (a dónde llegan las respuestas). Mientras esté vacío no se piden datos de contacto.
`login.html`, `signup.html` y `dashboard.html` siguen igual.

El logo del menú (portada, divisiones y Antonio) deja "connecta." fijo y cambia el nombre de la división cada 2.8 s (creadores, comunicación, agentes, arquitectos), en Instrument Serif itálica; las palabras están en el HTML (`.nav__div`) y el cambio en `js/site.js`.

`divisiones.html` abre con la ruta en cinco pasos (Diagnóstico, Creadores, Comunicación, Agentes, Arquitectos): una barra que avanza con el scroll y un dibujo de línea por paso. Los textos y los rótulos de cada dibujo se editan en la lista `ps-static` de esa página (sin JavaScript se ve esa lista tal cual). Código en `css/process-stepper.css` y `js/process-stepper.js`, adaptado del componente "Process Stepper" de floo.design (licencia MIT, el aviso de autor va en ambos archivos).

`pitlane/` es el diagnóstico inmersivo (connectacreadores.com/pitlane), independiente del resto del sitio. Se configura al inicio de `pitlane/js/diagnostico.js`: `ENDPOINT` (a dónde llegan los registros; mientras esté vacío no se piden datos de contacto) y `LINK_LLAMADA` (Calendly).

`aterriza/` son los formularios "Aterriza tu idea" de CONNECTA Comunicación, uno por cliente (connectacreadores.com/aterriza/manuel/), aparte del sitio y sin enlaces desde él (`noindex`). Se generan con `build.py` en la carpeta del proyecto en Claude; las respuestas van a la hoja "Banco de respuestas · CONNECTA Comunicación" por una app web de Apps Script (`ENDPOINT`).

`brief/` son las encuestas de los briefs de CONNECTA (connectacreadores.com/brief/): una página de inicio y cuatro encuestas en orden (`marca-personal/`, `ikigai/`, `nicho/`, `negocio-digital/`), aparte del sitio y sin enlaces desde él (`noindex`). Llevan las preguntas originales de los briefs; `?n=Nombre` saluda al cliente por su nombre. Al terminar, las respuestas se mandan por WhatsApp, en varios mensajes si son largas. Se generan con `build.py` en la carpeta del proyecto en Claude (`WA` y `ENDPOINT` al inicio).

## Estructura

```
index.html          # landing pública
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
- El botón "Quiero definir mi ruta" del CTA final y el del diagnóstico aún no apuntan a un formulario/CRM real.
- Falta decidir si el diagnóstico se queda como interacción en la misma landing (estado actual) o se convierte en un flujo de página completa (`/diagnostico`).
