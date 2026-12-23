'use strict';
const comunicacion=require('./comunicacion.cjs');
const fs=require('node:fs');
const path=require('node:path');
const bank=require('./banco.json');
const responder=require('./dialogo.cjs');
const variants=['A','B','C','variable','D'];
const cases={};
function add(key,title,variant,profile=null){
  cases[key]={title,route:'Puesto',variant,profile,objective:'Atender, documentar y dar continuidad a la intervención.'};
}
variants.forEach((v,i)=>add('P2-'+i,'Puesto 2 · Turno '+v,i));
for(const p of bank.profiles)add('P2-'+p.id,p.id+' · '+p.title,5,p.id);
const literal=value=>JSON.stringify(value).replaceAll('<','\\u003c');
function render(item,csrf){
  const {variant,profile}=cases[item.scenario];
  const options={criterio:require('./criterios-agenda.cjs')[profile],classroom:!!item.codeHash,id:item.id,csrf,variant,profile,guided:item.guided,model:item.puestoModel,draft:item.draft};
  return fs.readFileSync(path.join(__dirname,'index.html'),'utf8')
    .replace('/*CONVERSACION*/',()=>['alarmas.js','memoria.js','lenguaje.js','expresion.js','objetivos.js','relato.js'].map(file=>fs.readFileSync(path.join(__dirname,file),'utf8')).join('\n'))
    .replace('/*ANTES_DE_DIBUJAR*/',()=>fs.readFileSync(path.join(__dirname,'voz.js'),'utf8'))
    .replace('/*SEGUIMIENTO*/',()=>fs.readFileSync(path.join(__dirname,'seguimiento.js'),'utf8'))
    .replace('/*DATOS*/',()=>literal(options)).replace('/*BANCO*/',()=>literal(bank));
}
function readable(state){
  const array=(xs,check)=>Array.isArray(xs)&&xs.every(check);
  const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const text=x=>typeof x==='string';
  return object(state)&&object(state.assessment)&&
    array(state.assessment.skills,object)&&
    ['flags','prevented','corrected'].every(k=>array(state.assessment[k],text))&&
    array(state.log,text)&&array(state.tasks,object)&&array(state.jobs,object)&&
    array(state.calls,a=>object(a)&&array(a.chat,pair=>Array.isArray(pair)&&pair.length===2&&pair.every(text)));
}
function update(item,form){
  const revision=Number(form.get('revision'));
  if(revision!==(item.draft?.revision||0)+1)return null;
  let state;
  try {state=JSON.parse(form.get('state'));}catch{return null;}
  const scenario=cases[item.scenario];
  if(!state||state.variant!==scenario.variant||(state.bankId||null)!==scenario.profile||
      state.mode!==(item.guided?'Guiada':'Autónoma')||
      !['calls','people','log','tasks','jobs','issues','queue'].every(k=>Array.isArray(state[k])))return null;
  if(form.get('action')==='draft')return {...item,draft:{format:'puesto2',revision,state}};
  if(form.get('action')!=='submit'||!state.finished||!state.calls.some(a=>a&&!a.automatic)||
      !readable(state))return null;
  const {draft,...record}=item;
  return {...record,submission:{result:'Turno entregado',submittedAt:new Date().toISOString(),
    note:state.mode+' · '+state.calls.length+' comunicaciones',puesto:state}};
}
function detail(state,esc){
  if(!readable(state))return '<p>El registro no se puede interpretar.</p>';
  const list=xs=>'<ul>'+xs.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
  const {skills,flags,prevented,corrected}=state.assessment;
  const comentarios=state.calls.map(a=>({a,lineas:comunicacion.lineas(a,state)})).filter(c=>c.lineas.length);
  const calidad='<details><summary>Calidad de la comunicación · '+comentarios.length+' llamadas con observaciones</summary><p>'+esc(comunicacion.guia)+'</p>'+
    comentarios.map(({a,lineas})=>'<h5>'+esc([a.code,a.person].join(' · '))+'</h5>'+list(lineas).replaceAll('\n','<br>')).join('')+'</details>';
  return '<h4>Revisión del puesto 2</h4><p>'+esc(state.mode)+' · Evidencias aportadas por la consola del alumno</p>'+
    require('./intervenciones.cjs').html(state,esc)+calidad+'<details><summary>Competencias</summary>'+list(skills.map(r=>[r.id,r.area,r.state,r.description].join(' · ')))+'</details>'+
    '<details><summary>Decisiones, intentos y rectificaciones</summary>'+list([...flags,...prevented,...corrected])+'</details>'+
    '<details><summary>Relevo y gestiones pendientes</summary>'+list(Array.isArray(state.handover)?state.handover:[])+'</details>'+
    state.calls.map(a=>'<details><summary>'+esc([a.code,a.source,a.person].join(' · '))+'</summary>'+
      (a.dictados?'<p>'+esc('Dictados reconocidos · '+a.dictados+' · Audio capturado · '+Math.round(a.audioSegundos)+' s · Espera de voz · '+Math.round(a.esperaVozMs/100)/10+' s')+'</p><p>El alumno puede corregir el dictado antes de enviar. Estos tiempos son informativos y no puntúan.</p>':'')+
      list(a.chat.map(pair=>pair.join(' · ')))+
      (a.semantic?'<p><strong>Valoración de agenda</strong> · '+esc([a.semantic.estado,a.semantic.motivo,a.semantic.origen].filter(Boolean).join(' · '))+'</p>':'')+'<pre>'+esc([a.eval?.category,a.eval?.priority,a.eval?.reason,a.eval?.notes,
        a.report?.motivo,a.report?.resultado,a.report?.summary].filter(Boolean).join('\n'))+'</pre></details>').join('')+
    '<details><summary>Agendas, recursos y diario</summary>'+list(state.tasks.map(g=>[g.type,g.goal,g.state].join(' · ')))+
    list(state.jobs.map(j=>j.kind+' · '+j.state))+list(state.log)+'</details>';
}
module.exports={cases,render,update,detail,responder};
