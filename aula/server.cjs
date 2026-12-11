'use strict';

const http = require('node:http');
const { randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');
const { join } = require('node:path');
const { readFileSync, writeFileSync, renameSync } = require('node:fs');
const { loginPage, teacherPage, studentPage } = require('./views.cjs');

const cases = require('./cases.json');
const callResults = ['Comunicación realizada', 'Sin respuesta', 'Atiende un tercero', 'Comunica', 'Rechazo de comunicación', 'Fallo técnico'];
const incomingCategories = ['Sanitaria', 'Social/emocional', 'Seguridad', 'Técnica', 'Accidental', 'Sin respuesta', 'Otra'];
const priorities = ['Crítica', 'Alta', 'Media', 'Baja'];
function choicesFor(scenario) {
  if (scenario.route === 'Entrante') return incomingCategories;
  if (scenario.route === 'Expediente') return [
    ...(!scenario.restricted ? ['Aplicar cambio'] : []), 'Rechazar solicitud', 'Elevar a supervisión'
  ];
  return callResults;
}
function exerciseAlarms(scenario) {
  return (scenario.alarms || []).map(key => ({
    ...cases[key], reportedPriority: scenario.reportedUrgencies?.[key]
  }));
}

function consoleResult(data, scenario) {
  const { result, priority, trace } = data;
  const note = typeof data.note === 'string' ? data.note.trim() : '';
  const closingNote = typeof data.closingNote === 'string' ? data.closingNote.trim() : '';
  if (!incomingCategories.includes(result) || !priorities.includes(priority) || !note || note.length > 2000 ||
      closingNote.length > 4000 || !Array.isArray(trace) || trace.length > 100 ||
      !trace.every(item => item && typeof item.event === 'string' && item.event.trim() && item.event.length <= 100 &&
        typeof item.details === 'string' && item.details.length <= 4000) ||
      !['Atención', 'Valoración', 'Cierre documental'].every(event => trace.some(item => item.event === event))) return null;
  return { title: scenario.title, origin: scenario.origin, result, priority, note, closingNote,
    expected: scenario.responses[0][0], expectedPriority: scenario.priority,
    trace: trace.map(({event, details}) => ({event, details})) };
}

const sessionLifetime = 8 * 60 * 60 * 1000;

function start({ config, statePath, secureCookie = false, desktop = false }) {
  const accounts = new Map(Object.entries(config));
  if (![...accounts.values()].some(account => account.role === 'docente') ||
      ![...accounts.values()].some(account => account.role === 'alumno')) {
    throw new Error('Configura al menos un docente y un alumno.');
  }
  for (const [alias, account] of accounts) {
    if (!/^[a-zA-Z0-9_-]{1,32}$/.test(alias) || !['docente', 'alumno'].includes(account.role) ||
        !/^[0-9a-f]{32}$/.test(account.salt) || !/^[0-9a-f]{128}$/.test(account.hash)) {
      throw new Error('Configuración de cuenta inválida.');
    }
  }
  const sessions = new Map();
  let assignments;
  try {
    assignments = JSON.parse(readFileSync(statePath, 'utf8'));
    if (!Array.isArray(assignments)) throw new Error('El registro de entregas debe ser una lista.');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    assignments = [];
  }

  function store(next) {
    writeFileSync(statePath + '.tmp', JSON.stringify(next, null, 2), { mode: 0o600 });
    renameSync(statePath + '.tmp', statePath);
    assignments = next;
  }

  function page(response, status, markup, consoleMode = false) {
    response.writeHead(status, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; " + (consoleMode ? "script-src 'unsafe-inline'; connect-src 'self'; " : "") + "form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
    });
    response.end(markup);
  }

  function redirect(response, cookie) {
    response.writeHead(303, {
      Location: '/',
      'Cache-Control': 'no-store',
      ...(cookie ? { 'Set-Cookie': cookie } : {})
    });
    response.end();
  }

  function sessionCookie(id, seconds) {
    return 'simtele=' + id + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' + seconds + (secureCookie ? '; Secure' : '');
  }

  return http.createServer(async (request, response) => {
    try {
      const token = request.headers.cookie?.match(/(?:^|;\s*)simtele=([a-f0-9]{64})(?:;|$)/)?.[1];
      const now = Date.now();
      for (const [id, session] of sessions) if (session.expires <= now) sessions.delete(id);
      const session = sessions.get(token);
      const url = new URL(request.url, 'http://localhost');
      const path = url.pathname;
      if (request.method === 'GET' && path === '/') {
        if (!session) return page(response, 200, loginPage());
        if (session.role === 'docente') {
          const students = [...accounts].filter(([, account]) => account.role === 'alumno').map(([alias]) => alias);
          return page(response, 200, teacherPage(session, students, cases, assignments.filter(item => item.teacher === session.alias), desktop, url.searchParams));
        }
        return page(response, 200, studentPage(session, cases, assignments.filter(item => item.student === session.alias), choicesFor, priorities));
      }
      if (request.method === 'GET' && path === '/console') {
        const id = url.searchParams.get('id');
        const assignment = session?.role === 'alumno' && assignments.find(item => item.id === id && item.student === session.alias);
        if (!assignment?.console || assignment.submission) {
          return page(response, 404, '<h1>Ejercicio no disponible</h1><a href="/">Volver</a>');
        }
        const scenario = cases[assignment.scenario];
        const alarm = item => ({
          title: item.title, origin: item.origin, message: item.responses[0][1], reportedPriority: item.reportedPriority
        });
        const alarms = exerciseAlarms(scenario);
        const data = JSON.stringify({ id, csrf: session.csrf, title: scenario.title,
          ...(alarms.length ? { alarms: alarms.map(alarm) } : alarm(scenario)) })
          .replace(/</g, '\\u003c');
        const markup = readFileSync(join(__dirname, '../prototipo/v0.14.5/index.html'), 'utf8');
        return page(response, 200, markup.replace('<body>', () =>
          '<body><script type="application/json" id="aulaExercise">' + data + '</script>'), true);
      }
      if (request.method !== 'POST') return page(response, 404, '<h1>Página no disponible</h1>');
      if (!request.headers['content-type']?.startsWith('application/x-www-form-urlencoded')) {
        return page(response, 415, '<h1>Formato no admitido</h1>');
      }
      let size = 0;
      const chunks = [];
      for await (const chunk of request) {
        size += chunk.length;
        if (size > (path === '/submit-console' ? 200000 : 16000)) return page(response, 413, '<h1>Formulario demasiado largo</h1>');
        chunks.push(chunk);
      }
      const form = new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
      if (path === '/login') {
        const alias = form.get('alias');
        const password = form.get('password') || '';
        const account = accounts.get(alias);
        if (!password || password.length > 200) return page(response, 401, loginPage('Credenciales incorrectas.'));
        const candidate = scryptSync(password, account?.salt || '00000000000000000000000000000000', 64);
        const expected = Buffer.from(account?.hash || '0'.repeat(128), 'hex');
        if (!timingSafeEqual(candidate, expected) || !account) return page(response, 401, loginPage('Credenciales incorrectas.'));
        if (token) sessions.delete(token);
        const id = randomBytes(32).toString('hex');
        sessions.set(id, { alias, role: account.role, expires: desktop ? Infinity : now + sessionLifetime, csrf: randomBytes(32).toString('hex') });
        return redirect(response, sessionCookie(id, sessionLifetime / 1000));
      }
      if (!session) return page(response, 401, loginPage('Inicia sesión.'));
      if (form.get('csrf') !== session.csrf) return page(response, 403, '<h1>Solicitud no autorizada</h1>');
      if (path === '/logout') {
        sessions.delete(token);
        return redirect(response, sessionCookie('', 0));
      }
      if (path === '/assign' && session.role === 'docente') {
        const student = form.get('student'), scenario = form.get('scenario');
        if ((desktop && cases[scenario]?.route !== 'Entrante') || accounts.get(student)?.role !== 'alumno' || !Object.hasOwn(cases, scenario)) {
          return page(response, 400, '<h1>Alumno o caso desconocido</h1><a href="/">Volver</a>');
        }
        store([...assignments, { id: randomBytes(16).toString('hex'), student, scenario, console: cases[scenario].route === 'Entrante', teacher: session.alias, assignedAt: new Date().toISOString() }]);
        return redirect(response);
      }
      if (path === '/review' && session.role === 'docente') {
        const assignment = assignments.find(item => item.id === form.get('id') && item.teacher === session.alias);
        if (!assignment?.submission) return page(response, 404, '<h1>Entrega no disponible</h1>');
        if (assignment.review) return page(response, 409, '<h1>La entrega ya está revisada</h1><a href="/">Volver</a>');
        const feedback = form.get('feedback')?.trim() || '';
        if (!feedback || feedback.length > 2000) {
          return page(response, 400, '<h1>Escribe un comentario de hasta 2000 caracteres</h1><a href="/">Volver</a>');
        }
        const review = { feedback, reviewedAt: new Date().toISOString(), teacher: session.alias };
        store(assignments.map(item => item.id === assignment.id ? { ...assignment, review } : item));
        return redirect(response);
      }
      if (path === '/submit-console' && session.role === 'alumno') {
        const assignment = assignments.find(item => item.id === form.get('id') && item.student === session.alias);
        if (!assignment?.console) return page(response, 404, '<h1>Ejercicio no disponible</h1>');
        if (assignment.submission) return page(response, 409, '<h1>Ejercicio ya entregado</h1>');
        const scenario = cases[assignment.scenario];
        const alarms = exerciseAlarms(scenario);
        let submission;
        try {
          if (alarms.length) {
            const results = JSON.parse(form.get('alarms'));
            const order = JSON.parse(form.get('order'));
            if (Array.isArray(results) && results.length === alarms.length && Array.isArray(order) &&
                order.length === alarms.length && alarms.every((_, index) => order.includes(index + 1))) {
              const entries = alarms.map((alarm, index) => consoleResult(results[index] || {}, alarm));
              if (entries.every(Boolean)) submission = { alarms: entries, order, expectedOrder: scenario.expectedOrder };
            }
          } else {
            submission = consoleResult({
              ...Object.fromEntries(form), trace: JSON.parse(form.get('trace'))
            }, scenario);
          }
        } catch { /* Invalid exercise data is handled below. */ }
        if (!submission) return page(response, 400, '<h1>Completa la valoración y el cierre de cada alarma</h1>');
        submission.submittedAt = new Date().toISOString();
        store(assignments.map(item => item.id === assignment.id ? { ...assignment, submission } : item));
        return redirect(response);
      }
      if ((path === '/attempt' || path === '/submit') && session.role === 'alumno') {
        const assignment = assignments.find(item => item.id === form.get('id') && item.student === session.alias);
        if (!assignment) return page(response, 404, '<h1>Ejercicio no disponible</h1>');
        if (assignment.submission) return page(response, 409, '<h1>Ejercicio ya entregado</h1><a href="/">Volver</a>');
        if (assignment.console) return page(response, 409, '<h1>Abre el ejercicio en la consola</h1><a href="/">Volver</a>');
        const scenario = cases[assignment.scenario];
        const attempts = assignment.attempts || [];
        if (form.get('attemptCount') !== String(attempts.length)) {
          return page(response, 409, '<h1>El estado del ejercicio ha cambiado</h1><a href="/">Volver</a>');
        }
        let updated;
        if (path === '/attempt') {
          if (attempts.length >= (scenario.responses?.length || 0)) {
            return page(response, 409, '<h1>El guion no tiene más intentos</h1><a href="/">Volver</a>');
          }
          const [outcome, message] = scenario.responses[attempts.length];
          updated = { ...assignment, attempts: [...attempts, { outcome, message, at: new Date().toISOString() }] };
        } else {
          const result = form.get('result'), note = form.get('note')?.trim() || '';
          const priority = form.get('priority'), source = form.get('source')?.trim() || '';
          const isFile = scenario.route === 'Expediente';
          const isIncoming = scenario.route === 'Entrante';
          if ((!isFile && !attempts.length) || !choicesFor(scenario).includes(result) || !note || note.length > 2000 ||
              (isIncoming && !priorities.includes(priority)) || (isFile && (!source || source.length > 200))) {
            return page(response, 400, '<h1>Completa los campos del ejercicio</h1><a href="/">Volver</a>');
          }
          const submission = {
            result, note, submittedAt: new Date().toISOString(),
            expected: isFile ? scenario.guide : attempts.at(-1).outcome,
            ...(isIncoming ? { priority, expectedPriority: scenario.priority } : {}),
            ...(isFile ? { source } : {})
          };
          updated = { ...assignment, submission };
        }
        store(assignments.map(item => item.id === assignment.id ? updated : item));
        return redirect(response);
      }
      return page(response, 403, '<h1>Operación no autorizada</h1>');
    } catch (error) {
      console.error(error.message);
      if (!response.headersSent) page(response, 500, '<h1>No se pudo completar la operación</h1>');
      else response.end();
    }
  });
}

if (require.main === module) {
  const [configPath, statePath] = process.argv.slice(2);
  if (!configPath || !statePath) throw new Error('Indica los archivos de cuentas y entregas.');
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  start({ config, statePath, secureCookie: process.env.SIMTELE_SECURE_COOKIE === '1' })
    .listen(Number(process.env.SIMTELE_PORT || 8787), '127.0.0.1');
}

module.exports = { start };
