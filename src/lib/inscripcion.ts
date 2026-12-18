export interface Inscripcion {
  nombre: string;
  edad: string;
  telefono: string;
  objetivo: string;
  pago: 'transferencia' | 'gym';
}

// Builds the prefilled WhatsApp message sent from /inscripcion (no backend).
export function mensajeInscripcion(d: Inscripcion, alias: string): string {
  const pago =
    d.pago === 'transferencia'
      ? `Transferencia al alias ${alias}. Te mando el comprobante por acá.`
      : 'Pago en el gym.';
  return [
    '¡Hola! Quiero inscribirme en Gladiador.',
    `Nombre: ${d.nombre.trim()}`,
    `Edad: ${d.edad.trim()}`,
    `Teléfono: ${d.telefono.trim()}`,
    `Objetivo: ${d.objetivo}`,
    `Forma de pago: ${pago}`,
  ].join('\n');
}
