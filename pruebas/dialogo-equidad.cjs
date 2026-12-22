'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const {render}=require('../puesto/aula.cjs');
const {evaluar}=require('../puesto/intervenciones.cjs');
const {globalTurno}=require('../puesto/global.cjs');

function abrir(t,modelo,responder){
  const item={id:'practica',scenario:'P2-0',puestoModel:modelo};
  const {window:w}=new JSDOM(render(item,'csrf'),{runScripts:'dangerously',url:'http://localhost/',beforeParse(w){
    delete w.history;
    w.HTMLDialogElement.prototype.close=function(){this.open=false};
    w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
  }});
  t.after(()=>w.close());
  w.fetch=async(_,args)=>args.body.get('action')==='/hablar'?responder():new Response(null,{status:204});
  w.eval('answer(s.queue[0].seq)');
  return {w,async decir(text){
    w.document.querySelector('#speech').value=text;
    await w.eval('send({preventDefault(){}})');
    return w.eval('live().chat.at(-1)[1]');
  }};
}

test('El dolor se comunica igual con guion e IA y activa el mismo contraste',async t=>{
  for(const model of ['', 'qwen3.5:4b']){
    const {w,decir}=abrir(t,model);
    await decir('¿Qué ha pasado?');
    assert.match(await decir('¿Cómo se siente al hablar conmigo?'),/cadera derecha/);
    assert.match(await decir('¿Con quién le gustaría que hablase?'),/Elena/);
    assert.match(await decir('¿Qué quiere que le explique a su hija?'),/caído/);
    const estado=JSON.parse(w.eval('JSON.stringify(s)'));
    estado.finished=true;
    assert.equal(globalTurno(evaluar(estado),true).criticos.length,1);
  }
});

test('El fallo de Ollama permite seguir el diálogo y queda registrado',async t=>{
  const {w,decir}=abrir(t,'qwen3.5:4b',()=>new Response(null,{status:503}));
  await decir('¿Qué ha pasado?');
  assert.match(await decir('¿Qué le preocupa especialmente?'),/levantarme/);
  assert.equal(w.eval('live().fallosIA'),1);
  assert.equal(w.eval('writing'),false);
  assert.match(await decir('¿Dónde le duele?'),/cadera/);
});

test('Una réplica literal de Ollama se sustituye sin perder el turno',async t=>{
  let frase;
  const {w,decir}=abrir(t,'qwen3.5:4b',()=>new Response(frase));
  frase=await decir('¿Qué ha pasado?');
  assert.notEqual(await decir('¿Qué le preocupa especialmente?'),frase);
  assert.equal(w.eval('live().respuestasDescartadas'),1);
});
