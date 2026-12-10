const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');

const html = fs.readFileSync(process.argv[2] ?? 'prototipo/v0.12.1/index.html', 'utf8');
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

const key = 'simtele-demo-v0121-state';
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
assert.match(get('#assessmentProgress').textContent,/0 de 1.*0 por completar.*1 sin revisar/);
click('#nextAssessment');
enter('#assessmentFeedback','Revisar la valoración.');
click('#saveAssessmentReview');
assert.match(get('#assessmentProgress').textContent,/0 de 1.*1 por completar.*0 sin revisar/);
click('#editRubric');
enter('[data-weight="valuation"]','0');
click('#saveRubric');
assert.equal(state().rubric.version,2);
click('#nextAssessment');
assert.equal(get('#assessmentFeedback').value,'Revisar la valoración.');
assert.match(get('.dialog').textContent,/Rúbrica v1 · Revisión en curso/);
enter('#assessmentManual','yes');
click('#saveAssessmentReview');
assert.match(get('#assessmentProgress').textContent,/1 de 1.*0 por completar.*0 sin revisar/);
assert.equal(window.document.querySelectorAll('[data-review]').length,1);
click('[data-review="2"]');
assert.match(get('.dialog').textContent,/2 \/ 3 puntos/);
click('[data-past-review="1"]');
assert.match(get('.dialog').textContent,/1 \/ 2 puntos/);
const saved=state();
window.close();

const old={...saved,version:'0.12'};
window=open('simtele-demo-v012-state',JSON.stringify(old));
click('#assessmentPanel');
assert.match(get('#assessmentProgress').textContent,/1 de 1.*0 por completar.*0 sin revisar/);
assert.equal(state().reviews.length,2);
assert.deepEqual(errors,[]);
window.close();
console.log('Progreso, reanudación, historial y migración verificados.');
