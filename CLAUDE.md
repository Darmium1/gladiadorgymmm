# Gladiador Gym — sitio web

## Cliente
- Gimnasio en Posadas, Misiones (Acevedo 5453). +5 años.
- Diferencial: enfoque en powerlifting, profes y dueños con experiencia competitiva, muchos discos, mucho espacio, comunidad.
- Público: 15 a 60 años. Llegan por Instagram (hacen reels de humor).
- Objeciones a responder en la web: "es caro" (mostrar todo lo que incluye la cuota) y "mucha gente en hora pico" (marcar franjas tranquilas).

## Objetivo
Imagen de marca + inscripción. CTA principal: WhatsApp. CTA secundario: formulario de inscripción.

## Datos fijos (usar estos, no inventar otros)
- WhatsApp: +54 9 3764 690178 → `https://wa.me/5493764690178`
- Instagram: https://www.instagram.com/gladiador_gymok_posadas_/
- Google Maps: https://maps.app.goo.gl/hQfHZ5DfTfp79ABz9
- Horarios: lunes a viernes, 5:00–11:00 y 15:00–22:00. Sábado y domingo cerrado.
- Franjas tranquilas: A CONFIRMAR (dejar como dato editable).
- Plan: Pase libre lunes a viernes, $35.000/mes (confirmado). Asesoramientos personalizados: opcionales, precio "consultar".
- Alias Mercado Pago: `mauricio.maidana.mm`.
- Funcional Adultos (Profe Lucero): mar y jue 9–10 h $30.000 · lun, mié y vie 9–10 h $35.000.
- Funcional Kids (Profe Lucero): 4 a 11 años, lun, mié y vie 19–20 h. Juegos, circuitos y movimientos naturales con peso corporal y elementos suaves.
- WhatsApp del Profe Lucero para las clases: https://wa.me/5493764106447 (cada clase con su CTA a ese número; el WhatsApp general no cambia).
- Cardio Jump (Profe Analía Melgarejo): lun, mié y vie 17 h. CTA a https://wa.me/5493764149132.
- Gladiador Fusión (GAP + Funcional): días y precio "consultar", cupos limitados. CTA al WhatsApp general.
- Comunidad (textos, fotos pendientes): Jump Fest (1er encuentro, Posadas 2026), curso de RCP, charlas de nutrición y psicología ("La disciplina también se entrena"), sorteo por cuota al día.
- Reseñas de Google (reales, cargadas en Keystatic): Mille, Ariel Winzeler, Sonia Beatriz Jara, Matías Damián Rasmussen Dure, Raúl Gabriel Villalonga, Brayan Gross, Mariano Mercadal. Se muestran nombre y texto, sin estrellas ni fechas, con link "Ver todas en Google" al Maps.
- Fotos que van a llegar (placeholders): peso muerto, press de banca, sala con paredes naranjas, clase de Jump, clase de Funcional.
- Bio de IG: "Entrená como un gladiador" · Musculación • Fuerza • Resultados · Todos los niveles y edades. 4.200+ seguidores (usar como prueba social).
- Las fotos de los flyers de IG son de stock o IA: no usarlas.

## Secciones
One-page (`/`): Hero · Por qué Gladiador · Plan y asesoramientos · Quiénes somos · Horarios (con franjas tranquilas) · Comunidad (fotos/reels) · Reseñas de Google · FAQ · Contacto + mapa. Botón flotante de WhatsApp.
`/inscripcion`: formulario (nombre, edad, teléfono, objetivo, forma de pago). Sin backend: al enviar arma un mensaje prellenado a WhatsApp. Forma de pago: transferencia (muestra alias con botón "copiar" y pide enviar comprobante por WhatsApp) o pago en el gym.

## Stack
- Astro + Tailwind + GSAP (ScrollTrigger solo donde sume).
- Keystatic para que el cliente edite precios, horarios, franjas, fotos, reseñas y FAQ. Contenido en archivos del repo; el sitio público se pre-renderiza, solo las rutas de Keystatic son server.
- Deploy: Cloudflare (adaptador @astrojs/cloudflare). NO usar Vercel Hobby (prohíbe uso comercial).

## Contenido e imágenes
- Textos: los escribe Claude. Tono cercano, directo, con humor (como sus reels). Nada de "vende humo" ni lenguaje premium. Español rioplatense con voseo.
- Reseñas: solo reales, copiadas de Google con nombre y texto (sin estrellas ni fechas). Nunca inventar testimonios; si faltan, placeholder marcado `[RESEÑA REAL PENDIENTE]`.
- Fotos y logo: van a `/src/assets/`. Hasta tenerlas, usar placeholders neutros con la proporción final marcada `[FOTO PENDIENTE: descripción]`.

## Dirección visual
- Colores de marca: naranja y blanco (+ un oscuro de base). Personalidad: cercano pero moderno, con fuerza.
- Referencias: grottoclimbing.com, remedymovement.com, gonosotros.com (comunidad, tipografía fuerte, fotos reales).
- Evitar clichés de "gladiador" (cascos romanos, columnas, tipografía de película épica, mármol) y la estética genérica de gym (negro + neón, fotos de stock de modelos).
- **Dirección elegida: 1 · "Cartel de barrio"** (ref. `/direcciones/1.html`). Naranja plano, tipografía enorme, dos tintas. Como un cartel pegado en el barrio: directo, con chiste, sin brillo.
- **Paleta** (tokens en `src/styles/global.css`):
  - `naranja` #FF5A1F — fondo de marca (hero, bandas, CTA). Texto sobre naranja: siempre `tinta` (contraste AA); el blanco sobre naranja solo en titulares grandes (≥ 24px bold).
  - `tinta` #17130F — oscuro de base: textos, botones, secciones oscuras.
  - `blanco` #FFFFFF — destacados sobre naranja y texto sobre tinta.
  - `papel` #F4F1EC — fondo de secciones claras (en vez de blanco puro).
  - Nada de degradés, neón, sombras de color ni glow.
- **Tipografías** (self-hosted con Fontsource, sin Google Fonts):
  - Titulares: **Anybody** variable, peso 800–900, ancho condensado (`font-stretch` 70–75%) para titulares grandes; ancho expandido (~130%) solo para la marca "Gladiador". Interlineado .88–.95, tracking apenas negativo.
  - Texto e interfaz: **Instrument Sans** variable, 400–600. Cuerpo ≥ 18px en desktop, 17px en mobile.
  - Sin mayúsculas sostenidas en textos largos, sin itálicas decorativas, sin monoespaciada.
- **Motivo gráfico propio**: la barra cargada de discos vista de costado (SVG plano, dos tintas). Reemplaza cualquier cliché de gladiador.
- **Fotos**: reales del gym y de la gente que entrena (nada de stock ni modelos). Luz natural o la del salón, sin filtros de color; recortes cerrados en manos, tiza, discos y caras de esfuerzo; planos abiertos para mostrar el espacio. Bordes rectos o radio chico (≤ 8px). Proporciones: 4:5 (comunidad/retratos), 3:2 (espacio), 1:1 (equipo).
- **Animación**: corta y seca, como pegar un cartel. Solo `transform`/`opacity`. Entrada del hero en una timeline (titular por líneas que suben, ~0.6s, `power3.out`/`expo.out`); reveals en scroll una sola vez (`y` 24–32px + opacidad, stagger 60–80ms, `once: true`); CTA con hover de -2px y press a `scale(.97)` en 120–160ms. Nada de parallax ni scroll-jacking ni loops infinitos. Todo con `gsap.matchMedia()`: con `prefers-reduced-motion` el contenido aparece directo, sin movimiento.

## Reglas de código
- Mobile first. Componentes Astro chicos y reutilizables; datos en contenido de Keystatic, no hardcodeados.
- Animaciones: con propósito, cortas, transform/opacity, y respetar `prefers-reduced-motion` (gsap.matchMedia).
- Accesibilidad AA, imágenes optimizadas con `astro:assets`, sin dependencias innecesarias.
- Trabajar sobre lo existente, no reescribir lo que funciona.
- Respuestas breves: resumen de cambios y archivos tocados, sin pegar código completo.
