'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {converse,dialogueFor}=require('./ia.cjs');

test('el modelo recibe el caso y ambos interlocutores y redacta la respuesta',async()=>{
  const turns=[
    {role:'assistant',text:'¿Puede avisar a Elena?'},
    {role:'user',text:'Su hija ya va de camino.'}
  ];
  const answer=await converse('qwen3:4b','ESC-1-02',turns,async(path,payload)=>{
    assert.equal(path,'/api/chat');
    assert.match(payload.messages[0].content,/bañera/);
    assert.deepEqual(payload.messages.slice(1),turns.map(({role,text})=>({role,content:text})));
    assert.equal(payload.think,false);
    return {message:{content:'{"respuesta":"Qué alivio, gracias por avisarme."}'},total_duration:1000000};
  });
  assert.deepEqual(answer,{text:'Qué alivio, gracias por avisarme.',evalMs:1});
  await assert.rejects(converse('gemma3:4b','ESC-6-01',turns,
    async()=>({message:{content:'{"respuesta":[]}'}})),/respuesta inválida/);
  await assert.rejects(converse('modelo-remoto','ESC-6-01',turns),/Piloto no disponible/);
});

test('las prácticas anteriores conservan las intervenciones que llegaron a guardar',()=>{
  const old={aiDialogue:{phase:'done',revision:4,replies:[{text:'Buenos días.',source:'guion'}]}};
  assert.deepEqual(dialogueFor(old),{phase:'done',revision:4,turns:[
    {role:'assistant',text:'Buenos días.',source:'guion'}
  ]});
});

test('el catálogo distingue conversación por terminal, señales sin voz y alarmas simultáneas',async()=>{
  const {pilots,targets,stateFor,withState}=require('./ia.cjs');
  const bank=require('./cases.json');
  const available=Object.keys(bank).filter(scenario=>targets({scenario}).length);
  assert.equal(available.length,76);
  for(const id of ['ESC-1-07','ESC-5-02','ESC-5-04','ESC-8-03','ESC-8-07','ESC-10-04']){
    assert.deepEqual(targets({scenario:id}),[]);
  }
  for(const [id,scenario] of Object.entries(bank)){
    if(scenario.route!=='Agenda')continue;
    assert.ok(pilots[id]?.facts);
    assert.ok(scenario.responses.some(([result])=>result==='Comunicación realizada'));
  }
  const assignment={scenario:'ESC-SIM-02'};
  const [first,second]=targets(assignment);
  assert.equal(first.key,'ESC-4-01');
  assert.equal(second.key,'ESC-2-02');
  const partial=withState(assignment,second,{phase:'talking',revision:1,turns:[]});
  assert.equal(stateFor(partial,first).phase,'waiting');
  assert.equal(stateFor(partial,second).phase,'talking');
  assert.deepEqual(targets({scenario:'ESC-SIM-01'}).map(target=>target.number),[1]);
  await converse('gemma3:4b',second.key,[{role:'user',text:'¿Qué ha observado?'}],async(_path,payload)=>{
    assert.match(payload.messages[0].content,/Antonio Pérez Suárez/);
    assert.match(payload.messages[0].content,/humo en el rellano/);
    assert.doesNotMatch(payload.messages[0].content,/María Rodríguez|Elena/);
    return {message:{content:'{"respuesta":"He visto humo en el rellano."}'}};
  },second.name);
});

test('un error interno del motor permite reintentar con el mismo historial',async()=>{
  const calls=[];
  const turns=[{role:'assistant',text:'Hola.'},{role:'user',text:'¿Me oye bien?'}];
  const response=await converse('gemma3:4b','ESC-6-06',turns,async(path,payload)=>{
    calls.push({path,payload});
    if(calls.length===1)throw Object.assign(new Error('Error interno'),{status:500});
    if(path==='/api/generate')return {done:true};
    return {message:{content:'{"respuesta":"Ahora le oigo con claridad."}'}};
  });
  assert.equal(response.text,'Ahora le oigo con claridad.');
  assert.deepEqual(calls.map(call=>call.path),['/api/chat','/api/generate','/api/chat']);
  assert.deepEqual(calls[1].payload,{model:'gemma3:4b',keep_alive:0});
  assert.deepEqual(calls[0].payload,calls[2].payload);
});
