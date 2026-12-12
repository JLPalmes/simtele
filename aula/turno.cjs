'use strict';

const agenda = [
  {id:'retorno',title:'Confirmar vuelta al domicilio',at:'09:00',priority:'Alta',reply:'La persona confirma que está en casa y puede usar el pulsador.'},
  {id:'cita',title:'Recordatorio de cita',at:'09:00',priority:'Media',reply:'La persona pide que vuelvas a llamar a las 10:00.'},
  {id:'bienestar',title:'Seguimiento de bienestar',at:'09:00',priority:'Baja',reply:'La persona puede hablar y confirma que se encuentra bien.'}
];
const alarmMessage='Entra una alarma por pulsador. La persona comunica una caída y dice que no puede incorporarse. Una persona de contacto autorizada puede acudir.';
const initialShift=()=>({time:'09:00',items:{},alarm:'oculta',events:[]});

function shiftAction(previous,form) {
  const action=form.get('action');
  const current=structuredClone(previous||initialShift());
  const id=form.get('agenda');
  const item=agenda.find(entry=>entry.id===id);
  const state=current.items[id];
  const note=form.get('note')?.trim()||'';
  const event=(type,details)=>current.events.push({time:current.time,type,details,at:new Date().toISOString()});
  if(action==='call' && item && (!state||state.status==='Disponible') && current.alarm!=='pendiente' &&
      !Object.values(current.items).some(entry=>entry.status==='En llamada')){
    const retry=!!state;
    current.items[id]={status:'En llamada',reply:retry?'La persona contesta y confirma que ha entendido el recordatorio.':item.reply};
    event('Llamada de agenda',item.title);
  } else if(action==='finish' && item && state?.status==='En llamada' && !(id==='cita'&&current.time==='09:00') && note && note.length<=1000){
    state.status='Atendida';
    event('Agenda atendida',item.title+' · '+note);
  } else if(action==='defer' && id==='cita' && state?.status==='En llamada' && current.time==='09:00' && note && note.length<=1000){
    state.status='Aplazada';
    state.due='10:00';
    event('Agenda aplazada',item.title+' · 10:00 · '+note);
  } else if(action==='alarm' && current.alarm==='pendiente' && note && note.length<=1000){
    const priority=form.get('priority');
    const resource=form.get('resource');
    if(!['Crítica','Alta','Media','Baja'].includes(priority)||
       !['Contacto autorizado','Servicio de emergencias simulado','Supervisor simulado','Ninguno'].includes(resource))return null;
    current.alarm='documentada';
    event('Alarma valorada y documentada',[priority,resource,note].join(' · '));
  } else if(action==='advance' && current.time==='09:00' && current.alarm==='documentada' &&
      current.items.cita?.status==='Aplazada' && !Object.values(current.items).some(entry=>entry.status==='En llamada')){
    current.time='10:00';
    current.items.cita.status='Disponible';
    event('Agenda disponible de nuevo','Recordatorio de cita');
  } else if(action==='handover' && current.alarm==='documentada' &&
      current.items.cita?.status==='Atendida' && current.time==='10:00' &&
      !Object.values(current.items).some(entry=>entry.status==='En llamada') && note && note.length<=1000){
    const owner=form.get('owner')?.trim()||'';
    const next=form.get('next')?.trim()||'';
    if(!owner||owner.length>100||!next||next.length>300)return null;
    const pending=agenda.filter(entry=>current.items[entry.id]?.status!=='Atendida').map(entry=>entry.title);
    event('Relevo de turno',[...pending,'Responsable: '+owner,'Siguiente acción: '+next].join(' · '));
    return {state:current,submission:{result:'Turno entregado',note,shift:{events:current.events,pending,owner,next}}};
  } else return null;
  if(current.alarm==='oculta' && ['finish','defer'].includes(action)){
    current.alarm='pendiente';
    event('Alarma entrante',alarmMessage);
  }
  return {state:current};
}

module.exports={agenda,alarmMessage,initialShift,shiftAction};
