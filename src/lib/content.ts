import { createReader } from '@keystatic/core/reader';
import type { ImageMetadata } from 'astro';
import keystaticConfig from '../../keystatic.config';

// Runs at build time only (prerenderEnvironment: 'node' in astro.config).
export const reader = createReader(process.cwd(), keystaticConfig);

const byOrden = <T extends { entry: { orden: number | null } }>(a: T, b: T) =>
  (a.entry.orden ?? 99) - (b.entry.orden ?? 99);

export async function getSite() {
  const [plan, horarios, aviso, contacto, clases, equipo, resenas, faq, fotos, comunidad] = await Promise.all([
    reader.singletons.plan.readOrThrow(),
    reader.singletons.horarios.readOrThrow(),
    reader.singletons.aviso.read(),
    reader.singletons.contacto.readOrThrow(),
    reader.collections.clases.all(),
    reader.collections.equipo.all(),
    reader.collections.resenas.all(),
    reader.collections.faq.all(),
    reader.collections.fotos.all(),
    reader.collections.comunidad.all(),
  ]);
  return {
    plan,
    horarios,
    aviso,
    contacto,
    clases: clases.sort(byOrden).map((e) => e.entry),
    equipo: equipo.sort(byOrden).map((e) => e.entry),
    resenas: resenas.sort(byOrden).map((e) => e.entry),
    faq: faq.sort(byOrden).map((e) => e.entry),
    fotos: fotos.sort(byOrden).map((e) => e.entry),
    comunidad: comunidad.sort(byOrden).map((e) => e.entry),
  };
}

// Keystatic stores images as "/src/assets/<folder>/<file>"; map that to the imported asset so astro:assets can optimize it.
const assets = import.meta.glob<{ default: ImageMetadata }>('/src/assets/**/*.{jpg,jpeg,png,webp,avif}', { eager: true });
export const asset = (path: string | null | undefined) => (path ? assets[path]?.default : undefined);

export const pesos = (n: number) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n);

export const waLink = (numero: string, texto: string) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;

export const WA_TEXTO = '¡Hola! Quiero info para entrenar en Gladiador.';
