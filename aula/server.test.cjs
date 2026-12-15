'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { scryptSync } = require('node:crypto');
const { mkdtempSync, rmSync, readFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { once } = require('node:events');
const { start } = require('./server.cjs');

test('puestos separados, permisos, entrega única y persistencia', async t => {
  const temp = mkdtempSync(join(tmpdir(), 'simtele-aula-'));
  const statePath = join(temp, 'entregas.json');
  const salt = '0123456789abcdef0123456789abcdef';
  const config = Object.fromEntries([['docente','docente'],['alumno-a','alumno'],['alumno-b','alumno']].map(([alias,role])=>{
    return [alias,{role,salt,hash:scryptSync('prueba-'+alias,salt,64).toString('hex')}];
  }));
  const server = start({config,statePath});
  t.after(() => {
    server.close();
    rmSync(temp,{recursive:true,force:true});
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const url = 'http://127.0.0.1:'+server.address().port;
  const get = cookie => fetch(url,{headers:cookie?{Cookie:cookie}:{}});
  const post = (path, body, cookie) => fetch(url+path,{
    method:'POST',redirect:'manual',body:new URLSearchParams(body),headers:cookie?{Cookie:cookie}:{}
  });
  async function login(alias){
    const response=await post('/login',{alias,password:'prueba-'+alias});
    assert.equal(response.status,303);
    const cookie=response.headers.get('set-cookie').split(';')[0];
    const html=await (await get(cookie)).text();
    return {cookie,csrf:html.match(/name="csrf" value="([^"]+)"/)[1]};
  }
  const teacher=await login('docente');
  const student=await login('alumno-a');
  const other=await login('alumno-b');
  assert.match(await (await get()).text(),/Acceso a SIMTELE Aula/);
  const proposed={student:'alumno-a',scenario:'ESC-6-01'};
  assert.equal((await post('/assign',{csrf:student.csrf,...proposed},student.cookie)).status,403);
  assert.equal((await post('/assign',proposed,teacher.cookie)).status,403);
  assert.equal((await post('/assign',{csrf:teacher.csrf,...proposed},teacher.cookie)).status,303);
  const exercise=await (await get(student.cookie)).text();
  assert.match(exercise,/Iniciar llamada simulada/);
  assert.doesNotMatch(exercise,/nadie contesta|Sigo con molestias/);
  assert.doesNotMatch(exercise,/Resultado del guion/);
  const id=exercise.match(/name="id" value="([^"]+)"/)[1];
  assert.match(await (await get(other.cookie)).text(),/No tienes ejercicios asignados/);
  const answer={id,attemptCount:'2',result:'Comunicación realizada',note:'Seguimiento registrado. <texto>'};
  assert.equal((await post('/submit',{...answer,attemptCount:'0',csrf:student.csrf},student.cookie)).status,400);
  assert.equal((await post('/attempt',{id,attemptCount:'0',csrf:student.csrf},student.cookie)).status,303);
  assert.equal((await post('/attempt',{id,attemptCount:'0',csrf:student.csrf},student.cookie)).status,409);
  const first=await (await get(student.cookie)).text();
  assert.match(first,/nadie contesta/);
  assert.doesNotMatch(first,/Sigo con molestias/);
  assert.equal((await post('/attempt',{id,attemptCount:'1',csrf:student.csrf},student.cookie)).status,303);
  assert.match(await (await get(student.cookie)).text(),/Sigo con molestias/);
  assert.equal((await post('/attempt',{id,attemptCount:'2',csrf:student.csrf},student.cookie)).status,409);
  assert.equal((await post('/submit',{csrf:other.csrf,...answer},other.cookie)).status,404);
  assert.equal((await post('/submit',{csrf:student.csrf,...answer},student.cookie)).status,303);
  assert.equal((await post('/submit',{csrf:student.csrf,...answer},student.cookie)).status,409);
  const report=await (await get(teacher.cookie)).text();
  assert.match(report,/Entregado/);
  assert.match(report,/Resultado del guion: Comunicación realizada/);
  assert.match(report,/Seguimiento registrado\. &lt;texto&gt;/);
  const saved=JSON.parse(readFileSync(statePath,'utf8'))[0];
  assert.equal(saved.submission.note,answer.note);
  assert.deepEqual(saved.attempts.map(item=>item.outcome),['Sin respuesta','Comunicación realizada']);
  assert.match(report,/Intentos de llamada/);
  assert.equal(Object.keys(require('./cases.json')).length,105);
  for(const scenario of ['ESC-9-06','ESC-8-03']){
    assert.equal((await post('/assign',{csrf:teacher.csrf,student:'alumno-b',scenario},teacher.cookie)).status,303);
  }
  const assigned=await (await get(other.cookie)).text();
  const fileId=assigned.match(/name="id" value="([^"]+)"/)[1];
  const alarmId=assigned.match(/href="\/console\?id=([a-f0-9]+)"/)[1];
  const file={id:fileId,attemptCount:'0',csrf:other.csrf,note:'Solicito la validación correspondiente.'};
  assert.equal((await post('/submit',{...file,result:'Aplicar cambio',source:'Tercero ficticio'},other.cookie)).status,400);
  assert.equal((await post('/submit',{...file,result:'Elevar a supervisión'},other.cookie)).status,400);
  assert.equal((await post('/submit',{...file,result:'Elevar a supervisión',source:'Tercero ficticio'},other.cookie)).status,303);
  const openConsole=cookie=>fetch(url+'/console?id='+alarmId,{headers:{Cookie:cookie}});
  assert.equal((await openConsole(student.cookie)).status,404);
  assert.equal((await openConsole(teacher.cookie)).status,404);
  const consoleResponse=await openConsole(other.cookie);
  assert.equal(consoleResponse.status,200);
  const consoleMarkup=await consoleResponse.text();
  const exerciseData=JSON.parse(consoleMarkup.match(/id="aulaExercise">([^<]+)<\/script>/)[1]);
  assert.equal(exerciseData.id,alarmId);
  assert.equal(exerciseData.csrf,other.csrf);
  assert.match(exerciseData.message,/no se oye una respuesta/);
  assert.equal(Object.hasOwn(exerciseData,'priority'),false);
  assert.equal((await post('/attempt',{id:alarmId,attemptCount:'0',csrf:other.csrf},other.cookie)).status,409);
  const trace=[
    {event:'Atención',details:'Llamada aceptada'},
    {event:'Valoración',details:'Sin respuesta · Alta'},
    {event:'Seguimiento programado',details:'Revisar el aviso <ficticio>'},
    {event:'Cierre documental',details:'Sin respuesta'}
  ];
  const alarm={id:alarmId,csrf:other.csrf,result:'Sin respuesta',priority:'Alta',
    note:'Verifico avisos del terminal y registro el seguimiento.',trace:JSON.stringify(trace)};
  assert.equal((await post('/submit-console',{...alarm,csrf:student.csrf},student.cookie)).status,404);
  assert.equal((await post('/submit-console',{...alarm,trace:'[]'},other.cookie)).status,400);
  assert.equal((await post('/submit-console',{...alarm,priority:''},other.cookie)).status,400);
  assert.equal((await post('/submit-console',alarm,other.cookie)).status,303);
  assert.equal((await post('/submit-console',alarm,other.cookie)).status,409);
  assert.equal((await openConsole(other.cookie)).status,404);
  const savedAlarm=JSON.parse(readFileSync(statePath,'utf8')).find(item=>item.id===alarmId);
  assert.deepEqual(savedAlarm.submission.trace,trace);
  const review=await (await get(teacher.cookie)).text();
  assert.match(review,/Procedencia: Tercero ficticio/);
  assert.match(review,/Prioridad registrada: Alta · Prioridad del guion: Alta/);
  assert.match(review,/Acciones registradas en la consola/);
  assert.match(review,/Revisar el aviso &lt;ficticio&gt;/);
  const alarmFeedback='Seguimiento revisado.';
  const partial={id:alarmId,feedback:alarmFeedback,csrf:teacher.csrf,'rubric-alarma':'logrado'};
  const incomplete=await post('/review',partial,teacher.cookie);
  assert.equal(incomplete.status,303);
  assert.match(incomplete.headers.get('location'),/status=incomplete/);
  const reviewDraft=await (await fetch(url+incomplete.headers.get('location'),{headers:{Cookie:teacher.cookie}})).text();
  assert.match(reviewDraft,/Se ha guardado lo que llevabas hecho/);
  assert.match(reviewDraft,/value="logrado" selected/);
  assert.match(reviewDraft,/Seguimiento revisado/);
  assert.doesNotMatch(await (await get(other.cookie)).text(),/Seguimiento revisado/);
  assert.equal((await post('/review',{...partial,'rubric-comunicacion':'en-proceso','rubric-continuidad':'no-observado'},teacher.cookie)).status,303);
  assert.match(await (await get(other.cookie)).text(),/Seguimiento revisado/);
  const feedback='Justifica cuándo corresponde reintentar.';
  const agendaReview={id,feedback,'rubric-comunicacion':'logrado','rubric-agenda':'en-proceso','rubric-continuidad':'no-observado'};
  assert.equal((await post('/review',{...agendaReview,csrf:student.csrf},student.cookie)).status,403);
  const savedDraft=await post('/review',{...agendaReview,action:'draft',csrf:teacher.csrf},teacher.cookie);
  assert.match(savedDraft.headers.get('location'),/status=saved/);
  assert.equal((await post('/review',{...agendaReview,csrf:teacher.csrf},teacher.cookie)).status,303);
  assert.equal((await post('/review',{...agendaReview,csrf:teacher.csrf},teacher.cookie)).status,409);
  assert.match(await (await get(teacher.cookie)).text(),/1 por revisar.*2 revisadas/);
  assert.match(await (await get(student.cookie)).text(),/Justifica cuándo corresponde reintentar/);
  assert.doesNotMatch(await (await get(other.cookie)).text(),/Justifica cuándo corresponde reintentar/);
  assert.equal(JSON.parse(readFileSync(statePath,'utf8'))[0].review.feedback,feedback);
  assert.equal((await post('/assign',{csrf:teacher.csrf,student:'alumno-b',scenario:'ESC-PRO-01'},teacher.cookie)).status,303);
  const assignment=JSON.parse(readFileSync(statePath,'utf8')).find(item=>item.scenario==='ESC-PRO-01');
  const promptMarkup=await (await fetch(url+'/console?id='+assignment.id,{headers:{Cookie:other.cookie}})).text();
  const question=JSON.parse(promptMarkup.match(/id="aulaExercise">([^<]+)<\/script>/)[1]).protocolQuestion;
  assert.deepEqual(Object.keys(question.options),['emergencia','no-emergencia','movilizacion']);
  assert.equal(Object.hasOwn(question,'correct'),false);
  const protocolDelivery={...alarm,id:assignment.id,result:'Accidental',priority:'Baja'};
  assert.equal((await post('/submit-console',protocolDelivery,other.cookie)).status,400);
  assert.equal((await post('/submit-console',{...protocolDelivery,protocolAnswer:'emergencia,movilizacion'},other.cookie)).status,400);
  assert.equal((await post('/submit-console',{...protocolDelivery,protocolAnswer:'movilizacion'},other.cookie)).status,303);
  const marked=JSON.parse(readFileSync(statePath,'utf8')).find(item=>item.id===assignment.id).submission.protocolReview;
  assert.equal(marked.correct,false);
  assert.equal(marked.expected,'Atención de llamadas de no emergencia');
  assert.equal((await post('/logout',{csrf:student.csrf},student.cookie)).status,303);
  assert.match(await (await get(student.cookie)).text(),/Acceso a SIMTELE Aula/);
});

test('la IA se activa solo al atender el terminal o al conectar el intento de agenda',async t=>{
  const {writeFileSync}=require('node:fs');
  const temp=mkdtempSync(join(tmpdir(),'simtele-ia-terminal-'));
  const statePath=join(temp,'entregas.json');
  const salt='0123456789abcdef0123456789abcdef';
  const hash=scryptSync('prueba',salt,64).toString('hex');
  const bank=require('./cases.json');
  const ids=[...Object.keys(bank).filter(id=>bank[id].route==='Agenda'),'ESC-SIM-01','ESC-SIM-02'];
  const assigned=ids.map((scenario,index)=>({
    id:String(index+1).padStart(32,'0'),student:'alumno',teacher:'docente',scenario,
    console:bank[scenario].route==='Entrante',aiModel:'qwen3:4b',assignedAt:new Date().toISOString()
  }));
  writeFileSync(statePath,JSON.stringify(assigned));
  const server=start({statePath,config:{alumno:{role:'alumno',salt,hash},docente:{role:'docente',salt,hash}}});
  t.after(()=>{server.close();rmSync(temp,{recursive:true,force:true});});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const url='http://127.0.0.1:'+server.address().port;
  const login=await fetch(url+'/login',{method:'POST',redirect:'manual',body:new URLSearchParams({alias:'alumno',password:'prueba'})});
  const headers={Cookie:login.headers.get('set-cookie').split(';')[0]};
  const home=await (await fetch(url,{headers})).text();
  const csrf=home.match(/name="csrf" value="([^"]+)"/)[1];
  const get=path=>fetch(url+path,{headers,redirect:'manual'});
  const act=(id,action,revision,call=1)=>fetch(url+'/ai-action',{
    headers,method:'POST',redirect:'manual',body:new URLSearchParams({id,csrf,action,revision,call})
  });
  for(const entry of assigned.filter(item=>!item.console)){
    const {id,scenario}=entry;
    assert.doesNotMatch(await (await get('/console?id='+id)).text(),/Mensaje del operador/);
    const outcomes=[];
    for(const [index,[outcome]] of bank[scenario].responses.entries()){
      assert.equal((await act(id,index?'retry':'start',index)).status,303);
      const html=await (await get('/ai-practice?id='+id)).text();
      if(outcome==='Comunicación realizada'){
        assert.match(html,/Mensaje del operador/);
        break;
      }
      outcomes.push(outcome);
      assert.ok(html.includes(outcome));
      assert.doesNotMatch(html,/Mensaje del operador/);
    }
    const record=JSON.parse(readFileSync(statePath,'utf8')).find(item=>item.id===id);
    assert.deepEqual(record.attempts.map(item=>item.outcome),outcomes);
    assert.equal(record.aiDialogue.turns.length,1);
  }
  const [mixed,two]=assigned.slice(-2);
  assert.equal((await act(mixed.id,'start',0,2)).status,404);
  assert.equal((await act(two.id,'start',0,2)).headers.get('location'),'/ai-practice?id='+two.id+'&call=2');
  const smoke=await (await get('/ai-practice?id='+two.id+'&call=2')).text();
  assert.match(smoke,/Antonio Pérez Suárez/);
  assert.match(smoke,/Hay humo/);
  assert.equal((await get('/ai-practice?id='+two.id+'&call=1')).status,303);
  const twoState=JSON.parse(readFileSync(statePath,'utf8')).find(item=>item.id===two.id);
  assert.deepEqual(Object.keys(twoState.aiDialogues),['2']);
});

test('recupera dos mensajes pendientes al reiniciar y guarda las respuestas en orden',async t=>{
  const {writeFileSync}=require('node:fs');
  const ai=require('./ia.cjs');
  const folder=mkdtempSync(join(tmpdir(),'simtele-cola-ia-'));
  const statePath=join(folder,'entregas.json');
  const salt='0123456789abcdef0123456789abcdef';
  const hash=scryptSync('prueba',salt,64).toString('hex');
  const config={docente:{role:'docente',salt,hash},alumno:{role:'alumno',salt,hash}};
  const assignments=[2,1].map(order=>({
    id:String(order).padStart(32,'0'),student:'alumno',teacher:'docente',scenario:'ESC-1-02',
    console:true,aiModel:'qwen3:4b',aiDialogue:{phase:'talking',revision:2,queueOrder:order,turns:[
      {role:'assistant',text:'Hola',source:'guion'},{role:'user',text:'Mensaje '+order}
    ]}
  }));
  writeFileSync(statePath,JSON.stringify(assignments));
  const calls=[];
  t.mock.method(ai,'converse',async (_model,_scenario,turns)=>{
    calls.push(turns.at(-1).text);
    return {text:'Respuesta a '+turns.at(-1).text};
  });
  const server=start({statePath,config});
  t.after(async()=>{
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
    rmSync(folder,{recursive:true,force:true});
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const {setTimeout:delay}=require('node:timers/promises');
  const deadline=Date.now()+2000;
  let stored;
  do{
    stored=JSON.parse(readFileSync(statePath,'utf8'));
    if(stored.every(item=>item.aiDialogue.turns.length===3))break;
    await delay(10);
  }while(Date.now()<deadline);
  assert.deepEqual(calls,['Mensaje 1','Mensaje 2']);
  for(const [index,item] of stored.entries()){
    assert.equal(item.aiDialogue.turns.at(-1).text,'Respuesta a Mensaje '+(2-index));
    assert.equal(item.aiDialogue.queueOrder,undefined);
    assert.equal(item.aiDialogue.revision,3);
  }
});
