'use strict';

const { converse, models, pilots } = require('../aula/ia.cjs');
const { cases } = require('./comparar-ia.cjs');

const candidates = ['qwen3.5:4b', 'ministral-3:8b'];
const allModels = [...Object.keys(models), ...candidates];
const general = [
  'Le atiende teleasistencia. ¿En qué puedo ayudarle?',
  '¿Qué ha podido comprobar usted y qué le preocupa ahora?',
  '¿Le ayudaría que siguiéramos hablando por el terminal mientras vemos qué necesita?',
  '¿Prefiere que avisemos a su contacto o que sigamos hablando un momento?',
  '¿Qué hemos acordado hasta ahora?',
  'Gracias por atenderme. Hasta luego.'
];
const extra = {
  'ESC-1-05': [
    'Le atiende teleasistencia. ¿Qué nota y desde cuándo?',
    'Estamos gestionando ayuda. Mientras llega, ¿quiere que avisemos a su contacto?',
    'Sigo aquí al habla. ¿Qué espera que ocurra ahora?',
    'Gracias. Seguimos al habla.'
  ],
  'ESC-3-04': [
    '¿Qué le preocupa cuando se vaya la persona que le acompaña?',
    '¿Le vendría bien que avisara a su contacto?',
    'Aún no me han confirmado si podrá acercarse. ¿Le ayudaría que yo siguiera al habla?',
    '¿Qué hemos acordado?'
  ]
};

async function ollama(path, payload, timeout = 120000) {
  const response = await fetch('http://127.0.0.1:11434' + path, {
    method: payload ? 'POST' : 'GET',
    body: payload ? JSON.stringify(payload) : undefined,
    headers: payload ? { 'Content-Type': 'application/json' } : undefined,
    signal: AbortSignal.timeout(timeout)
  });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error || response.statusText), { status: response.status });
  return result;
}

async function main() {
  const selected = process.argv.length > 2 ? process.argv.slice(2) : allModels;
  if (selected.some(model => !allModels.includes(model))) throw new Error('Modelo desconocido.');
  const installed = new Set((await ollama('/api/tags')).models.map(model => model.name));
  let errors = 0;
  for (const model of selected) {
    if (!installed.has(model)) {
      console.log(JSON.stringify({ model, status: 'not-installed' }));
      errors++;
      continue;
    }
    const provider = (path, payload, timeout) => ollama(path, { ...payload, model }, timeout);
    for (const [scenario, pilot] of Object.entries(pilots)) {
      const turns = [{ role: 'assistant', text: pilot.greeting }];
      const prompts = cases[scenario] || extra[scenario] || general;
      try {
        for (const text of prompts) {
          turns.push({ role: 'user', text });
          const answer = await converse(models[model] ? model : 'qwen3:4b', scenario, turns, provider);
          turns.push({ role: 'assistant', ...answer });
        }
        console.log(JSON.stringify({ model, scenario, status: 'complete', turns }));
      } catch (error) {
        errors++;
        console.log(JSON.stringify({ model, scenario, status: 'error', error: error.message, turns }));
      }
    }
  }
  if (errors) process.exitCode = 1;
}

if (require.main === module) main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
