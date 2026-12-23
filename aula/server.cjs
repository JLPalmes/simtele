'use strict';

const http = require('node:http');
const { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } = require('node:crypto');
const { join } = require('node:path');
const { networkInterfaces } = require('node:os');
const { readFileSync, writeFileSync, renameSync } = require('node:fs');
const { classroomLogin, loginPage, teacherPage, studentPage, practiceId, reviewPage, audioPage, audioPanel, aiPage, aiModelsPage } = require('./views.cjs');

const puesto=require('../puesto/aula.cjs');
const cases = {...require('./cases.json'),...puesto.cases};
const { readRubric } = require('./evaluation.cjs');
const {readBackup,writeBackup}=require('./backup.cjs');
const { shiftAction } = require('./turno.cjs');
const ai=require('./ia.cjs');
const { audioCalls } = require('./audio.cjs');
const callResults = ['Comunicación realizada', 'Sin respuesta', 'Atiende un tercero', 'Comunica', 'Rechazo de comunicación', 'Fallo técnico', 'Comunicación interrumpida'];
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
  const callOutcome = typeof data.callOutcome==='string' ? data.callOutcome.slice(0,100) : '';
  const note = typeof data.note === 'string' ? data.note.trim() : '';
  const closingNote = typeof data.closingNote === 'string' ? data.closingNote.trim() : '';
  if (!incomingCategories.includes(result) || !priorities.includes(priority) || !note || note.length > 2000 ||
      closingNote.length > 4000 || !Array.isArray(trace) || trace.length > 100 ||
      !trace.every(item => item && typeof item.event === 'string' && item.event.trim() && item.event.length <= 100 &&
        typeof item.details === 'string' && item.details.length <= 4000) ||
      !['Atención', 'Valoración', 'Cierre documental'].every(event => trace.some(item => item.event === event))) return null;
  const attended=trace.findIndex(item=>item.event==='Atención');
  if(['Valoración','Cierre documental'].some(event=>trace.findIndex(item=>item.event===event)<=attended))return null;
  const question=scenario.protocolQuestion;
  const answer=data.protocolAnswer;
  if(question && !Object.hasOwn(question.options,answer))return null;
  return { title: scenario.title, origin: scenario.origin, result, priority, note, closingNote, callOutcome,
    ...(question?{protocolReview:{prompt:question.prompt,answer:question.options[answer],
      expected:question.options[question.correct],correct:answer===question.correct,criterion:question.criterion}}:{}),
    expected: scenario.responses[0][0], expectedPriority: scenario.priority,
    trace: trace.map(({event, details, realTime}) => ({event, details,
      ...(typeof realTime==='string' && !Number.isNaN(Date.parse(realTime)) ? {realTime} : {})})) };
}

const classroomPaths = new Set(['/puesto','/', '/acceso', '/ejercicio', '/aula-client.js', '/entrar-aula', '/logout', '/console', '/save-draft', '/submit-console', '/attempt', '/submit', '/audio', '/audio-signal', '/audio-client.js', '/turn-action', '/ai-practice', '/ai-action', '/ai-transcript']);
const privateAddress = address => /^(?:10\.|172\.(?:1[6-9]|2[0-9]|3[01])\.|192\.168\.)/.test(address || '');
const hashCode = code => createHash('sha256').update(code).digest('hex');
const codeAlphabet = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
function newClassroomCode(used) {
  while (true) {
    const code = Array.from({length:8},()=>codeAlphabet[randomInt(codeAlphabet.length)]).join('');
    const digest = hashCode(code);
    if (!used.has(digest)) {
      used.add(digest);
      return {code,digest};
    }
  }
}

const sessionLifetime = 8 * 60 * 60 * 1000;

function start({ config, statePath, secureCookie = false, desktop = false, importModel }) {
  const accounts = new Map(Object.entries(config));
  if (![...accounts.values()].some(account => account.role === 'docente') ||
      (!desktop && ![...accounts.values()].some(account => account.role === 'alumno'))) {
    throw new Error('Configura al menos un docente y un alumno.');
  }
  for (const [alias, account] of accounts) {
    if (!/^[a-zA-Z0-9_-]{1,32}$/.test(alias) || !['docente', 'alumno'].includes(account.role) ||
        !/^[0-9a-f]{32}$/.test(account.salt) || !/^[0-9a-f]{128}$/.test(account.hash)) {
      throw new Error('Configuración de cuenta inválida.');
    }
  }
  const monitor=require('../puesto/supervision.cjs').create();
  function json(response,value){
    response.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
    response.end(JSON.stringify(value));
  }
  const sessions = new Map();
  let assignments;
  let classroomServer;
  let openingClassroom;
  let classroomPort=18786;
  const displayedCodes = new Map();
  const modelDownloads=new Map();
  let aiWorkerRunning=false;
  let activeAiJob=null;
  let aiSequence=0;
  let aiGeneration=0;
  let serverClosed=false;
  const aiAssignment=(session,id)=>session?.role==='alumno'&&assignments.find(item=>
    item.id===id&&item.student===session.alias&&ai.isModel(item.aiModel)&&ai.targets(item).length&&!item.archivedAt&&!item.submission);

  const targetFor=(item,number)=>item&&ai.targets(item).find(target=>String(target.number)===(number??'1'));
  const dialogueLocation=(item,target)=>'/ai-practice?id='+item.id+(target.multiple?'&call='+target.number:'');
  const jobKey=(item,target)=>item.id+':'+target.number;
  const hasQueuedMessage=dialogue=>dialogue.phase==='talking'&&!dialogue.fallback&&
    dialogue.turns.at(-1)?.role==='user'&&Number.isSafeInteger(dialogue.queueOrder)&&dialogue.queueOrder>0;

  function aiStatus(item,target){
    const dialogue=ai.stateFor(item,target);
    if(!hasQueuedMessage(dialogue))return '';
    return activeAiJob===jobKey(item,target)?'pending':'queued';
  }

  function queuedMessages(items){
    return items.filter(item=>ai.isModel(item.aiModel)).flatMap(item=>ai.targets(item).flatMap(target=>{
      const dialogue=ai.stateFor(item,target);
      return hasQueuedMessage(dialogue)?[{item,target,dialogue}]:[];
    }));
  }

  async function drainAiQueue(){
    if(aiWorkerRunning||serverClosed)return;
    aiWorkerRunning=true;
    try{
      while(!serverClosed){
        const next=queuedMessages(assignments.filter(item=>!item.archivedAt&&!item.submission))
          .sort((a,b)=>a.dialogue.queueOrder-b.dialogue.queueOrder)[0];
        if(!next)break;
        const {item,target,dialogue}=next;
        const generation=aiGeneration;
        activeAiJob=jobKey(item,target);
        let answer;
        try{
          answer=await ai.converse(item.aiModel,target.key,dialogue.turns,undefined,target.name);
        }catch{
          // Keep the intervention so a model error can be retried without retyping it.
        }
        activeAiJob=null;
        if(serverClosed||generation!==aiGeneration)continue;
        const current=assignments.find(entry=>entry.id===item.id&&!entry.archivedAt&&!entry.submission);
        if(!current)continue;
        const saved=ai.stateFor(current,target);
        if(saved.revision!==dialogue.revision||saved.queueOrder!==dialogue.queueOrder)continue;
        const nextDialogue={...saved,revision:saved.revision+1};
        delete nextDialogue.queueOrder;
        if(answer)nextDialogue.turns=[...saved.turns,{
          role:'assistant',text:answer.text,source:'modelo',at:new Date().toISOString()
        }];
        store(assignments.map(entry=>entry===current?ai.withState(current,target,nextDialogue):entry));
      }
    }finally{
      activeAiJob=null;
      aiWorkerRunning=false;
    }
  }

  function startAiQueue(){
    void drainAiQueue().catch(error=>console.error('No se pudo guardar la respuesta de IA:',error.message));
  }


  function classroomAddresses() {
    return Object.values(networkInterfaces()).flat().filter(item =>
      item.family === 'IPv4' && !item.internal && privateAddress(item.address)).map(({address})=>address);
  }

  async function openClassroom() {
    if (classroomServer?.listening) return;
    if (!classroomAddresses().length) throw new Error('No hay una dirección de red local disponible.');
    if (!openingClassroom) {
      const listener = http.createServer((request, response)=>handle(request,response,true));
      openingClassroom = new Promise((resolve,reject)=>{
        function failed(error) {
          if(error.code==='EADDRINUSE'&&classroomPort){
            classroomPort=0;
            listener.once('error',failed);
            listener.listen(0,'0.0.0.0',ready);
          }else reject(error);
        }
        function ready(){
          classroomPort=listener.address().port;
          listener.removeListener('error',failed);
          listener.on('error',err=>console.error(err.message));
          classroomServer=listener;
          resolve();
        }
        listener.once('error',failed);
        listener.listen(classroomPort,'0.0.0.0',ready);
      }).finally(()=>{openingClassroom=null;});
    }
    await openingClassroom;
  }

  function rosterFile(alias){
    return statePath+'.alumnos-'+createHash('sha256').update(alias).digest('hex')+'.json';
  }
  function classroomView(alias) {
    let roster=[];
    try{roster=JSON.parse(readFileSync(rosterFile(alias),'utf8'))}
    catch(error){if(error.code!=='ENOENT')roster=null}
    return {
      addresses: classroomServer?.listening ? classroomAddresses().map(address=>
        'http://'+address+':'+classroomServer.address().port) : [],
      roster,codes: displayedCodes
    };
  }
  try {
    assignments = JSON.parse(readFileSync(statePath, 'utf8'));
    if (!Array.isArray(assignments)) throw new Error('El registro de entregas debe ser una lista.');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    assignments = [];
  }

  aiSequence=Math.max(0,...queuedMessages(assignments).map(({dialogue})=>dialogue.queueOrder));

  function store(next) {
    writeFileSync(statePath + '.tmp', JSON.stringify(next, null, 2), { mode: 0o600 });
    renameSync(statePath + '.tmp', statePath);
    assignments = next;
  }

  const signal = audioCalls({
    assignmentFor: (id, session) => assignments.find(item => item.id===id && item.audio &&
      !item.archivedAt && !item.submission && (session.role==='docente' ? item.teacher===session.alias : item.student===session.alias)),
    recordAttempt: (id, outcome, startedAt) => store(assignments.map(item => item.id!==id ? item : {
      ...item,attempts:[...(item.attempts||[]),{outcome,message:outcome,startedAt,at:new Date().toISOString()}]
    }))
  });
  const audioAssignment = (id, session) => session && assignments.find(item => item.id===id && item.audio &&
    !item.archivedAt && !item.submission && (session.role==='docente' ? item.teacher===session.alias : item.student===session.alias));

  function page(response, status, markup, consoleMode = false, client = false) {
    response.writeHead(status, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; " + (consoleMode ? "script-src 'self' 'unsafe-inline'; connect-src 'self'; " : client ? "script-src 'self'; connect-src 'self'; " : "") + "form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
    });
    response.end(markup);
  }

  function redirect(response, cookie, location = '/') {
    response.writeHead(303, {
      Location: location,
      'Cache-Control': 'no-store',
      ...(cookie ? { 'Set-Cookie': cookie } : {})
    });
    response.end();
  }

  function sessionCookie(id, seconds) {
    return 'simtele=' + id + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' + seconds + (secureCookie ? '; Secure' : '');
  }

  function enterClassroom(response, rawCode, token, now) {
    const code = (rawCode || '').toUpperCase().replace(/[-\s]/g,'');
    const digest = /^(?:[0-9A-F]{20}|[2-9A-HJKMNP-Z]{8})$/.test(code) ? hashCode(code) : '';
    const assignment = digest && assignments.find(item=>item.codeHash===digest);
    if (!assignment) return page(response, 401, classroomLogin('Código de alumno no válido.'));
    if (!assignment.enteredAt) {
      store(assignments.map(item=>item===assignment ? {...item,enteredAt:new Date().toISOString()} : item));
    }
    if (token) sessions.delete(token);
    const id=randomBytes(32).toString('hex');
    sessions.set(id,{alias:assignment.student,role:'alumno',studentLabel:assignment.studentLabel,expires:now+sessionLifetime,
      csrf:randomBytes(32).toString('hex'),classroom:true});
    const active=!assignment.submission&&!assignment.archivedAt;
    const opensConsole=active&&(assignment.console||(assignment.aiModel&&assignment.aiDialogue?.phase!=='done'));
    const destination=(opensConsole?'/console?id=':'/ejercicio?id=')+encodeURIComponent(assignment.id);
    return redirect(response,sessionCookie(id,sessionLifetime/1000),destination);
  }

  async function handle(request, response, network = false) {
    try {
      const token = request.headers.cookie?.match(/(?:^|;\s*)simtele=([a-f0-9]{64})(?:;|$)/)?.[1];
      const now = Date.now();
      for (const [id, session] of sessions) if (session.expires <= now) sessions.delete(id);
      const session = sessions.get(token);
      const url = new URL(request.url, 'http://localhost');
      const path = url.pathname;
      if (network && (!privateAddress(request.socket.remoteAddress) ||
          request.headers.host !== request.socket.localAddress+':'+request.socket.localPort ||
          !classroomPaths.has(path) || (session && !session.classroom))) {
        return page(response, 404, '<h1>Página no disponible</h1>');
      }
      if (!network && desktop && request.headers.host !== '127.0.0.1:'+request.socket.localPort) {
        return page(response, 404, '<h1>Página no disponible</h1>');
      }
      if (request.method === 'GET' && path === '/') {
        if (!session) return page(response, 200, network?classroomLogin():loginPage());
        if (session.role === 'docente') {
          const students = [...accounts].filter(([, account]) => account.role === 'alumno').map(([alias]) => alias);
          return page(response, 200, teacherPage(session, students, cases, assignments.filter(item => item.teacher === session.alias), desktop, url.searchParams, desktop?classroomView(session.alias):null),false,desktop);
        }
        return page(response, 200, studentPage(session, cases, assignments.filter(item =>
          item.student === session.alias), choicesFor, priorities));
      }
      if (request.method==='GET' && network && path==='/acceso') {
        if (url.searchParams.has('codigo')) {
          return enterClassroom(response, url.searchParams.get('codigo'), token, now);
        }
        return page(response,200,classroomLogin('',true),false,true);
      }
      if (request.method==='GET' && network && path==='/ejercicio') {
        const assignment=session?.classroom && assignments.find(item=>
          item.id===url.searchParams.get('id') && item.student===session.alias);
        if(!assignment)return page(response,404,'<h1>Ejercicio no disponible</h1><a href="/">Volver</a>');
        return page(response,200,studentPage(session,cases,[assignment],choicesFor,priorities,true));
      }
      if (request.method==='GET' && path==='/aula-client.js' && (network || (desktop && session?.role==='docente'))) {
        response.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
        return response.end(readFileSync(join(__dirname,'aula-client.js')));
      }
      if(!network&&desktop&&session?.role==='docente'&&request.method==='GET'){
        if(path==='/installed-models'){
          try{return json(response,{models:await ai.availableModels()})}
          catch{return json(response,{models:[],offline:true})}
        }
        if(path==='/supervision')return page(response,200,readFileSync(join(__dirname,'../puesto/supervision.html'),'utf8').replace('CSRF_TOKEN',session.csrf),false,true);
        if(path==='/supervision.js'){
          response.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});
          return response.end(readFileSync(join(__dirname,'../puesto/supervision.js')));
        }
        if(path==='/supervision/status')return json(response,monitor.dashboard(assignments,session.alias,url.searchParams.get('id')));
      }
      if (request.method==='GET' && path==='/classroom-status' && desktop && session?.role==='docente') {
        const entries=assignments.filter(item=>item.teacher===session.alias && !item.archivedAt);
        const pending=entries.filter(item=>item.submission && !item.review).length;
        const waiting=entries.filter(item=>!item.submission).length;
        const reviewed=entries.length-pending-waiting;
        response.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
        return response.end(JSON.stringify({ pending, waiting, reviewed, entries:entries.filter(item=>item.codeHash).map(item=>({
          id:item.id,state:item.review?'Revisada':item.submission?'Entregada':item.enteredAt?'Ha entrado':'Por entrar'
        })) }));
      }
      if (request.method === 'GET' && path === '/audio-client.js' && session) {
        response.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
        return response.end(readFileSync(join(__dirname,'audio-client.js')));
      }
      if(request.method==='GET' && path==='/ai-models' && desktop && session?.role==='docente'){
        const statuses=await Promise.all(Object.keys(ai.models).map(async model=>{
          let available=false,online=true;
          try{available=await ai.installed(model);}catch{online=false;}
          return {model,available,online,progress:modelDownloads.get(model)?.status,running:modelDownloads.get(model)?.running};
        }));
        return page(response,200,aiModelsPage(session,statuses,Boolean(importModel)),false,true);
      }
      if(request.method==='GET' && ['/ai-practice','/ai-transcript'].includes(path)){
        const item=aiAssignment(session,url.searchParams.get('id'));
        const target=targetFor(item,url.searchParams.get('call'));
        if(!target)return page(response,404,'<h1>Conversación no disponible</h1>');
        const dialogue=ai.stateFor(item,target);
        if(path==='/ai-transcript'&&dialogue.phase!=='done')return page(response,404,'<h1>Conversación no disponible</h1>');
        if(path==='/ai-practice'&&item.console&&dialogue.phase!=='talking')return redirect(response,null,'/console?id='+item.id);
        return page(response,200,aiPage(session,item,cases[target.key],target,aiStatus(item,target)||url.searchParams.get('error')));
      }
      if(request.method==='GET' && path==='/review' && session?.role==='docente'){
        const item=assignments.find(entry=>entry.id===url.searchParams.get('id')&&entry.teacher===session.alias);
        if(!item?.submission||item.archivedAt)return page(response,404,'<h1>Entrega no disponible</h1>');
        return page(response,200,reviewPage(session,item,cases[item.scenario],url.searchParams.get('status')));
      }
      if (request.method === 'GET' && path === '/audio') {
        const assignment = audioAssignment(url.searchParams.get('id'), session);
        if (!assignment || (session.role==='alumno' && assignment.console)) return page(response,404,'<h1>Práctica de audio no disponible</h1>');
        return page(response,200,audioPage(session,assignment,cases[assignment.scenario]),true);
      }
      if (request.method === 'GET' && path === '/console') {
        const id = url.searchParams.get('id');
        const assignment = session?.role === 'alumno' && assignments.find(item => item.id === id && item.student === session.alias);
        if (assignment && session.classroom && (assignment.submission || assignment.archivedAt)) {
          return redirect(response,null,'/ejercicio?id='+encodeURIComponent(id));
        }
        if (!(assignment?.console||assignment?.aiModel) || assignment.submission || assignment.archivedAt) {
          return page(response, 404, '<h1>Ejercicio no disponible</h1><a href="/">Volver</a>');
        }
        if(Object.hasOwn(puesto.cases,assignment.scenario))return page(response,200,puesto.render(assignment,session.csrf),true);
        const scenario = cases[assignment.scenario];
        const targets=assignment.aiModel?ai.targets(assignment):[];
        const active=targets.find(target=>ai.stateFor(assignment,target).phase==='talking');
        if(targets.length&&!assignment.console){
          const [target]=targets;
          return page(response,200,aiPage(session,assignment,scenario,target,aiStatus(assignment,target)));
        }
        if(active)return redirect(response,null,dialogueLocation(assignment,active));
        const alarm=(item,index=0)=>{
          const target=targets.find(entry=>entry.number===index+1);
          const dialogue=target&&ai.stateFor(assignment,target);
          return {
            title:dialogue?(item.origin==='pulsador'?'Alarma por pulsador':'Alarma por terminal fijo'):item.title,
            origin:item.origin,message:dialogue?'':item.responses[0][1],reportedPriority:item.reportedPriority,
            ...(dialogue?{ai:{phase:dialogue.phase,revision:dialogue.revision,answeredAt:dialogue.answeredAt}}:{}),
            ...(item.protocolQuestion?{protocolQuestion:{prompt:item.protocolQuestion.prompt,
              options:item.protocolQuestion.options}}:{})
          };
        };
        const alarms = exerciseAlarms(scenario);
        const data = JSON.stringify({ id, csrf: session.csrf, title: targets.length?'Alarmas de teleasistencia':scenario.title,
          ...(assignment.codeHash ? { classroom: true, audio:assignment.audio===true, guided: assignment.guided===true, draft: assignment.draft } : {}),
          ...(alarms.length ? { alarms: alarms.map(alarm) } : alarm(scenario)) })
          .replace(/</g, '\\u003c');
        const markup = readFileSync(join(__dirname, '../prototipo/v0.14.5/index.html'), 'utf8');
        const withExercise=markup.replace('<body>', () =>
          '<body><script type="application/json" id="aulaExercise">' + data + '</script>');
        return page(response,200,assignment.audio ? withExercise.replace('</body>',
          audioPanel(session,assignment,scenario)+'</body>') : withExercise,true);
      }
      if (request.method !== 'POST') return page(response, 404, '<h1>Página no disponible</h1>');
      if (!request.headers['content-type']?.startsWith('application/x-www-form-urlencoded')) {
        return page(response, 415, '<h1>Formato no admitido</h1>');
      }
      let size = 0;
      const chunks = [];
      for await (const chunk of request) {
        size += chunk.length;
        if (size > (path==='/puesto'?3500000:path === '/save-draft' ? 600000 : path === '/submit-console' ? 200000 : path === '/review' ? 48000 : path === '/audio-signal' ? 35000 : 16000)) return page(response, 413, '<h1>Formulario demasiado largo</h1>');
        chunks.push(chunk);
      }
      const form = new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
      if (network && path === '/entrar-aula') {
        return enterClassroom(response, form.get('code'), token, now);
      }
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
      if(path==='/class-roster'&&!network&&desktop&&session.role==='docente'){
        const names=(form.get('students')||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
        if(!names.length||names.length>40||names.some(x=>x.length>60)||new Set(names.map(x=>x.toLocaleLowerCase('es'))).size!==names.length)
          return response.writeHead(400).end();
        const file=rosterFile(session.alias);
        try{
          writeFileSync(file+'.tmp',JSON.stringify(names),{mode:0o600});
          renameSync(file+'.tmp',file);
          return json(response,{names});
        }catch{return response.writeHead(500).end()}
      }
      if(path==='/supervision/control'&&!network&&desktop&&session.role==='docente'){
        const command=monitor.order(assignments,session.alias,form);
        if(!command)return response.writeHead(409).end();
        store(command.next);
        return json(response,{count:command.count});
      }
      if(path==='/puesto'&&session.role==='alumno'){
        const item=assignments.find(a=>a.id===form.get('id')&&a.student===session.alias);
        if(!item||!Object.hasOwn(puesto.cases,item.scenario)||item.submission||item.archivedAt)return response.writeHead(409).end();
        const action=form.get('action');
        if(action==='pulse'){
          const commands=monitor.pulse(item,form);
          return commands?json(response,commands):response.writeHead(409).end();
        }
        if(['/hablar','/interpretar','/evaluar'].includes(action)){
          const body=form.get('body');
          if(!item.puestoModel||!body||body.length>64000)return response.writeHead(400).end();
          return puesto.responder(action,body,item.puestoModel,response);
        }
        const updated=puesto.update(item,form);
        if(!updated)return response.writeHead(409).end();
        store(assignments.map(a=>a===item?updated:a));
        return response.writeHead(204).end();
      }
      if (path === '/audio-signal') {
        const {status,body}=signal(session,form);
        if(body && session.role==='docente'){
          const assignment=audioAssignment(form.get('id'),session);
          const responses=assignment&&cases[assignment.scenario].responses;
          if(responses?.length){
            const attempt=assignment.attempts?.length||0;
            body.prompt=responses[Math.min(attempt,responses.length-1)][1];
          }
        }
        response.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
        return response.end(JSON.stringify(body||{}));
      }
      if (path === '/logout') {
        sessions.delete(token);
        return redirect(response, sessionCookie('', 0));
      }
      if (desktop && session.role==='docente' && path==='/open-classroom') {
        try { await openClassroom(); }
        catch { return page(response, 503, '<h1>No se pudo abrir el aula en la red local</h1><a href="/">Volver</a>'); }
        return redirect(response);
      }
      if (desktop && session.role==='docente' && path==='/close-classroom') {
        classroomServer?.close();
        classroomServer?.closeAllConnections();
        monitor.clear();
        classroomServer=null;
        for (const [id,entry] of sessions) if(entry.classroom)sessions.delete(id);
        return redirect(response);
      }
      if(desktop && !network && session.role==='docente' && path==='/ai-import' && importModel){
        const model=form.get('model');
        if(!ai.isModel(model))return page(response,400,'<h1>Modelo no disponible</h1>');
        if(!modelDownloads.get(model)?.running){
          const task={running:true,status:'Selecciona el archivo GGUF…'};
          modelDownloads.set(model,task);
          void Promise.resolve().then(async()=>{
            if(await ai.installed(model)){task.status='Instalado';return;}
            const imported=await importModel(model,()=>{task.status='Importando el archivo local…';});
            task.status=imported?'Importación completa':undefined;
          }).catch(error=>{task.status='Importación interrumpida. '+error.message.slice(-350);})
            .finally(()=>{task.running=false;});
        }
        return redirect(response,null,'/ai-models');
      }
      if(desktop && session.role==='docente' && path==='/ai-model'){
        const model=form.get('model');
        if(!ai.isModel(model))return page(response,400,'<h1>Modelo no disponible</h1>');
        if(!modelDownloads.get(model)?.running){
          const task={running:true,status:'Iniciando descarga…'};
          modelDownloads.set(model,task);
          ai.download(model,entry=>{
            const percent=entry.total&&Number.isFinite(entry.completed)?' · '+Math.floor(100*entry.completed/entry.total)+' %':'';
            task.status=String(entry.status||'Descargando')+percent;
          }).then(()=>{task.status='Descarga completa';},error=>{
            const detail=error.code==='ECONNREFUSED'?'Abre Ollama en el equipo docente.':error.message.replace(/https?:\/\/[^\s"?]+\?[^\s"]+/g,url=>url.split('?')[0]).slice(-350);
            task.status='Descarga interrumpida. '+detail;
          })
            .finally(()=>{task.running=false;});
        }
        return redirect(response,null,'/ai-models');
      }
      if(path==='/ai-action'){
        const item=aiAssignment(session,form.get('id'));
        const target=targetFor(item,form.get('call'));
        if(!target)return page(response,404,'<h1>Práctica no disponible</h1>');
        const location=dialogueLocation(item,target);
        const fail=reason=>redirect(response,null,location+(location.includes('?')?'&':'?')+'error='+reason);
        const pilot=ai.pilots[target.key];
        const attempts=[...(item.attempts||[])];
        const dialogue=ai.stateFor(item,target);
        if(hasQueuedMessage(dialogue)){startAiQueue();return redirect(response,null,location);}
        if(String(dialogue.revision)!==form.get('revision'))return fail('revision');
        const action=form.get('action');
        const scenario=cases[target.key];
        const agenda=scenario.route==='Agenda';
        const now=new Date().toISOString();
        const turns=[...dialogue.turns];
        dialogue.turns=turns;
        const waitingReply=turns.at(-1)?.role==='user';
        const operatorTurns=turns.filter(turn=>turn.role==='user').length;
        const dial=agenda&&((action==='start'&&dialogue.phase==='waiting')||(action==='retry'&&dialogue.phase==='no-answer'));
        const pickup=!agenda&&action==='start'&&dialogue.phase==='waiting';
        if(dial||pickup){
          if(pickup&&ai.targets(item).some(other=>ai.stateFor(item,other).phase==='talking'))return fail('revision');
          const attempt=dial&&scenario.responses[attempts.length];
          if(dial&&attempt?.[0]!=='Comunicación realizada'){
            if(!attempt)return fail('revision');
            const [outcome,message]=attempt;
            dialogue.phase='no-answer';
            attempts.push({outcome,message:outcome==='Atiende un tercero'?
              'La persona usuaria no está disponible en el terminal.':message,at:now,source:'guion'});
          }else{
            dialogue.phase='talking';
            dialogue.answeredAt=now;
            turns.push({role:'assistant',text:pilot.greeting,source:'guion',at:now});
          }
        }else if(action==='document'&&agenda&&dialogue.phase==='no-answer'){
          dialogue.phase='done';
        }else if(action==='fallback'&&dialogue.phase==='talking'&&!dialogue.fallback){
          dialogue.fallback=true;
          turns.push({role:'assistant',text:'Sigo aquí. Podemos terminar y dejar constancia de lo hablado.',source:'guion',at:now});
        }else if(dialogue.phase==='talking'&&!dialogue.fallback&&
           ((action==='say'&&!waitingReply&&operatorTurns<ai.maxTurns)||(action==='retry-message'&&waitingReply))){
          if(action==='say'){
            const message=form.get('message')?.trim()||'';
            if(!message||message.length>600)return fail('message');
            turns.push({role:'user',text:message,at:now});
          }
          dialogue.revision++;
          dialogue.queueOrder=++aiSequence;
          store(assignments.map(entry=>entry===item?ai.withState(entry,target,dialogue):entry));
          startAiQueue();
          return redirect(response,null,location);
        }else if(action==='end'&&dialogue.phase==='talking'&&!waitingReply&&turns.length>1){
          dialogue.phase='done';
          if(agenda)attempts.push({outcome:'Comunicación realizada',message:'Conversación de seguimiento finalizada.',at:now,source:'guion'});
        }else return fail('revision');
        dialogue.revision++;
        store(assignments.map(entry=>entry===item?ai.withState({...entry,attempts},target,dialogue):entry));
        return redirect(response,null,dialogue.phase==='done'?(item.console?'/console?id='+item.id:'/'):location);
      }
      if (desktop && session.role==='docente' && path==='/prepare-classroom') {
        const scenario=form.get('scenario');
        const audio=form.get('audio')==='yes';
        const puesto2=Object.hasOwn(puesto.cases,scenario);
        const model=form.get('aiModel')||'';
        if(model&&!ai.isModel(model))return response.writeHead(400).end();
        if(model&&!await ai.installed(model).catch(()=>false)){
          return page(response,400,'<h1>Modelo no disponible en Ollama</h1><p>Actualiza los modelos del aula o elige el guion.</p><a href="/">Volver al aula</a>');
        }
        const aiModel=puesto2?'':model;
        const selected=Object.hasOwn(cases,scenario) ? cases[scenario] : null;
        if(audio && (!selected || !['Agenda','Entrante'].includes(selected.route) || selected.alarms?.length || selected.origin==='tecnico')){
          return page(response,400,'<h1>Elige una agenda o una alarma con interlocutor para el audio</h1><a href="/">Volver</a>');
        }
        const names=(form.get('students')||'').split(/\r?\n/).map(name=>name.trim()).filter(Boolean);
        if (!classroomServer?.listening || !Object.hasOwn(cases,scenario) ||
            !names.length || names.length>40 || names.some(name=>name.length>60) ||
            new Set(names.map(name=>name.toLocaleLowerCase('es'))).size!==names.length) {
          return page(response, 400, '<h1>Indica entre 1 y 40 nombres distintos, uno por línea</h1><a href="/">Volver</a>');
        }
        if(aiModel&&(audio||!ai.isModel(aiModel)||!ai.targets({scenario}).length)){
          return page(response,400,'<h1>Elige un caso con diálogo por el terminal y el modo de texto</h1><a href="/">Volver</a>');
        }
        const group=randomBytes(16).toString('hex');
        const assignedAt=new Date().toISOString();
        const used=new Set(assignments.map(item=>item.codeHash));
        const entries=names.map(studentLabel=>{
          const id=randomBytes(16).toString('hex');
          const {code,digest}=newClassroomCode(used);
          return {code,assignment:{id, practiceId:group, student:'aula-'+id, studentLabel, scenario,
            console:puesto2||cases[scenario].route==='Entrante',...(puesto2&&model?{puestoModel:model}:{}),audio,...(aiModel?{aiModel}:{}),guided:form.get('guided')==='yes',codeHash:digest,teacher:session.alias,assignedAt}};
        });
        store([...assignments,...entries.map(({assignment})=>assignment)]);
        // Una sola precarga por grupo. El acceso sigue disponible sin Ollama.
        if(puesto2&&model==='gemma4:e2b-it-qat'){
          void fetch('http://127.0.0.1:11434/api/chat',{method:'POST',
            body:JSON.stringify({model,messages:[],stream:false,options:{num_ctx:4096}}),
            signal:AbortSignal.timeout(30000)}).then(r=>r.body?.cancel()).catch(()=>{});
        }
        for (const {code,assignment} of entries) displayedCodes.set(assignment.id,code);
        return redirect(response);
      }
      if (desktop && session.role==='docente' && path==='/replace-code') {
        const assignment=assignments.find(item=>item.id===form.get('id')&&item.teacher===session.alias&&item.codeHash&&!item.archivedAt);
        if (!assignment) return page(response,404,'<h1>Ejercicio no disponible</h1>');
        const {code,digest}=newClassroomCode(new Set(assignments.map(item=>item.codeHash)));
        store(assignments.map(item=>item===assignment?{...item,codeHash:digest}:item));
        for (const [id,entry] of sessions) if(entry.alias===assignment.student)sessions.delete(id);
        monitor.forget(assignment.id);
        displayedCodes.set(assignment.id,code);
        return redirect(response);
      }
      if (desktop && session.role==='docente' &&
          ['/archive-practice','/restore-practice','/delete-practice'].includes(path)) {
        const id=form.get('practice');
        const group=assignments.filter(item=>item.teacher===session.alias&&practiceId(item)===id);
        if (!group.length) return page(response,404,'<h1>Práctica no disponible</h1>');
        const selected=new Set(group);
        if (path==='/delete-practice') {
          if (form.get('confirm')!=='borrar' || group.some(item=>!item.archivedAt)) {
            return page(response,409,'<h1>Archiva y confirma el borrado de la práctica</h1>');
          }
          store(assignments.filter(item=>!selected.has(item)));
          const removed=new Set(group.map(item=>item.student));
          for (const [key,entry] of sessions) if(entry.classroom&&removed.has(entry.alias))sessions.delete(key);
          for (const item of group){displayedCodes.delete(item.id);monitor.forget(item.id);}
        } else {
          const archivedAt=path==='/archive-practice'?new Date().toISOString():null;
          store(assignments.map(item=>selected.has(item)?{...item,archivedAt}:item));
          if(!archivedAt)startAiQueue();
        }
        return redirect(response, null, path==='/archive-practice' ? '/?estado=practicas' : '/?estado=archivadas');
      }
      if (network && session.classroom && path==='/save-draft') {
        const assignment=assignments.find(item=>item.id===form.get('id')&&item.student===session.alias);
        if (Object.hasOwn(puesto.cases,assignment?.scenario)||!assignment?.console || assignment.submission || assignment.archivedAt) return page(response,409,'<h1>Ejercicio no disponible</h1>');
        let draft;
        try { draft=JSON.parse(form.get('draft')); } catch { /* Invalid drafts are rejected below. */ }
        if (draft?.format!=='simtele-prototipo' || !Number.isSafeInteger(draft.revision) || draft.revision<1 ||
            !Array.isArray(draft.state?.calls) || !Array.isArray(draft.state?.incomingAudit)) {
          return page(response,400,'<h1>Borrador inválido</h1>');
        }
        if (draft.revision <= (assignment.draft?.revision||0)) return page(response,409,'<h1>Hay un borrador más reciente</h1>');
        store(assignments.map(item=>item===assignment?{...item,draft}:item));
        response.writeHead(204,{'Cache-Control':'no-store'});
        return response.end();
      }
      if (!desktop && path === '/assign' && session.role === 'docente') {
        const student = form.get('student'), scenario = form.get('scenario');
        if (accounts.get(student)?.role !== 'alumno' || !Object.hasOwn(cases, scenario)) {
          return page(response, 400, '<h1>Alumno o caso desconocido</h1><a href="/">Volver</a>');
        }
        store([...assignments, { id: randomBytes(16).toString('hex'), student, scenario, console: ['Puesto','Entrante'].includes(cases[scenario].route), teacher: session.alias, assignedAt: new Date().toISOString() }]);
        return redirect(response);
      }
      if (path === '/review' && session.role === 'docente') {
        const assignment = assignments.find(item => item.id === form.get('id') && item.teacher === session.alias);
        if (!assignment?.submission) return page(response, 404, '<h1>Entrega no disponible</h1>');
        if (assignment.archivedAt) return page(response,409,'<h1>Restaura la práctica antes de revisarla</h1>');
        if (assignment.review) return page(response, 409, '<h1>La entrega ya está revisada</h1><a href="/">Volver</a>');
        const rubric=readRubric(form,cases[assignment.scenario]);
        const feedback=form.get('feedback')?.trim()||'';
        const location='/review?id='+assignment.id;
        if(!rubric.valid||feedback.length>2000)
          return redirect(response,null,location+'&status=length');
        const draft={feedback,items:rubric.items};
        if(form.get('action')==='draft'||!rubric.complete){
          store(assignments.map(item=>item===assignment?{...item,reviewDraft:draft}:item));
          return redirect(response,null,location+'&status='+(form.get('action')==='draft'?'saved':'incomplete'));
        }
        const {reviewDraft,...completed}=assignment;
        const review={feedback,rubric:{version:rubric.version,items:rubric.items},reviewedAt:new Date().toISOString(),teacher:session.alias};
        store(assignments.map(item=>item===assignment?{...completed,review}:item));
        return redirect(response);
      }
      if (path === '/submit-console' && session.role === 'alumno') {
        const assignment = assignments.find(item => item.id === form.get('id') && item.student === session.alias);
        if (Object.hasOwn(puesto.cases,assignment?.scenario)||!assignment?.console || (assignment.aiModel&&ai.targets(assignment).some(target=>ai.stateFor(assignment,target).phase!=='done'))) return page(response, 404, '<h1>Ejercicio no disponible</h1>');
        if (assignment.archivedAt) return page(response,409,'<h1>Práctica archivada</h1>');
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
        if(assignment.aiModel)submission.aiPractice={model:assignment.aiModel,fallback:ai.targets(assignment).some(target=>ai.stateFor(assignment,target).fallback)};
        if(assignment.audio)submission.audioAttempts=assignment.attempts||[];
        const completed={...assignment,submission};
        delete completed.draft;
        store(assignments.map(item => item.id === assignment.id ? completed : item));
        return redirect(response);
      }
      if(path==='/turn-action' && session.role==='alumno'){
        const assignment=assignments.find(item=>item.id===form.get('id')&&item.student===session.alias);
        if(!assignment||cases[assignment.scenario].route!=='Turno')return page(response,404,'<h1>Turno no disponible</h1>');
        if(assignment.archivedAt||assignment.submission||form.get('revision')!==String(assignment.shift?.events.length||0))
          return page(response,409,'<h1>El estado del turno ha cambiado</h1><a href="/">Volver al turno</a>');
        const result=shiftAction(assignment.shift,form);
        if(!result)return page(response,400,'<h1>Revisa los datos o el estado de la actuación</h1><a href="/">Volver al turno</a>');
        store(assignments.map(item=>item===assignment ? {...item,shift:result.state,
          ...(result.submission?{submission:{...result.submission,submittedAt:new Date().toISOString()}}:{})} : item));
        return redirect(response);
      }
      if ((path === '/attempt' || path === '/submit') && session.role === 'alumno') {
        const assignment = assignments.find(item => item.id === form.get('id') && item.student === session.alias);
        if (!assignment) return page(response, 404, '<h1>Ejercicio no disponible</h1>');
        if (assignment.archivedAt) return page(response,409,'<h1>Práctica archivada</h1>');
        if (assignment.submission) return page(response, 409, '<h1>Ejercicio ya entregado</h1><a href="/">Volver</a>');
        if(assignment.aiModel&&(path==='/attempt'||assignment.aiDialogue?.phase!=='done'))
          return page(response,409,'<h1>Continúa la conversación de la práctica</h1><a href="/">Volver</a>');
        if (assignment.console) return page(response, 409, '<h1>Abre el ejercicio en la consola</h1><a href="/">Volver</a>');
        const scenario = cases[assignment.scenario];
        if(scenario.route==='Turno')return page(response,409,'<h1>Abre la práctica de turno</h1>');
        const attempts = assignment.attempts || [];
        const structuredAgenda = assignment.codeHash && scenario.route==='Agenda';
        const reached = attempts.at(-1)?.outcome==='Comunicación realizada';
        if (form.get('attemptCount') !== String(attempts.length)) {
          return page(response, 409, '<h1>El estado del ejercicio ha cambiado</h1><a href="/">Volver</a>');
        }
        let updated;
        if (path === '/attempt') {
          if (assignment.audio) return page(response,409,'<h1>Inicia el intento desde la práctica de audio</h1>');
          if ((structuredAgenda && reached) || attempts.length >= (scenario.responses?.length || 0)) {
            return page(response, 409, '<h1>El guion no tiene más intentos</h1><a href="/">Volver</a>');
          }
          const [outcome, message] = scenario.responses[attempts.length];
          updated = { ...assignment, attempts: [...attempts, { outcome, message, at: new Date().toISOString() }] };
        } else {
          const result = form.get('result'), note = form.get('note')?.trim() || '';
          const priority = form.get('priority'), source = form.get('source')?.trim() || '';
          const isFile = scenario.route === 'Expediente';
          const isIncoming = scenario.route === 'Entrante';
          const agendaState=form.get('agendaState');
          const reason=form.get('reason')?.trim()||'';
          const nextAt=form.get('nextAt')||'';
          const replacement=form.get('replacement')?.trim()||'';
          const validDate=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(nextAt) && !Number.isNaN(Date.parse(nextAt));
          if (structuredAgenda && (
              !['Atendida','Pendiente de reintento','Aplazada','Cancelada'].includes(agendaState) ||
              (agendaState==='Atendida' && (!reached || result!=='Comunicación realizada')) ||
              (agendaState==='Pendiente de reintento' && (!attempts.length || reached)) ||
              (agendaState==='Aplazada' && (!reason || !validDate)) ||
              (agendaState==='Cancelada' && !reason) || reason.length>300 || replacement.length>300)) {
            return page(response,400,'<h1>Revisa el estado, el motivo y la próxima fecha de la agenda</h1><a href="/">Volver</a>');
          }
          if ((!isFile && !attempts.length && !(structuredAgenda && ['Aplazada','Cancelada'].includes(agendaState))) || (!choicesFor(scenario).includes(result) && !(structuredAgenda && !attempts.length && !result)) || !note || note.length > 2000 ||
              (isIncoming && !priorities.includes(priority)) || (isFile && (!source || source.length > 200))) {
            return page(response, 400, '<h1>Completa los campos del ejercicio</h1><a href="/">Volver</a>');
          }
          const submission = {
            result, note, submittedAt: new Date().toISOString(),
            ...(assignment.aiModel?{aiPractice:{model:assignment.aiModel,fallback:!!assignment.aiDialogue?.fallback}}:{}),
            expected: isFile ? scenario.guide : attempts.at(-1)?.outcome,
            ...(structuredAgenda ? {agenda:{state:agendaState,reason,
              nextAt:agendaState==='Aplazada'?nextAt:'',replacement:agendaState==='Cancelada'?replacement:''}} : {}),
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
  }

  const server=http.createServer((request,response)=>handle(request,response));
  server.on('listening',startAiQueue);
  server.on('close',()=>{serverClosed=true;classroomServer?.close();classroomServer?.closeAllConnections();});
  if(desktop){
    server.exportBackup=file=>writeBackup(file,assignments);
    server.inspectBackup=file=>readBackup(file,cases);
    server.restoreBackup=(file,safetyFile)=>{
      if(classroomServer?.listening||openingClassroom)throw new Error('Cierra el aula antes de restaurar una copia.');
      const next=readBackup(file,cases);
      writeBackup(safetyFile,assignments,{flag:'wx'});
      store(next);
      monitor.clear();
      displayedCodes.clear();
      for(const [id,session] of sessions)if(session.classroom)sessions.delete(id);
      signal.reset();
      aiGeneration++;
      aiSequence=Math.max(aiSequence,...queuedMessages(assignments).map(({dialogue})=>dialogue.queueOrder));
      startAiQueue();
      return next.length;
    };
  }

  return server;
}

if (require.main === module) {
  const [configPath, statePath] = process.argv.slice(2);
  if (!configPath || !statePath) throw new Error('Indica los archivos de cuentas y entregas.');
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  start({ config, statePath, secureCookie: process.env.SIMTELE_SECURE_COOKIE === '1' })
    .listen(Number(process.env.SIMTELE_PORT || 8787), '127.0.0.1');
}

module.exports = { start };
