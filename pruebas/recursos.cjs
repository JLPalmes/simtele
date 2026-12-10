const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');

const html = fs.readFileSync(process.argv[2] ?? 'prototipo/v0.7/index.html', 'utf8');
const errors = [];
function open(storageKey, data) {
  const console = new VirtualConsole();
  console.on('jsdomError', error => errors.push(error));
  return new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    virtualConsole: console,
    beforeParse(window) {
      if (storageKey) window.localStorage.setItem(storageKey, data);
    }
  }).window;
}

const key = 'simtele-demo-v07-state';
let window = open();
const get = selector => {
  const element = window.document.querySelector(selector);
  assert.ok(element, selector);
  return element;
};
const click = selector => {
  const element = get(selector);
  assert.equal(element.disabled, false, selector);
  element.click();
};
const enter = (selector, value) => { get(selector).value = value; };
const state = () => JSON.parse(window.localStorage.getItem(key));

click('#simulate');
assert.equal(get('#alarmPerson').selectedOptions[0].textContent, 'Sin identificar');
enter('#alarmScenario', '5');
click('#confirmAlarm');
assert.equal(get('[data-answer]').dataset.answer, '2');
click('[data-answer="2"]');
assert.equal(get('#fileHeader').textContent, 'Expediente sin identificar');
assert.equal(get('[data-answer="1"]').disabled, true);
assert.equal(get('#followButton').disabled, true);
click('#findFile');
enter('#fileQuery', 'maria laurel');
get('#fileQuery').dispatchEvent(new window.Event('input'));
assert.equal(window.document.querySelectorAll('[data-file]').length, 1);
click('[data-file="SIM-1001"]');
assert.equal(state().active.person, '');
assert.equal(state().person, 'SIM-1001');
assert.equal(get('#followButton').disabled, true);
click('#resourceButton');
enter('#resourceNote', 'Localización simulada disponible');
click('#saveResource');
assert.equal(state().resourceRequests[0].callId, 2);
assert.equal(state().resourceRequests[0].person, '');
click('#finishCall');
assert.equal(state().active, null);
assert.equal(state().calls[1].status, 'Pendiente de registro');
click('[data-answer="1"]');
assert.equal(get('#fileHeader').textContent, 'Residente / Vivienda · SIM-1001');
click('#assessIncoming');
enter('#inNotes', 'Observación ficticia');
click('#saveAssessment');
click('#finishCall');
click('[data-close-record="2"]');
click('#confirmIncoming');
assert.match(get('#validation').textContent, /justifique/);
enter('#closeNote', 'No se pudo identificar al interlocutor.');
click('#confirmIncoming');
click('[data-close-record="1"]');
enter('#closeOutcome', 'Incidencia pendiente');
click('#confirmIncoming');
const snapshot = state();
assert.equal(snapshot.calls[1].closing.incomplete, true);
assert.equal(snapshot.incidents[0].status, 'Abierta');
assert.deepEqual(snapshot.incomingAudit.filter(event => event.callId === 2).map(event => event.event),
  ['Recepción', 'Atención', 'Recurso', 'Fin de comunicación', 'Cierre incompleto justificado']);
assert.equal(snapshot.agendas.length, 10);
window.close();

window = open(key, JSON.stringify(snapshot));
assert.match(get('#saveStatus').textContent, /recuperada/);
click('[data-resource="0"]');
click('#confirmResourceUpdate');
assert.match(get('#validation').textContent, /describa/);
enter('#resourceUpdateNote', 'El recurso ha confirmado el aviso simulado.');
click('#confirmResourceUpdate');
assert.equal(state().resourceRequests[0].result, 'Confirmado');
assert.equal(state().resourceRequests[0].history[0].previous, 'Solicitado · pendiente de respuesta');
assert.equal(state().incidents[0].status, 'Abierta');
click('[data-resource="0"]');
enter('#resourceUpdateNote', 'Movilización registrada.');
click('#confirmResourceUpdate');
click('[data-resource="0"]');
enter('#resourceUpdateNote', 'Actuación ficticia finalizada.');
click('#confirmResourceUpdate');
assert.equal(state().resourceRequests[0].result, 'Finalizado');
assert.equal(window.document.querySelector('[data-resource="0"]'), null);
click('[data-resolve="INC-1"]');
enter('#incidentResolution', 'Seguimiento ficticio completado');
click('#confirmIncident');
assert.equal(state().incidents[0].status, 'Cerrada');
assert.equal(state().calls[0].status, 'Finalizada');
window.close();

const old = { ...snapshot, version: '0.5' };
window = open('simtele-demo-v05-state', JSON.stringify(old));
assert.equal(state().version, '0.7');
assert.equal(window.localStorage.getItem('simtele-demo-v05-state'), JSON.stringify(old));
assert.deepEqual(errors, []);
window.close();
console.log('Alarmas, expediente, recursos, incidencias, persistencia y migración verificados.');
