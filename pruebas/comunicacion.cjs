'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {evaluar}=require('../puesto/comunicacion.cjs');
const {detail}=require('../puesto/aula.cjs');
const {create}=require('../puesto/supervision.cjs');
const op=texto=>['Puesto 04',texto];
const voz=texto=>['Ana',texto];
const llamada=(...chat)=>({p:0,id:0,code:'E-001',person:'Ana',incoming:true,chat});
const estado=a=>({calls:[a],tasks:[],jobs:[],log:[],assessment:{flags:[],prevented:[],corrected:[],skills:[]}});

test('La presión y su rectificación tienen citas y turnos distintos',()=>{
 const a=llamada(voz('Deme un momento.'),op('No tengo todo el día.'),voz('Espere.'),op('Disculpe, tómese su tiempo.'));
 const [presion,apoyo]=evaluar(a,estado(a));
 assert.equal(presion.tema,'Petición de pausa');
 assert.equal(presion.contexto,a.chat[0][1]);
 assert.equal(presion.texto,a.chat[1][1]);
 assert.deepEqual(presion.revision,{turno:2,texto:a.chat[3][1]});
 assert.equal(apoyo.tipo,'Acertado');
});

test('El análisis no atribuye frases de la persona ni del canal al alumno',()=>{
 const a=llamada(voz('No es para tanto.'),['Canal','Dese prisa.'],op('No hay prisa. Le escucho.'));
 assert.deepEqual(evaluar(a,estado(a)).map(n=>n.tipo),['Acertado']);
 for(const cambio of [{automatic:true},{tech:true},{contact:0}])
   assert.deepEqual(evaluar({...a,...cambio},estado(a)),[]);
});

test('Identificación por terminal y relevo de interlocutor se distinguen',()=>{
 const a=llamada(op('¿Quién es usted?'));
 assert.equal(evaluar(a,estado(a))[0].tema,'Identificación por terminal');
 for(const cambio of [{incoming:false},{profile:'ESC-8-05'},{profile:'ESC-8-08'},{other:true}])
   assert.deepEqual(evaluar({...a,...cambio},estado(a)),[]);
});

test('Se distingue una pregunta múltiple de una garantía injustificada',()=>{
 const a=llamada(op('¿Dónde está? ¿Qué nota?'),op('Seguro que no es nada.'),op('No puedo garantizar un plazo.'));
 assert.deepEqual(evaluar(a,estado(a)).map(n=>n.tema),['Forma de preguntar','Seguridad sin confirmar']);
});

test('Se contrasta con la respuesta anterior y se conserva la rectificación',()=>{
 const a=llamada(voz('Sigo en el suelo.'),op('Entonces ya está de pie.'),voz('No.'),op('Rectifico, continúa en el suelo.'));
 const [n]=evaluar(a,estado(a));
 assert.equal(n.contexto,'Sigo en el suelo.');
 assert.equal(n.revision.turno,2);
 assert.equal(n.tipo,'Contrastar');
});

test('Un ofrecimiento, una hipótesis y una negación no son compromisos',()=>{
 const a=llamada(op('¿Quiere que llame al 112?'),op('Si hace falta avisaré a su hija.'),op('No voy a llamar a la unidad móvil.'));
 assert.deepEqual(evaluar(a,estado(a)),[]);
});

test('La petición de un recurso no acredita su llegada y otra llamada no la cumple',()=>{
 const a=llamada(op('Voy a avisar al 112.'));
 const s=estado(a);
 assert.equal(evaluar(a,s)[0].tipo,'Pendiente');
 a.end=42;
 s.jobs.push({call:2,p:0,kind:'112',state:'Finalizado'},{call:0,p:1,kind:'112',state:'Finalizado'});
 assert.equal(evaluar(a,s)[0].tipo,'Revisar');
 s.jobs.push({call:0,p:0,kind:'112',state:'Requiere aclaración'});
 assert.match(evaluar(a,s)[0].pauta,/Requiere aclaración.*no acredita una llegada/);
});

test('Los avisos familiares exigen un contacto vinculado y con respuesta',()=>{
 const a=llamada(op('Llamaré a su hija.'));
 const s=estado(a);
 s.people=[{contacts:[{name:'Elena',role:'Hija'},{name:'Juan',role:'Hijo'}]}];
 const c={p:0,contact:1,source:'Aviso',returnTo:0,person:'Juan',spoken:true,chat:[['Juan','Recibido']]};
 s.calls.push(c);
 assert.equal(evaluar(a,s)[0].tipo,'Pendiente');
 Object.assign(c,{contact:0,person:'Elena',chat:[['Elena','Recibido']],ringing:true});
 assert.equal(evaluar(a,s)[0].tipo,'Pendiente');
 c.ringing=false;
 assert.match(evaluar(a,s)[0].pauta,/Aviso · Elena/);
});

test('La revisión escapa las citas, mantiene la evaluación y coincide con la supervisión',()=>{
 const a=llamada(op('Vaya al grano <b>ya</b>'));
 const s=estado(a),original=JSON.stringify(s);
 const html=detail(s,x=>String(x).replaceAll('<','&lt;').replaceAll('>','&gt;'));
 assert.ok(html.includes('Vaya al grano &lt;b&gt;ya&lt;/b&gt;'));
 assert.ok(!html.includes('<b>ya</b>'));
 const item={id:'a',scenario:'P2-0',teacher:'A',codeHash:'test',submission:{puesto:s}};
 const monitor=create();
 const nota=monitor.dashboard([item],'A','a').detail.calls[0].comunicacion[0];
 assert.ok(nota.includes(a.chat[0][1]));
 assert.ok(html.includes(nota.split('\n')[0]));
 assert.equal(monitor.dashboard([item],'B','a').detail,undefined);
 assert.equal(JSON.stringify(s),original);
});

test('Los problemas de audición y las preguntas sobre el ritmo no implican empatía ni presión',()=>{
 const a=llamada(op('No le escucho bien.'),op('¿Respira más rápido que antes?'),op('Entiendo que está en el salón.'));
 assert.deepEqual(evaluar(a,estado(a)),[]);
});

test('Se distingue a la persona mencionada de los dos recursos que se prometen',()=>{
 const a=llamada(op('Su hija está informada. Voy a llamar al 112 y a la unidad móvil.'));
 const s=estado(a);
 s.jobs.push({p:0,call:0,kind:'112',state:'Solicitado'});
 assert.deepEqual(evaluar(a,s).map(x=>[x.tema,x.tipo]),[['Compromiso · 112','Contrastar'],['Compromiso · UM-02','Pendiente']]);
});

test('Las fichas originales se recuperan aunque no viajen en el borrador',()=>{
 const a={...llamada(op('Voy a avisar a su hija.')),p:12};
 const s=estado(a);
 s.calls.push({p:12,contact:0,person:'Elena Rodríguez',source:'Aviso',returnTo:0,spoken:true,chat:[['Elena Rodríguez','Recibido']]});
 assert.equal(evaluar(a,s)[0].tipo,'Contrastar');
});

test('La escucha equivalente se reconoce sin premiar negaciones ni considerar esperas de IA',()=>{
  for(const frase of ['Me quedo aquí con usted.','Le sigo escuchando.','Sigo con usted.','Le escucho.']){
    const a=llamada(op(frase));
    a.aiMs=17000;
    assert.equal(evaluar(a,estado(a))[0].tema,'Escucha y acompañamiento');
    const negativa=llamada(op('No '+frase.toLowerCase()));
    assert.ok(!evaluar(negativa,estado(negativa)).some(n=>n.tema==='Escucha y acompañamiento'));
  }
});
