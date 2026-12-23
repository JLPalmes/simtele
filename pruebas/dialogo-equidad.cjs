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

const gemma='gemma4:e2b-it-qat';

test('Gemma conserva la diferencia entre el temor a no levantarse y la incapacidad confirmada',async t=>{
  const {w,decir}=abrir(t,gemma,()=>new Response('No puedo levantarme. Me duele el pecho.'));
  await decir('¿Qué ha pasado?');
  assert.equal(await decir('¿Qué le preocupa más ahora mismo?'),'Me preocupa no poder levantarme.');
  const estado=JSON.parse(w.eval('JSON.stringify(s)'));
  estado.finished=true;
  assert.equal(globalTurno(evaluar(estado),true).criticos.length,0);
  assert.equal(w.eval('live().respuestasDescartadas'),1);
});

test('Gemma evita repetir incluso con otra puntuación y conserva el motivo',async t=>{
  const respuestas=['Me preocupa no poder levantarme.','¡Me preocupa no poder levantarme!'];
  const {w,decir}=abrir(t,gemma,()=>new Response(respuestas.shift()));
  await decir('¿Qué ha pasado?');
  assert.equal(await decir('¿Qué le preocupa?'),'Me preocupa no poder levantarme.');
  assert.equal(await decir('¿Qué le preocupa?'),'Me da miedo no poder levantarme.');
  assert.equal(w.eval('live().respuestasDescartadas'),1);
});

test('Gemma distingue la compañía por voz y la identidad de quien celebra el aniversario',async t=>{
  const {w,decir}=abrir(t,gemma,()=>new Response('Me ayuda a calmarme.'));
  await decir('¿Qué ha pasado?');
  assert.equal(await decir('Me quedo aquí con usted.'),'Me ayuda a calmarme.');
  assert.ok(w.eval("expresion.desviaSentido('Me ha alegrado que se acordaran de mi aniversario.', 'Gracias por recordar nuestro aniversario.')"));
  assert.ok(w.eval("expresion.desviaSentido('Gracias por seguir ahí.', 'Qué alivio que me quede con usted.')"));
});

test('El resumen acepta una petición de ayuda sin dar por hecho el envío',async t=>{
  const {w}=abrir(t,gemma);
  const comprobar=texto=>w.eval("expresion.resumenIncompatible([['Persona','Que me ayuden a levantarme.']],"+JSON.stringify(texto)+")");
  assert.equal(comprobar('Necesito ayuda para levantarme.'),false);
  assert.equal(comprobar('Necesito ayuda para levantarme y ya han enviado al equipo.'),true);
  assert.equal(comprobar('La ayuda está en camino.'),true);
});

test('Gemma admite equivalencias orales y mantiene el tratamiento de usted',t=>{
  const {w}=abrir(t,gemma);
  const ajustar=(apoyo,r)=>w.eval('expresion.ajustarTratamiento('+JSON.stringify(apoyo)+','+JSON.stringify(r)+')');
  assert.equal(ajustar('Gracias por seguir ahí.','Gracias por estar con mí.'),'Gracias por estar conmigo.');
  assert.equal(ajustar('Me ha alegrado que se acordaran de mi aniversario.','Gracias por acordaros de mi aniversario.'),'Gracias por acordarse de mi aniversario.');
  assert.equal(ajustar('Me hace ilusión ver a mi familia.','Me ilusiona ver a mis familias.'),'Me ilusiona ver a mi familia.');
  assert.equal(w.eval("expresion.desviaSentido('Me preocupa no poder levantarme.','Me preocupa no poder ponerme de pie.')"),false);
  assert.equal(w.eval("expresion.desviaSentido('Me preocupa el dolor de la pierna.','Me preocupa que me duela la pierna.')"),false);
});

test('Solo Gemma recibe la intención de una intervención breve y el aviso de repetición',async t=>{
  const responder=require('../puesto/dialogo.cjs');
  const cuerpos=[];
  t.mock.method(global,'fetch',async(_,opciones)=>{
    cuerpos.push(JSON.parse(opciones.body));
    return Response.json({message:{content:'Me da miedo seguir en el suelo.'}});
  });
  const apoyo='Me asusta seguir en el suelo.';
  for(const model of [gemma,'qwen3.5:4b']){
    await responder('/hablar',JSON.stringify({apoyo,repregunta:true,history:[[true,'¿Qué le da miedo?']]}),model,{end(){}});
  }
  assert.equal(cuerpos.length,2);
  assert.ok(!cuerpos[0].messages.at(-1).content.includes(apoyo));
  assert.match(cuerpos[0].messages.at(-1).content,/Reformula brevemente/);
  assert.ok(cuerpos[1].messages.at(-1).content.endsWith(apoyo));
});

test('En las repreguntas se evita atribuir hábitos, presencia o género sin evidencia',t=>{
  const {w}=abrir(t,gemma);
  const sentido=(apoyo,frase)=>w.eval('expresion.desviaSentido('+JSON.stringify(apoyo)+','+JSON.stringify(frase)+')');
  assert.ok(sentido('Me preocupa el dolor de la pierna.','Me tiene muy nervioso este dolor de pierna.'));
  assert.ok(sentido('Gracias por seguir ahí.','Gracias por estar al lado.'));
  assert.ok(sentido('Me ha alegrado que se acordaran de mi aniversario.','Qué bien que me acordara de mi aniversario.'));
  assert.equal(sentido('Me preocupa el dolor de la pierna.','Me inquieta que me duela la pierna.'),false);
  assert.ok(w.eval("expresion.resumenIncompatible([['Persona','Estoy en el suelo.']], 'Estoy en el suelo y me siento mal.')"));
});

test('Gemma recuerda la presión, la disculpa y el aviso sin confirmar llegadas',async t=>{
  const {w,decir}=abrir(t,gemma);
  await decir('¿Qué ha pasado?');
  const tono=w.eval('live().tono');
  assert.match(await decir('Espabile.'),/prisa/);
  assert.match(await decir('Disculpe.'),/mejor/);
  assert.equal(w.eval('live().tension'),-1);
  assert.match(await decir('¿Está en la cocina?'),/pasillo/);
  await decir('He avisado a la ambulancia.');
  assert.match(await decir('¿Qué ha entendido?'),/emergencias/);
  assert.match(await decir('¿Ya ha llegado la ambulancia?'),/no veo|no puedo confirmar/i);
  assert.equal(w.eval('live().tono'),tono);
});

test('Saturación y desconexión tienen contadores distintos y conservan la conversación',async t=>{
  let i=0;
  const {w,decir}=abrir(t,gemma,()=>new Response(null,{status:i++?503:204}));
  await decir('¿Qué ha pasado?');
  const primera=await decir('¿Qué le preocupa?');
  const segunda=await decir('¿Qué le preocupa?');
  assert.notEqual(primera,segunda);
  assert.equal(w.eval('live().respuestasLocales'),1);
  assert.equal(w.eval('live().fallosIA'),1);
  assert.equal(w.eval('live().failed'),false);
});

test('La sexta reformulación simultánea cede al guion y se liberan las plazas',async t=>{
  const responder=require('../puesto/dialogo.cjs');
  let liberar;
  const espera=new Promise(resolve=>{liberar=resolve});
  t.mock.method(global,'fetch',async()=>{
    await espera;
    return Response.json({message:{content:'Me preocupa no poder levantarme.'}});
  });
  const hablar=()=>responder('/hablar',JSON.stringify({apoyo:'Me preocupa no poder levantarme.',history:[[true,'¿Qué le preocupa?']]}),gemma,{
    writeHead(status){this.status=status;return this},end(){return this.status||200}
  });
  const primeras=Array.from({length:5},hablar);
  const sexta=hablar();
  liberar();
  assert.equal(await sexta,204);
  await Promise.all(primeras);
  assert.equal(await hablar(),200);
});
