'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const {render}=require('../puesto/aula.cjs');

function simular(t,id){
 const {window:w}=new JSDOM(render({scenario:'P2-ESC-'+id,id:'ensayo'},'csrf'),{
   runScripts:'dangerously',url:'http://localhost/',beforeParse(w){
     delete w.history;
     w.HTMLDialogElement.prototype.close=function(){this.open=false};
     w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
   }
 });
 t.after(()=>w.close());
 w.fetch=async()=>new Response(null,{status:204});
 w.eval('answer(s.queue[0].seq)');
 return async texto=>{
   w.document.querySelector('#speech').value=texto;
   await w.eval('send({preventDefault(){}})');
   return w.eval('live().chat.at(-1)[1]');
 };
}

test('El llanto no se convierte en una explicación inventada ante la presión',async t=>{
 const decir=simular(t,'3-08');
 assert.match(await decir('No tengo tiempo, espabile.'),/espere/i);
 const respuesta=await decir('Lo siento, puede continuar.');
 assert.match(respuesta,/puedo seguir/);
 assert.doesNotMatch(respuesta,/familia|pareja|hijo|caída/);
});

test('El acompañamiento respeta la falta de privacidad y los límites del canal',async t=>{
 assert.match(await simular(t,'8-06')('Estoy aquí con usted, tómese su tiempo.'),/voz baja/);
 assert.match(await simular(t,'8-04')('Tómese su tiempo.'),/Nu înțeleg/);
 assert.match(await simular(t,'1-06')('Sin prisa, cuando pueda.'),/respirar/);
 assert.match(await simular(t,'3-12')('Estoy aquí con usted.'),/ayuda ahora/);
});

test('La cortesía no oculta una pregunta concreta y la respuesta no promete movilidad',async t=>{
 const decir=simular(t,'1-02');
 assert.match(await decir('Sin prisa, ¿dónde se encuentra?'),/baño/);
 assert.match(await decir('Póngase de pie, por favor.'),/no puedo levantarme/i);
});

test('La misma indicación provoca reacciones propias de cada situación',async t=>{
 const frase='Tómese su tiempo, aquí sigo.';
 assert.match(await simular(t,'3-03')(frase),/murió mi pareja/);
 assert.match(await simular(t,'3-07')(frase),/qué hora es/i);
 assert.match(await simular(t,'3-10')(frase),/esperando noticias/);
});

test('Se descartan síntomas, causas y cambios de papel ajenos al perfil',()=>{
 const {window:w}=new JSDOM(render({scenario:'P2-ESC-3-06',id:'ensayo'},'csrf'),{
   runScripts:'dangerously',url:'http://localhost/',beforeParse(w){delete w.history}
 });
 try{
   const revisar=w.eval('expresion').revisar;
   const perfil=id=>w.eval('bank').profiles.find(p=>p.id==='ESC-'+id);
   assert.ok(revisar(perfil('3-07'),'Me duele la cabeza.'));
   assert.ok(revisar(perfil('3-06'),'Empezamos a discutir por dinero.'));
   assert.ok(revisar(perfil('3-04'),'Teme quedarse solo.'));
   assert.ok(!revisar(perfil('1-02'),'Me duele la cadera.'));
   assert.ok(!revisar(perfil('3-03'),'Me cuesta estar sola en casa.'));
 }finally{w.close()}
});
