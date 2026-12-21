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
