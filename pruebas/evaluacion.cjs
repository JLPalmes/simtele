const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');

const html = fs.readFileSync(process.argv[2] ?? 'prototipo/v0.12/index.html', 'utf8');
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

const key = 'simtele-demo-v012-state';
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

click('[data-answer="1"]');
click('#finishCall');
click('[data-close-record="1"]');
enter('#closeMotive','Alarma personal');
enter('#closeOutcome','Comunicación realizada');
click('#confirmIncoming');
click('#assessmentPanel');
click('[data-assess="0"]');
enter('#assessmentFeedback','Revisar la valoración antes del cierre.');
click('#saveAssessmentReview');
assert.match(get('.dialog').textContent,/1 \/ 2 puntos/);
assert.match(get('.dialog').textContent,/Valoración docente pendiente/);
assert.equal(state().reviews[0].rubric.version,1);
click('#dialogCancel');
click('#editRubric');
enter('[data-weight="valuation"]','11');
click('#saveRubric');
assert.match(get('#validation').textContent,/entre 0 y 10/);
enter('[data-weight="valuation"]','0');
enter('[data-weight="contribution"]','3');
click('#saveRubric');
assert.equal(state().rubric.version,2);
click('[data-assess="0"]');
enter('#assessmentManual','yes');
click('#saveAssessmentReview');
assert.match(get('.dialog').textContent,/4 \/ 4 puntos/);
const saved=state();
assert.equal(saved.reviews[0].rubric.weights.valuation,1);
assert.equal(saved.reviews[1].rubric.weights.valuation,0);
window.close();
window=open(key,JSON.stringify(saved));
click('#assessmentPanel');
click('[data-review="1"]');
assert.match(get('.dialog').textContent,/1 \/ 2 puntos/);
assert.match(get('.dialog').textContent,/Revisar la valoración antes del cierre/);
assert.deepEqual(errors,[]);
window.close();
console.log('Evaluación, pesos, evidencias, comentarios y versiones verificadas.');
