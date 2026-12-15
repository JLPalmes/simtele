'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

test('la valoración guía la llamada sin bloquear la gestión de recursos', () => {
  const console = new VirtualConsole();
  const errors = [];
  console.on('jsdomError', error => errors.push(error));
  const html = readFileSync(process.env.SIMTELE_TEST_HTML || join(__dirname, '../prototipo/v0.14.5/index.html'), 'utf8');
  const exercise = { id: 'prueba-orden', title: 'Alarma de prueba', origin: 'sobremesa', message: 'Necesito ayuda.' };
  const markup = html.replace('<script>', '<script type="application/json" id="aulaExercise">'+JSON.stringify(exercise)+'</script><script>');
  const { window } = new JSDOM(markup, { url: 'http://localhost', runScripts: 'dangerously', virtualConsole: console });
  const doc = window.document;
  try {
    doc.querySelector('[data-answer="1"]').click();
    assert.equal(doc.querySelectorAll('#resourceButton').length, 1);
    assert.equal(doc.querySelector('#recordContact'), null);
    const actions = doc.querySelector('#incomingActions');
    assert.equal(actions.firstElementChild.id, 'assessIncoming');
    assert.equal(actions.children[1].id, 'resourceButton');
    assert.equal(actions.children[2].id, 'followButton');
    assert.equal(doc.querySelectorAll('#followButton').length, 1);
    doc.querySelector('#followButton').click();
    assert.match(doc.querySelector('.dialog h2').textContent, /Crear seguimiento/);
    doc.querySelector('#dialogCancel').click();
    assert.equal(actions.lastElementChild.id, 'recordFinish');
    doc.querySelector('#resourceButton').click();
    assert.match(doc.querySelector('.dialog h2').textContent, /recursos/i);
    doc.querySelector('#dialogCancel').click();
    doc.querySelector('#assessIncoming').click();
    const fields = { inPriority: 'Alta', inCategory: 'Sanitaria', inNotes: 'Observación ficticia para la prueba.' };
    assert.equal(doc.querySelector('#inPriority').value, '');
    for (const [id, value] of Object.entries(fields)) doc.querySelector('#'+id).value = value;
    doc.querySelector('#saveAssessment').click();
    assert.equal(doc.querySelector('.dialog'), null);
    doc.querySelector('#assessIncoming').click();
    for (const [id, value] of Object.entries(fields)) assert.equal(doc.querySelector('#'+id).value, value);
    doc.querySelector('#inNotes').value = 'Cambio sin guardar';
    doc.querySelector('#dialogCancel').click();
    doc.querySelector('#assessIncoming').click();
    assert.equal(doc.querySelector('#inNotes').value, fields.inNotes);
    doc.querySelector('#dialogCancel').click();
    doc.querySelector('#recordFinish').click();
    assert.ok(doc.querySelector('[data-close-record="1"]'));
    assert.deepEqual(errors, []);
  } finally {
    window.close();
  }
});
