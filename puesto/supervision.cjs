'use strict';
const comunicacion=require('./comunicacion.cjs');
const intervenciones=require('./intervenciones.cjs');

const {cases}=require('./aula.cjs');
const labels={pause:'Pausa',resume:'Reanudación',speed:'Velocidad',advance:'Avance',message:'Indicación',note:'Observación',mark:'Momento marcado'};
const usable=item=>item.codeHash&&!item.archivedAt&&Object.hasOwn(cases,item.scenario);
const items=value=>Array.isArray(value)?value:[];
function history(item){return items(item.supervision);}
function state(item){return item.submission?.puesto||item.draft?.state||{};}
function progress(item){
  const n=state(item).teacherSeq;
  return Number.isSafeInteger(n)?n:0;
}
function create(){
  const pulses=new Map();
  function pulse(item,form){
    if(!usable(item))return null;
    const raw=form.get('view');
    if(!raw||raw.length>64000)return null;
    let view;
    try{view=JSON.parse(raw);}catch{return null;}
    if(!view||typeof view.clock!=='string'||typeof view.activity!=='string')return null;
    const seq=Number(form.get('seq'));
    const revision=Number(form.get('revision'));
    if(!Number.isSafeInteger(seq)||revision<(item.draft?.revision||0)-1)return null;
    pulses.set(item.id,{time:Date.now(),view});
    return history(item).filter(row=>row.seq>seq).map(({seq,action,value})=>({seq,action,value}));
  }
  function status(item){
    const sample=pulses.get(item.id);
    const age=sample?Math.floor((Date.now()-sample.time)/1000):null;
    const online=!item.submission&&age!==null&&age<9;
    return {online,age,view:sample?.view||{}};
  }
  function dashboard(all,teacher,selected){
    const group=all.filter(a=>a.teacher===teacher&&usable(a)).reverse();
    const rows=group.map(item=>{
      const {online,age,view}=status(item);
      const current=state(item);
      const last=history(item).filter(x=>x.seq).at(-1);
      const submitted=!!item.submission;
      return {id:item.id,name:item.studentLabel,practice:cases[item.scenario].title,online,age,submitted,
        activity:submitted?'Entregada':view.activity||'Sin actividad',elapsed:view.elapsed,clock:view.clock,
        waiting:view.waiting,paused:view.paused,speed:view.speed,resources:view.resources,requests:view.requests,
        finished:!!current.finished||!!view.finished,last:last?.label,pending:!!last&&last.seq>progress(item)};
    });
    const item=group.find(a=>a.id===selected);
    if(!item)return {rows};
    const s=state(item);
    const grupos=intervenciones.evaluar(s);
    const {secciones,globalTurno}=require('./global.cjs');
    const detail={balance:grupos.length?secciones(globalTurno(grupos,s.finished)):[],intervenciones:grupos,criterio:intervenciones.guia,guia:comunicacion.guia,view:status(item).view,log:items(s.log),calls:items(s.calls).filter(a=>a&&!a.automatic).map(a=>({
      comunicacion:comunicacion.lineas(a,s),code:a.code,source:a.source,person:a.person,chat:items(a.chat).filter(Array.isArray),eval:a.eval,semantic:a.semantic,report:a.report,events:a.events
    })),jobs:items(s.jobs).filter(Boolean).map(j=>({kind:j.kind,state:j.state,msg:j.msg,exchange:items(j.exchange)})),
    notes:history(item),confirmed:progress(item)};
    return {rows,detail};
  }
  function order(all,teacher,form){
    const action=form.get('action'),id=form.get('id'),value=(form.get('value')||'').trim();
    if(!Object.hasOwn(labels,action)||!id||value.length>800)return null;
    const privateAction=['note','mark','message'].includes(action);
    if(privateAction&&id==='all'||['message','note'].includes(action)&&!value)return null;
    if(action==='speed'&&!['1','3','6','15','30'].includes(value))return null;
    let count=0;
    const next=all.map(item=>{
      if(!usable(item)||item.teacher!==teacher||(id!=='all'&&id!==item.id))return item;
      const {online,view}=status(item);
      const annotation=['note','mark'].includes(action);
      if(!annotation&&(!online||view.finished||state(item).finished))return item;
      const log=history(item);
      const entry={action,value,label:labels[action]+(action==='speed'?' '+value+'×':''),at:new Date().toISOString(),
        clock:view.clock||'—',activity:view.activity||'',call:view.call||'',position:items(state(item).log).length};
      if(!annotation)entry.seq=(log.filter(x=>x.seq).at(-1)?.seq||0)+1;
      count++;
      return {...item,supervision:[...log,entry]};
    });
    return count?{next,count}:null;
  }
  return {pulse,dashboard,order,clear:()=>pulses.clear(),forget:id=>pulses.delete(id)};
}
function review(item,esc){
  if(!history(item).length)return '';
  return '<h3>Supervisión docente</h3><ol>'+history(item).map(r=>'<li><b>'+esc([r.clock,r.call,r.label].filter(Boolean).join(' · '))+'</b> '+esc(r.action==='speed'?'':r.value)+
    ' · '+esc(r.activity)+(r.seq&&r.seq>progress(item)?' (sin confirmar)':'')+'</li>').join('')+'</ol>';
}
module.exports={create,review};
