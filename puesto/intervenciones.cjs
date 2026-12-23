'use strict';
const {balance,globalTurno,secciones}=require('./global.cjs');
const alarmas=require('./alarmas.js');
const {profiles}=require('./banco.json');
const comunicacion=require('./comunicacion.cjs');
const lista=v=>Array.isArray(v)?v.filter(Boolean):[];
const unir=(...v)=>v.filter(Boolean).join(' · ');
function hora(t){
  if(!Number.isFinite(t))return '';
  const d=new Date(Date.UTC(2026,11,15)+1000*t);
  if(!Number.isFinite(+d))return '';
  const iso=d.toISOString();
  return iso.slice(8,10)+'/'+iso.slice(5,7)+' '+iso.slice(11,19);
}
const guia='Las observaciones orientan la revisión docente. Abrir un apartado no demuestra su lectura. Una llegada al portal no acredita atención presencial.';
function evaluar(s){
  const llamadas=lista(s.calls).filter(a=>!a.automatic&&Number.isInteger(a.id)&&Number.isInteger(a.p));
  const grupos=new Map(),porLlamada=new Map();
  for(const a of llamadas){
    const id=Number.isInteger(a.caseId)?a.caseId:a.id;
    const clave=a.p+'/'+id;
    if(!grupos.has(clave))grupos.set(clave,{id,p:a.p,llamadas:[],agendas:[],recursos:[]});
    const grupo=grupos.get(clave);
    grupo.llamadas.push(a);
    porLlamada.set(a.id,grupo);
  }
  for(const j of lista(s.jobs)){
    const grupo=porLlamada.get(j.call);
    if(grupo&&grupo.p===j.p)grupo.recursos.push(j);
  }
  for(const g of lista(s.tasks)){
    const origen=g.origin&&llamadas.find(a=>a.code===g.origin&&a.p===g.p);
    const grupo=origen&&porLlamada.get(origen.id);
    if(grupo)grupo.agendas.push(g);
    else if(g.id!=null){
      for(const b of grupos.values())if(b.p===g.p&&b.llamadas.some(a=>a.task===g.id))b.agendas.push(g);
    }
  }
  return [...grupos.values()].map(g=>resumen(g,s));
}
function resumen(g,s){
  const principal=g.llamadas.find(a=>a.id===g.id)||g.llamadas[0];
  const titulo=unir('INT-'+String(g.id+1).padStart(4,'0'),principal.source,principal.person);
  const revisar=new Set(),apartados=[];
  const b=balance(s.finished);
  function marcar(area,clave,texto,riesgo){
    if(revisar.has(texto))return;
    revisar.add(texto);
    b.anotar(area,clave,texto,riesgo);
  }
  const poner=(titulo,filas)=>{if(filas.length)apartados.push({titulo,filas})};
  const observaciones=[],objetivos=[];
  const actividad=[],consultas=[],dialogo=[],decision=[],recursos=[],registro=[],continuidad=[];
  const perfil=profiles.find(p=>p.id===principal.profile);
  const criterios=alarmas.evaluar(principal,perfil,g,!!s.finished);
  const riesgo=alarmas.riesgoExpresado(principal,perfil);
  const sinRespuesta=riesgo&&criterios.some(f=>f.area==='Decisiones'&&f.state==='Contrastar');
  for(const fila of criterios){
    const texto=unir(principal.code,fila.area,fila.description);
    if(fila.state==='Revisar'||fila.state==='Contrastar'){
      // La prioridad y el motivo pertenecen a la misma valoración.
      const clave=sinRespuesta&&fila.area==='Movilización'&&fila.description.startsWith('112 · ')?'Decisiones':
        fila.area==='Movilización'?'recurso/'+fila.description.split(' · ')[0]:
        fila.area==='Continuidad'?fila.description:fila.area;
      marcar(fila.area,clave,texto,fila.area==='Decisiones'&&riesgo);
    }else if(fila.area==='Reevaluación')b.corregir(texto);
    else if(fila.state!=='En curso')b.observar(fila.area,texto);
  }
  for(const a of g.llamadas){
    const cod=a.code||String(a.id);
    const datos=lista(a.chat).filter(Array.isArray);
    const contacto=a.contact!=null;
    actividad.push(unir(cod,hora(a.start),a.source,a.person,
      a.received!=null&&a.start>=a.received?'Espera '+(a.start-a.received)+' s':'',
      a.end==null?'En curso':unir(hora(a.end),a.outcome||'Finalizada')));
    if(a.outOfOrder)marcar('Recepción',cod,cod+' · Se atendió antes de otra alarma prioritaria.');
    const vistas=lista(a.consultas).map(v=>unir(hora(v.t),v.apartado));
    if(vistas.length)consultas.push(unir(cod,...vistas));
    if(!criterios.length&&a.incoming&&!a.tech&&!contacto&&a.person!=='UM-02'&&a.end!=null&&!a.eval)marcar('Valoración',cod,cod+' · Comprobar la clasificación de la alarma.');
    if(a.eval)decision.push(unir(cod,a.eval.category,a.eval.priority,a.eval.reason,a.eval.notes));
    if(lista(a.assessments).length)decision.push(unir(cod,'Valoraciones previas',...lista(a.assessments).map(d=>unir(d.category,d.priority,d.reason))));
    if(s.finished&&a.end==null)marcar('Continuidad','abierta/'+cod,cod+' · Comunicación en curso al finalizar.');
    if(a.code&&s.finished){
      for(const f of lista(s.assessment?.flags)){
        if(typeof f==='string'&&f.startsWith(a.code+' · ')&&!/ · (Falta informe|Sin valoración|Comunicación en curso al finalizar)$/.test(f)&&
          !lista(s.assessment?.skills).some(ev=>ev.call===a.id&&ev.description&&f.endsWith(' · '+ev.description))&&
          !(f.includes('durante la demora')&&g.recursos.some(j=>j.call===a.id&&j.delay&&!j.updated)))
          marcar('Decisiones',f,f);
      }
      for(const f of lista(s.assessment?.corrected)){
        if(typeof f==='string'&&(f.startsWith(a.code+' · ')||f.startsWith(a.code+' → ')||f.startsWith('INT-'+String(g.id+1).padStart(4,'0')+' · '))&&!decision.includes(f)){
          decision.push(f);
          if(!(/Valoración rectificada/.test(f)&&criterios.some(c=>c.area==='Reevaluación')))b.corregir(f);
        }
      }
    }
    if(a.task!=null){
      if(a.semantic?.estado==='Cumplido')objetivos.push(unir(cod,a.goal,a.semantic.motivo));
      if(a.semantic)b.observar('Protocolos',unir(cod,'Objetivo de la agenda',a.semantic.estado,a.semantic.motivo));
      if(a.report?.state)b.observar('Decisiones',unir(cod,'Agenda',a.report.state,a.report.resultado));
    }
    if(a.semantic)decision.push(unir(cod,'Agenda',a.semantic.estado,a.semantic.origen,a.semantic.motivo));
    for(const e of lista(a.semantic?.evidencias))
      decision.push(unir(cod,e.nombre,'Intervención '+e.turno,'«'+e.texto+'»','Respuesta · «'+e.respuesta+'»'));
    for(const n of comunicacion.evaluar(a,s)){
      observaciones.push({cod,...n});
      dialogo.push(unir(cod,n.tipo,n.tema,'Intervención '+n.turno+' · «'+n.texto+'»',
        n.revision&&'Rectificación · «'+n.revision.texto+'»',n.pauta));
      if(n.revision)b.corregir(unir(cod,n.tema,'«'+n.texto+'» → «'+n.revision.texto+'»'));
      else if(n.tipo==='Acertado')b.observar('Comunicación',unir(cod,n.tema,'«'+n.texto+'»'));
      if(n.tipo==='Revisar'&&!n.revision)marcar('Comunicación',cod+'/'+n.turno,cod+' · '+n.tema+' · intervención '+n.turno);
    }
    const relato=datos.find(([quien,msg])=>quien===a.person&&msg);
    if(relato&&!a.tech)dialogo.push(unir(cod,contacto?'Contacto':'Interlocutor','«'+relato[1]+'»'));
    for(const f of lista(a.facts))if(['acceso','recurso','familiar','portal','salida','asistencia','bienestar','transmisión'].includes(f.kind))
      recursos.push(unir(cod,hora(f.time),f.source,f.text));
    if(a.report){
      const r=a.report;
      b.observar('Documentación',unir(cod,r.resultado,r.summary));
      if(r.attempted)registro.push(unir(cod,'Acción del alumno',r.attempted,'Estado guardado',r.state));
      registro.push(unir(cod,hora(a.registered),r.motivo,r.actions,r.resultado,r.summary,r.state,lista(a.previous).length?'Informe rectificado':''));
    }else if(a.end!=null&&!a.tech){
      registro.push(unir(cod,'Sin informe guardado'));
      if(s.finished)marcar('Documentación',cod,cod+' · Comprobar el registro del cierre.');
    }
    const reintento=a.task!=null&&lista(s.calls).find(x=>x.p===a.p&&x.task===a.task&&x.id>a.id&&
      !x.automatic&&x.report?.state==='Realizada'&&x.semantic?.estado==='Cumplido');
    const prevista=a.task!=null&&lista(s.tasks).some(t=>t.p===a.p&&t.id===a.task&&
      ['Pendiente','Aplazada'].includes(t.state)&&Number.isFinite(t.due)&&t.due>s.t);
    if(s.finished)for(const ev of lista(s.assessment?.skills).filter(x=>x.call===a.id)){
      if(a===principal&&criterios.some(f=>f.area===ev.area&&f.description===ev.description))continue;
      if(ev.area==='Agenda'&&(reintento||prevista&&!a.objectiveReview&&!a.report?.attempted&&a.report?.resultado==='Sin respuesta')){
        b.observar('Agenda',unir(cod,reintento?'Objetivo acreditado en '+reintento.code:'Sin respuesta. Próximo intento programado.'));
        continue;
      }
      if(ev.area==='Recepción'&&a.outOfOrder)continue;
      if(ev.area==='Documentación'&&!a.report)continue;
      if(ev.state!=='Revisar'&&ev.state!=='Contrastar'){
        if(ev.state==='Registrado'||ev.state==='Acreditado')b.observar(ev.area,unir(cod,ev.description));
        continue;
      }
      if(ev.description&&[...revisar].some(f=>f.startsWith(cod+' · ')&&f.endsWith(' · '+ev.description)))continue;
      const entrada=lista(a.facts).find(f=>f.kind==='recurso'&&f.text==='Entrada confirmada');
      if(entrada&&ev.area==='Continuidad'&&ev.description==='Sin confirmación de asistencia.')
        marcar('Continuidad',cod,unir(cod,'Continuidad',entrada.source,'Entrada confirmada. Comprobar si se ha asumido la atención.'));
      else marcar(ev.area,cod+'/'+ev.area,unir(cod,ev.area,ev.description));
    }
  }
  for(const j of g.recursos){
    const cod=g.llamadas.find(a=>a.id===j.call)?.code;
    recursos.push(unir(cod,j.kind,j.state,hora(j.requested)&&'Solicitud '+hora(j.requested),
      hora(j.confirmed)&&'Confirmación '+hora(j.confirmed),hora(j.arrived)&&'Llegada al punto indicado '+hora(j.arrived),
      j.msg&&'Mensaje · «'+j.msg+'»',j.question));
    if(j.exchange?.length&&Array.isArray(j.exchange))recursos.push(unir(cod,j.kind,'Intercambio',...j.exchange.filter(x=>typeof x==='string')));
    if(j.question||['Requiere aclaración','Rectificar dirección','En portal'].includes(j.state))
      marcar('Movilización',sinRespuesta&&j.kind==='112'?'Decisiones':'recurso/'+j.kind,unir(cod,j.kind,j.state,j.question||'Comprobar el acceso y la continuidad.'));
  }
  for(const aviso of lista(s.issues)){
    if(aviso.p===g.p&&g.llamadas.some(a=>a.id===aviso.call))
      continuidad.push(unir('Solicitud',aviso.to,aviso.text,aviso.reply,aviso.result||'Pendiente de resolución'));
  }
  if(principal.tech&&!g.recursos.some(j=>j.kind==='Servicio técnico'))
    marcar('Decisiones','técnico','Comprobar la movilización del servicio técnico y las órdenes previas.');
  for(const t of g.agendas){
    continuidad.push(unir(t.origin,t.type,t.state,hora(t.due),t.goal,'Intentos '+listaDeIntentos(t)));
    for(const r of lista(t.records))continuidad.push(unir(hora(r.to),r.action,r.reason));
    if(['Pendiente','Aplazada'].includes(t.state)&&Number.isFinite(t.due)&&s.t>t.due)
      marcar('Agenda','vencida/'+t.id,unir(t.type,'Agenda vencida · revisar los intentos y la planificación.'));
  }
  poner('Evaluación de la alarma',criterios.map(f=>unir(f.area,f.state,f.description)));
  poner('Recepción y llamadas',actividad);
  poner('Expediente',consultas.length?consultas:['Sin selecciones de pestaña registradas. El resumen puede abrirse automáticamente.']);
  poner('Comunicación',dialogo);
  poner('Valoración y decisiones',decision);
  poner('Recursos y acceso',recursos);
  poner('Cierre y documentación',registro);
  poner('Agenda y seguimiento',continuidad);
  const resultado=b.cerrar();
  const formacion={observaciones,objetivos,criterios,citas:riesgo?alarmas.citasRiesgo(principal,perfil):[]};
  return {titulo,formacion,balance:resultado,abierta:g.llamadas.some(a=>a.end==null),revisar:resultado.puntos.map(p=>p.datos.join(' / ')),apartados};
}
function listaDeIntentos(t){return Array.isArray(t.tries)?t.tries.length:0}
function html(s,esc,grupos=evaluar(s)){
  if(!grupos.length)return '';
  const listaHTML=filas=>'<ul>'+filas.map(f=>'<li>'+esc(f)+'</li>').join('')+'</ul>';
  const [cabecera,...resto]=secciones(globalTurno(grupos,s.finished));
  const panel='<section class="balance-turno"><h4>'+esc(cabecera.area)+'</h4><p>'+esc(cabecera.filas.join(' '))+'</p>'+
    resto.map(f=>'<details'+(f.area.startsWith('Riesgos')?' open':'')+'><summary>'+esc(f.area)+'</summary>'+listaHTML(f.filas)+'</details>').join('')+'</section>';
  return panel+'<h4>Evaluación por intervención</h4><p>'+esc(guia)+'</p>'+grupos.map(g=>
    '<details class="intervencion"><summary>'+esc(g.titulo)+' · '+g.revisar.length+(g.revisar.length===1?' punto de revisión':' puntos de revisión')+'</summary>'+
    (g.revisar.length?'<strong>Para revisar</strong>'+listaHTML(g.revisar):'')+
    g.apartados.map(a=>'<strong>'+esc(a.titulo)+'</strong>'+listaHTML(a.filas)).join('')+'</details>').join('');
}
module.exports={evaluar,html,guia};
