'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,writeFileSync,readFileSync,rmSync}=require('node:fs');
const {join}=require('node:path');
const {tmpdir}=require('node:os');
const {audioCalls}=require('./audio.cjs');
const {shiftAction}=require('./turno.cjs');
const {readRubric}=require('./evaluation.cjs');
const {start}=require('./server.cjs');

test('el audio distingue fallos de conexión, cortes y ausencia de respuesta y permite recuperar la alarma',()=>{
  const results=[];
  const base={teacher:'docente',student:'alumno'};
  const signals=audioCalls({assignmentFor:id=>({...base,console:id==='alarma'}),
    recordAttempt:(id,outcome)=>results.push([id,outcome])});
  const sdp='v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111';
  const send=(id,role,action,call='')=>signals({role},new URLSearchParams({id,action,call,sdp}));
  let ringing=send('agenda','alumno','offer');
  assert.equal(send('agenda','docente','unanswered',ringing.body.id).body.result,'Sin respuesta');
  ringing=send('agenda','alumno','offer');
  send('agenda','docente','answer',ringing.body.id);
  assert.equal(send('agenda','alumno','end',ringing.body.id).body.result,'Fallo técnico');
  let alarm=send('alarma','docente','offer');
  send('alarma','alumno','answer',alarm.body.id);
  assert.equal(send('alarma','docente','failed',alarm.body.id).body.result,'Fallo técnico');
  alarm=send('alarma','docente','offer');
  assert.equal(alarm.status,200);
  send('alarma','alumno','answer',alarm.body.id);
  send('alarma','alumno','connected',alarm.body.id);
  send('alarma','docente','connected',alarm.body.id);
  assert.equal(send('alarma','alumno','failed',alarm.body.id).body.result,'Comunicación interrumpida');
  assert.deepEqual(results,[['agenda','Sin respuesta'],['agenda','Fallo técnico'],
    ['alarma','Fallo técnico'],['alarma','Comunicación interrumpida']]);
});

test('turno con alarma sobrevenida, agenda aplazada y reanudada, y relevo verificable',()=>{
  let state;
  function step(action,attributes={}){
    const result=shiftAction(state,new URLSearchParams({action,note:'Actuación justificada',...attributes}));
    assert.ok(result, action);
    state=result.state;
    return result;
  }
  assert.equal(shiftAction(state,new URLSearchParams({action:'handover'})),null);
  step('call',{agenda:'retorno'});
  step('finish',{agenda:'retorno'});
  assert.equal(shiftAction(state,new URLSearchParams({action:'call',agenda:'cita'})),null);
  step('alarm',{priority:'Alta',resource:'Contacto autorizado'});
  step('call',{agenda:'cita'});
  step('defer',{agenda:'cita'});
  assert.equal(shiftAction(state,new URLSearchParams({action:'call',agenda:'cita'})),null);
  step('advance');
  assert.equal(state.time,'10:00');
  step('call',{agenda:'cita'});
  step('finish',{agenda:'cita'});
  const {submission}=step('handover',{owner:'Turno siguiente',next:'Hacer seguimiento de bienestar'});
  assert.deepEqual(submission.shift.pending,['Seguimiento de bienestar']);
  assert.ok(submission.shift.events.some(event=>event.type==='Agenda disponible de nuevo'));
});

test('la rúbrica conserva selecciones parciales y admite texto vacío al finalizar',()=>{
  const partial=readRubric(new URLSearchParams({'rubric-comunicacion':'logrado'}),'Entrante');
  assert.equal(partial.valid,true);
  assert.equal(partial.complete,false);
  assert.deepEqual(partial.items.map(item=>item.level),['logrado','','']);
  const review=readRubric(new URLSearchParams({'rubric-comunicacion':'logrado',
    'rubric-alarma':'no-observado','rubric-continuidad':'en-proceso'}),'Entrante');
  assert.equal(review.valid,true);
  assert.equal(review.complete,true);
  assert.ok(review.items.every(item=>item.evidence===''));
});

test('una copia de aula restaura entregas, rúbricas, archivo y guarda el estado anterior',()=>{
  const dir=mkdtempSync(join(tmpdir(),'simtele-copia-'));
  try{
    const origin=join(dir,'origen.json'),dest=join(dir,'destino.json');
    const copy=join(dir,'copia.json'),safety=join(dir,'anterior.json');
    const config={docente:{role:'docente',salt:'0'.repeat(32),hash:'0'.repeat(128)}};
    const item={id:'a'.repeat(32),student:'aula-alumno',teacher:'docente',scenario:'ESC-PRO-01',
      assignedAt:new Date().toISOString(),archivedAt:new Date().toISOString(),
      submission:{result:'Accidental'},review:{feedback:'Revisada',rubric:readRubric(new URLSearchParams(),'Entrante')}};
    writeFileSync(origin,JSON.stringify([item]));
    const one=start({config,statePath:origin,desktop:true});
    one.exportBackup(copy);
    const two=start({config,statePath:dest,desktop:true});
    assert.equal(two.restoreBackup(copy,safety),1);
    assert.deepEqual(JSON.parse(readFileSync(dest,'utf8')),[item]);
    assert.deepEqual(JSON.parse(readFileSync(safety,'utf8')).assignments,[]);
    const broken=join(dir,'invalida.json');
    writeFileSync(broken,JSON.stringify({format:'simtele-aula',version:1,assignments:[item,item]}));
    assert.throws(()=>two.restoreBackup(broken,join(dir,'rechazada.json')),/inválidas/);
    assert.deepEqual(JSON.parse(readFileSync(dest,'utf8')),[item]);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
