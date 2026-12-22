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

test('La escucha activa admite una respuesta espontánea y preserva los datos de la caída',async t=>{
  const {decir}=abrir(t,'qwen3.5:4b',()=>new Response('Le agradezco que siga al habla.'));
  await decir('¿Qué ha pasado?');
  assert.equal(await decir('Tómese su tiempo. Le sigo escuchando.'),'Le agradezco que siga al habla.');
  assert.match(await decir('¿Cómo se siente?'),/cadera/);
});

test('Se descartan lugares inventados y cambios de papel en una paráfrasis',async t=>{
  const respuestas=['No puedo levantarme del sofá.','Ahora mismo le ayudo a ponerse en pie.'];
  const {w,decir}=abrir(t,'qwen3.5:4b',()=>new Response(respuestas.shift()));
  await decir('¿Qué ha pasado?');
  assert.equal(await decir('¿Qué le preocupa ahora?'),'Me preocupa no poder levantarme.');
  assert.equal(await decir('¿Qué le gustaría que hiciera ahora?'),'Necesito ayuda para levantarme.');
  assert.equal(w.eval('live().respuestasDescartadas'),2);
});

test('Un resumen no puede confirmar una ambulancia que nadie ha mencionado',async t=>{
  const {w,decir}=abrir(t,'qwen3.5:4b',()=>new Response('La ambulancia está en camino.'));
  await decir('¿Qué ha pasado?');
  assert.equal(await decir('¿Qué ha entendido de lo que hemos hablado hasta ahora?'),'¿Me lo puede aclarar, por favor?');
  assert.equal(w.eval('live().respuestasDescartadas'),1);
});

test('El resumen puede conservar los hechos ya comunicados sin repetir la ficha',async t=>{
  const frase='He entendido que me he caído en el pasillo y me duele la cadera.';
  const {w,decir}=abrir(t,'qwen3.5:4b',()=>new Response(frase));
  await decir('¿Qué ha pasado?');
  await decir('¿Dónde le duele exactamente?');
  assert.equal(await decir('¿Qué ha entendido de lo que hemos hablado hasta ahora?'),frase);
  assert.equal(w.eval('live().respuestasDescartadas||0'),0);
});

test('El apoyo de escucha no admite tuteo ni referencias al chat',async t=>{
  const respuestas=['Gracias por quedarte.','Gracias por acompañarme en el chat.'];
  const {w,decir}=abrir(t,'qwen3.5:4b',()=>new Response(respuestas.shift()));
  await decir('¿Qué ha pasado?');
  assert.equal(await decir('Me quedo aquí con usted.'),'Gracias por seguir ahí.');
  assert.equal(await decir('Tómese su tiempo.'),'Me tranquiliza oír su voz.');
  assert.equal(w.eval('live().respuestasDescartadas'),2);
});

test('Se admite la paráfrasis de dolor de Ministral solo con evidencia previa',async t=>{
  const frase='Que me he caído en el pasillo y tengo dolor en la cadera derecha, por lo que no puedo levantarme.';
  const {decir}=abrir(t,'qwen3.5:4b',()=>new Response(frase));
  await decir('¿Qué ha pasado?');
  assert.equal(await decir('¿Qué ha entendido?'),'¿Me lo puede aclarar, por favor?');
  await decir('¿Qué le impide ponerse de pie?');
  assert.equal(await decir('¿Qué ha entendido?'),frase);
});

test('La caída actual no se convierte en una dificultad habitual',async t=>{
  const {decir}=abrir(t,'qwen3.5:4b',()=>new Response('Pues, me cuesta mucho levantarme por las mañanas.'));
  await decir('¿Qué ha pasado?');
  assert.equal(await decir('¿Hay algo que le preocupe especialmente?'),'Me preocupa no poder levantarme.');
});
