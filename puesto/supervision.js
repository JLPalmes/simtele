'use strict';
const $=q=>document.querySelector(q);
const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let requestNumber=0;
let selected=new URLSearchParams(location.search).get('id')||'',rows=[],detail,tab=0,connected=false;
const drafts=new Map();
for(const scope of ['group','individual']){
  const suffix=scope==='group'?' grupo':'';
  $('#'+scope).innerHTML=['Pausar','Reanudar','Avanzar'].map((x,i)=>'<button data-action="'+['pause','resume','advance'][i]+'">'+x+suffix+'</button>').join('')+
    '<select aria-label="Ritmo'+suffix+'"><option value="">Ritmo…</option>'+[1,3,6,15,30].map(n=>'<option value="'+n+'">'+n+'×</option>').join('')+'</select>';
}
function set(q,html){const el=$(q);if(el.innerHTML!==html)el.innerHTML=html}
function status(r){
  if(r.submitted)return 'Entregada';
  if(!r.online)return r.age==null?'Sin conectar':'Sin actualizar · '+r.age+' s';
  return r.finished?'En revisión':r.paused?'En pausa':esc(r.waiting||'En línea');
}
function active(r){return r.online&&!r.finished}
function render(){
  const target=rows.find(r=>r.id===selected);
  const online=rows.filter(r=>r.online).length;
  $('#counts').textContent=online+' de '+rows.length+' en línea · '+rows.filter(r=>r.online&&r.requests).length+' con requerimientos';
  const filtered=rows.filter(r=>(!$('#filter').value||r[$('#filter').value])&&String(r.name).toLowerCase().includes($('#search').value.toLowerCase()));
  set('tbody',filtered.map(r=>'<tr class="'+(r===target?'selected':'')+'"><td><button data-id="'+esc(r.id)+'">'+esc(r.name)+'</button><small>'+esc(r.practice)+'</small></td>'+
    '<td class="'+(r.online?'ok':'')+'">'+status(r)+'</td><td>'+esc(r.activity)+'<small>'+esc(r.elapsed)+'</small></td><td>'+esc(r.clock)+'<small>'+esc(r.speed?r.speed+'×':'')+'</small></td>'+
    '<td>'+esc(r.resources||'—')+(r.requests?'<div class="alert">'+esc(r.requests)+'</div>':'')+'</td><td>'+(r.last?esc(r.last)+'<small class="'+(r.pending?'warn':'ok')+'">'+(r.pending?'Sin confirmar':'Confirmada')+'</small>':'—')+'</td></tr>').join('')||'<tr><td colspan="6">Sin puestos para esta selección. Genera códigos de la serie 2 en Modo aula.</td></tr>');
  $('#empty').hidden=!!target;
  $('#detail').hidden=!target||!detail;
  document.querySelectorAll('[data-action],.bar select:not(#filter)').forEach(el=>{
    el.disabled=!connected||(el.closest('#group')?!rows.some(active):!target||!detail||(!['note','mark'].includes(el.dataset.action)&&!active(target)));
  });
  if(!target||!detail)return;
  const {view:v,calls,log,jobs,notes,confirmed}=detail;
  $('#name').textContent=target.name+' · '+target.practice;
  $('#orderStatus').textContent=target.last?target.last+(target.pending?' · Sin confirmar':' · Confirmada'):'';
  $('#target').textContent='Puesto de '+target.name;
  set('#summary','<b>'+status(target)+'</b> · '+esc(target.clock)+' · '+esc(target.activity)+(target.requests?'<div class="alert">'+esc(target.requests)+'</div>':'')+(target.submitted?' <a href="/review?id='+encodeURIComponent(selected)+'">Revisar entrega</a>':''));
  document.querySelectorAll('nav button').forEach((el,i)=>el.setAttribute('aria-pressed',String(tab===i)));
  const block=(title,body)=>'<h3>'+esc(title)+'</h3><pre>'+esc(body||'Sin datos')+'</pre>';
  const callTitle=c=>[c.code,c.source,c.person].join(' · ');
  const fields=o=>typeof o==='object'&&o?Object.entries(o).map(([k,val])=>k+' · '+val).join('\n'):o;
  const intervenciones=()=>{
    const grupos=detail.intervenciones||[];
    return (detail.balance||[]).map(f=>block(f.area,f.filas.join('\n'))).join('')+'<p>'+esc(detail.criterio)+'</p>'+(grupos.slice().reverse().sort((a,b)=>Number(b.abierta)-Number(a.abierta)).map(g=>
      '<section class="evaluacion"><h3>'+esc(g.titulo)+(g.abierta?' · Comunicación en curso':'')+'</h3>'+
      (g.revisar.length?block('Para revisar',g.revisar.join('\n')):'')+
      g.apartados.map(a=>block(a.titulo,a.filas.join('\n'))).join('')+'</section>').join('')||'<p>Sin intervenciones guardadas.</p>');
  };
  const panels=[
    ()=>block('Comunicación actual',v.chat)+(v.draft?block('Formulario en curso · sin guardar',v.draft):'')+calls.filter(c=>c.code!==v.call).reverse().map(c=>block(callTitle(c),c.chat.map(pair=>pair.join(' · ')).join('\n'))).join(''),
    ()=>block('Expediente consultado y notas',v.file),
    ()=>block('Alarmas pendientes',v.queue)+block('Agendas y seguimientos',v.agendas),
    ()=>block('Requerimientos',v.requests||'Ninguno')+jobs.map(j=>block(j.kind+' · '+j.state,j.exchange?.join('\n')||j.msg)).join(''),
    ()=>block('Formulario en curso · sin guardar',v.draft)+calls.map(c=>block(callTitle(c),[fields(c.eval),c.semantic&&'Valoración de agenda · '+[c.semantic.estado,c.semantic.motivo,c.semantic.origen].filter(Boolean).join(' · '),fields(c.report)].filter(Boolean).join('\n')||'Pendiente')).join(''),
    ()=>block('Registro del turno',log.slice().reverse().join('\n')),
    ()=>'<p>'+esc(detail.guia)+'</p>'+([...calls].reverse().filter(c=>c.comunicacion?.length).map(c=>
      '<h3>'+esc(callTitle(c))+'</h3>'+c.comunicacion.map(text=>{
        const [titulo,...resto]=text.split('\n');
        return '<article><strong>'+esc(titulo)+'</strong><pre>'+esc(resto.join('\n'))+'</pre></article>';
      }).join('')).join('')||'<p>Sin observaciones en las conversaciones guardadas.</p>'),
    intervenciones
  ];
  set('#content',panels[tab]());
  set('#history',notes.slice().reverse().map(n=>'<p><strong>'+esc(n.label)+'</strong> · '+esc(n.clock)+' '+esc(n.call)+'<br>'+esc(n.action==='speed'?'':n.value)+'<small>'+esc(n.activity)+(n.seq?' · '+(n.seq>confirmed?'Sin confirmar':'Confirmada'):'')+'</small></p>').join(''));
}
async function refresh(){
  const id=selected,number=++requestNumber;
  try{
    const response=await fetch('/supervision/status?id='+encodeURIComponent(id),{signal:AbortSignal.timeout(4500)});
    const data=await response.json();
    if(id!==selected||number!==requestNumber)return;
    rows=data.rows;detail=data.detail;connected=true;$('#error').textContent='';render();
  }catch{
    if(number!==requestNumber)return;
    connected=false;$('#error').textContent='Sin actualización del aula. Se muestran los últimos datos recibidos.';
    document.querySelectorAll('[data-action],.bar select:not(#filter)').forEach(el=>el.disabled=true);
  }
}
async function send(el,action,value){
  const id=el.closest('#group')?'all':selected;
  const input=['message','note'].includes(action)?$('#'+action):null;
  if(input&&!input.value.trim()){input.focus();return}
  const text=input?.value||value||'';
  const name=rows.find(r=>r.id===id)?.name;
  el.disabled=true;
  try{
    const response=await fetch('/supervision/control',{method:'POST',body:new URLSearchParams({csrf:$('meta[name=csrf]').content,id,action,value:text}),signal:AbortSignal.timeout(5000)});
    if(!response.ok)throw Error();
    const result=await response.json();
    if(input&&selected===id&&input.value===text)input.value='';
    $('#notice').textContent=['note','mark'].includes(action)?'Anotación privada guardada · '+name:'Orden enviada · '+(name||result.count+' puestos')+' · Consulta la confirmación en la tabla.';
  }catch{$('#notice').textContent='No se pudo confirmar el envío. Revisa la conexión y el historial antes de repetir.'}
  await refresh();
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button');
  if(!el)return;
  if(el.dataset.id){
    drafts.set(selected,[$('#message').value,$('#note').value]);
    selected=el.dataset.id;detail=null;tab=0;
    [$('#message').value,$('#note').value]=drafts.get(selected)||['',''];
    $('#notice').textContent='';render();refresh();
  }else if(el.closest('nav')){tab=[...document.querySelectorAll('nav button')].indexOf(el);render()}
  else if(el.dataset.action)send(el,el.dataset.action);
});
document.querySelectorAll('.bar select:not(#filter)').forEach(el=>el.onchange=()=>{if(el.value)send(el,'speed',el.value);el.value=''});
$('#filter').onchange=$('#search').oninput=render;
(async function poll(){await refresh();setTimeout(poll,1000)})();
