# CONNECTA — Web

Landing page de CONNECTA: sistema de claridad y dirección para convertir conocimiento, ideas y oportunidades en un negocio, marca o sistema ejecutable.

Sitio estático (HTML + CSS + JS, sin dependencias ni paso de build) — se puede abrir directamente o servir con cualquier hosting estático (GitHub Pages, Netlify, Vercel, etc.).

## Estructura

```
index.html        # toda la página (una sola landing)
css/styles.css     # estilos y sistema de diseño
js/main.js         # menú móvil, selector de perfil/diagnóstico, acordeón de FAQ
assets/            # logotipo (versión blanca, negra e ícono) extraído del branding oficial
```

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
