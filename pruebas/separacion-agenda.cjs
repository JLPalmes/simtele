'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const {render,detail}=require('../puesto/aula.cjs');
const criteria=require('../puesto/criterios-agenda.cjs');
const {profiles}=require('../puesto/banco.json');

test('Cada agenda del banco dispone de un criterio específico',()=>{
  const keys=profiles.filter(x=>x.route==='Agenda').map(x=>x.id);
  assert.deepEqual(Object.keys(criteria).sort(),keys.sort());
  assert.equal(new Set(Object.values(criteria)).size,keys.length);
});

test('El evaluador no puede reemplazar la voz del personaje ni modificar su historial',async t=>{
  const item={id:'agenda',scenario:'P2-ESC-6-03',puestoModel:'prueba'};
  const dom=new JSDOM(render(item,'csrf'),{runScripts:'dangerously',url:'http://localhost/',beforeParse(w){
    // JSDOM reserva history e implementa solo una parte de HTMLDialogElement.
    delete w.history;
    w.HTMLDialogElement.prototype.close=function(){this.open=false};
    w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
  }});
  const w=dom.window;
  t.after(()=>w.close());
  const messages=[];
  let fail=false,consultas=0;
  w.fetch=async (url,{body})=>{
    const action=body.get('action');
    if(action==='/hablar'){
      messages.push(JSON.parse(body.get('body')).history);
      return new Response('No sé la hora exacta.');
    }
    if(action==='/interpretar'){
      consultas++;
      if(fail)throw Error('Ollama no disponible');
      return Response.json({estado:'Contradictorio',motivo:'Solo valoración',pregunta:'¿Pregunta del evaluador?'});
    }
    return new Response(null,{status:204});
  };
  w.eval('dial()');
  async function say(text){
    w.document.querySelector('#speech').value=text;
    await w.eval('send({preventDefault(){}})');
    return w.eval('live().chat.at(-1)[1]');
  }
  assert.equal(await say('¿Me oye?'),'Sí, le oigo.');
  assert.equal(w.eval('live().semantic.estado'),'Revisar');
  assert.equal(consultas,0);
  // El docente también puede asignar una agenda personalizada ajena al banco.
  w.eval("s.tasks[live().task].profile=null;s.tasks[live().task].type='Encargo';s.tasks[live().task].goal='Encargo personalizado'");

  await say('Le llamo por su aniversario.');
  assert.equal(await say('¿Tiene la hora exacta anotada?'),'No sé la hora exacta.');
  assert.ok(messages.length);
  assert.ok(consultas>0);
  assert.equal(w.eval('live().semantic.estado'),'Contradictorio');
  assert.doesNotMatch(JSON.stringify(messages),/evaluador|Solo valoración/);
  assert.doesNotMatch(w.document.querySelector('#chat').textContent,/evaluador|Solo valoración/);
  const state=JSON.parse(w.eval('JSON.stringify(s)'));
  state.assessment={skills:[],flags:[],prevented:[],corrected:[]};
  assert.match(detail(state,String),/Valoración de agenda.*Solo valoración/);
  fail=true;
  assert.equal(await say('Adiós'),'Gracias por atenderme. Hasta luego.');
  assert.equal(w.eval('live().semantic.estado'),'Revisar');
});

test('Ollama recibe el criterio del perfil y solo los recursos pueden devolver preguntas',async t=>{
  const responder=require('../puesto/dialogo.cjs');
  const requests=[];
  t.mock.method(globalThis,'fetch',async(url,{body})=>{
    requests.push(JSON.parse(body));
    return Response.json({message:{content:JSON.stringify({estado:'Incompleto',motivo:'Falta información',pregunta:'¿Dónde?'})}});
  });
  async function run(data){
    let output;
    await responder('/interpretar',JSON.stringify(data),'modelo',{
      setHeader(){},end(text){output=JSON.parse(text)}
    });
    return output;
  }
  for(const [perfil,criterion] of Object.entries(criteria)){
    const result=await run({tipo:'agenda',perfil});
    const payload=requests.at(-1);
    assert.ok(payload.messages[0].content.includes(criterion));
    assert.deepEqual(payload.format.required,['estado','motivo']);
    assert.equal(result.pregunta,undefined);
  }
  assert.equal((await run({tipo:'recurso'})).pregunta,'¿Dónde?');
});
