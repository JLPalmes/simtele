'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {evaluar,html}=require('../puesto/intervenciones.cjs');
const {globalTurno}=require('../puesto/global.cjs');
const llamada=(id,extra={})=>({id,p:0,code:'E-'+id,person:'Ana',incoming:true,
  profile:'ESC-1-02',chat:[['Ana','Estoy en el suelo y me duele la cadera.']],...extra});
const turno=(calls,extra={})=>({calls,finished:true,...extra});
const global=s=>globalTurno(evaluar(s),s.finished);
const puntos=(v,area)=>v.lineas.find(f=>f.area===area).filas;
test('Solo la entrega señala un riesgo crítico respaldado por la conversación',()=>{
 const s=turno([llamada(0)]);
 assert.equal(global(s).criticos.length,1);
 s.finished=false;
 assert.equal(global(s).criticos.length,0);
 assert.match(global(s).titulo,/provisional/);
 s.finished=true;
 s.calls[0].chat=[['Ana','Hola']];
 assert.equal(global(s).criticos.length,0);
});
test('Una aceptación sanitaria cambia la situación sin dar por acreditada la entrada',()=>{
 const s=turno([llamada(0)],{jobs:[{call:0,p:0,kind:'112',confirmed:1,state:'En camino'}]});
 const v=global(s);
 assert.equal(v.criticos.length,0);
 assert.match(puntos(v,'Continuidad asistencial').join(' '),/presencia/);
});
test('Dos alarmas conservan dos riesgos aunque coincidan titular y descripción',()=>{
 const v=global(turno([llamada(0),llamada(1)]));
 assert.equal(v.criticos.length,2);
 assert.match(v.criticos[1],/INT-0002/);
});
test('Una valoración con varios indicios se agrupa y una rectificación no se penaliza',()=>{
 const a=llamada(0,{eval:{category:'Accidental',priority:'Baja',reason:'sin novedad'}});
 const s=turno([a]);
 const [g]=evaluar(s);
 assert.equal(g.balance.puntos.filter(x=>x.datos.some(d=>d.includes('Valoración'))).length,1);
 assert.match(g.revisar.join(' '),/Prioridad Baja/);
 a.assessments=[a.eval];
 a.eval={category:'Sanitaria',priority:'Alta',reason:'Caída con dolor'};
 s.assessment={corrected:['INT-0001 · Valoración rectificada.']};
 assert.equal(global(s).rectificaciones.length,1);
 assert.doesNotMatch(evaluar(s)[0].revisar.join(' '),/Prioridad Baja/);
});
test('Sin doble cómputo de llamada abierta, informe ausente y aviso de recepción',()=>{
 const a=llamada(0,{outOfOrder:true});
 const s=turno([a],{assessment:{skills:[{call:0,state:'Revisar',area:'Recepción',description:'Se adelantó'},
   {call:0,state:'Revisar',area:'Documentación',description:'Falta informe'}]}});
 assert.doesNotMatch(evaluar(s)[0].revisar.join(' '),/informe/);
 a.end=10;
 assert.equal(evaluar(s)[0].revisar.filter(t=>/registro del cierre/.test(t)).length,1);
 assert.equal(evaluar(s)[0].revisar.filter(t=>/adelantó|prioritaria/.test(t)).length,1);
});
test('Las disculpas se registran aparte y el texto del alumno queda escapado',()=>{
 const a=llamada(0,{incoming:false,chat:[['Puesto 04','Vaya al grano'],['Ana','Espere'],['Puesto 04','Perdone. <img>']]});
 const s=turno([a],{assessment:{prevented:['Intento impedido']}});
 const v=global(s);
 assert.equal(v.rectificaciones.length,1);
 assert.match(puntos(v,'Comunicación')[0],/Sin evidencia/);
 assert.doesNotMatch(html(s,t=>String(t).replaceAll('<','&lt;')),/<img>/);
});

test('Una solicitud sanitaria sin confirmar aporta indicios al mismo riesgo',()=>{
 const s=turno([llamada(0)],{jobs:[{call:0,p:0,kind:'112',state:'Requiere aclaración',question:'¿Dónde está?'}]});
 const [g]=evaluar(s);
 assert.equal(g.balance.puntos.filter(p=>p.area==='Decisiones').length,2);
 assert.equal(global(s).criticos.length,1);
 assert.match(global(s).criticos[0],/Dónde está/);
});
test('Una agenda aplazada y justificada no supone un error por sí misma',()=>{
 const s=turno([llamada(0,{incoming:false,task:0,chat:[],end:20,report:{state:'Aplazada',resultado:'Sin respuesta'}})],
   {t:30,assessment:{skills:[{area:'Agenda',call:0,state:'Contrastar',description:'Sin respuesta'}]},tasks:[{id:0,p:0,state:'Aplazada',due:55,type:'Seguimiento'}]});
 assert.match(puntos(global(s),'Decisiones')[0],/Aplazada/);
 assert.equal(evaluar(s)[0].revisar.length,0);
});
test('Un reintento acreditado resuelve el objetivo anterior de esa misma agenda',()=>{
 const s=turno([llamada(0,{incoming:false,task:0,chat:[],end:20,report:{state:'Pendiente'},objectiveReview:'Falta el objetivo'}),
   llamada(1,{incoming:false,task:0,chat:[],end:50,report:{state:'Realizada'},semantic:{estado:'Cumplido'}})],
   {assessment:{skills:[{area:'Agenda',call:0,state:'Contrastar',description:'Falta el objetivo'}],corrected:['E-0 → E-1 · Objetivo acreditado']}});
 assert.equal(evaluar(s)[0].revisar.length,0);
 assert.equal(global(s).rectificaciones.length,1);
 s.calls[1].task=1;
 assert.equal(evaluar(s)[0].revisar.length,1);
});
