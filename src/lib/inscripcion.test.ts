import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mensajeInscripcion } from './inscripcion.ts';

const base = { nombre: '  Ana  ', edad: '23', telefono: '3764 000000', objetivo: 'Ganar fuerza' };

test('transferencia incluye alias y pide comprobante', () => {
  const m = mensajeInscripcion({ ...base, pago: 'transferencia' }, 'alias.prueba');
  assert.match(m, /Nombre: Ana\n/);
  assert.match(m, /alias alias\.prueba\. Te mando el comprobante/);
});

test('pago en el gym no menciona alias', () => {
  const m = mensajeInscripcion({ ...base, pago: 'gym' }, 'alias.prueba');
  assert.match(m, /Forma de pago: Pago en el gym\.$/);
  assert.doesNotMatch(m, /alias/);
});
