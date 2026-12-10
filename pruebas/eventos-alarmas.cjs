const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');

const html = fs.readFileSync(process.argv[2] ?? 'prototipo/v0.8/index.html', 'utf8');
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

const key = 'simtele-demo-v08-state';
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

function raiseAlarm() {
  click('#simulate');
  enter('#alarmPerson', 'SIM-1001');
  click('#confirmAlarm');
}

click('[data-answer="1"]');
click('#startHandoff');
enter('#handoffKind', 'Escalado');
enter('#handoffTarget', 'Supervisión simulada');
enter('#handoffContext', 'Supervisión, verificar contacto ficticio.');
click('#confirmHandoff');
assert.equal(state().active.id, 1);
assert.equal(state().active.handoffs[0].status, 'Pendiente');
click('#finishCall');
click('[data-ack="0"]');
enter('#handoffAck', 'Supervisión confirma que hará seguimiento.');
click('#confirmAck');
assert.equal(state().calls[0].handoffs[0].status, 'Confirmada');
assert.equal(state().incidents[0].status, 'Abierta');

raiseAlarm();
click('[data-answer="2"]');
click('#duplicateIncoming');
click('#confirmDuplicate');
assert.match(get('#validation').textContent, /coincidencia/);
enter('#duplicateReason', 'Segundo aviso del mismo terminal por el mismo suceso.');
click('#confirmDuplicate');
assert.equal(state().active.duplicateOf, 1);

click('#startHandoff');
enter('#handoffContext', 'Trasladar valoración inicial al segundo puesto.');
click('#confirmHandoff');
click('#interruptIncoming');
enter('#interruptNote', 'Interrupción antes de recibir el acuse.');
click('#confirmInterrupt');
const interrupted = state();
assert.equal(interrupted.active, null);
assert.equal(interrupted.calls[1].status, 'Pendiente de registro');
assert.equal(interrupted.calls[1].handoffs[0].status, 'Cancelada');
assert.equal(interrupted.incidents.length, 1);
assert.equal(interrupted.incidents[0].status, 'Abierta');
assert.ok(interrupted.incomingAudit.find(e => e.callId === 2 && e.event === 'Corte de comunicación'));

window.close();
window = open(key, JSON.stringify(interrupted));
click('[data-close-record="2"]');
assert.equal(get('#closeOutcome').value, 'Comunicación interrumpida');
enter('#closeMotive', 'Alarma entrante duplicada');
click('#confirmIncoming');
assert.equal(state().calls[1].status, 'Finalizada');
assert.equal(state().calls[1].duplicateOf, 1);
assert.ok(state().calls[1].interruptedAt);

raiseAlarm();
click('[data-answer="3"]');
click('#startHandoff');
enter('#handoffContext', 'Segundo puesto asume la comunicación ficticia.');
click('#confirmHandoff');
assert.equal(state().active.id, 3);
click('[data-ack="2"]');
click('#confirmAck');
assert.match(get('#validation').textContent, /acuse/);
enter('#handoffAck', 'Segundo puesto confirma que continúa la atención.');
click('#confirmAck');
assert.equal(state().active, null);
assert.equal(state().calls[2].status, 'Pendiente de registro');
assert.equal(state().calls[2].handoffs[0].status, 'Confirmada');
assert.equal(state().incidents[1].status, 'Abierta');
assert.deepEqual(errors, []);
window.close();
console.log('Duplicadas, cortes, transferencias, escalados y recuperación verificados.');
