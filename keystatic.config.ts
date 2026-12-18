import { config, fields, collection, singleton } from '@keystatic/core';

// Images live in src/assets so astro:assets can optimize them (see src/lib/content.ts).
const foto = (label: string, carpeta: string) =>
  fields.image({
    label,
    description: 'Opcional. Si está vacía, se muestra un recuadro "[FOTO PENDIENTE]".',
    directory: `src/assets/${carpeta}`,
    publicPath: `/src/assets/${carpeta}/`,
  });

const hora = (label: string) =>
  fields.text({
    label,
    description: 'Formato 24 h, por ejemplo 05:00 o 15:30.',
    validation: { pattern: { regex: /^([01]\d|2[0-3]):[0-5]\d$/, message: 'Usá el formato HH:MM, por ejemplo 07:30.' } },
  });

const orden = fields.integer({ label: 'Orden', description: 'Los números más chicos van primero.', defaultValue: 1 });

// Dev edits files on disk; production commits to GitHub. PUBLIC_KEYSTATIC_REPO (owner/name) is a Cloudflare build variable.
const repo = import.meta.env.PUBLIC_KEYSTATIC_REPO as `${string}/${string}` | undefined;

export default config({
  storage: import.meta.env.DEV || !repo ? { kind: 'local' } : { kind: 'github', repo },
  ui: {
    brand: { name: 'Gladiador Gym' },
    navigation: {
      'Precios y horarios': ['plan', 'horarios', 'aviso', 'clases'],
      Gente: ['equipo', 'resenas', 'comunidad', 'fotos'],
      Info: ['faq', 'contacto'],
    },
  },
  singletons: {
    plan: singleton({
      label: 'Plan y precios',
      path: 'src/content/plan',
      schema: {
        nombre: fields.text({ label: 'Nombre del plan', defaultValue: 'Pase libre' }),
        dias: fields.text({ label: 'Días que incluye', defaultValue: 'Lunes a viernes' }),
        precio: fields.integer({ label: 'Precio por mes (en pesos, sin puntos)', validation: { isRequired: true, min: 0 } }),
        precioAConfirmar: fields.checkbox({ label: 'Precio a confirmar', description: 'Muestra el precio marcado como "a confirmar".', defaultValue: false }),
        incluye: fields.array(fields.text({ label: 'Ítem' }), {
          label: 'Qué incluye la cuota',
          itemLabel: (p) => p.value,
        }),
        asesoramientoTitulo: fields.text({ label: 'Asesoramientos: título', defaultValue: 'Asesoramiento personalizado' }),
        asesoramientoTexto: fields.text({ label: 'Asesoramientos: descripción', multiline: true }),
        asesoramientoPrecio: fields.text({ label: 'Asesoramientos: precio', defaultValue: 'Consultar' }),
      },
    }),
    horarios: singleton({
      label: 'Horarios y franjas tranquilas',
      path: 'src/content/horarios',
      schema: {
        dias: fields.text({ label: 'Días que abre', defaultValue: 'Lunes a viernes' }),
        turnos: fields.array(fields.object({ desde: hora('Desde'), hasta: hora('Hasta') }), {
          label: 'Turnos',
          itemLabel: (p) => `${p.fields.desde.value} a ${p.fields.hasta.value}`,
        }),
        cerrado: fields.text({ label: 'Días cerrado', defaultValue: 'Sábado y domingo' }),
        tranquilas: fields.array(
          fields.object({ desde: hora('Desde'), hasta: hora('Hasta'), nota: fields.text({ label: 'Nota (opcional)' }) }),
          {
            label: 'Franjas tranquilas',
            description: 'Horarios con poca gente. Si la lista queda vacía, la web dice que están por confirmarse.',
            itemLabel: (p) => `${p.fields.desde.value} a ${p.fields.hasta.value}`,
          },
        ),
      },
    }),
    aviso: singleton({
      label: 'Aviso de feriado',
      path: 'src/content/aviso',
      schema: {
        activo: fields.checkbox({ label: 'Mostrar el aviso arriba de todo', defaultValue: false }),
        texto: fields.text({ label: 'Texto del aviso', description: 'Ej.: "Lunes 8 de diciembre cerramos por feriado. El martes volvemos con todo."' }),
      },
    }),
    contacto: singleton({
      label: 'Contacto y pagos',
      path: 'src/content/contacto',
      schema: {
        whatsapp: fields.text({ label: 'WhatsApp (solo números, con 549)', validation: { pattern: { regex: /^\d{10,15}$/, message: 'Solo números, ej.: 5493764690178' } } }),
        whatsappVisible: fields.text({ label: 'WhatsApp como se lee', defaultValue: '+54 9 3764 69-0178' }),
        instagram: fields.url({ label: 'Instagram' }),
        instagramUsuario: fields.text({ label: 'Usuario de Instagram' }),
        seguidores: fields.text({ label: 'Seguidores en Instagram (opcional)', description: 'Ej.: 4.200+. Se muestra como prueba social.' }),
        direccion: fields.text({ label: 'Dirección' }),
        mapa: fields.url({ label: 'Link de Google Maps' }),
        alias: fields.text({ label: 'Alias de Mercado Pago', description: 'Se muestra en /inscripcion con el botón para copiarlo.' }),
      },
    }),
  },
  collections: {
    clases: collection({
      label: 'Clases',
      path: 'src/content/clases/*',
      slugField: 'nombre',
      format: 'yaml',
      columns: ['nombre', 'profe'],
      schema: {
        nombre: fields.slug({ name: { label: 'Nombre de la clase' } }),
        profe: fields.text({ label: 'Profe (opcional)', description: 'Ej.: Profe Lucero. Si queda vacío, el botón dice "Consultar por WhatsApp".' }),
        edades: fields.text({ label: 'Edades (opcional)', description: 'Ej.: 4 a 11 años' }),
        horarios: fields.array(
          fields.object({
            dias: fields.text({ label: 'Días', description: 'Ej.: Lunes, miércoles y viernes' }),
            hora: fields.text({ label: 'Horario', description: 'Ej.: 9 a 10 h' }),
            precio: fields.integer({ label: 'Precio por mes (opcional, en pesos)', validation: { min: 0 } }),
          }),
          { label: 'Días, horarios y precios', itemLabel: (p) => `${p.fields.dias.value} ${p.fields.hora.value}` },
        ),
        descripcion: fields.text({ label: 'Descripción corta', multiline: true }),
        whatsapp: fields.text({
          label: 'WhatsApp para esta clase (solo números, con 549)',
          description: 'El botón de la clase escribe a este número.',
          validation: { pattern: { regex: /^\d{10,15}$/, message: 'Solo números, ej.: 5493764106447' } },
        }),
        orden,
      },
    }),
    equipo: collection({
      label: 'Equipo',
      path: 'src/content/equipo/*',
      slugField: 'nombre',
      format: 'yaml',
      schema: {
        nombre: fields.slug({ name: { label: 'Nombre' } }),
        rol: fields.text({ label: 'Rol', description: 'Ej.: Dueño y profe' }),
        bio: fields.text({ label: 'Bio corta', multiline: true }),
        foto: foto('Foto (cuadrada)', 'equipo'),
        orden,
      },
    }),
    resenas: collection({
      label: 'Reseñas de Google',
      path: 'src/content/resenas/*',
      slugField: 'autor',
      format: 'yaml',
      columns: ['autor'],
      schema: {
        autor: fields.slug({
          name: { label: 'Nombre (como figura en Google)', description: 'Solo reseñas reales copiadas de Google.' },
        }),
        texto: fields.text({ label: 'Reseña (copiada tal cual)', multiline: true }),
        pendiente: fields.checkbox({ label: 'Es un lugar reservado (no es una reseña real todavía)', defaultValue: false }),
        orden,
      },
    }),
    faq: collection({
      label: 'Preguntas frecuentes',
      path: 'src/content/faq/*',
      slugField: 'pregunta',
      format: 'yaml',
      schema: {
        pregunta: fields.slug({ name: { label: 'Pregunta' } }),
        respuesta: fields.text({ label: 'Respuesta', multiline: true }),
        orden,
      },
    }),
    comunidad: collection({
      label: 'Comunidad: eventos y actividades',
      path: 'src/content/comunidad/*',
      slugField: 'titulo',
      format: 'yaml',
      schema: {
        titulo: fields.slug({ name: { label: 'Título', description: 'Ej.: Jump Fest' } }),
        texto: fields.text({ label: 'Texto corto', multiline: true }),
        orden,
      },
    }),
    fotos: collection({
      label: 'Fotos de la comunidad',
      path: 'src/content/fotos/*',
      slugField: 'titulo',
      format: 'yaml',
      schema: {
        titulo: fields.slug({ name: { label: 'Título interno' } }),
        imagen: foto('Foto (vertical 4:5)', 'fotos'),
        alt: fields.text({ label: 'Descripción para lectores de pantalla', description: 'Qué se ve en la foto, en una frase.' }),
        orden,
      },
    }),
  },
});
