'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { _electron } = require('playwright');

test('instalación, alarma en la consola, entrega, revisión y persistencia', { timeout: 90000 }, async () => {
  const executablePath = process.env.SIMTELE_TEST_EXE;
  assert.ok(executablePath);
  const profile = mkdtempSync(join(tmpdir(), 'simtele-docente-'));
  let app;
  const launch = () => _electron.launch({ executablePath, args: ['--user-data-dir=' + profile] });
  try {
    app = await launch();
    const teacher = await app.firstWindow();
    await teacher.getByRole('heading', { name: 'SIMTELE Docente', exact: true }).waitFor();
    await teacher.getByLabel('Caso').selectOption('ESC-8-03');
    await teacher.getByRole('button', { name: 'Preparar alarma' }).click();
    const alarmLink = teacher.getByRole('link', { name: 'Abrir consola del alumno' });
    await alarmLink.waitFor();
    const [student] = await Promise.all([app.waitForEvent('window', { timeout: 15000 }), alarmLink.click({ noWaitAfter: true })]);
    const errors = [];
    student.on('pageerror', error => errors.push(error.message));
    await student.getByRole('button', { name: 'Atender alarma', exact: true }).click();
    await student.getByText('El terminal transmite la alarma', { exact: false }).waitFor();
    await student.getByRole('button', { name: 'Valorar y clasificar alarma' }).click();
    await student.getByLabel('Prioridad valorada').selectOption('Alta');
    await student.getByLabel('Clasificación').selectOption('Sin respuesta');
    await student.getByLabel('Observaciones de valoración').fill('No se oye respuesta por el terminal.');
    await student.getByRole('button', { name: 'Registrar valoración' }).click();
    await student.locator('#finishCall').click();
    await student.getByRole('button', { name: 'Cerrar registro', exact: true }).click();
    await student.locator('#closeOutcome').selectOption('Sin respuesta');
    await student.locator('#confirmIncoming').click();
    await student.getByRole('button', { name: 'Entregar ejercicio', exact: true }).click();
    await student.getByText('Entregado', { exact: true }).waitFor();
    await teacher.getByRole('link', { name: 'Por revisar (1)', exact: true }).click();
    await teacher.locator('summary').click();
    await teacher.getByRole('heading', { name: 'Acciones registradas en la consola' }).waitFor();
    await teacher.getByLabel('Comentario docente').fill('Revisión de práctica guardada.');
    await teacher.getByRole('button', { name: 'Guardar revisión' }).click();
    await teacher.getByRole('link', { name: 'Revisadas (1)', exact: true }).click();
    await teacher.locator('summary').click();
    await teacher.getByText('Revisión de práctica guardada.', { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    await app.close();
    app = await launch();
    const reopened = await app.firstWindow();
    await reopened.locator('summary').click();
    await reopened.getByText('Revisión de práctica guardada.', { exact: true }).waitFor();
  } finally {
    await app?.close();
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
});
