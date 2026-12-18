'use strict';

const levels = {
  'no-observado':'No observado',
  'por-mejorar':'Por mejorar',
  'en-proceso':'En proceso',
  'logrado':'Logrado'
};
const indicators = {
  comunicacion:['Comunicación','Se presenta, verifica el interlocutor, adapta el lenguaje y comprueba la comprensión al cerrar.'],
  alarma:['Valoración y decisión','Recoge los hechos, justifica la prioridad y adapta la respuesta a la evolución de la llamada.'],
  agenda:['Gestión de la agenda','Explica el propósito de la llamada y justifica si corresponde atender, reintentar, aplazar o cancelar.'],
  saliente:['Gestión de la llamada saliente','Comprueba el destinatario, respeta la confidencialidad y registra el resultado.'],
  expediente:['Decisión sobre el expediente','Contrasta procedencia y autorización y justifica el cambio o la derivación.'],
  turno:['Organización del turno','Ordena las agendas por vencimiento y prioridad y justifica cómo reorganiza el turno al aparecer la alarma.'],
  continuidad:['Registro y continuidad','Registra hechos y acciones y deja constancia de la siguiente actuación y su responsable cuando procede.']
};

function criteriaFor(scenario) {
  const route=typeof scenario==='string'?scenario:scenario.route;
  const keys={
    Entrante:['comunicacion','alarma','continuidad'],
    Agenda:['comunicacion','agenda','continuidad'],
    Saliente:['comunicacion','saliente','continuidad'],
    Expediente:['expediente','continuidad'],
    Puesto:['comunicacion','alarma','agenda','turno','continuidad'],
    Turno:['turno','continuidad']
  }[route];
  return keys.map(key=>[key,indicators[key][0],scenario.rubricEvidence?.[key]||indicators[key][1]]);
}

function readRubric(form,scenario) {
  const criteria=criteriaFor(scenario);
  const items=criteria.map(([id,label,description])=>{
    const level=form.get('rubric-'+id)||'';
    const evidence=form.get('evidence-'+id)?.trim()||'';
    return {id,label,description,level,evidence};
  });
  return {version:1,items,complete:items.every(item=>Object.hasOwn(levels,item.level)),
    valid:items.every(item=>(!item.level||Object.hasOwn(levels,item.level))&&item.evidence.length<=500)};
}

module.exports={levels,criteriaFor,readRubric};
