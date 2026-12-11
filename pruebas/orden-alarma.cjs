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
  const { window } = new JSDOM(html, { url: 'http://localhost', runScripts: 'dangerously', virtualConsole: console });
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
    const label = doc.querySelector('#protocolSteps label');
    const checkbox = label.querySelector('input');
    assert.equal(checkbox.type, 'checkbox');
    assert.ok(label.querySelector('span').textContent.trim());
    assert.equal(window.getComputedStyle(label).display, 'flex');
    assert.equal(window.getComputedStyle(label).flexDirection, 'row');
    label.click();
    assert.equal(checkbox.checked, true);
    doc.querySelector('#inNotes').value = 'Observación ficticia para la prueba.';
    doc.querySelector('#saveAssessment').click();
    assert.equal(doc.querySelector('#assessIncoming').textContent, 'Revisar valoración');
    doc.querySelector('#assessIncoming').click();
    const [checked, untouched] = doc.querySelectorAll('#protocolSteps input');
    assert.equal(checked.checked, true);
    assert.equal(untouched.checked, false);
    checked.click();
    untouched.click();
    doc.querySelector('#dialogCancel').click();
    assert.equal(doc.querySelector('.dialog'), null);
    assert.ok(doc.querySelector('#recordFinish'));
    doc.querySelector('#assessIncoming').click();
    assert.deepEqual([...doc.querySelectorAll('#protocolSteps input')].map(input => input.checked), [true, false, false, false]);
    doc.querySelector('#dialogCancel').click();
    doc.querySelector('#recordFinish').click();
    assert.ok(doc.querySelector('[data-close-record="1"]'));
    assert.deepEqual(errors, []);
  } finally {
    window.close();
  }
});
