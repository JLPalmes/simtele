'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { _electron } = require('playwright');

test('instalación, alarma en la consola, entrega, revisión y persistencia', { timeout: 120000 }, async () => {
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
    await student.getByRole('heading', { name: 'Entrante · Silencio tras pulsación' }).waitFor();
    assert.equal(await student.locator('#updateResourceButton').count(), 0);
    await student.locator('#resourceButton').click();
    await student.locator('#resourceNote').fill('Consultar el estado del terminal.');
    await student.locator('#saveResource').click();
    assert.equal(await student.locator('#resourceButton + #updateResourceButton').count(), 1);
    await student.locator('#updateResourceButton').click();
    await student.locator('#resourceUpdateNote').fill('Confirmado por la unidad.');
    await student.locator('#confirmResourceUpdate').click();
    await student.locator('#finishCall').click();
    await student.getByRole('button', { name: 'Completar valoración', exact: true }).click();
    assert.equal(await student.getByLabel('Prioridad valorada').inputValue(), '');
    await student.getByRole('button', { name: 'Registrar valoración' }).click();
    await student.getByText('Selecciona una prioridad.', { exact: true }).waitFor();
    await student.getByLabel('Prioridad valorada').selectOption('Alta');
    await student.getByLabel('Clasificación').selectOption('Sin respuesta');
    await student.getByLabel('Observaciones de valoración').fill('No se oye respuesta por el terminal.');
    await student.getByRole('button', { name: 'Registrar valoración' }).click();
    await student.getByRole('heading', { name: 'Cierre de la intervención' }).waitFor();
    await student.locator('#closeOutcome').selectOption('Sin respuesta');
    await student.getByLabel('Actuaciones y seguimiento').fill('Consulté a la unidad y dejé seguimiento.');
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
    await teacher.getByLabel('Caso').selectOption('ESC-8-03');
    await teacher.getByRole('button', { name: 'Preparar alarma' }).click();
    await alarmLink.click({ noWaitAfter: true });
    await student.getByRole('button', { name: 'Atender alarma', exact: true }).click();
    await student.locator('#finishCall').click();
    // Load the state of a draft closed without valuation by the previous version.
    await student.evaluate(() => {
      const exercise = JSON.parse(document.querySelector('#aulaExercise').textContent);
      const key = Object.keys(localStorage).find(name => name.endsWith('-aula-' + exercise.id));
      const draft = JSON.parse(localStorage.getItem(key));
      const call = draft.calls.find(item => item.id === 1);
      call.status = 'Finalizada';
      call.closedAt = '2026-12-11T12:00:00.000Z';
      call.closing = { motive: 'Sin respuesta', result: 'Sin respuesta', note: 'Seguimiento anterior conservado.', incomplete: false };
      draft.incomingAudit.push({ callId: 1, event: 'Cierre documental', details: call.closing.note });
      // Navigate only after pagehide has saved the original state.
      window.addEventListener('pagehide', () => localStorage.setItem(key, JSON.stringify(draft)), { once: true });
    });
    await student.reload();
    await student.getByRole('button', { name: 'Completar valoración pendiente', exact: true }).click();
    await student.getByLabel('Prioridad valorada').selectOption('Alta');
    await student.getByLabel('Clasificación').selectOption('Sin respuesta');
    await student.getByLabel('Observaciones de valoración').fill('Se recuperó la valoración pendiente.');
    await student.getByRole('button', { name: 'Registrar valoración' }).click();
    await student.getByRole('button', { name: 'Entregar ejercicio', exact: true }).click();
    await student.getByText('Entregado', { exact: true }).first().waitFor();
    await teacher.getByRole('link', { name: 'Por revisar (1)', exact: true }).click();
    await teacher.locator('summary').click();
    await teacher.getByRole('heading', { name: 'Actuaciones y seguimiento', exact: true }).waitFor();
    await teacher.locator('pre').filter({ hasText: 'Seguimiento anterior conservado.' }).waitFor();
    assert.deepEqual(errors, []);
    await app.close();
    app = await launch();
    const reopened = await app.firstWindow();
    await reopened.getByRole('link', { name: 'Revisadas (1)', exact: true }).click();
    await reopened.locator('summary').click();
    await reopened.getByText('Revisión de práctica guardada.', { exact: true }).waitFor();
    for (const [scenario, titles, priorities, categories] of [
      ['ESC-SIM-01', ['Silencio tras pulsación', 'Soledad al anochecer'], ['Alta', 'Media'], ['Sin respuesta', 'Social/emocional']],
      ['ESC-SIM-02', ['Humo en el rellano', 'Pulsación accidental durante el aseo'], ['Crítica', 'Baja'], ['Seguridad', 'Accidental']]
    ]) {
      await reopened.getByLabel('Caso').selectOption(scenario);
      await reopened.getByRole('button', { name: 'Preparar alarma' }).click();
      const link = reopened.getByRole('link', { name: 'Abrir consola del alumno' });
      const [pair] = await Promise.all([
        app.waitForEvent('window', { timeout: 15000 }),
        link.click({ noWaitAfter: true })
      ]);
      await pair.getByText('Pulsador de colgante o muñeca', { exact: false }).first().waitFor();
      await pair.getByText('Comunicador de sobremesa', { exact: false }).first().waitFor();
      const queue = pair.locator('#callQueue .callcard').filter({ has: pair.locator('[data-answer]') });
      assert.deepEqual(await queue.locator('strong').allTextContents(), titles);
      if (scenario === 'ESC-SIM-02') await queue.first().getByText('Urgencia comunicada: Crítica').waitFor();
      for (let index = 0; index < titles.length; index++) {
        await queue.first().getByRole('button', { name: 'Atender alarma', exact: true }).click();
        await pair.getByRole('heading', { name: 'Entrante · '+titles[index], exact: true }).waitFor();
        await pair.getByRole('button', { name: 'Valorar y clasificar alarma' }).click();
        assert.equal(await pair.getByLabel('Prioridad valorada').inputValue(), '');
        await pair.getByLabel('Prioridad valorada').selectOption(priorities[index]);
        await pair.getByLabel('Clasificación').selectOption(categories[index]);
        await pair.getByLabel('Observaciones de valoración').fill('Valoración del caso simultáneo.');
        await pair.getByRole('button', { name: 'Registrar valoración' }).click();
        await pair.locator('#finishCall').click();
        await pair.getByRole('button', { name: 'Cerrar registro', exact: true }).click();
        await pair.locator('#closeOutcome').selectOption('Comunicación realizada');
        await pair.getByLabel('Actuaciones y seguimiento').fill('Actuación documentada.');
        await pair.locator('#confirmIncoming').click();
        if (index===0) {
          await pair.getByRole('button', { name: 'Entregar ejercicio', exact: true }).click();
          await pair.getByText('Atiende, valora y completa el cierre de cada alarma antes de entregar.', { exact: true }).waitFor();
        }
      }
      await pair.getByRole('button', { name: 'Entregar ejercicio', exact: true }).click();
      await pair.getByText('Entregado', { exact: true }).first().waitFor();
      await reopened.getByRole('link', { name: 'Por revisar ('+(scenario==='ESC-SIM-01'?2:3)+')', exact: true }).click();
      const delivery = reopened.locator('details').filter({ hasText: scenario==='ESC-SIM-01'?'Simultáneas · silencio y soledad':'Simultáneas · humo confirmado y pulsación' });
      await delivery.locator('summary').click();
      await delivery.getByText('Orden de atención: '+titles.join(' → '), { exact: true }).waitFor();
      await delivery.getByText('Orden del ejercicio: '+titles.join(' → '), { exact: true }).waitFor();
      assert.equal(await delivery.getByText('Origen de activación:', { exact: false }).count(), 2);
      await pair.close();
    }

  } finally {
    await app?.close();
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
});
