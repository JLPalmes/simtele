'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const {render}=require('../puesto/aula.cjs');

function abrir(t,id,state){
  const item={id:'practica',scenario:'P2-ESC-'+id};
  if(state)item.draft={revision:1,state};
  const {window:w}=new JSDOM(render(item,'csrf'),{runScripts:'dangerously',url:'http://localhost/',beforeParse(w){
    delete w.history;
    w.HTMLDialogElement.prototype.close=function(){this.open=false};
    w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
  }});
  t.after(()=>w.close());
  w.fetch=async()=>new Response(null,{status:204});
  if(!state)w.eval(id.startsWith('6-')?'dial()':'answer(s.queue[0].seq)');
  return {w,async decir(text){
    w.document.querySelector('#speech').value=text;
    await w.eval('send({preventDefault(){}})');
    return w.eval('live().chat.at(-1)[1]');
  }};
}

for(const [id,apoyo] of [['8-05','vecina'],['8-08','persona que vive conmigo']]){
  test('Tras el relevo habla la titular en '+id,async t=>{
    const {w,decir}=abrir(t,id);
    const nombre=w.eval('live().person');
    assert.equal(w.eval('memoriaDialogo.historial(live()).length'),1);
    assert.ok((await decir('¿Con quién estoy hablando?')).includes(nombre));
    assert.ok((await decir('¿Se encuentra acompañada?')).includes(apoyo));
    assert.ok((await decir('¿Cuál es su nombre?')).includes(nombre));
  });
}

test('El aviso se conserva al reabrir, admite rectificaciones y no implica llegada',async t=>{
  const {w,decir}=abrir(t,'1-02');
  assert.match(await decir('¿Cómo se llama su hija?'),/mi hija se llama Elena/i);
  assert.match(await decir('¿Desea que avise a su hija?'),/avise a mi hija/);
  for(let i=0;i<10;i++)await decir('¿Me oye bien?');
  const state=JSON.parse(w.eval('serializeClassroomState()'));
  const {decir:seguir,w:otra}=abrir(t,'1-02',state);
  assert.match(await seguir('¿En qué quedamos?'),/usted iba a avisar a mi hija/);
  await seguir('¿Ya he avisado a Elena?');
  assert.equal(otra.eval('live().acuerdos.hija.estado'),'oferta aceptada');
  await seguir('Ya he avisado a Elena.');
  assert.match(await seguir('¿En qué quedamos?'),/ya se había ocupado/);
  assert.match(await seguir('¿Está Elena ya aquí?'),/no está aquí/);
  await seguir('Rectifico, todavía no he avisado a Elena.');
  assert.match(await seguir('¿Quién se encarga de avisar a mi hija?'),/pendiente/);
  assert.equal(w.eval('live().acuerdos.hija.estado'),'oferta aceptada');
});

test('El rechazo y el compromiso de comprobar una cita son independientes',async t=>{
  const {w}=abrir(t,'6-01');
  const rechazo={chat:[]};
  const consultar=q=>w.eval('memoriaDialogo').acuerdo(rechazo,w.eval('norm')(q),'ESC-6-01');
  assert.match(consultar('¿Quiere que llame a su hija?'),/no hace falta/);
  const cita=abrir(t,'6-02');
  await cita.decir('Voy a comprobar la fecha de su cita.');
  assert.match(await cita.decir('¿Qué le prometí?'),/usted iba a comprobar la cita/);
  assert.match(consultar('¿Qué acordamos?'),/no hacía falta/);
});

test('Los datos desconocidos y el acceso limitado a la conversación se respetan con IA',async t=>{
  const {w}=abrir(t,'1-02');
  const {profiles}=require('../puesto/banco.json');
  for(const [id,pregunta,esperado] of [
    ['1-11','¿En qué mano se hizo la herida, izquierda o derecha?',/solo le he dicho.*mano/i],
    ['1-11','¿En qué zona tiene el corte?',/en la mano/i],
    ['6-10','¿Le cuesta ponerse su pulsador?',/ponérmelo/],
    ['2-09','¿Tiene libertad para hablar ahora mismo?',/unos minutos/],
    ['2-02','¿Sabe si el humo sale de la cocina?',/no sé dónde/i],
    ['8-06','¿Puede hablar con libertad?',/voz baja.*no/i]
  ]){
    const perfil=profiles.find(p=>p.id==='ESC-'+id);
    const respuesta=w.eval('relatoPerfil').respuesta({chat:[]},perfil,w.eval('norm')(pregunta),true);
    assert.match(respuesta,esperado);
    assert.doesNotMatch(respuesta,/derecha|izquierda|muñeca|en el terminal/i);
  }
});

test('Distingue recepción, intento fallido y rectificación sin perder la devolución',async t=>{
  const {w,decir}=abrir(t,'1-02');
  await decir('He llamado a Elena pero no ha respondido.');
  assert.match(await decir('¿Recuerda el aviso a Elena?'),/no obtuvo respuesta/);
  await decir('Ya he avisado a Elena y volveré a llamarle a las 16:30.');
  assert.match(await decir('¿Recuerda si Elena recibió el aviso?'),/No sé si recibió/);
  await decir('Elena me ha confirmado la recepción.');
  assert.match(await decir('¿Qué gestiones quedaron pendientes?'),/Elena ya recibió.*16:30/);
  await decir('Rectifico, todavía no he avisado a Elena.');
  assert.match(await decir('¿En qué quedamos?'),/pendiente.*16:30/);
  assert.equal(w.eval('live().acuerdos.hija.recepcion'),false);
  assert.equal(w.eval('memoriaDialogo.contexto({chat:[]})'),'');
});

test('El aviso al 112 permite hablar de incertidumbre sin inventar una ambulancia',async t=>{
  const {w,decir}=abrir(t,'1-05');
  const descarta=r=>w.eval('expresion').revisar(w.eval('profileOf(live())'),r,w.eval('live()'));
  const duda='No sé si viene una ambulancia.';
  assert.equal(descarta(duda),true);
  await decir('Hemos avisado al 112 y nos han confirmado el aviso.');
  assert.equal(descarta(duda),false);
  assert.equal(descarta('Ya viene una ambulancia.'),true);
  assert.equal(descarta(duda+' Ya está la ambulancia aquí.'),true);
  assert.equal(descarta(duda+' Me llevan al hospital.'),true);
  assert.match(await decir('¿Recuerda el aviso al 112 y el desplazamiento?'),/112 ya recibió.*No sé si viene/);
});

test('Una pregunta o una conjetura no acredita recepción ni cambia otros destinatarios',async t=>{
  const {w,decir}=abrir(t,'1-02');
  await decir('Ya he avisado a Elena.');
  await decir('Voy a avisar a la unidad móvil.');
  const antes=w.eval('JSON.stringify(live().acuerdos)');
  await decir('Respecto a Elena, ¿ya he avisado a mi contacto?');
  await decir('No sé si Elena recibió el aviso.');
  await decir('Quizás Elena recibió el aviso.');
  assert.equal(w.eval('JSON.stringify(live().acuerdos)'),antes);
  await decir('Elena recibió el aviso.');
  assert.equal(w.eval('live().acuerdos.hija.recepcion'),true);
  assert.equal(w.eval('live().acuerdos["unidad móvil"].estado'),'comprometida');
});

test('El historial recortado no borra el aviso ni el compromiso en el contexto de la IA',async t=>{
  const {w,decir}=abrir(t,'3-01');
  await decir('Ya he avisado a su contacto.');
  await decir('Volveré a llamarle más tarde.');
  for(let i=0;i<10;i++)await decir('¿Me oye?');
  assert.doesNotMatch(w.eval('JSON.stringify(memoriaDialogo.historial(live()).slice(-18))'),/avisado|Volveré/);
  assert.match(w.eval('context(live())'),/operador.*avisar a mi contacto.*operador quedó en volver a llamarme/);
  assert.match(await decir('¿Qué gestiones quedaron hechas y cuáles pendientes?'),/ocupado de avisar.*volver a llamarme/);
});

test('Una duda del operador no crea un aviso ni una confirmación',t=>{
  const {w}=abrir(t,'1-02');
  const a={chat:[]};
  const acordar=q=>w.eval('memoriaDialogo').acuerdo(a,w.eval('norm')(q),'ESC-1-02');
  acordar('No sé si hemos avisado a Elena.');
  assert.equal(a.acuerdos,undefined);
  acordar('He avisado a su hija.');
  assert.match(acordar('¿Recuerda si Elena recibió el aviso?'),/No sé si recibió/);
  acordar('No recuerdo si Elena ha recibido el aviso.');
  assert.equal(a.acuerdos.hija.recepcion,false);
});
