'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {evaluar,html}=require('../puesto/intervenciones.cjs');
const llamada=(id,extra={})=>({id,caseId:id,p:0,code:'E-'+id,person:'Ana',incoming:true,start:37000,end:37100,chat:[],...extra});
const texto=g=>JSON.stringify(g);

test('Una alarma agrupa el contacto y el seguimiento, sin mezclar otra alarma del mismo titular',()=>{
 const s={calls:[llamada(0),llamada(1,{caseId:0,contact:0,source:'Aviso',person:'Elena'}),llamada(2),
   llamada(3,{caseId:0,task:0,source:'Seguimiento'})],
   jobs:[{call:1,p:0,kind:'Bomberos',state:'En portal'},{call:2,p:0,kind:'112',state:'En camino'}],
   tasks:[{p:0,id:0,origin:'E-0',type:'Seguimiento',state:'Aplazada',tries:[3]}]};
 const [a,b]=evaluar(s);
 assert.match(texto(a),/Elena/);
 assert.match(texto(a),/Bomberos/);
 assert.match(texto(a),/Aplazada/);
 assert.doesNotMatch(texto(a),/112/);
 assert.doesNotMatch(texto(b),/Elena|Bomberos|Aplazada/);
 assert.match(texto(b),/112/);
});

test('El portal y la apertura no acreditan atención en la vivienda',()=>{
 const s={calls:[llamada(0,{facts:[{kind:'acceso',text:'Apertura confirmada'}]})],
 jobs:[{p:0,call:0,kind:'UM-02',state:'En portal',arrived:37300}]};
 const [g]=evaluar(s);
 assert.match(texto(g.revisar),/En portal/);
 assert.match(texto(g),/Apertura confirmada/);
 assert.doesNotMatch(texto(g),/Entrada confirmada|Atención asumida/);
});

test('Una orden técnica no exige informe manual ni valoración de llamada',()=>{
 const s={finished:true,calls:[llamada(0,{tech:true})],jobs:[{call:0,p:0,kind:'Servicio técnico',state:'Orden aceptada'}]};
 assert.deepEqual(evaluar(s)[0].revisar,[]);
 assert.match(texto(evaluar(s)),/Orden aceptada/);
});

test('La consulta de otra persona y las alarmas de otros puestos quedan fuera',()=>{
 const s={calls:[llamada(0),llamada(1,{automatic:true}),llamada(2,{caseId:0,p:1,consultas:[{t:30,apartado:'Vivienda'}]})]};
 const grupos=evaluar(s);
 assert.equal(grupos.length,2);
 assert.doesNotMatch(texto(grupos[0]),/Vivienda/);
 assert.match(texto(grupos[1]),/Vivienda/);
});

test('Una agenda no realizada se conserva como agenda y admite reintentos',()=>{
 const a=llamada(0,{incoming:false,task:0,report:{resultado:'Sin respuesta'}});
 const s={t:100,calls:[a],tasks:[{id:0,p:0,due:90,type:'Cita',state:'Aplazada',tries:[0],records:[{action:'Aplazar',reason:'Sin respuesta'}]}]};
 assert.match(texto(evaluar(s)),/Agenda vencida/);
 assert.doesNotMatch(texto(evaluar(s)),/incidencia|Solicitud/);
 s.tasks[0].due=120;
 assert.deepEqual(evaluar(s)[0].revisar,[]);
});

test('El análisis conserva las rectificaciones y escapa texto sin cambiar la entrega',()=>{
 const s={finished:true,calls:[llamada(0,{chat:[['Puesto 04','<b>Vaya al grano</b>'],['Ana','Espere'],['Puesto 04','Perdone.']],report:{summary:'<img>'}})],
 assessment:{skills:[{call:0,state:'Revisar',area:'Valoración',description:'Revisar prioridad'}],flags:['E-0 · Revisar si procede agendar seguimiento']}};
 const copia=JSON.stringify(s);
 const out=html(s,x=>String(x).replaceAll('<','&lt;').replaceAll('>','&gt;'));
 assert.match(out,/Rectificación/);
 assert.match(out,/Revisar prioridad/);
 assert.match(out,/agendar seguimiento/);
 assert.doesNotMatch(out,/<img>|<b>Vaya/);
 assert.equal(JSON.stringify(s),copia);
});

test('La propuesta del alumno se distingue del estado de agenda y no duplica el criterio',()=>{
 const s={finished:true,calls:[llamada(0,{incoming:false,task:0,semantic:{estado:'Revisar',motivo:'Verificar el objetivo',origen:'Comprobación sin modelo'},report:{attempted:'Se indicó Realizada sin acreditar el objetivo',state:'Pendiente'}})],
 assessment:{flags:['E-0 · SIM-1 · Verificar el objetivo'],skills:[{call:0,area:'Agenda',state:'Contrastar',description:'Verificar el objetivo'}]}};
 const [g]=evaluar(s);
 assert.equal(g.revisar.length,1);
 assert.match(texto(g),/Se indicó Realizada.*Estado guardado · Pendiente/);
 assert.match(texto(g),/Comprobación sin modelo/);
});
