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
