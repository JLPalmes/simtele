if(aula.classroom){
 const overlay=document.createElement('dialog')
 overlay.oncancel=e=>e.preventDefault()
 const tip=document.createElement('aside')
 tip.style.cssText='position:fixed;bottom:15px;right:15px;max-width:390px;background:#fff2cb;padding:15px;border:2px solid #aa6310;color:#132e46;z-index:200;white-space:pre-wrap;overflow-wrap:anywhere;max-height:40vh;overflow:auto'
 document.body.append(tip)
 function displayTeacher(){
   const messages=(s.teacherMessages||[]).join('\n')
   tip.hidden=!messages
   if(messages){
     tip.textContent='Docente · '+messages+' '
     const read=document.createElement('button')
     read.textContent='Leído'
     read.onclick=()=>{s.teacherMessages=[];displayTeacher();save()}
     tip.append(read)
   }
   if(s.teacherPaused&&!s.finished){
     overlay.textContent='Pausa docente · '+stamp(s.t)+' '+messages
     if(!overlay.open){document.body.append(overlay);overlay.showModal()}
   }else if(overlay.open){overlay.close();overlay.remove()}
 }
 function snapshot(){
   const a=busy(),p=P(s.p) || (a&&P(a.p))
   const draft=dlg.open?[dlg.querySelector('h2')?.textContent,...Array.from(dlg.querySelectorAll('textarea,input:not([type=hidden]):not([type=password]),select'),el=>
    (el.name||el.id)+' · '+(el.selectedOptions?.[0]?.textContent??(el.type==='checkbox'?el.checked:el.value)))].join('\n').slice(0,8000):''
   return {clock:stamp(s.t),speed:s.speed,paused:s.paused||s.teacherPaused,waiting:writing?'Generando respuesta':document.hidden?'En segundo plano':dlg.open&&(!continuous()||!dlg.querySelector('form,textarea'))?'Formulario abierto':'',finished:s.finished,call:a?.code,
    activity:s.finished?'Revisión del turno':$('nav').textContent,elapsed:a?time((a.end||s.t)-a.start):'',
    resources:s.jobs.filter(j=>j.state!=='Finalizado'&&!s.calls[j.call]?.automatic).map(j=>j.kind+' · '+j.state).join(', '),
    requests:pendingRequests().map(r=>r.from+' · '+r.text).join('\n'),
    file:p?[p.uid+' · '+p.name,p.address,p.notice,p.health,'Custodia de llaves · '+(p.contract?'Sí':'No'),p.keys,...(p.notes||[])].join('\n').slice(0,6000):'',
    chat:a?.chat.map(pair=>pair.join(' · ')).join('\n').slice(-10000),
    queue:s.queue.map(q=>stamp(q.time)+' · '+q.origin+' · '+P(q.p).uid).join('\n').slice(0,4000),
    agendas:s.tasks.map(t=>stamp(t.due)+' · '+P(t.p)?.name+' · '+t.goal+' · '+t.state).join('\n').slice(0,12000),draft}
 }
 async function pulse(){
   if(conflict)return
   if(submitting){setTimeout(pulse,950);return}
   try{
     const response=await post('pulse',{revision,seq:s.teacherSeq||0,view:JSON.stringify(snapshot())},AbortSignal.timeout(4500))
     if(!response.ok)throw Error()
     const commands=await response.json()
     if(conflict||submitting||s.finished)return
     for(const {seq,action,value} of commands){
       if(seq<=(s.teacherSeq||0))continue
       if(action==='pause')s.teacherPaused=true
       if(action==='resume'){
         s.teacherPaused=false
         if(s.paused){s.paused=false;draw()}
       }
       if(action==='advance'){
         if(writing)break
         jump()
       }
       if(action==='speed')s.speed=Number(value)
       if(action==='message')(s.teacherMessages??=[]).push(value)
       s.teacherSeq=seq
       $('#clock').textContent=stamp(s.t)+' · '+s.speed+'×'
       displayTeacher();save()
     }
   }catch{if(!conflict&&!submitting)statusText('Supervisión sin conexión · Reintentando')}
   finally{if(!conflict)setTimeout(pulse,950)}
 }
 displayTeacher();pulse()
}
