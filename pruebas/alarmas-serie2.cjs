'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {evaluar,contrastar}=require('../puesto/alarmas.js');
const intervenciones=require('../puesto/intervenciones.cjs');
const {profiles}=require('../puesto/banco.json');
const perfil=id=>profiles.find(p=>p.id==='ESC-'+id);
const crear=(frase,extra={})=>({id:0,p:0,incoming:true,person:'Ana',code:'E-01',start:10,end:150,
  chat:[['Canal',frase]],spoken:true,eval:{category:'Sanitaria',priority:'Alta',reason:'Caída con dolor'},
  report:{summary:'Solicitada asistencia.'},...extra});
const filas=(a,recursos=[],agendas=[],otras=[],fin=true)=>evaluar(a,profiles.find(p=>p.id===a.profile),{llamadas:[a,...otras],recursos,agendas},fin);
const pendientes=rows=>rows.filter(r=>['Contrastar','Revisar'].includes(r.state)).map(r=>r.area);
const recurso={p:0,call:0,kind:'112',confirmed:30,state:'En camino'};
const alarma=()=>crear('Me he caído y me duele la cadera.');
const agenda={origin:'E-01',type:'Seguimiento',goal:'Comprobar evolución',state:'Aplazada',p:0};

test('Contrasta las 59 alarmas del banco y excluye las 12 agendas',()=>{
 const casos=profiles.filter(x=>x.route==='Entrante');
 assert.equal(casos.length,59);
 for(const p of casos){
   const a=crear(p.responses[0][1],{profile:p.id,eval:{category:p.responses[0][0],priority:p.priority,reason:p.title}});
   assert.deepEqual(contrastar(a,p),[],p.id);
   if(['Alta','Crítica'].includes(p.priority))assert.match(contrastar(a,p,{...a.eval,priority:'Baja'}).join(' '),/Prioridad/,p.id);
   assert.deepEqual(filas({...a,incoming:false,task:0}),[]);
 }
});

test('El saludo y la hipótesis del operador no acreditan la demanda oculta',()=>{
 const a=crear('Hola, ¿me oye?',{profile:'ESC-1-05',eval:{priority:'Baja',category:'Información'}});
 a.chat.push(['Puesto 04','¿Le duele el pecho?']);
 assert.deepEqual(contrastar(a,perfil('1-05')),[]);
 assert.deepEqual(pendientes(filas(a)),['Exploración']);
 a.chat.push(['Ana','Tengo un dolor fuerte en el pecho.']);
 assert.equal(contrastar(a,perfil('1-05')).length,2);
 assert.match(JSON.stringify(filas(a)),/Tengo un dolor/);
 a.assessments=[a.eval];a.eval={category:'Sanitaria',priority:'Crítica',reason:'Dolor torácico'};
 assert.ok(!pendientes(filas(a)).includes('Valoración'));
 assert.ok(filas(a).some(x=>x.area==='Reevaluación'));
});

test('Llegar al portal, abrir, entrar y asumir la atención son hechos distintos',()=>{
 const a=alarma();a.report.resultado='Atención presencial';
 const j={...recurso,state:'En portal',arrived:70};
 a.facts=[{kind:'acceso',text:'Apertura confirmada',time:80}];
 assert.deepEqual(pendientes(filas(a,[j],[agenda])),['Acceso','Continuidad','Cierre','Comunicación']);
 a.facts.push({kind:'recurso',text:'Entrada confirmada',time:120});
 assert.deepEqual(pendientes(filas(a,[j],[agenda])),['Continuidad']);
 a.facts.push({kind:'asistencia',time:130});
 assert.deepEqual(pendientes(filas(a,[{...j,state:'Finalizado'}],[agenda])),[]);
 assert.deepEqual(pendientes(filas(a,[j],[{...agenda,state:'Cancelada'}])),['Seguimiento']);
 a.facts.forEach(f=>f.time+=500);
 assert.ok(pendientes(filas(a,[j],[agenda])).includes('Cierre'));
});

test('Acepta órdenes distintos, no acredita una promesa ni confunde apertura con respuesta sanitaria',()=>{
 const a=alarma();
 a.chat.push(['Puesto 04','Ya he avisado al 112.']);
 const um={...recurso,kind:'UM-02',state:'En vivienda'};
 assert.ok(pendientes(filas(a,[um])).includes('Decisiones'));
 assert.ok(pendientes(filas(a,[{...recurso,confirmed:null,question:'¿Dónde?'}])).includes('Movilización'));
 a.facts=[{kind:'asistencia',time:120}];
 for(const js of [[um,recurso],[recurso,um]])assert.deepEqual(pendientes(filas(a,js,[agenda])),[]);
});

test('Silencio, teléfono sin contestar, bienestar confirmado y comunicación recuperada',()=>{
 const a=crear('[No se escucha respuesta.]',{silent:true,spoken:false,eval:{category:'Sin respuesta',priority:'Alta'},report:{resultado:'Sin respuesta',summary:'No contesta.'}});
 const c={id:1,caseId:0,code:'S-02',p:0,contact:0,ringing:true,outcome:'Sin respuesta'};
 assert.deepEqual(pendientes(filas(a,[],[],[c])),['Comprobación']);
 assert.deepEqual(pendientes(filas(a,[],[],[c],false)),[]);
 c.facts=[{kind:'bienestar',source:'Familiar',text:'Estoy con ella. Está bien.'}];
 assert.deepEqual(pendientes(filas(a,[],[],[c])),[]);
 assert.deepEqual(pendientes(filas(a,[],[],[{recheck:0,spoken:true,disclosed:true,code:'S-03'}])),[]);
 assert.doesNotMatch(JSON.stringify(filas(a,[],[],[c])),/incidencia/i);
});

test('Una asistencia y una agenda de otra intervención no resuelven la actual',()=>{
 const a=alarma(),b={...alarma(),id:1,code:'E-02'};
 const s={finished:true,calls:[a,b],people:[{care:true}],jobs:[{...recurso,state:'Atención asumida'}],tasks:[agenda]};
 const [uno,dos]=intervenciones.evaluar(s);
 assert.match(JSON.stringify(uno),/Atención presencial confirmada/);
 assert.doesNotMatch(JSON.stringify(dos),/Atención presencial confirmada|Comprobar evolución/);
 assert.match(JSON.stringify(dos.revisar),/respuesta sanitaria/);
});

test('Una pulsación involuntaria necesita comprobación y una prueba admite dos clasificaciones',()=>{
 const a=crear('Pulsé sin querer.',{eval:{category:'Accidental',priority:'Baja'}});
 assert.deepEqual(pendientes(filas(a)),['Bienestar']);
 a.chat.push(['Ana','Estoy bien.']);
 assert.deepEqual(pendientes(filas(a)),[]);
 assert.deepEqual(contrastar(a,perfil('4-02'),{...a.eval,category:'Técnica'}),[]);
});

test('No exige cerrar una avería de voz con informe automático ni da por hecha la reparación',()=>{
 const a=crear('Me sale un aviso de batería baja.',{profile:'ESC-5-01',eval:{priority:'Media',category:'Técnica'}});
 assert.ok(pendientes(filas(a)).includes('Decisiones'));
 const orden={...recurso,kind:'Servicio técnico',state:'Orden aceptada'};
 assert.deepEqual(pendientes(filas(a,[orden])),[]);
 assert.doesNotMatch(JSON.stringify(filas(a,[orden])),/reparación realizada|presencial/);
});

test('El aviso de demora y las llaves solicitadas no acreditan el acceso',()=>{
 const a=alarma(),j={...recurso,kind:'UM-02',delay:true,take:true};
 const rows=filas(a,[j]);
 assert.match(JSON.stringify(rows),/llaves en custodia/);
 assert.ok(pendientes(rows).includes('Acceso'));
 assert.ok(pendientes(rows).includes('Continuidad'));
 j.updated=50;
 assert.ok(!pendientes(filas(a,[j])).includes('Continuidad'));
});

test('Un corte recuperado no equivale a silencio inicial y se conserva la comprobación',()=>{
 const a=alarma();a.lost=true;
 assert.match(JSON.stringify(filas(a)),/Canal interrumpido/);
 a.checked='S-02';
 assert.doesNotMatch(JSON.stringify(filas(a,[],[],[{recheck:0,spoken:true,code:'S-02'}])),/Canal interrumpido/);
});

test('Una negación no justifica dar por comprobado el bienestar',()=>{
 const a=crear('He pulsado sin querer, pero no estoy bien.',{eval:{category:'Accidental',priority:'Baja'}});
 assert.ok(pendientes(filas(a)).includes('Bienestar'));
});

test('La petición de reformular no aporta evidencia de valoración',()=>{
  const a=crear('¿Puede preguntármelo de otra forma?');
  const filas=evaluar(a,perfil('1-02'),{llamadas:[a],agendas:[],recursos:[]},true);
  assert.doesNotMatch(JSON.stringify(filas),/preguntármelo/);
});

test('La ubicación intercalada conserva el riesgo de caída y respeta negaciones',()=>{
  const {riesgoExpresado}=require('../puesto/alarmas.js');
  for(const frase of ['Estoy en el suelo del baño.', 'Estoy en el baño, en el suelo.', 'Estoy en la cocina en el suelo.']){
    assert.equal(riesgoExpresado(crear(frase+' Me duele una pierna.')),true,frase);
    assert.equal(riesgoExpresado(crear('No '+frase.toLowerCase()+' Me duele una pierna.')),false,frase);
    assert.equal(riesgoExpresado(crear(frase+' No me duele nada.')),false,frase);
  }
});
